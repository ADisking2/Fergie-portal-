import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { CategoryPicker } from "@/components/CategoryPicker";
import { OpenTabs } from "@/components/OpenTabs";
import { ReportMissing } from "@/components/ReportMissing";
import { deviceFrom, isRealVisit, listCategories, logActivity, searchBusinesses, type BusinessListItem, type OpenFilter } from "@/lib/businesses";
import { answerSentence, DAY_NAMES, hoursOnDay } from "@/lib/hours";
import type { ParsedQuery } from "@/lib/search";
import { getTown } from "@/lib/town";
import { btn, chip, linkCls, listGroup } from "@/lib/ui";
import { ChevronDown, Plus, SearchX } from "lucide-react";

type Props = { searchParams: Promise<{ q?: string; category?: string; open?: string; closed?: string }> };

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
  const { q = "", category = "", open = "", closed = "" } = await searchParams;
  const [town, categories] = await Promise.all([getTown(), listCategories()]);
  const tz = town?.timezone ?? "America/Toronto";
  const townName = town?.name ?? "town";
  const cat = categories.find((c) => c.id === category);
  const show: OpenFilter = open === "1" ? "open" : closed === "1" ? "closed" : "";

  const { query, results, closest, closedMatches, counts } = await searchBusinesses({ q, category: cat?.id, show, tz });
  const searching = query.terms.length > 0;
  const asked = q.trim();

  // Count the search (anonymously). Only a real miss joins the "missed search" list:
  // a match that happens to be closed right now isn't one.
  const h = await headers();
  if (asked && isRealVisit(h)) {
    await logActivity({ event: "search", query: q, resultsCount: counts.all, device: deviceFrom(h.get("user-agent")) }, tz);
  }

  const href = (p: { q?: string; category?: string; show?: OpenFilter }) => {
    const sp = new URLSearchParams();
    if (p.q) sp.set("q", p.q);
    if (p.category) sp.set("category", p.category);
    if (p.show === "open") sp.set("open", "1");
    if (p.show === "closed") sp.set("closed", "1");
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
  // Matches exist, but the Closed tab hides them all: that's not a missing business.
  const filteredOut = shown.length === 0 && counts.all > 0;
  const unknown = counts.all - counts.open - counts.closed;

  let heading: string;
  if (!searching) heading = cat ? cat.name : "All businesses";
  else if (filteredOut) heading = `Nothing that matches “${asked}”${where} is closed right now`;
  else if (shown.length === 0) heading = `No business in ${townName} matches “${asked}”${where}`;
  else heading = sentence ?? `${shown.length} ${shown.length === 1 ? "place" : "places"} for “${asked}”${where}`;

  const ranking = (
    <Link href="/what-we-collect#ranking" className="font-semibold underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground">
      How results are ordered
    </Link>
  );

  const categoryChips = (
    <>
      <li className="shrink-0">
        <Link href={href({ q, show })} aria-current={!cat ? "page" : undefined} className={chip}>
          All
        </Link>
      </li>
      {categories.map((c) => (
        <li key={c.id} className="shrink-0">
          <Link href={href({ q, category: c.id, show })} aria-current={cat?.id === c.id ? "page" : undefined} className={chip}>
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
        <div className="flex items-center justify-between gap-3">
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
                {show === "open" ? " open now" : show === "closed" ? " closed now" : ""}, A to Z.
              </>
            )}
          </p>
          {!searching && (
            <Link href="/directory/new" className={`${btn.dark} shrink-0 max-sm:gap-1.5 max-sm:px-3.5 sm:min-h-12`}>
              <Plus aria-hidden="true" className="size-4" />
              Add business
            </Link>
          )}
        </div>
      </div>

      {/* Open now / Closed / All first, then the category: a picker on phones, chips from 640px up.
          A search that matches nothing has nothing to filter, unless a category is narrowing it. */}
      {(counts.all > 0 || !searching || cat) && (
        <div className="flex flex-col gap-2.5">
          {counts.all > 0 && <OpenTabs current={show} counts={counts} href={(s) => href({ q, category: cat?.id, show: s })} />}
          {show && unknown > 0 && (
            <p className="text-sm text-muted-foreground">
              Hours unknown for {unknown} {unknown === 1 ? "business, so it's" : "businesses, so they're"} only under All.
            </p>
          )}
          <CategoryPicker categories={categories} current={cat?.id ?? ""} q={q} show={show} />
          {searching ? (
            // While answering a question, keep the categories folded away.
            <details className="group max-sm:hidden">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-pill border border-border bg-white px-3.5 text-sm font-semibold transition-colors hover:border-foreground/25 [&::-webkit-details-marker]:hidden">
                <span className="text-muted-foreground">Category:</span> {cat?.name ?? "All"}
                <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <ul aria-label="Categories" className="mt-2 flex flex-wrap gap-2">
                {categoryChips}
              </ul>
            </details>
          ) : (
            // Browsing: the categories are the navigation, so show them all.
            <ul aria-label="Categories" className="flex flex-wrap items-center gap-2 max-sm:hidden">
              {categoryChips}
            </ul>
          )}
        </div>
      )}

      {shown.length === 0 ? (
        <>
          <section aria-label="Nothing found" className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-white px-5 py-10 text-center">
            <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <SearchX className="size-6" />
            </span>
            {searching && !filteredOut ? (
              <>
                <p className="max-w-sm text-lg font-semibold">If it should be in {townName}&apos;s directory, let the town know.</p>
                <ReportMissing query={asked} townName={townName} />
                <Link href="/directory/new" className={`${linkCls} inline-flex min-h-11 items-center`}>
                  Know one that&apos;s missing? Add a business
                </Link>
              </>
            ) : (
              <p className="max-w-sm text-lg font-semibold">
                {searching
                  ? "Everything that matches is open right now, or its hours are unknown."
                  : show === "open"
                    ? `Nothing${where} is open right now.`
                    : show === "closed"
                      ? `Nothing${where} is closed right now.`
                      : "No businesses match these filters."}
              </p>
            )}
            {show && (
              <Link href={href({ q, category: cat?.id })} className={btn.secondary}>
                Show everything, open or not
              </Link>
            )}
          </section>
          {closest.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-bold">Not an exact match, but the closest we have</h2>
              <div className={`${listGroup} sm:grid sm:grid-cols-2`}>
                {closest.map((b) => (
                  <BusinessCard key={b.id} b={b} day={query.day} inList />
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
              <div className={`${listGroup} sm:grid sm:grid-cols-2`}>
                {list.map((b) => (
                  <BusinessCard key={b.id} b={b} day={query.day} level={answer ? 3 : 2} inList />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
