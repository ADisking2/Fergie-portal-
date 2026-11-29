// Community board data. Approved posts are public; everything else is only
// visible to its author and admins. Every write checks the user itself.
import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { hasRole, type SessionUser } from "./auth";
import { HIDE_AFTER_REPORTS, REPORT_REASONS, allowedReactions, mentionsMoney, validatePost, validateReply, type PostInput } from "./boardRules";
import { localTimestamp } from "./hours";
import { getTown } from "./town";

const P = schema.boardPosts;
const R = schema.replies;
const X = schema.reactions;
const U = schema.users;

export class BoardError extends Error {}

const newId = (prefix: string) => `${prefix}_${randomBytes(5).toString("hex")}`;
const tz = async () => (await getTown())?.timezone ?? "America/Toronto";

export const PAGE_SIZE = 20;

/** Names for "posting as" a business or group. */
async function postingAsNames(refs: { kind: string; id: string }[]) {
  const biz = refs.filter((r) => r.kind === "business").map((r) => r.id);
  const grp = refs.filter((r) => r.kind === "group").map((r) => r.id);
  const [b, g] = await Promise.all([
    biz.length ? db.select({ id: schema.businesses.id, name: schema.businesses.name }).from(schema.businesses).where(inArray(schema.businesses.id, biz)) : [],
    grp.length ? db.select({ id: schema.groups.id, name: schema.groups.name }).from(schema.groups).where(inArray(schema.groups.id, grp)) : [],
  ]);
  return { ...Object.fromEntries(b.map((x) => [`business:${x.id}`, x.name])), ...Object.fromEntries(g.map((x) => [`group:${x.id}`, x.name])) } as Record<string, string>;
}

async function reactionCounts(targetKind: "post" | "reply", ids: string[]) {
  if (!ids.length) return {} as Record<string, Record<string, number>>;
  const rows = await db
    .select({ id: X.targetId, kind: X.kind, n: count() })
    .from(X)
    .where(and(eq(X.targetKind, targetKind), inArray(X.targetId, ids)))
    .groupBy(X.targetId, X.kind);
  const out: Record<string, Record<string, number>> = {};
  for (const r of rows) (out[r.id] ??= {})[r.kind] = r.n;
  return out;
}

export async function listPosts(opts: { kind?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const where = and(eq(P.status, "approved"), opts.kind ? eq(P.kind, opts.kind) : undefined);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: P.id, kind: P.kind, title: P.title, body: P.body, neighbourhood: P.neighbourhood, created: P.created,
        postingAs: P.postingAs, author: U.displayName,
        replies: sql<number>`(select count(*)::int from ${R} where ${R.postId} = ${P.id} and ${R.status} = 'visible')`,
      })
      .from(P)
      .innerJoin(U, eq(U.id, P.authorUserId))
      .where(where)
      .orderBy(desc(P.created), desc(P.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(P).where(where),
  ]);
  const [reactions, names] = await Promise.all([
    reactionCounts("post", rows.map((r) => r.id)),
    postingAsNames(rows.map((r) => r.postingAs as { kind: string; id: string } | null).filter((x): x is { kind: string; id: string } => !!x)),
  ]);
  return {
    posts: rows.map((r) => ({
      ...r,
      reactions: reactions[r.id] ?? {},
      postingAsName: r.postingAs ? names[`${(r.postingAs as { kind: string }).kind}:${(r.postingAs as { id: string }).id}`] : undefined,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

/** A post the viewer may see: approved for everyone; otherwise only its author or an admin. */
export async function getPost(id: string, viewer: SessionUser | null) {
  const [row] = await db
    .select({ post: P, author: U.displayName })
    .from(P)
    .innerJoin(U, eq(U.id, P.authorUserId))
    .where(eq(P.id, id))
    .limit(1);
  if (!row) return null;
  const public_ = row.post.status === "approved";
  if (!public_ && !(viewer && (viewer.id === row.post.authorUserId || hasRole(viewer, "admin")))) return null;
  const pa = row.post.postingAs as { kind: string; id: string } | null;
  const names = pa ? await postingAsNames([pa]) : {};
  return { ...row, postingAsName: pa ? names[`${pa.kind}:${pa.id}`] : undefined, isPublic: public_ };
}

/** Is this post publicly visible? (For share previews: never leak a pending post.) */
export async function getPublicPost(id: string) {
  const [row] = await db.select().from(P).where(and(eq(P.id, id), eq(P.status, "approved"))).limit(1);
  return row ?? null;
}

export type ThreadReply = {
  id: string; parentReplyId: string | null; depth: number; author: string; authorUserId: string; created: string;
  text: string; status: string; removalReason: string | null; links: unknown; reactions: Record<string, number>; mine: string[];
};

export async function getThread(postId: string, viewer: SessionUser | null) {
  const rows = await db
    .select({
      id: R.id, parentReplyId: R.parentReplyId, depth: R.depth, author: U.displayName, authorUserId: R.authorUserId,
      created: R.created, text: R.text, status: R.status, removalReason: R.removalReason, links: R.links,
    })
    .from(R)
    .innerJoin(U, eq(U.id, R.authorUserId))
    .where(eq(R.postId, postId))
    .orderBy(asc(R.created), asc(R.id));
  const ids = rows.map((r) => r.id);
  const [counts, mine, postMine, postCounts] = await Promise.all([
    reactionCounts("reply", ids),
    viewer && ids.length
      ? db.select({ id: X.targetId, kind: X.kind }).from(X).where(and(eq(X.userId, viewer.id), eq(X.targetKind, "reply"), inArray(X.targetId, ids)))
      : [],
    viewer ? db.select({ kind: X.kind }).from(X).where(and(eq(X.userId, viewer.id), eq(X.targetKind, "post"), eq(X.targetId, postId))) : [],
    reactionCounts("post", [postId]),
  ]);
  const replies: ThreadReply[] = rows
    .filter((r) => r.status !== "deleted" || rows.some((c) => c.parentReplyId === r.id)) // keep deleted only if it has answers
    .map((r) => ({
      ...r,
      reactions: counts[r.id] ?? {},
      mine: mine.filter((m) => m.id === r.id).map((m) => m.kind),
    }));
  return { replies, postReactions: postCounts[postId] ?? {}, postMine: postMine.map((m) => m.kind) };
}

/** Names for links on posts and replies (businesses, places, events, notices). */
export async function linkNames(links: { kind: string; id: string }[]) {
  const by = (k: string) => links.filter((l) => l.kind === k).map((l) => l.id);
  const [b, pl, ev] = await Promise.all([
    by("business").length ? db.select({ id: schema.businesses.id, name: schema.businesses.name }).from(schema.businesses).where(inArray(schema.businesses.id, by("business"))) : [],
    by("place").length ? db.select({ id: schema.places.id, name: schema.places.name }).from(schema.places).where(inArray(schema.places.id, by("place"))) : [],
    by("event").length ? db.select({ id: schema.events.id, name: schema.events.title }).from(schema.events).where(inArray(schema.events.id, by("event"))) : [],
  ]);
  return Object.fromEntries([...b.map((x) => [`business:${x.id}`, x.name]), ...pl.map((x) => [`place:${x.id}`, x.name]), ...ev.map((x) => [`event:${x.id}`, x.name])]) as Record<string, string>;
}

// ---------- Writes ----------

const MAX_PENDING = 3;

/**
 * Every new post waits for an admin, including posts from business owners.
 * `via` marks a post sent some other way than the website ("whatsapp"); it waits the same.
 */
export async function createPost(user: SessionUser | null, input: PostInput, opts: { via?: "whatsapp" } = {}) {
  if (!user) throw new BoardError("Sign in to post.");
  const town = await getTown();
  const hoods = ((town?.neighbourhoods as { id: string }[] | null) ?? []).map((n) => n.id);
  const p = { kind: input.kind, title: input.title.trim(), body: input.body.trim(), neighbourhood: input.neighbourhood.trim() };
  const errors = validatePost(p, hoods);
  if (errors.length) return { ok: false as const, errors };

  const [{ n }] = await db.select({ n: count() }).from(P).where(and(eq(P.authorUserId, user.id), eq(P.status, "pending")));
  if (n >= MAX_PENDING) return { ok: false as const, errors: [`You have ${n} posts waiting for review. Please wait until they're checked.`] };

  const id = newId("post");
  await db.insert(P).values({
    id, authorUserId: user.id, kind: p.kind, title: p.title, body: p.body, neighbourhood: p.neighbourhood || null,
    created: localTimestamp(new Date(), await tz()), status: "pending",
    holdReason: mentionsMoney(`${p.title} ${p.body}`) ? "mentions_money" : "new_post",
    via: opts.via ?? null,
  });
  return { ok: true as const, id };
}

/** Replies appear right away on approved posts; anyone can report them. */
export async function createReply(user: SessionUser | null, postId: string, parentReplyId: string | null, text: string) {
  if (!user) throw new BoardError("Sign in to reply.");
  const post = await getPublicPost(postId);
  if (!post) throw new BoardError("You can only reply to a post that's on the board.");
  const errors = validateReply(text);
  if (errors.length) return { ok: false as const, errors };

  let depth = 1;
  let parent: string | null = null;
  if (parentReplyId) {
    const [pr] = await db.select({ id: R.id, depth: R.depth, parent: R.parentReplyId, status: R.status }).from(R).where(and(eq(R.id, parentReplyId), eq(R.postId, postId)));
    if (!pr || pr.status !== "visible") throw new BoardError("That reply isn't available to answer.");
    // Threads go two levels deep at most, as in the seed.
    parent = pr.depth >= 2 ? pr.parent : pr.id;
    depth = 2;
  }
  const id = newId("rep");
  await db.insert(R).values({
    id, postId, parentReplyId: parent, depth, authorUserId: user.id, created: localTimestamp(new Date(), await tz()), text: text.trim(), status: "visible",
  });
  return { ok: true as const, id };
}

/** Add or remove a reaction. Nobody reacts to their own words. */
export async function toggleReaction(user: SessionUser | null, targetKind: "post" | "reply", targetId: string, kind: string) {
  if (!user) throw new BoardError("Sign in to react.");
  let postId: string, authorId: string;
  if (targetKind === "post") {
    const p = await getPublicPost(targetId);
    if (!p) throw new BoardError("That post isn't on the board.");
    postId = p.id;
    authorId = p.authorUserId;
  } else {
    const [r] = await db.select({ postId: R.postId, author: R.authorUserId, status: R.status }).from(R).where(eq(R.id, targetId));
    if (!r || r.status !== "visible") throw new BoardError("That reply isn't available.");
    postId = r.postId;
    authorId = r.author;
  }
  const post = await getPublicPost(postId);
  if (!post) throw new BoardError("That post isn't on the board.");
  if (!allowedReactions(targetKind, post.kind).includes(kind)) throw new BoardError("That reaction isn't available here.");
  if (authorId === user.id) throw new BoardError("You can't react to your own post or reply.");

  const deleted = await db
    .delete(X)
    .where(and(eq(X.userId, user.id), eq(X.targetKind, targetKind), eq(X.targetId, targetId), eq(X.kind, kind)))
    .returning({ id: X.id });
  if (!deleted.length)
    await db
      .insert(X)
      .values({ userId: user.id, targetKind, targetId, kind, created: localTimestamp(new Date(), await tz()) })
      .onConflictDoNothing();
  return { postId, on: !deleted.length };
}

/**
 * Report a post or reply. Reports on the same thing share one review-queue
 * item. A reply reported by several people is hidden until an admin decides.
 */
export async function report(user: SessionUser | null, targetKind: "post" | "reply", targetId: string, reason: string) {
  if (!user) throw new BoardError("Sign in to report.");
  if (!REPORT_REASONS[reason]) return { ok: false as const, error: "Choose a reason." };

  let postId: string, snapshot: string, authorId: string;
  if (targetKind === "post") {
    const p = await getPublicPost(targetId);
    if (!p) throw new BoardError("That post isn't on the board.");
    postId = p.id; snapshot = `${p.title}: ${p.body}`; authorId = p.authorUserId;
  } else {
    const [r] = await db.select().from(R).where(eq(R.id, targetId));
    if (!r || r.status === "deleted" || r.status === "removed") throw new BoardError("That reply isn't available.");
    postId = r.postId; snapshot = r.text; authorId = r.authorUserId;
  }
  if (authorId === user.id) return { ok: false as const, error: "You can't report your own words. You can ask an admin to remove them." };

  const kind = targetKind === "post" ? "reported_post" : "reported_reply";
  const now = localTimestamp(new Date(), await tz());

  return db.transaction(async (tx) => {
    const Q = schema.reviewQueue;
    const [existing] = await tx
      .select()
      .from(Q)
      .where(and(eq(Q.kind, kind), eq(Q.status, "pending"), targetKind === "post" ? eq(Q.postId, targetId) : eq(Q.replyId, targetId)))
      .for("update");
    const queueId = existing?.id ?? newId("rq");

    const inserted = await tx
      .insert(schema.reports)
      .values({ id: newId("rpt"), queueId: existing ? queueId : null, targetKind, targetId, reporterUserId: user.id, reason, created: now })
      .onConflictDoNothing()
      .returning({ id: schema.reports.id });
    if (!inserted.length) return { ok: true as const, already: true };

    const reasons = { ...((existing?.reasons as Record<string, number> | null) ?? {}) };
    reasons[reason] = (reasons[reason] ?? 0) + 1;
    const reportCount = (existing?.reportCount ?? 0) + 1;

    if (existing) {
      await tx.update(Q).set({ reasons, reportCount }).where(eq(Q.id, queueId));
    } else {
      await tx.insert(Q).values({
        id: queueId, kind, submittedBy: user.id, submitted: now, status: "pending", postId,
        replyId: targetKind === "reply" ? targetId : null, reportCount, reasons, snapshot,
        details: `Reported: ${REPORT_REASONS[reason]}`,
      });
      await tx.update(schema.reports).set({ queueId }).where(eq(schema.reports.id, inserted[0].id));
    }
    if (targetKind === "reply" && reportCount >= HIDE_AFTER_REPORTS)
      await tx.update(R).set({ status: "hidden_pending_review" }).where(and(eq(R.id, targetId), eq(R.status, "visible")));
    return { ok: true as const, already: false };
  });
}

/** Admin removes an approved post from the board (logged). */
export async function removePost(user: SessionUser | null, postId: string, reason: string) {
  if (!user || !hasRole(user, "admin")) throw new BoardError("Only an admin can remove posts.");
  await db.transaction(async (tx) => {
    await tx.update(P).set({ status: "rejected", reviewedBy: user.id, rejectionReason: reason || "Removed by an admin" }).where(eq(P.id, postId));
    // Open reports about this post are settled by the removal.
    await tx
      .update(schema.reviewQueue)
      .set({ status: "removed", reviewedBy: user.id, reviewedAt: new Date().toISOString(), decisionNote: "Post removed by an admin." })
      .where(and(eq(schema.reviewQueue.kind, "reported_post"), eq(schema.reviewQueue.postId, postId), eq(schema.reviewQueue.status, "pending")));
    await tx.insert(schema.adminActions).values({ adminUserId: user.id, action: "post.remove", targetKind: "board_post", targetId: postId, note: reason || null });
  });
}

/** A member's own posts that aren't public (waiting for review, or not published), newest first. */
export async function unpublishedPostsBy(userId: string) {
  return db
    .select({ id: P.id, title: P.title, status: P.status, created: P.created, holdReason: P.holdReason, rejectionReason: P.rejectionReason })
    .from(P)
    .where(and(eq(P.authorUserId, userId), ne(P.status, "approved")))
    .orderBy(desc(P.created))
    .limit(10);
}
