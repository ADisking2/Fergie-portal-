import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { ReportMissing } from "@/components/ReportMissing";
import { deviceFrom, isRealVisit, listCategories, logActivity, searchBusinesses } from "@/lib/businesses";
import { getTown } from "@/lib/town";

type Props = { searchParams: Promise<{ q?: string; category?: string; open?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `“${q}”` : "Directory", robots: q ? { index: false } : undefined };
}

const chip =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-stone-300 bg-white px-4 hover:border-river aria-[current=page]:border-river aria-[current=page]:bg-river aria-[current=page]:text-white";

export default async function Directory({ searchParams }: Props) {
  const { q = "", category = "", open = "" } = await searchParams;
  const [town, categories] = await Promise.all([getTown(), listCategories()]);
  const tz = town?.timezone ?? "America/Toronto";
  const townName = town?.name ?? "town";
  const cat = categories.find((c) => c.id === category);
  const openNow = open === "1";

  const { query, results, closest } = await searchBusinesses({ q, category: cat?.id, openNow, tz });
  const searching = query.terms.length > 0;

  // Count the search (anonymously). Zero results become the "missed search" list.
  const h = await headers();
  if (q.trim() && isRealVisit(h)) {
    await logActivity({ event: "search", query: q, resultsCount: results.length, device: deviceFrom(h.get("user-agent")) }, tz);
  }

  const href = (p: { q?: string; category?: string; open?: boolean }) => {
    const sp = new URLSearchParams();
    if (p.q) sp.set("q", p.q);
    if (p.category) sp.set("category", p.category);
    if (p.open) sp.set("open", "1");
    const s = sp.toString();
    return s ? `/directory?${s}` : "/directory";
  };

  const [answer, ...rest] = searching ? results : [];
  const list = searching ? rest : results;
  const heading = searching ? `Results for “${q.trim()}”` : cat ? cat.name : "All businesses";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{heading}</h1>
        <p className="text-sm text-ink-soft sm:text-base">
          {results.length} {results.length === 1 ? "business" : "businesses"}
          {cat && searching ? ` in ${cat.name}` : ""}
          {openNow ? ", open now" : ""}.{" "}
          {searching ? "Best match first; among equal matches, open now first; then A to Z." : "Sorted A to Z."}
        </p>
      </div>

      {/* One swipeable row on phones so the answer stays near the top; wraps on wider screens. */}
      <ul
        aria-label="Filters"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        <li className="shrink-0">
          <Link
            href={href({ q, category: cat?.id, open: !openNow })}
            aria-current={openNow ? "page" : undefined}
            className={`${chip} font-semibold`}
          >
            Open now
          </Link>
        </li>
        <li className="shrink-0">
          <Link href={href({ q, open: openNow })} aria-current={!cat ? "page" : undefined} className={chip}>
            All
          </Link>
        </li>
        {categories.map((c) => (
          <li key={c.id} className="shrink-0">
            <Link href={href({ q, category: c.id, open: openNow })} aria-current={cat?.id === c.id ? "page" : undefined} className={chip}>
              {c.name}
            </Link>
          </li>
        ))}
      </ul>

      {results.length === 0 ? (
        <section className="flex flex-col gap-4 rounded-xl border-2 border-stone-300 bg-white p-5">
          <div>
            <h2 className="text-xl font-semibold">
              {searching ? `No business in ${townName} matches “${q.trim()}”.` : "No businesses match these filters."}
            </h2>
            <p className="text-ink-soft">
              {openNow ? "Nothing that matches is open right now. " : ""}
              {searching ? "If it should be here, let the town know." : "Try another category, or turn off Open now."}
            </p>
          </div>
          {searching && !openNow && <ReportMissing query={q.trim()} townName={townName} />}
          {openNow && (
            <Link href={href({ q, category: cat?.id })} className="font-medium text-river underline underline-offset-4">
              Show everything, open or not
            </Link>
          )}
          {closest.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-stone-200 pt-4">
              <h3 className="font-semibold">Not an exact match, but the closest we have:</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {closest.map((b) => (
                  <BusinessCard key={b.id} b={b} day={query.day} />
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          {answer && <BusinessCard b={answer} day={query.day} featured />}
          {list.length > 0 && (
            <section className="flex flex-col gap-3">
              {answer && <h2 className="text-lg font-semibold">Also matching</h2>}
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((b) => (
                  <BusinessCard key={b.id} b={b} day={query.day} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
