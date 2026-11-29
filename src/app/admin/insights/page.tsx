import type { Metadata } from "next";
import Link from "next/link";
import { RankedBars, StatTile, WeeklyColumns } from "@/components/charts";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/facts";
import { MIN_VISITS, demandReport, freshnessReport, referralsBySector } from "@/lib/insights";
import { getTown } from "@/lib/town";

export const metadata: Metadata = { title: "What the town is missing", robots: { index: false } };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const n = (x: number) => x.toLocaleString("en-CA");
// "ev charger" -> "EV charger": short words read as abbreviations.
const cap = (s: string) =>
  s.split(" ").map((w, i) => (w.length <= 2 ? w.toUpperCase() : i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(" ");

function trend(last: number, prev: number) {
  if (!prev && !last) return "No searches in the last 60 days";
  if (!prev) return `${last} in the last 30 days, none the 30 before`;
  const d = Math.round(((last - prev) / prev) * 100);
  return `${last} in the last 30 days vs ${prev} the 30 before (${d > 0 ? "+" : ""}${d}%)`;
}

export default async function Insights() {
  // Admin (the town / BIA) only, checked on the server.
  await requireRole("admin", "/admin/insights");
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const name = town?.name ?? "town";
  const [demand, fresh, sectors] = await Promise.all([demandReport(tz), freshnessReport(), referralsBySector(tz)]);
  const top = demand.gaps[0];
  const stillMissing = demand.gaps.filter((g) => g.nowListed.length === 0);
  const badge = (g: (typeof demand.gaps)[number]) =>
    g.nowListed.length ? { text: "Now listed", cls: "bg-success/10 text-success-ink" } : g.mentionedIn.length ? { text: "Mentioned in a listing", cls: "bg-secondary text-secondary-foreground" } : { text: "No local business", cls: "bg-danger/10 text-danger-ink" };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <Link href="/admin" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Review queue</Link>
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">What {name} is missing</h1>
        <p className="text-muted-foreground">
          Searches that found nothing, from {formatDate(demand.window.from)} to {formatDate(demand.window.to)}. Group counts only: a need appears here
          once it came up in at least {MIN_VISITS} separate visits.
        </p>
      </div>

      {top ? (
        <section aria-labelledby="hero" className="flex flex-col gap-2 rounded-card border border-lavender bg-white p-5 shadow-[0_20px_60px_-12px_rgba(30,20,60,0.14)]">
          <h2 id="hero" className="text-xl font-bold">The biggest gap in {name}</h2>
          <p className="text-6xl font-bold tabular-nums tracking-[-0.03em] text-foreground">{n(top.searches + top.reports)}</p>
          <p className="text-lg">
            times people looked for <strong>{top.label}</strong> in {name} and found nothing, across {n(top.visits)} separate visits.{" "}
            {pct(top.localShare)} of them were from people in town.
          </p>
          <p className="text-muted-foreground">
            {top.nowListed.length
              ? `Since then, a match is listed: ${top.nowListed.map((b) => b.name).join(", ")}.`
              : top.mentionedIn.length
                ? `No business is listed for it; ${top.mentionedIn.map((b) => b.name).join(", ")} mentions it in its description.`
                : "No local business offers this today."}
          </p>
        </section>
      ) : (
        <p className="rounded-card border border-border bg-white p-4">No need has come up in {MIN_VISITS}+ visits yet.</p>
      )}

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Searches" value={n(demand.totals.searches)} note="last 13 weeks" />
        <StatTile label="Found nothing" value={n(demand.totals.missed)} note={`${pct(demand.totals.missedShare)} of searches`} />
        <StatTile label="Gaps no business fills" value={n(stillMissing.length)} note={`of ${demand.gaps.length} shown`} />
        <StatTile label="Searches from AI assistants" value={n(demand.totals.viaAssistant)} note="arrived via an assistant" />
      </section>

      <section aria-labelledby="gaps" className="flex flex-col gap-4">
        <div>
          <h2 id="gaps" className="text-xl font-bold">Top gaps</h2>
          <p className="text-sm text-muted-foreground">Searches with no result plus &ldquo;report missing&rdquo; taps, last 13 weeks.</p>
        </div>
        <RankedBars
          label="Searches that found nothing, by need"
          unit="searches"
          items={demand.gaps.map((g) => ({ label: cap(g.label), value: g.searches + g.reports, note: `${g.visits} visits` }))}
        />

        <ul className="grid gap-3 sm:grid-cols-2">
          {demand.gaps.map((g) => (
            <li key={g.need} className="flex flex-col gap-3 rounded-card border border-border bg-white p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold">{cap(g.label)}</h3>
                <span className={`rounded-pill px-2.5 py-0.5 text-sm font-semibold ${badge(g).cls}`}>{badge(g).text}</span>
              </div>
              <WeeklyColumns weeks={g.weekly} label={`${cap(g.label)}: searches that found nothing`} />
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Trend</dt>
                <dd>{trend(g.last30, g.prev30)}</dd>
                <dt className="text-muted-foreground">Who</dt>
                <dd>{pct(g.localShare)} from people in town · {n(g.visits)} separate visits</dd>
                {g.reports > 0 && (<><dt className="text-muted-foreground">Reported</dt><dd>{g.reports} &ldquo;report missing&rdquo; taps</dd></>)}
                {g.viaAssistant > 0 && (<><dt className="text-muted-foreground">AI</dt><dd>{g.viaAssistant} asked through an AI assistant</dd></>)}
                <dt className="text-muted-foreground">Typed as</dt>
                <dd>{g.examples.map((e) => `“${e}”`).join(", ")}</dd>
                {g.mentionedIn.length > 0 && (
                  <>
                    <dt className="text-muted-foreground">Mentioned</dt>
                    <dd>
                      {g.mentionedIn.map((b, i) => (
                        <span key={b.id}>{i ? "; " : ""}<Link href={`/business/${b.id}`} className="font-semibold text-plum underline decoration-plum/40 underline-offset-4">{b.name}</Link>: &ldquo;{b.excerpt}&rdquo;</span>
                      ))}{" "}
                      Check whether this meets the need.
                    </dd>
                  </>
                )}
                {g.nowListed.length > 0 && (
                  <>
                    <dt className="text-muted-foreground">Listed now</dt>
                    <dd>{g.nowListed.map((b, i) => (<span key={b.id}>{i ? ", " : ""}<Link href={`/business/${b.id}`} className="font-semibold text-plum underline decoration-plum/40 underline-offset-4">{b.name}</Link></span>))}</dd>
                  </>
                )}
              </dl>
            </li>
          ))}
        </ul>

        {demand.hidden > 0 && (
          <p className="text-sm text-muted-foreground">
            {demand.hidden} other {demand.hidden === 1 ? "need was" : "needs were"} searched in fewer than {MIN_VISITS} visits and {demand.hidden === 1 ? "is" : "are"} hidden, so no one person&apos;s search can be picked out.
          </p>
        )}

        <details className="rounded-card border border-border bg-white p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold">Show as a table</summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Need</th><th className="py-1 pr-3 font-medium">No result</th><th className="py-1 pr-3 font-medium">Reported</th>
                <th className="py-1 pr-3 font-medium">Visits</th><th className="py-1 pr-3 font-medium">Last 30</th><th className="py-1 pr-3 font-medium">Prior 30</th><th className="py-1 font-medium">From town</th>
              </tr></thead>
              <tbody>
                {demand.gaps.map((g) => (
                  <tr key={g.need} className="border-t border-border tabular-nums">
                    <td className="py-1 pr-3">{cap(g.label)}</td><td className="py-1 pr-3">{g.searches}</td><td className="py-1 pr-3">{g.reports}</td>
                    <td className="py-1 pr-3">{g.visits}</td><td className="py-1 pr-3">{g.last30}</td><td className="py-1 pr-3">{g.prev30}</td><td className="py-1">{pct(g.localShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href="/admin/insights/demand.csv" className="mt-3 inline-flex min-h-11 items-center font-medium text-plum underline underline-offset-4">Download as CSV (with weekly counts)</a>
        </details>
      </section>

      <section aria-labelledby="sent" className="flex flex-col gap-3">
        <div>
          <h2 id="sent" className="text-xl font-bold">Customers sent, by sector</h2>
          <p className="text-sm text-muted-foreground">Taps on Call, Directions, Website and Book in the last 30 days. Totals only.</p>
        </div>
        {sectors.length ? (
          <RankedBars label="Customers sent by sector, last 30 days" unit="taps" items={sectors.map((s) => ({ label: s.category, value: s.total }))} />
        ) : (
          <p className="text-muted-foreground">No taps recorded in the last 30 days.</p>
        )}
      </section>

      <section aria-labelledby="fresh" className="flex flex-col gap-3">
        <div>
          <h2 id="fresh" className="text-xl font-bold">Are the listings still right?</h2>
          <p className="text-sm text-muted-foreground">
            Of {fresh.totals.listings} open listings, {fresh.totals.unknown} have no hours and {fresh.totals.stale} have hours nobody has confirmed in 90 days.
            Visitors see a &ldquo;may be out of date&rdquo; note on those. {fresh.closed} closed {fresh.closed === 1 ? "business stays" : "businesses stay"} listed as closed.
          </p>
        </div>
        <div className="overflow-x-auto rounded-card border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead><tr className="text-muted-foreground">
              <th className="px-3 py-2 font-medium">Category</th><th className="px-3 py-2 font-medium">Listings</th><th className="px-3 py-2 font-medium">Hours unknown</th>
              <th className="px-3 py-2 font-medium">Hours 90+ days old</th><th className="px-3 py-2 font-medium">Claimed by owner</th>
            </tr></thead>
            <tbody>
              {fresh.categories.map((c) => (
                <tr key={c.name} className="border-t border-border tabular-nums">
                  <td className="px-3 py-2">{c.name}</td><td className="px-3 py-2">{c.listings}</td><td className="px-3 py-2">{c.unknown}</td>
                  <td className="px-3 py-2">{c.stale}</td><td className="px-3 py-2">{c.claimed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="how" className="flex flex-col gap-2 border-t border-border pt-5 text-sm text-muted-foreground">
        <h2 id="how" className="text-base font-bold text-foreground">How these numbers are counted</h2>
        <ul className="list-disc pl-5">
          <li>
            Every search on the website, the JSON API and the AI assistant (MCP) server is counted with its words and how many businesses it found.
            Nothing identifies who searched; personal-looking searches (numbers, emails, addresses) are never stored.
          </li>
          <li>
            A &ldquo;gap&rdquo; is a search that found nothing, or a &ldquo;report missing&rdquo; tap. Searches with the same words are grouped (&ldquo;bike repairs&rdquo; and
            &ldquo;bike repair&rdquo; are one need).
          </li>
          <li>&ldquo;Separate visits&rdquo; counts distinct browser visits where the visitor allowed it; otherwise each search counts once.</li>
          <li>
            &ldquo;No local business&rdquo; means today&apos;s search still finds nothing, so the gap is current. &ldquo;Mentioned in a listing&rdquo; means only a
            business description mentions it: worth checking by hand.
          </li>
          <li>
            Data: {n(demand.totals.seedRows)} rows from the town&apos;s activity history (data/seed/activity.csv) and {n(demand.totals.liveRows)} recorded on this site,
            in the last {demand.window.days} days.
          </li>
        </ul>
      </section>
    </div>
  );
}
