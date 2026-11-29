import type { Metadata } from "next";
import Link from "next/link";
import { decideAction } from "@/app/actions/admin";
import { requireRole } from "@/lib/auth";
import { describeChange, type Proposal } from "@/lib/edits";
import { formatDate } from "@/lib/facts";
import { listQueue, recentDecisions } from "@/lib/moderation";

export const metadata: Metadata = { title: "Review queue", robots: { index: false } };

const KINDS: Record<string, { label: string; approve: string; reject: string }> = {
  post: { label: "Board post", approve: "Approve and publish", reject: "Reject" },
  claim: { label: "Business claim", approve: "Verify owner", reject: "Reject claim" },
  edit: { label: "Suggested edit", approve: "Apply edit", reject: "Reject edit" },
  correction_flag: { label: "Flagged mistake", approve: "Mark fixed", reject: "Dismiss" },
  removal_request: { label: "Closed or remove", approve: "Mark closed for good", reject: "Keep listing as is" },
  reported_reply: { label: "Reported reply", approve: "Remove reply", reject: "Keep reply" },
  reported_post: { label: "Reported post", approve: "Remove post", reject: "Keep post" },
  event: { label: "Event", approve: "Approve", reject: "Reject" },
  creator_work: { label: "Creator's work", approve: "Confirm ownership", reject: "Reject" },
};

const HOLD: Record<string, string> = {
  random_check: "Picked for a random check",
  first_post: "First post from this account",
  new_post: "New post",
  mentions_money: "Mentions money or payment: check for a scam",
  event_needs_review: "Event details need checking",
  business_promotion: "Looks like a business promotion",
};

type Props = { searchParams: Promise<{ kind?: string; ok?: string; error?: string }> };

function Decide({ target, id, kind }: { target: "queue" | "post"; id: string; kind: string }) {
  const k = KINDS[kind] ?? { approve: "Approve", reject: "Reject" };
  return (
    <form action={decideAction} className="flex flex-col gap-2 border-t border-border pt-3">
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Note (optional, shown in the log)
        <input name="note" maxLength={300} className="min-h-11 rounded-button border border-border bg-white px-3 text-base font-normal" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button name="decision" value="approve" className="min-h-11 rounded-button bg-lavender px-4 font-semibold text-foreground hover:bg-lavender-hover">
          {k.approve}
        </button>
        <button name="decision" value="reject" className="min-h-11 rounded-button border-2 border-danger/40 px-4 font-semibold text-danger-ink hover:bg-caution/10">
          {k.reject}
        </button>
      </div>
    </form>
  );
}

export default async function Admin({ searchParams }: Props) {
  // Checked on the server: non-admins are redirected before any data is read.
  await requireRole("admin", "/admin");
  const { kind = "", ok, error } = await searchParams;
  const [{ items, posts, currentById, repliesById }, log] = await Promise.all([listQueue(), recentDecisions()]);

  const counts: Record<string, number> = { post: posts.length };
  for (const i of items) counts[i.item.kind] = (counts[i.item.kind] ?? 0) + 1;
  const total = items.length + posts.length;
  const showPosts = !kind || kind === "post";
  const shownItems = kind && kind !== "post" ? items.filter((i) => i.item.kind === kind) : kind === "post" ? [] : items;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Review queue</h1>
        <p className="mb-1">
          <Link href="/admin/insights" className="font-medium text-plum underline underline-offset-4">See what the town is missing, and how fresh the listings are</Link>
        </p>
        <p className="text-muted-foreground">{total} waiting, oldest first. Nothing goes live until it&apos;s decided here, except a verified owner&apos;s edits to their own business.</p>
      </div>

      {ok && <p role="status" className="rounded-card border border-success/40 bg-success/10 p-4 font-semibold">{ok}</p>}
      {error && <p role="alert" className="rounded-card border border-danger/40 bg-danger/10 p-4 font-semibold text-danger-ink">{error}</p>}

      <ul aria-label="Filter by kind" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <li className="shrink-0">
          <Link href="/admin" aria-current={!kind ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground">
            All ({total})
          </Link>
        </li>
        {Object.entries(KINDS)
          .filter(([k]) => counts[k])
          .map(([k, v]) => (
            <li key={k} className="shrink-0">
              <Link href={`/admin?kind=${k}`} aria-current={kind === k ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground">
                {v.label} ({counts[k]})
              </Link>
            </li>
          ))}
      </ul>

      {total === 0 && <p className="rounded-card border border-border bg-white p-4">All caught up. Nothing is waiting.</p>}

      <ul className="flex flex-col gap-4">
        {showPosts &&
          posts.map(({ post, authorName }) => (
            <li key={post.id} className="flex flex-col gap-2 rounded-card border border-border bg-white p-4">
              <h2 className="text-lg font-bold">{post.title}</h2>
              <p className="max-w-prose">{post.body}</p>
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{KINDS.post.label}</span> · By {authorName} · {formatDate(post.created)}
                {post.holdReason ? ` · Held: ${HOLD[post.holdReason] ?? post.holdReason}` : ""}
              </p>
              <Decide target="post" id={post.id} kind="post" />
            </li>
          ))}

        {shownItems.map(({ item, businessName, submitterName }) => {
          const k = KINDS[item.kind];
          const cur = item.businessId ? currentById[item.businessId] : undefined;
          const proposal = (item.proposed as Proposal | null) ?? null;
          const reply = item.replyId ? repliesById[item.replyId] : undefined;
          return (
            <li key={item.id} className="flex flex-col gap-2 rounded-card border border-border bg-white p-4">
              {item.businessId ? (
                <div>
                  <h2 className="text-lg font-bold">
                    <Link href={`/business/${item.businessId}`} className="underline underline-offset-4 hover:text-plum">{businessName ?? item.businessId}</Link>
                  </h2>
                  <p className="text-sm font-semibold text-muted-foreground">{k?.label ?? item.kind}</p>
                </div>
              ) : (
                <h2 className="text-lg font-bold">{k?.label ?? item.kind}</h2>
              )}
              {item.details && <p className="max-w-prose">&ldquo;{item.details}&rdquo;</p>}

              {proposal && cur && (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-muted-foreground"><th className="py-1 pr-3 font-medium">Field</th><th className="py-1 pr-3 font-medium">Now</th><th className="py-1 font-medium">Proposed</th></tr>
                  </thead>
                  <tbody>
                    {Object.entries(proposal).map(([key, v]) => {
                      const c = describeChange(cur, key, v);
                      return (
                        <tr key={key} className="border-t border-border align-top">
                          <td className="py-1 pr-3 font-medium">{c.label}</td>
                          <td className="py-1 pr-3 text-muted-foreground line-through decoration-danger/50">{c.before}</td>
                          <td className="py-1 font-semibold">{c.after}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {(item.kind === "reported_reply" || item.kind === "reported_post") && (
                <div className="rounded-button bg-muted p-3 text-sm">
                  <p className="font-medium">
                    {item.kind === "reported_post" ? "Post" : "Reply"} as reported
                    {item.postId && (
                      <>
                        {" "}(<Link href={`/board/${item.postId}`} className="text-plum underline underline-offset-4">open thread</Link>)
                      </>
                    )}
                    :
                  </p>
                  <p>&ldquo;{item.snapshot}&rdquo;</p>
                  <p className="text-muted-foreground">
                    {item.reportCount ?? 1} report{(item.reportCount ?? 1) === 1 ? "" : "s"}:{" "}
                    {Object.entries((item.reasons as Record<string, number> | null) ?? {}).map(([r, n]) => `${r.replace(/_/g, " ")} (${n})`).join(", ")}
                    {reply ? ` · Currently ${reply.status.replace(/_/g, " ")}` : ""}
                  </p>
                </div>
              )}

              {item.kind === "correction_flag" && item.businessId && (
                <Link href={`/business/${item.businessId}/edit`} className="inline-flex min-h-11 items-center self-start text-sm font-medium text-plum underline underline-offset-4">
                  Fix the listing, then mark this fixed
                </Link>
              )}

              <p className="text-sm text-muted-foreground">From {submitterName ?? "unknown"} · {formatDate(item.submitted)}</p>
              <Decide target="queue" id={item.id} kind={item.kind} />
            </li>
          );
        })}
      </ul>

      <section className="flex flex-col gap-2 border-t border-border pt-5">
        <h2 className="text-lg font-bold">Recent decisions</h2>
        {log.length === 0 ? (
          <p className="text-muted-foreground">No decisions yet.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {log.map(({ a, adminName }) => (
              <li key={a.id}>
                <span className="font-medium">{adminName}</span> · {a.action.replace(/_/g, " ").replace(".", ": ")} · {a.targetId}
                {a.note ? ` · “${a.note}”` : ""} · {new Date(a.createdAt).toLocaleString("en-CA", { timeZone: "America/Toronto", dateStyle: "medium", timeStyle: "short" })}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
