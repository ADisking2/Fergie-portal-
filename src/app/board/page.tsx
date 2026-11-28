import type { Metadata } from "next";
import Link from "next/link";
import { listPosts } from "@/lib/board";
import { POST_KINDS, REACTIONS } from "@/lib/boardRules";
import { shortDate } from "@/lib/dates";
import { getTown } from "@/lib/town";

export const metadata: Metadata = {
  title: "Community board",
  description: "Lost and found, road closures, questions and offers from neighbours. Every post is checked before it appears.",
};

type Props = { searchParams: Promise<{ kind?: string; page?: string }> };

const chip =
  "inline-flex min-h-11 items-center rounded-full border border-stone-300 bg-white px-4 hover:border-river aria-[current=page]:border-river aria-[current=page]:bg-river aria-[current=page]:text-white";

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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Community board</h1>
          <p className="text-ink-soft">Newest first. Every post is checked by a person before it appears.</p>
        </div>
        <Link href="/board/new" className="inline-flex min-h-12 items-center rounded-lg bg-river px-5 font-semibold text-white hover:bg-river-dark">
          Post to the board
        </Link>
      </div>

      <ul aria-label="Filter posts" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <li className="shrink-0"><Link href="/board" aria-current={!kind ? "page" : undefined} className={chip}>All</Link></li>
        {Object.entries(POST_KINDS).map(([k, v]) => (
          <li key={k} className="shrink-0">
            <Link href={href({ kind: k })} aria-current={kind === k ? "page" : undefined} className={chip}>{v.label}</Link>
          </li>
        ))}
      </ul>

      {posts.length === 0 ? (
        <p className="rounded-xl border border-stone-200 bg-white p-4">No posts here yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((p) => {
            const reacts = Object.entries(p.reactions).filter(([, n]) => n > 0);
            return (
              <li key={p.id}>
                <article className="relative flex flex-col gap-1.5 rounded-xl border border-stone-200 bg-white p-4 hover:border-river">
                  <p className="text-sm font-semibold uppercase tracking-wide text-river">
                    {POST_KINDS[p.kind]?.label ?? p.kind}
                    {p.neighbourhood && hoods[p.neighbourhood] ? <span className="font-normal normal-case tracking-normal text-ink-soft"> · {hoods[p.neighbourhood]}</span> : null}
                  </p>
                  <h2 className="text-lg font-semibold leading-snug">
                    <Link href={`/board/${p.id}`} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
                  </h2>
                  <p className="line-clamp-2 text-ink-soft">{p.body}</p>
                  <p className="text-sm text-ink-soft">
                    {p.postingAsName ? `${p.postingAsName} (posted by ${p.author})` : p.author} · {shortDate(p.created)} ·{" "}
                    {p.replies} {p.replies === 1 ? "reply" : "replies"}
                    {reacts.length > 0 && ` · ${reacts.map(([k, n]) => `${REACTIONS[k] ?? k} ${n}`).join(", ")}`}
                  </p>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          {page > 1 ? <Link href={href({ kind, page: page - 1 })} className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">Newer posts</Link> : <span />}
          <span className="text-sm text-ink-soft">Page {page} of {pages} · {total} posts</span>
          {page < pages ? <Link href={href({ kind, page: page + 1 })} className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">Older posts</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
