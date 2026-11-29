// Claims, edits, flags and the admin review queue. Every function here takes
// the acting user and checks what they're allowed to do itself; callers check
// too, but nothing relies on the UI hiding a button.
import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { hasRole, isVerifiedOwner, type SessionUser } from "./auth";
import { businessesChanged, eventsChanged } from "./cache";
import { applyProposal, parseEditForm, touchedFields, type Current, type Proposal } from "./edits";
import type { Source } from "./facts";
import { localNow, localTimestamp } from "./hours";
import { addBusinessFromProposal, addEventFromProposal } from "./submissions";
import { getTown } from "./town";

const B = schema.businesses;
const Q = schema.reviewQueue;

const queueId = () => `rq_${randomBytes(5).toString("hex")}`;

const tzOf = async () => (await getTown())?.timezone ?? "America/Toronto";
async function today() {
  return localNow(new Date(), await tzOf()).date;
}
/** Toronto wall-clock time, the same format the seed uses for "submitted". */
const nowLocal = async () => localTimestamp(new Date(), await tzOf());

export class NotAllowed extends Error {}

function assertActive(user: SessionUser | null): asserts user is SessionUser {
  if (!user) throw new NotAllowed("Sign in first.");
}

function assertAdmin(user: SessionUser | null): asserts user is SessionUser {
  if (!user || !hasRole(user, "admin")) throw new NotAllowed("Only an admin can do that.");
}

export async function getBusinessForEdit(id: string) {
  const [b] = await db.select().from(B).where(eq(B.id, id)).limit(1);
  return b ?? null;
}

/** What the signed-in person can do with a listing. */
export async function listingAccess(user: SessionUser | null, businessId: string) {
  if (!user) return { canEditLive: false, isOwner: false, isAdmin: false, pendingClaim: false };
  const isAdmin = hasRole(user, "admin");
  const isOwner = await isVerifiedOwner(user.id, businessId);
  const [claim] = await db
    .select({ id: Q.id })
    .from(Q)
    .where(and(eq(Q.kind, "claim"), eq(Q.businessId, businessId), eq(Q.submittedBy, user.id), eq(Q.status, "pending")))
    .limit(1);
  return { canEditLive: isOwner || isAdmin, isOwner, isAdmin, pendingClaim: !!claim };
}

// ---------- Claims ----------

export async function submitClaim(user: SessionUser | null, businessId: string, details: string) {
  assertActive(user);
  const b = await getBusinessForEdit(businessId);
  if (!b) throw new NotAllowed("That business doesn't exist.");
  if (b.claimStatus === "verified") {
    return b.claimOwnerUserId === user.id
      ? { ok: false as const, error: "You're already the verified owner." }
      : { ok: false as const, error: "This business already has a verified owner. If that's wrong, flag it." };
  }
  if ((await listingAccess(user, businessId)).pendingClaim)
    return { ok: false as const, error: "Your claim is already waiting for review." };
  const text = details.trim();
  if (text.length < 10) return { ok: false as const, error: "Tell the admin how they can confirm you run it (at least a sentence)." };
  if (text.length > 600) return { ok: false as const, error: "Keep it under 600 characters." };

  await db.transaction(async (tx) => {
    await tx.insert(Q).values({
      id: queueId(), kind: "claim", businessId, submittedBy: user.id, submitted: await nowLocal(), status: "pending", details: text,
    });
    // Seed convention: a pending claim shows the claimant on the listing until decided.
    if (b.claimStatus === "unclaimed")
      await tx.update(B).set({ claimStatus: "pending", claimOwnerUserId: user.id }).where(eq(B.id, businessId));
  });
  businessesChanged();
  return { ok: true as const };
}

// ---------- Edits ----------

const currentOf = (b: typeof B.$inferSelect): Current => ({
  description: b.description, phone: b.phone, website: b.website, bookingUrl: b.bookingUrl,
  hoursNote: b.hoursNote, hours: b.hours, ownerContent: b.ownerContent, sources: b.sources,
});

async function applyToBusiness(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  b: typeof B.$inferSelect,
  proposal: Proposal,
  by: { source: string; userId: string; today: string },
) {
  const a = applyProposal(currentOf(b), proposal, by);
  await tx.update(B).set(a).where(eq(B.id, b.id));
}

export type EditOutcome =
  | { ok: true; live: true; fields: string[] }
  | { ok: true; live: false; fields: string[] }
  | { ok: false; errors: string[] };

/**
 * A verified owner's edits to their own business go live, as do an admin's.
 * Everyone else's become a suggestion in the review queue.
 */
export async function submitEdit(user: SessionUser | null, businessId: string, form: FormData): Promise<EditOutcome> {
  assertActive(user);
  const b = await getBusinessForEdit(businessId);
  if (!b) throw new NotAllowed("That business doesn't exist.");
  const access = await listingAccess(user, businessId);

  const { proposal, errors } = parseEditForm(form, currentOf(b), { owner: access.isOwner });
  if (errors.length) return { ok: false, errors };
  const fields = touchedFields(proposal);
  if (!fields.length) return { ok: false, errors: ["Nothing changed."] };

  const day = await today();
  if (access.canEditLive) {
    await db.transaction(async (tx) => {
      await applyToBusiness(tx, b, proposal, {
        source: access.isOwner ? "verified owner" : "Fergie admin",
        userId: user.id,
        today: day,
      });
      if (!access.isOwner)
        await tx.insert(schema.adminActions).values({
          adminUserId: user.id, action: "listing.edit", targetKind: "business", targetId: b.id, note: fields.join(", "),
        });
    });
    businessesChanged();
    return { ok: true, live: true, fields };
  }

  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  await db.insert(Q).values({
    id: queueId(), kind: "edit", businessId, submittedBy: user.id, submitted: await nowLocal(), status: "pending",
    details: note || null, proposed: proposal,
  });
  return { ok: true, live: false, fields };
}

/** Owner's one-tap "these hours are still right": refreshes the hours' date. */
export async function confirmHours(user: SessionUser | null, businessId: string) {
  assertActive(user);
  if (!(await isVerifiedOwner(user.id, businessId))) throw new NotAllowed("Only the verified owner can confirm these hours.");
  const b = await getBusinessForEdit(businessId);
  if (!b) throw new NotAllowed("That business doesn't exist.");
  const day = await today();
  const sources = [...((b.sources as Source[]) ?? []), { fields: ["hours"], source: "verified owner", as_of: day }];
  await db.update(B).set({ sources, lastUpdated: day }).where(eq(B.id, businessId));
  businessesChanged();
  return { date: day };
}

// ---------- Flags ----------

export const FLAG_TOPICS: Record<string, string> = {
  hours: "Hours are wrong",
  phone: "Phone number is wrong",
  address: "Address or directions are wrong",
  website: "Website or booking link is wrong",
  closed: "It has closed for good",
  description: "Description is wrong",
  other: "Something else",
};

export async function submitFlag(user: SessionUser | null, businessId: string, topic: string, details: string) {
  assertActive(user);
  const b = await getBusinessForEdit(businessId);
  if (!b) throw new NotAllowed("That business doesn't exist.");
  if (!FLAG_TOPICS[topic]) return { ok: false as const, error: "Choose what's wrong." };
  const text = details.trim();
  if (text.length < 5) return { ok: false as const, error: "Say a little about what's wrong." };
  if (text.length > 500) return { ok: false as const, error: "Keep it under 500 characters." };
  await db.insert(Q).values({
    id: queueId(), kind: topic === "closed" ? "removal_request" : "correction_flag", businessId, submittedBy: user.id,
    submitted: await nowLocal(), status: "pending", details: `${FLAG_TOPICS[topic]}: ${text}`,
  });
  return { ok: true as const };
}

// ---------- Review queue ----------

export type Decision = "approve" | "reject";

// Status words per kind, matching the seed (reported replies are "removed" or "kept").
const STATUS: Record<string, Record<Decision, string>> = {
  reported_reply: { approve: "removed", reject: "kept" },
  reported_post: { approve: "removed", reject: "kept" },
};
const statusFor = (kind: string, d: Decision) => STATUS[kind]?.[d] ?? (d === "approve" ? "approved" : "rejected");

export async function listQueue() {
  const items = await db
    .select({
      item: Q,
      businessName: B.name,
      submitterName: schema.users.displayName,
    })
    .from(Q)
    .leftJoin(B, eq(B.id, Q.businessId))
    .leftJoin(schema.users, eq(schema.users.id, Q.submittedBy))
    .where(eq(Q.status, "pending"))
    .orderBy(asc(Q.submitted));

  const P = schema.boardPosts;
  const posts = await db
    .select({ post: P, authorName: schema.users.displayName })
    .from(P)
    .innerJoin(schema.users, eq(schema.users.id, P.authorUserId))
    .where(eq(P.status, "pending"))
    .orderBy(asc(P.created));

  // Current values, so the admin sees before and after for each edit.
  const ids = [...new Set(items.map((i) => i.item.businessId).filter((x): x is string => !!x))];
  const current = ids.length ? await db.select().from(B).where(inArray(B.id, ids)) : [];
  const currentById = Object.fromEntries(current.map((b) => [b.id, currentOf(b)]));

  // Reported replies: the reply as it stands.
  const replyIds = items.map((i) => i.item.replyId).filter((x): x is string => !!x);
  const replies = replyIds.length
    ? await db.select({ id: schema.replies.id, text: schema.replies.text, status: schema.replies.status }).from(schema.replies).where(inArray(schema.replies.id, replyIds))
    : [];

  return { items, posts, currentById, repliesById: Object.fromEntries(replies.map((r) => [r.id, r])) };
}

export async function recentDecisions(limit = 15) {
  const A = schema.adminActions;
  return db
    .select({ a: A, adminName: schema.users.displayName })
    .from(A)
    .innerJoin(schema.users, eq(schema.users.id, A.adminUserId))
    .orderBy(desc(A.createdAt))
    .limit(limit);
}

/** Approve or reject a queue item. Does what the decision means for its kind. */
export async function decideQueueItem(user: SessionUser | null, id: string, decision: Decision, note: string) {
  assertAdmin(user);
  const day = await today();
  const result = await decideInTransaction(user, id, decision, note, day);
  // Claims, edits, closures and new listings change what pages show: clear the shared copies.
  if (result.ok) {
    businessesChanged();
    if (result.kind === "new_event") eventsChanged();
  }
  return result;
}

function decideInTransaction(user: SessionUser, id: string, decision: Decision, note: string, day: string) {
  return db.transaction(async (tx) => {
    const [item] = await tx.select().from(Q).where(eq(Q.id, id)).for("update");
    if (!item) throw new NotAllowed("That item no longer exists.");
    if (item.status !== "pending") return { ok: false as const, error: "Someone already decided this one." };

    const [b] = item.businessId ? await tx.select().from(B).where(eq(B.id, item.businessId)).for("update") : [];

    if (item.kind === "claim" && b) {
      if (decision === "approve") {
        if (b.claimStatus === "verified" && b.claimOwnerUserId !== item.submittedBy)
          return { ok: false as const, error: "This business already has a different verified owner." };
        await tx.update(B).set({ claimStatus: "verified", claimOwnerUserId: item.submittedBy }).where(eq(B.id, b.id));
        const [role] = await tx
          .select({ id: schema.businessRoles.id })
          .from(schema.businessRoles)
          .where(and(eq(schema.businessRoles.businessId, b.id), eq(schema.businessRoles.userId, item.submittedBy!), eq(schema.businessRoles.role, "owner")));
        if (!role)
          await tx.insert(schema.businessRoles).values({ userId: item.submittedBy!, businessId: b.id, role: "owner", since: day.slice(0, 4), public: false });
        await tx
          .update(schema.users)
          .set({ roles: sql`case when 'business_owner' = any(${schema.users.roles}) then ${schema.users.roles} else array_append(${schema.users.roles}, 'business_owner') end` })
          .where(eq(schema.users.id, item.submittedBy!));
        // Any other claims on the same business can't also be right.
        await tx
          .update(Q)
          .set({ status: "rejected", reviewedBy: user.id, reviewedAt: new Date().toISOString(), decisionNote: "Another claim was verified." })
          .where(and(eq(Q.kind, "claim"), eq(Q.businessId, b.id), eq(Q.status, "pending"), ne(Q.id, item.id)));
      } else if (b.claimStatus === "pending" && b.claimOwnerUserId === item.submittedBy) {
        // Hand the "pending" marker to the next claimant, or clear it.
        const [next] = await tx
          .select({ by: Q.submittedBy })
          .from(Q)
          .where(and(eq(Q.kind, "claim"), eq(Q.businessId, b.id), eq(Q.status, "pending"), ne(Q.id, item.id)))
          .orderBy(asc(Q.submitted))
          .limit(1);
        await tx
          .update(B)
          .set(next ? { claimOwnerUserId: next.by } : { claimStatus: "unclaimed", claimOwnerUserId: null })
          .where(eq(B.id, b.id));
      }
    }

    if (item.kind === "edit" && b && decision === "approve") {
      const proposal = (item.proposed as Proposal | null) ?? {};
      await applyToBusiness(tx, b, proposal, { source: "resident correction, checked by Fergie admin", userId: user.id, today: day });
    }

    if (item.kind === "removal_request" && b && decision === "approve") {
      const sources = [...((b.sources as Source[]) ?? []), { fields: ["status"], source: "Fergie admin, after a report", as_of: day }];
      await tx.update(B).set({ status: "closed", sources, lastUpdated: day }).where(eq(B.id, b.id));
    }

    // New listings and events from residents: approving one creates it.
    let created: { kind: "business" | "event"; id: string } | null = null;
    if (item.kind === "new_business" && decision === "approve" && item.proposed)
      created = { kind: "business", id: await addBusinessFromProposal(tx, item.proposed as Proposal, day) };
    if (item.kind === "new_event" && decision === "approve" && item.proposed)
      created = { kind: "event", id: await addEventFromProposal(tx, item.proposed as Proposal) };

    if (item.kind === "creator_work" && item.workId && decision === "approve")
      await tx.update(schema.creatorWorks).set({ ownership: "confirmed" }).where(eq(schema.creatorWorks.id, item.workId));

    if (item.kind === "reported_reply" && item.replyId) {
      const reasons = Object.entries((item.reasons as Record<string, number> | null) ?? {}).sort((x, y) => y[1] - x[1]);
      await tx
        .update(schema.replies)
        .set(decision === "approve" ? { status: "removed", removalReason: reasons[0]?.[0] ?? "moderator" } : { status: "visible" })
        .where(eq(schema.replies.id, item.replyId));
    }

    if (item.kind === "reported_post" && item.postId && decision === "approve") {
      const reasons = Object.entries((item.reasons as Record<string, number> | null) ?? {}).sort((x, y) => y[1] - x[1]);
      await tx
        .update(schema.boardPosts)
        .set({ status: "rejected", reviewedBy: user.id, rejectionReason: `Removed after reports (${(reasons[0]?.[0] ?? "reported").replace(/_/g, " ")})` })
        .where(eq(schema.boardPosts.id, item.postId));
    }

    await tx
      .update(Q)
      .set({ status: statusFor(item.kind, decision), reviewedBy: user.id, reviewedAt: new Date().toISOString(), decisionNote: note || null })
      .where(eq(Q.id, item.id));
    await tx.insert(schema.adminActions).values({
      adminUserId: user.id, action: `${item.kind}.${decision}`, targetKind: "review_queue", targetId: item.id, note: note || null,
    });
    const newName = item.proposed ? ((item.proposed as Proposal).name ?? (item.proposed as Proposal).title) : null;
    return {
      ok: true as const, kind: item.kind, businessName: b?.name ?? (typeof newName === "string" ? newName : null), status: statusFor(item.kind, decision), created,
    };
  });
}

export async function decideBoardPost(user: SessionUser | null, postId: string, decision: Decision, note: string) {
  assertAdmin(user);
  const P = schema.boardPosts;
  return db.transaction(async (tx) => {
    const [post] = await tx.select().from(P).where(eq(P.id, postId)).for("update");
    if (!post) throw new NotAllowed("That post no longer exists.");
    if (post.status !== "pending") return { ok: false as const, error: "Someone already decided this one." };
    await tx
      .update(P)
      .set({ status: decision === "approve" ? "approved" : "rejected", reviewedBy: user.id, rejectionReason: decision === "reject" ? note || "Doesn't fit the board's rules" : null })
      .where(eq(P.id, postId));
    await tx.insert(schema.adminActions).values({
      adminUserId: user.id, action: `post.${decision}`, targetKind: "board_post", targetId: postId, note: note || null,
    });
    return { ok: true as const, title: post.title };
  });
}

// ---------- Owner dashboard ----------

/** Group counts for a business owner. Small numbers are hidden so no one can be singled out. */
export async function ownerSummary(user: SessionUser) {
  const owned = await db
    .select({ id: B.id, name: B.name, lastUpdated: B.lastUpdated, sources: B.sources })
    .from(B)
    .where(and(eq(B.claimOwnerUserId, user.id), eq(B.claimStatus, "verified")))
    .orderBy(asc(B.name));
  const pendingClaims = await db
    .select({ id: Q.id, businessId: Q.businessId, name: B.name, submitted: Q.submitted })
    .from(Q)
    .leftJoin(B, eq(B.id, Q.businessId))
    .where(and(eq(Q.kind, "claim"), eq(Q.submittedBy, user.id), eq(Q.status, "pending")));

  const A = schema.activity;
  const ids = owned.map((o) => o.id);
  const since = localTimestamp(new Date(Date.now() - 30 * 86_400_000), await tzOf());
  const rows = ids.length
    ? await db
        .select({ businessId: A.businessId, event: A.event, action: A.action, n: sql<number>`count(*)::int` })
        .from(A)
        .where(and(inArray(A.businessId, ids), sql`${A.timestamp} >= ${since}`))
        .groupBy(A.businessId, A.event, A.action)
    : [];

  return {
    owned: owned.map((o) => {
      const mine = rows.filter((r) => r.businessId === o.id);
      const clicks = (action: string) => mine.find((r) => r.event === "contact_click" && r.action === action)?.n ?? 0;
      return {
        ...o,
        views: mine.filter((r) => r.event === "page_view").reduce((s, r) => s + r.n, 0),
        calls: clicks("call"),
        directions: clicks("directions"),
        website: clicks("website"),
        booking: clicks("booking"),
      };
    }),
    pendingClaims,
  };
}
