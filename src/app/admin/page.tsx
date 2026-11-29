import type { Metadata } from "next";
import Link from "next/link";
import { btn, card, chip, inputCls, linkCls, pill } from "@/lib/ui";
import { approveAction, rejectAction } from "@/app/actions/admin";
import { requireRole } from "@/lib/auth";
import { describeChange, type Proposal } from "@/lib/edits";
import { listCategories } from "@/lib/businesses";
import { eventWhen } from "@/lib/dates";
import { formatDate } from "@/lib/facts";
import { DAY_NAMES, formatRanges, WEEK_ORDER } from "@/lib/hours";
import { listQueue, recentDecisions } from "@/lib/moderation";
import { EVENT_TYPES, hoursFromProposal, RELATIONSHIPS } from "@/lib/submissionRules";
import { getTown } from "@/lib/town";
import { isWhatsAppConnected } from "@/lib/whatsapp/server";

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
  new_business: { label: "New business", approve: "Add to the directory", reject: "Reject" },
  new_event: { label: "New event", approve: "Publish event", reject: "Reject" },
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

/** What a resident sent in, laid out so the admin can check each fact before it goes live. */
function NewSubmission({ kind, p, categories, tz }: { kind: string; p: Proposal; categories: Record<string, string>; tz: string }) {
  const s = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  let rows: [string, string][];
  if (kind === "new_business") {
    const hours = hoursFromProposal(p);
    rows = [
      ["How they know it", RELATIONSHIPS[s("relationship")] ?? s("relationship")],
      ["Category", [categories[s("category")] ?? s("category"), s("subcategory")].filter(Boolean).join(" · ")],
      ["Address", [s("street"), s("neighbourhood")].filter(Boolean).join(", ")],
      ["What they do", s("description")],
      ["Phone", s("phone")],
      ["Website", s("website")],
      ["Booking link", s("booking_url")],
      [
        "Hours",
        hours
          ? WEEK_ORDER.map((d) => `${DAY_NAMES[d].slice(0, 3)} ${hours[d]?.length ? formatRanges(hours[d]) : "closed"}`).join("; ")
          : "Not given (the listing will say “Hours unknown”)",
      ],
      ["Hours note", s("hours_note")],
    ];
  } else {
    const ends = s("ends") ? eventWhen(s("ends"), tz).split(" · ")[1] : "";
    rows = [
      ["Kind", EVENT_TYPES[s("type")] ?? "Something else"],
      ["When", `${eventWhen(s("starts"), tz)}${ends ? ` to ${ends}` : ""}`],
      ["Where", s("location_text")],
      ["Cost", p.is_free === true ? "Free" : typeof p.price === "number" ? `From $${p.price}` : "Not sure"],
      ["About", s("description")],
      ["Link", s("rsvp_url")],
      ["Organised by", s("organizer_business")],
    ];
  }
  return (
    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[10rem_1fr]">
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-medium text-muted-foreground">{k}</dt>
            <dd className="mb-1 break-words sm:mb-0">{v}</dd>
          </div>
        ))}
    </dl>
  );
}

function Decide({ target, id, kind }: { target: "queue" | "post"; id: string; kind: string }) {
  const k = KINDS[kind] ?? { approve: "Approve", reject: "Reject" };
  return (
    <form action={approveAction} className="flex flex-col gap-2 rounded-[12px] bg-muted p-3">
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Note (optional, shown in the log)
        <input name="note" maxLength={300} className={`${inputCls} text-base font-normal`} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button formAction={approveAction} className={btn.dark}>
          {k.approve}
        </button>
        <button formAction={rejectAction} className={btn.danger}>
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
  const [{ items, posts, currentById, repliesById }, log, cats, town] = await Promise.all([listQueue(), recentDecisions(), listCategories(), getTown()]);
  const categories = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  // Admins may see that an author's account has WhatsApp connected, never the number.
  const whatsappAuthors = await isWhatsAppConnected([...new Set(posts.map((p) => p.post.authorUserId))]);
  const tz = town?.timezone ?? "America/Toronto";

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
          <Link href="/admin/insights" className={linkCls}>See what the town is missing, and how fresh the listings are</Link>
        </p>
        <p className="text-muted-foreground">{total} waiting, oldest first. Nothing goes live until it&apos;s decided here, except a verified owner&apos;s edits to their own business.</p>
      </div>

      {ok && <p role="status" className="rounded-card border border-success/40 bg-success/10 p-4 font-semibold">{ok}</p>}
      {error && <p role="alert" className="rounded-card border border-danger/40 bg-danger/10 p-4 font-semibold text-danger-ink">{error}</p>}

      <ul aria-label="Filter by kind" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <li className="shrink-0">
          <Link href="/admin" aria-current={!kind ? "page" : undefined} className={chip}>
            All ({total})
          </Link>
        </li>
        {Object.entries(KINDS)
          .filter(([k]) => counts[k])
          .map(([k, v]) => (
            <li key={k} className="shrink-0">
              <Link href={`/admin?kind=${k}`} aria-current={kind === k ? "page" : undefined} className={chip}>
                {v.label} ({counts[k]})
              </Link>
            </li>
          ))}
      </ul>

      {total === 0 && <p className="rounded-card border border-dashed border-border bg-white px-5 py-10 text-center text-lg font-semibold">All caught up. Nothing is waiting.</p>}

      <ul className="flex flex-col gap-4">
        {showPosts &&
          posts.map(({ post, authorName }) => (
            <li key={post.id} className={`flex flex-col gap-3 ${card}`}>
              <h2 className="text-lg font-bold">{post.title}</h2>
              <p className="max-w-prose">{post.body}</p>
              <p className="text-sm text-muted-foreground">
                <span className={`${pill.base} ${pill.tag} mr-1`}>{KINDS.post.label}</span> By {authorName} · {formatDate(post.created)}
                {post.via === "whatsapp" ? " · via WhatsApp" : ""}
                {whatsappAuthors.has(post.authorUserId) ? " · WhatsApp connected" : ""}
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
            <li key={item.id} className={`flex flex-col gap-3 ${card}`}>
              {item.businessId ? (
                <div>
                  <h2 className="text-lg font-bold">
                    <Link href={`/business/${item.businessId}`} className="-my-2.5 inline-block py-2.5 underline decoration-border underline-offset-4 hover:text-plum">{businessName ?? item.businessId}</Link>
                  </h2>
                  <p className="mt-1"><span className={`${pill.base} ${pill.tag}`}>{k?.label ?? item.kind}</span></p>
                </div>
              ) : proposal && (item.kind === "new_business" || item.kind === "new_event") ? (
                <div>
                  <h2 className="text-lg font-bold">{String(proposal.name ?? proposal.title ?? "")}</h2>
                  <p className="mt-1"><span className={`${pill.base} ${pill.tag}`}>{k?.label ?? item.kind}</span></p>
                </div>
              ) : (
                <h2 className="text-lg font-bold">{k?.label ?? item.kind}</h2>
              )}
              {proposal && (item.kind === "new_business" || item.kind === "new_event") && (
                <NewSubmission kind={item.kind} p={proposal} categories={categories} tz={tz} />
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
                <div className="rounded-[12px] bg-secondary p-3 text-sm">
                  <p className="font-medium">
                    {item.kind === "reported_post" ? "Post" : "Reply"} as reported
                    {item.postId && (
                      <>
                        {" "}(<Link href={`/board/${item.postId}`} className={linkCls}>open thread</Link>)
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
