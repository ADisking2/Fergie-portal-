import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removePostAction, replyAction } from "@/app/actions/board";
import { ActionForm } from "@/components/ActionForm";
import { Reactions } from "@/components/Reactions";
import { ReportForm } from "@/components/ReportForm";
import { ShareButtons } from "@/components/ShareButtons";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { getPost, getPublicPost, getThread, linkNames, type ThreadReply } from "@/lib/board";
import { POST_KINDS, allowedReactions, mentionsMoney } from "@/lib/boardRules";
import { dateTime } from "@/lib/dates";
import { getTown } from "@/lib/town";
import { ChevronLeft } from "lucide-react";
import { btn, card, inputCls, linkCls, pill } from "@/lib/ui";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string; error?: string }> };

// Share previews only ever describe an approved post; anything else gets a
// generic title, so a pending or rejected post can't leak through a link.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [post, town] = await Promise.all([getPublicPost(id), getTown()]);
  const townName = town?.name ?? "Fergie";
  if (!post) return { title: "Community board", robots: { index: false } };
  const kind = POST_KINDS[post.kind]?.label ?? "Post";
  const description = post.body.length > 160 ? `${post.body.slice(0, 157)}…` : post.body;
  return {
    title: post.title,
    description,
    alternates: { canonical: `/board/${post.id}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: `${kind} on the ${townName} community board. ${description}`,
      url: `/board/${post.id}`,
      siteName: `${townName} Front Door`,
      locale: "en_CA",
    },
    twitter: { card: "summary_large_image", title: post.title, description },
  };
}

function ReplyText({ r }: { r: ThreadReply }) {
  if (r.status === "visible") return <p className="whitespace-pre-line">{r.text}</p>;
  const msg =
    r.status === "removed"
      ? `Removed by a moderator${r.removalReason ? `: ${r.removalReason.replace(/_/g, " ")}` : ""}.`
      : r.status === "hidden_pending_review"
        ? "Hidden while a moderator reviews it."
        : "Deleted by its author.";
  return <p className="italic text-muted-foreground">{msg}</p>;
}

export default async function PostPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { posted, error } = await searchParams;
  const user = await getCurrentUser();
  const found = await getPost(id, user);
  if (!found) notFound();
  const { post, author, postingAsName, isPublic } = found;
  const [thread, town] = await Promise.all([getThread(post.id, user), getTown()]);
  const links = (post.links as { kind: string; id: string }[]) ?? [];
  const names = await linkNames([...links, ...thread.replies.flatMap((r) => (r.links as { kind: string; id: string }[]) ?? [])]);
  const hood = ((town?.neighbourhoods as { id: string; name: string }[] | null) ?? []).find((n) => n.id === post.neighbourhood)?.name;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const base = process.env.SITE_URL || `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  const url = `${base}/board/${post.id}`;

  const isAdmin = hasRole(user, "admin");
  const top = thread.replies.filter((r) => r.depth === 1 || !r.parentReplyId);
  const childrenOf = (rid: string) => thread.replies.filter((r) => r.parentReplyId === rid);
  const money = mentionsMoney(`${post.title} ${post.body}`);

  const linkChip = (l: { kind: string; id: string }) => {
    const label = names[`${l.kind}:${l.id}`] ?? l.id;
    return l.kind === "business" ? (
      <Link key={`${l.kind}:${l.id}`} href={`/business/${l.id}`} className="inline-flex min-h-11 items-center rounded-pill bg-secondary px-3.5 text-sm font-semibold text-plum underline-offset-4 hover:underline">{label}</Link>
    ) : (
      <span key={`${l.kind}:${l.id}`} className="inline-flex min-h-11 items-center rounded-pill bg-secondary px-3.5 text-sm font-semibold">{label}</span>
    );
  };

  const replyBlock = (r: ThreadReply) => (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{r.author}</span> · {dateTime(r.created)}
      </p>
      <ReplyText r={r} />
      {r.status === "visible" && ((r.links as { kind: string; id: string }[]) ?? []).length > 0 && (
        <div className="flex flex-wrap gap-2">{(r.links as { kind: string; id: string }[]).map(linkChip)}</div>
      )}
      {r.status === "visible" && isPublic && (
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
          <Reactions
            postId={post.id} targetKind="reply" targetId={r.id} allowed={allowedReactions("reply", post.kind)}
            counts={r.reactions} mine={r.mine} canReact={!!user && user.id !== r.authorUserId} signedIn={!!user}
          />
          {user && user.id !== r.authorUserId && <ReportForm postId={post.id} targetKind="reply" targetId={r.id} />}
        </div>
      )}
    </div>
  );

  return (
    <article className="flex max-w-2xl flex-col gap-5">
      <Link href="/board" className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-muted-foreground hover:text-foreground"><ChevronLeft aria-hidden="true" className="size-4" />Back to the board</Link>

      {posted && post.status === "pending" && (
        <p role="status" className="rounded-card border border-success/40 bg-success/10 p-4 font-semibold">
          Thanks. Your post is waiting for review. It&apos;ll appear on the board once a person has checked it.
        </p>
      )}
      {!posted && post.status === "pending" && (
        <p className="rounded-card border border-border bg-white p-4 font-medium">Waiting for review. Only you{isAdmin ? " and admins" : ""} can see this post.</p>
      )}
      {post.status === "rejected" && (
        <p className="rounded-card border border-danger/40 bg-danger/10 p-4 font-medium text-danger-ink">
          Not on the board{post.rejectionReason ? `: ${post.rejectionReason}` : "."} Only you{isAdmin ? " and admins" : ""} can see it.
        </p>
      )}
      {error && <p role="alert" className="rounded-card border border-danger/40 bg-danger/10 p-4 text-danger-ink">{error}</p>}

      <header className="flex flex-col gap-2">
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">{post.title}</h1>
        <p className="text-sm text-muted-foreground">
          <span className={`${pill.base} ${pill.tag} mr-2`}>{POST_KINDS[post.kind]?.label ?? post.kind}</span>
          {hood ? `${hood} · ` : ""}{postingAsName ? <>{postingAsName}, posted by {author}</> : author} · {dateTime(post.created)}
          {post.via === "whatsapp" ? " · via WhatsApp" : ""}
        </p>
      </header>

      {money && (
        <p className="rounded-card border border-danger/40 bg-danger/10 p-4 text-danger-ink">
          <span className="font-semibold">Be careful:</span> this post mentions money. Never send payment or share bank details with someone you haven&apos;t met.
        </p>
      )}

      <p className="whitespace-pre-line text-lg">{post.body}</p>
      {links.length > 0 && <div className="flex flex-wrap gap-2">{links.map(linkChip)}</div>}

      {isPublic && (
        <div className={`flex flex-col gap-3 ${card}`}>
          <Reactions
            postId={post.id} targetKind="post" targetId={post.id} allowed={allowedReactions("post", post.kind)}
            counts={thread.postReactions} mine={thread.postMine} canReact={!!user && user.id !== post.authorUserId} signedIn={!!user}
          />
          <ShareButtons url={url} title={post.title} text={post.body} />
          {user && user.id !== post.authorUserId && <ReportForm postId={post.id} targetKind="post" targetId={post.id} />}
        </div>
      )}

      {isPublic && (
        <section aria-labelledby="replies" className="flex flex-col gap-4">
          <h2 id="replies" className="text-xl font-bold">
            {thread.replies.length} {thread.replies.length === 1 ? "reply" : "replies"}
          </h2>
          <ol className="flex flex-col gap-4">
            {top.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-card border border-border bg-white p-4">
                {replyBlock(r)}
                {childrenOf(r.id).length > 0 && (
                  <ol className="flex flex-col gap-3 border-l-2 border-border pl-4">
                    {childrenOf(r.id).map((c) => (
                      <li key={c.id}>{replyBlock(c)}</li>
                    ))}
                  </ol>
                )}
                {user && r.status === "visible" && (
                  <details>
                    <summary className={`${linkCls} inline-flex min-h-11 cursor-pointer items-center text-sm`}>Reply to {r.author}</summary>
                    <div className="mt-2">
                      <ActionForm action={replyAction} submitLabel="Post reply" pendingLabel="Posting…" keepOpen tone="quiet">
                        <input type="hidden" name="postId" value={post.id} />
                        <input type="hidden" name="parentReplyId" value={r.id} />
                        <label className="sr-only" htmlFor={`reply-${r.id}`}>Your reply to {r.author}</label>
                        <textarea id={`reply-${r.id}`} name="text" required maxLength={600} rows={2} className={`${inputCls} py-2`} />
                      </ActionForm>
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ol>

          {user ? (
            <div className="flex flex-col gap-2 rounded-card border border-border bg-white p-4">
              <h3 className="font-bold">Add a reply</h3>
              <p className="text-sm text-muted-foreground">Be kind, and leave out phone numbers and addresses. Anyone can report a reply.</p>
              <ActionForm action={replyAction} submitLabel="Post reply" pendingLabel="Posting…" keepOpen>
                <input type="hidden" name="postId" value={post.id} />
                <label className="sr-only" htmlFor="reply-new">Your reply</label>
                <textarea id="reply-new" name="text" required maxLength={600} rows={3} className={`${inputCls} py-2`} />
              </ActionForm>
            </div>
          ) : (
            <p className="rounded-card border border-border bg-white p-4">
              <Link href={`/login?next=/board/${post.id}`} className={linkCls}>Sign in</Link> to reply or react.
            </p>
          )}
        </section>
      )}

      {isAdmin && post.status === "approved" && (
        <form action={removePostAction} className="flex flex-col gap-2 rounded-card border border-danger/30 bg-danger/5 p-4">
          <input type="hidden" name="postId" value={post.id} />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Admin: reason for removing (logged)
            <input name="reason" maxLength={300} className={inputCls} />
          </label>
          <button className={`${btn.danger} self-start`}>Remove from the board</button>
        </form>
      )}
    </article>
  );
}
