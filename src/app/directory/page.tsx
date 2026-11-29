import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { ReportMissing } from "@/components/ReportMissing";
import { deviceFrom, isRealVisit, listCategories, logActivity, searchBusinesses, type BusinessListItem } from "@/lib/businesses";
import { answerSentence, DAY_NAMES, hoursOnDay } from "@/lib/hours";
import type { ParsedQuery } from "@/lib/search";
import { getTown } from "@/lib/town";
import { btn, chip } from "@/lib/ui";
import { ChevronDown, SearchX } from "lucide-react";

type Props = { searchParams: Promise<{ q?: string; category?: string; open?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `“${q}”` : "Directory", robots: q ? { index: false } : undefined };
}


/** The one-line answer for the top match: "is it open?", "open Saturday?", or a single hit. */
function answerFor(b: BusinessListItem, query: ParsedQuery, only: boolean): string | null {
  if (query.day) return `${b.name} on ${DAY_NAMES[query.day]}: ${hoursOnDay(b, query.day)}.`;
  if (query.wantsOpen || only) return answerSentence(b.name, b.open);
  return null;
}

export default async function Directory({ searchParams }: Props) {
  const { q = "", category = "", open = "" } = await searchParams;
  const [town, categories] = await Promise.all([getTown(), listCategories()]);
  const tz = town?.timezone ?? "America/Toronto";
  const townName = town?.name ?? "town";
  const cat = categories.find((c) => c.id === category);
  const openNow = open === "1";

  const { query, results, closest, closedMatches } = await searchBusinesses({ q, category: cat?.id, openNow, tz });
  const searching = query.terms.length > 0;
  const asked = q.trim();

  // Count the search (anonymously). Only a real miss joins the "missed search" list:
  // a match that happens to be closed right now isn't one.
  const h = await headers();
  if (asked && isRealVisit(h)) {
    await logActivity({ event: "search", query: q, resultsCount: results.length || closedMatches.length, device: deviceFrom(h.get("user-agent")) }, tz);
  }

  const href = (p: { q?: string; category?: string; open?: boolean }) => {
    const sp = new URLSearchParams();
    if (p.q) sp.set("q", p.q);
    if (p.category) sp.set("category", p.category);
    if (p.open) sp.set("open", "1");
    const s = sp.toString();
    return s ? `/directory?${s}` : "/directory";
  };

  // What the page leads with.
  const onlyClosed = searching && results.length === 0 && closedMatches.length > 0;
  const shown = onlyClosed ? closedMatches : results;
  const [answer, ...rest] = searching ? shown : [];
  const list = searching ? rest : shown;
  const where = cat ? ` in ${cat.name}` : "";
  const sentence = answer ? answerFor(answer, query, shown.length === 1) : null;

  let heading: string;
  if (!searching) heading = cat ? cat.name : "All businesses";
  else if (shown.length === 0) heading = `No business in ${townName} matches “${asked}”${where}`;
  else heading = sentence ?? `${shown.length} ${shown.length === 1 ? "place" : "places"} for “${asked}”${where}`;

  const ranking = (
    <Link href="/what-we-collect#ranking" className="font-semibold underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground">
      How results are ordered
    </Link>
  );

  const openChip = (
    <Link href={href({ q, category: cat?.id, open: !openNow })} aria-current={openNow ? "page" : undefined} className={`${chip} font-semibold`}>
      Open now
    </Link>
  );
  const categoryChips = (
    <>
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
    </>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] font-bold leading-[1.12] tracking-[-0.02em] sm:text-4xl">{heading}</h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          {searching && shown.length > 0 && (
            <>
              {onlyClosed
                ? `${closedMatches.length === 1 ? "It matches" : `${closedMatches.length} places match`} your search, but nothing that matches is open right now. `
                : sentence
                  ? `Best match for “${asked}”${rest.length ? `, ${rest.length} more below` : ""}. `
                  : ""}
              {ranking}
            </>
          )}
          {!searching && (
            <>
              {results.length} {results.length === 1 ? "business" : "businesses"}
              {openNow ? " open now" : ""}, A to Z.
            </>
          )}
        </p>
      </div>

      {searching ? (
        // While answering a question, keep the filters out of the way: Open now, plus one Category control.
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-muted-foreground">Show:</span>
            {openChip}
          </div>
          <details className="group">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-pill border border-border bg-white px-3.5 text-sm font-semibold transition-colors hover:border-foreground/25 [&::-webkit-details-marker]:hidden">
              <span className="text-muted-foreground">Category:</span> {cat?.name ?? "All"}
              <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <ul aria-label="Categories" className="mt-2 flex flex-wrap gap-2">
              {categoryChips}
            </ul>
          </details>
        </div>
      ) : (
        // Browsing: the categories are the navigation, so show them all. One swipeable row on phones.
        <ul
          aria-label="Filters"
          className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          <li className="shrink-0">{openChip}</li>
          <li aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-border" />
          {categoryChips}
        </ul>
      )}

      {shown.length === 0 ? (
        <>
          <section aria-label="Nothing found" className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-white px-5 py-10 text-center">
            <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <SearchX className="size-6" />
            </span>
            {searching ? (
              <>
                <p className="max-w-sm text-lg font-semibold">If it should be in {townName}&apos;s directory, let the town know.</p>
                <ReportMissing query={asked} townName={townName} />
              </>
            ) : (
              <p className="max-w-sm text-lg font-semibold">
                {openNow ? `Nothing${where} is open right now.` : "No businesses match these filters."}
              </p>
            )}
            {openNow && (
              <Link href={href({ q, category: cat?.id })} className={btn.secondary}>
                Show everything, open or not
              </Link>
            )}
          </section>
          {closest.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-bold">Not an exact match, but the closest we have</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {closest.map((b) => (
                  <BusinessCard key={b.id} b={b} day={query.day} />
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          {answer && <BusinessCard b={answer} day={query.day} featured level={2} />}
          {onlyClosed && (
            <Link href={href({ q, category: cat?.id })} className={`${btn.secondary} self-start`}>
              Show everything, open or not
            </Link>
          )}
          {list.length > 0 && (
            <section className="flex flex-col gap-3">
              {answer && <h2 className="pt-2 text-xl font-bold">{onlyClosed ? "Also matching, closed now" : "Also matching"}</h2>}
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((b) => (
                  <BusinessCard key={b.id} b={b} day={query.day} level={answer ? 3 : 2} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
