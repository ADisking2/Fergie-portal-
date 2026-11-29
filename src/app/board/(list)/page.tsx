import type { Metadata } from "next";
import Link from "next/link";
import { listPosts } from "@/lib/board";
import { MessageCircle, Plus } from "lucide-react";
import { REACTION_ICONS } from "@/components/Reactions";
import { POST_KINDS, REACTIONS } from "@/lib/boardRules";
import { btn, chip, chipRow, listGroup, listRowLink, pill } from "@/lib/ui";
import { shortDate } from "@/lib/dates";
import { getTown } from "@/lib/town";

export const metadata: Metadata = {
  title: "Community board",
  description: "Lost and found, road closures, questions and offers from neighbours. Every post is checked before it appears.",
};

type Props = { searchParams: Promise<{ kind?: string; page?: string }> };


export default async function Board({ searchParams }: Props) {
  const sp = await searchParams;
  const kind = sp.kind && POST_KINDS[sp.kind] ? sp.kind : undefined;
  const [{ posts, total, page, pages }, town] = await Promise.all([listPosts({ kind, page: Number(sp.page) || 1 }), getTown()]);
  const hoods = Object.fromEntries(((town?.neighbourhoods as { id: string; name: string }[] | null) ?? []).map((n) => [n.id, n.name]));
  const href = (p: { kind?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (p.kind) q.set("kind", p.kind);
    if (p.page && p.page > 1) q.set("page", String(p.page));
    const s = q.toString();
    return s ? `/board?${s}` : "/board";
  };

  return (
    <div className="flex flex-col gap-5">
      {/* On phones the title and a short Post button share one line. */}
      <div className="flex items-start justify-between gap-2 sm:items-end sm:gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Community board</h1>
          <p className="text-sm text-muted-foreground sm:text-base">Newest first. Every post is checked by a person before it appears.</p>
        </div>
        <Link href="/board/new" className={`${btn.dark} shrink-0 max-sm:gap-1.5 max-sm:px-3.5 sm:min-h-12`}>
          <Plus aria-hidden="true" className="size-4" />
          Post<span className="max-sm:sr-only"> to the board</span>
        </Link>
      </div>

      <ul aria-label="Filter posts" className={chipRow}>
        <li className="shrink-0"><Link href="/board" aria-current={!kind ? "page" : undefined} className={chip}>All</Link></li>
        {Object.entries(POST_KINDS).map(([k, v]) => (
          <li key={k} className="shrink-0">
            <Link href={href({ kind: k })} aria-current={kind === k ? "page" : undefined} className={chip}>{v.label}</Link>
          </li>
        ))}
      </ul>

      {posts.length === 0 ? (
        <p className="rounded-card border border-border bg-white p-4">No posts here yet.</p>
      ) : (
        <ul className={listGroup}>
          {posts.map((p) => {
            const reacts = Object.entries(p.reactions).filter(([, n]) => n > 0);
            return (
              <li key={p.id}>
                {/* Phones: title, one line of the post, who and when, then the tag and counts. */}
                <article className={`relative flex flex-col gap-2 sm:gap-3 ${listRowLink}`}>
                  <div className="flex flex-col gap-0.5 sm:gap-1.5">
                    <h2 className="line-clamp-2 text-lg font-bold leading-tight">
                      <Link href={`/board/${p.id}`} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
                    </h2>
                    <p className="line-clamp-1 text-muted-foreground sm:line-clamp-2">{p.body}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
                    {reacts.map(([k, n]) => {
                      const Icon = REACTION_ICONS[k];
                      return (
                        <span key={k} className={`${pill.base} bg-vote/10 text-vote-ink`}>
                          {Icon && <Icon aria-hidden="true" className="size-3.5" />}
                          <span className="max-sm:sr-only">{REACTIONS[k] ?? k}</span> <span className="tabular-nums">{n}</span>
                        </span>
                      );
                    })}
                    {reacts.length > 0 && <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border max-sm:hidden" />}
                    <span className={`${pill.base} ${pill.tag} max-sm:-order-1`}>{POST_KINDS[p.kind]?.label ?? p.kind}</span>
                    <span className="text-muted-foreground max-sm:order-first max-sm:basis-full max-sm:truncate">
                      {p.neighbourhood && hoods[p.neighbourhood] ? `${hoods[p.neighbourhood]} · ` : ""}
                      {p.postingAsName ? `${p.postingAsName} (posted by ${p.author})` : p.author} · {shortDate(p.created)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <MessageCircle aria-hidden="true" className="size-4" />
                      <span className="tabular-nums">{p.replies}</span>
                      <span className="max-sm:sr-only">{p.replies === 1 ? "reply" : "replies"}</span>
                    </span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          {page > 1 ? <Link href={href({ kind, page: page - 1 })} className={btn.secondary}>Newer posts</Link> : <span />}
          <span className="text-sm text-muted-foreground">Page {page} of {pages} · {total} posts</span>
          {page < pages ? <Link href={href({ kind, page: page + 1 })} className={btn.secondary}>Older posts</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
