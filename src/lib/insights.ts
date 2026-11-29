// The demand map: what people look for in town and can't find, plus how
// fresh the listings are and where customers are being sent. Group counts
// only. A need is shown only once it came up in 5+ separate visits, so no
// single person's search can be picked out.
import "server-only";
import { and, eq, gte, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { searchBusinesses } from "./businesses";
import { isStale, sourceFor } from "./facts";
import { addDays, localNow, localTimestamp } from "./hours";
import { needKey, normalize, parseQuery, stem } from "./search";

export const MIN_VISITS = 5;
const WEEKS = 13;
export const WINDOW_DAYS = WEEKS * 7; // 13 full weeks, so the weekly columns cover the window exactly

const A = schema.activity;

export type Gap = {
  need: string;
  searches: number; // zero-result searches
  reports: number; // "report missing" taps
  visits: number; // separate visits behind them
  last30: number;
  prev30: number;
  localShare: number; // 0..1 from people in town
  viaAssistant: number;
  weekly: { weekStart: string; n: number }[];
  examples: string[]; // the exact words people typed (most common first)
  label: string; // the words people most often typed
  nowListed: { id: string; name: string }[]; // a business whose name, kind or tags match today
  mentionedIn: { id: string; name: string; excerpt: string }[]; // only its description mentions it
};

export async function demandReport(timeZone: string, now = new Date()) {
  const today = localNow(now, timeZone).date;
  const from = addDays(today, -WINDOW_DAYS + 1);
  const since = `${from}T00:00:00`;
  const d30 = `${addDays(today, -29)}T00:00:00`;
  const d60 = `${addDays(today, -59)}T00:00:00`;

  const [totals] = await db
    .select({
      searches: sql<number>`count(*) filter (where ${A.event} = 'search')::int`,
      missed: sql<number>`count(*) filter (where ${A.event} = 'search' and ${A.resultsCount} = 0)::int`,
      viaAssistant: sql<number>`count(*) filter (where ${A.event} = 'search' and ${A.referrer} = 'ai_assistant')::int`,
      seedRows: sql<number>`count(*) filter (where ${A.origin} = 'seed')::int`,
      liveRows: sql<number>`count(*) filter (where ${A.origin} = 'live')::int`,
      first: sql<string>`min(${A.timestamp})::text`,
      last: sql<string>`max(${A.timestamp})::text`,
    })
    .from(A)
    .where(gte(A.timestamp, since));

  const rows = await db
    .select({
      id: A.id, ts: A.timestamp, event: A.event, query: A.query, visitor: A.visitorId, session: A.sessionId,
      region: A.visitorRegion, referrer: A.referrer,
    })
    .from(A)
    .where(and(gte(A.timestamp, since), or(and(eq(A.event, "search"), eq(A.resultsCount, 0)), eq(A.event, "report_missing"))));

  // Week buckets ending today, oldest first.
  const weekStarts = Array.from({ length: WEEKS }, (_, i) => addDays(today, -7 * (WEEKS - i) + 1));

  type Row = (typeof rows)[number];
  const groups = new Map<string, { rows: Row[]; words: Map<string, number> }>();
  for (const r of rows) {
    if (!r.query) continue;
    const key = needKey(r.query);
    const g = groups.get(key) ?? { rows: [] as Row[], words: new Map<string, number>() };
    g.rows.push(r);
    const w = r.query.trim().toLowerCase();
    g.words.set(w, (g.words.get(w) ?? 0) + 1);
    groups.set(key, g);
  }

  const all: Gap[] = [];
  for (const [need, g] of groups) {
    const searches = g.rows.filter((r) => r.event === "search").length;
    const visits = new Set(g.rows.map((r) => r.visitor ?? r.session ?? `row-${r.id}`)).size;
    const withRegion = g.rows.filter((r) => r.region && r.region !== "unknown");
    all.push({
      need,
      searches,
      reports: g.rows.length - searches,
      visits,
      last30: g.rows.filter((r) => r.ts >= d30).length,
      prev30: g.rows.filter((r) => r.ts >= d60 && r.ts < d30).length,
      localShare: withRegion.length ? withRegion.filter((r) => r.region === "fergie").length / withRegion.length : 0,
      viaAssistant: g.rows.filter((r) => r.referrer === "ai_assistant").length,
      weekly: weekStarts.map((ws, i) => {
        const end = i + 1 < weekStarts.length ? `${weekStarts[i + 1]}T00:00:00` : `${addDays(today, 1)}T00:00:00`;
        return { weekStart: ws, n: g.rows.filter((r) => r.ts >= `${ws}T00:00:00` && r.ts < end).length };
      }),
      examples: [...g.words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w),
      label: [...g.words.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? need,
      nowListed: [],
      mentionedIn: [],
    });
  }

  const shown = all.filter((g) => g.visits >= MIN_VISITS).sort((a, b) => b.searches + b.reports - (a.searches + a.reports) || a.need.localeCompare(b.need));
  const hidden = all.length - shown.length;

  // Is it still missing? Run today's search for each need, and tell a real
  // listing (name, kind or tags match) from a passing mention in a description.
  for (const g of shown) {
    const { results } = await searchBusinesses({ q: g.label, tz: timeZone, now });
    const terms = parseQuery(g.label).terms.map(stem);
    for (const b of results.slice(0, 5)) {
      const kindWords = new Set(normalize(`${b.name} ${b.subcategory ?? ""} ${(b.tags ?? []).join(" ")}`).split(" ").map(stem));
      if (terms.some((t) => kindWords.has(t))) g.nowListed.push({ id: b.id, name: b.name });
      else g.mentionedIn.push({ id: b.id, name: b.name, excerpt: b.description ?? "" });
    }
  }

  return {
    window: { from, to: today, days: WINDOW_DAYS },
    totals: { ...totals, missedShare: totals.searches ? totals.missed / totals.searches : 0 },
    gaps: shown,
    hidden,
    weekStarts,
  };
}

/** Listing freshness by category: unknown hours and hours not checked in 90 days. */
export async function freshnessReport(now = new Date()) {
  const rows = await db
    .select({
      id: schema.businesses.id, name: schema.businesses.name, category: schema.categories.name, status: schema.businesses.status,
      hours: schema.businesses.hours, sources: schema.businesses.sources, claim: schema.businesses.claimStatus,
    })
    .from(schema.businesses)
    .innerJoin(schema.categories, eq(schema.categories.id, schema.businesses.category));
  const open = rows.filter((r) => r.status !== "closed");
  const byCat = new Map<string, { listings: number; unknown: number; stale: number; claimed: number }>();
  for (const r of open) {
    const c = byCat.get(r.category) ?? { listings: 0, unknown: 0, stale: 0, claimed: 0 };
    c.listings++;
    if (!r.hours) c.unknown++;
    else if (isStale(sourceFor(r.sources, "hours")?.as_of, now)) c.stale++;
    if (r.claim === "verified") c.claimed++;
    byCat.set(r.category, c);
  }
  const categories = [...byCat.entries()].map(([name, c]) => ({ name, ...c })).sort((a, b) => b.stale + b.unknown - (a.stale + a.unknown) || a.name.localeCompare(b.name));
  const sum = (k: "listings" | "unknown" | "stale" | "claimed") => categories.reduce((s, c) => s + c[k], 0);
  return { categories, totals: { listings: sum("listings"), unknown: sum("unknown"), stale: sum("stale"), claimed: sum("claimed") }, closed: rows.length - open.length };
}

/** Customers sent to businesses by sector, last 30 days: calls, directions, website, booking. */
export async function referralsBySector(timeZone: string, now = new Date()) {
  const since = localTimestamp(new Date(now.getTime() - 30 * 86_400_000), timeZone);
  const rows = await db
    .select({ category: schema.categories.name, action: A.action, n: sql<number>`count(*)::int` })
    .from(A)
    .innerJoin(schema.businesses, eq(schema.businesses.id, A.businessId))
    .innerJoin(schema.categories, eq(schema.categories.id, schema.businesses.category))
    .where(and(eq(A.event, "contact_click"), gte(A.timestamp, since), inArray(A.action, ["call", "directions", "website", "booking"])))
    .groupBy(schema.categories.name, A.action);
  const by = new Map<string, Record<string, number>>();
  for (const r of rows) by.set(r.category, { ...(by.get(r.category) ?? {}), [r.action ?? "other"]: r.n });
  return [...by.entries()]
    .map(([category, a]) => ({ category, total: Object.values(a).reduce((s, n) => s + n, 0), ...a }))
    .sort((x, y) => y.total - x.total);
}
