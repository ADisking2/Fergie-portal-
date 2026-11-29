import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { ReportMissing } from "@/components/ReportMissing";
import { deviceFrom, isRealVisit, listCategories, logActivity, searchBusinesses, type BusinessListItem } from "@/lib/businesses";
import { answerSentence, DAY_NAMES, hoursOnDay } from "@/lib/hours";
import type { ParsedQuery } from "@/lib/search";
import { getTown } from "@/lib/town";

type Props = { searchParams: Promise<{ q?: string; category?: string; open?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `“${q}”` : "Directory", robots: q ? { index: false } : undefined };
}

const chip =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-white px-4 hover:border-lavender aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground";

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
    <Link href="/what-we-collect#ranking" className="underline underline-offset-4 hover:text-foreground">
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
        <h1 className=" text-2xl font-bold leading-tight text-balance sm:text-3xl">{heading}</h1>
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
        <div className="flex flex-wrap items-start gap-2">
          {openChip}
          <details className="group">
            <summary className={`${chip} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              Category: {cat?.name ?? "All"}
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 text-muted-foreground transition-transform group-open:rotate-180">
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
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
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          <li className="shrink-0">{openChip}</li>
          {categoryChips}
        </ul>
      )}

      {shown.length === 0 ? (
        <>
          <section aria-label="Nothing found" className="flex flex-col gap-4 rounded-card border-2 border-border bg-white p-5">
            {searching ? (
              <>
                <p className="text-lg">If it should be in {townName}&apos;s directory, let the town know.</p>
                <ReportMissing query={asked} townName={townName} />
              </>
            ) : (
              <p className="text-lg">
                {openNow ? `Nothing${where} is open right now.` : "No businesses match these filters."}
              </p>
            )}
            {openNow && (
              <Link href={href({ q, category: cat?.id })} className="inline-flex min-h-11 items-center self-start font-medium text-plum underline underline-offset-4">
                Show everything, open or not
              </Link>
            )}
          </section>
          {closest.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Not an exact match, but the closest we have</h2>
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
            <Link href={href({ q, category: cat?.id })} className="inline-flex min-h-11 items-center self-start font-medium text-plum underline underline-offset-4">
              Show everything, open or not
            </Link>
          )}
          {list.length > 0 && (
            <section className="flex flex-col gap-3">
              {answer && <h2 className="text-lg font-semibold">{onlyClosed ? "Also matching, closed now" : "Also matching"}</h2>}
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
