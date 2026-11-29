import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { localTimestamp, openStatus, type OpenStatus } from "./hours";
import { closest, looksPersonal, parseQuery, scoreDocs, type ParsedQuery } from "./search";

const b = schema.businesses;
const c = schema.categories;

const listColumns = {
  id: b.id,
  name: b.name,
  category: b.category,
  categoryName: c.name,
  subcategory: b.subcategory,
  description: b.description,
  status: b.status,
  street: b.street,
  neighbourhood: b.neighbourhood,
  lat: b.lat,
  lon: b.lon,
  phone: b.phone,
  website: b.website,
  bookingUrl: b.bookingUrl,
  hours: b.hours,
  hoursNote: b.hoursNote,
  hoursExceptions: b.hoursExceptions,
  seasonal: b.seasonal,
  tags: b.tags,
  lastUpdated: b.lastUpdated,
  sources: b.sources,
};

type Row = Awaited<ReturnType<typeof loadAll>>[number];
export type BusinessListItem = Row & { open: OpenStatus };

async function loadAll(category?: string) {
  return db
    .select(listColumns)
    .from(b)
    .innerJoin(c, eq(c.id, b.category))
    .where(category ? eq(b.category, category) : undefined)
    .orderBy(asc(b.name));
}

const withStatus = (rows: Row[], tz: string, now: Date): BusinessListItem[] =>
  rows.map((r) => ({ ...r, open: openStatus(r, tz, now) }));

const isOpen = (x: BusinessListItem) => (x.open.kind === "open" ? 1 : 0);

export type SearchResult = {
  query: ParsedQuery;
  results: BusinessListItem[];
  closest: BusinessListItem[];
  /** With "Open now" on: businesses that match the words but are closed right now. */
  closedMatches: BusinessListItem[];
};

/**
 * Search, browse or both. Order: best match, then open now among equal matches,
 * then A to Z. With no search words it's simply A to Z.
 */
export async function searchBusinesses(opts: {
  q?: string;
  category?: string;
  openNow?: boolean;
  tz: string;
  now?: Date;
}): Promise<SearchResult> {
  const now = opts.now ?? new Date();
  const query = parseQuery(opts.q ?? "");
  const rows = withStatus(await loadAll(opts.category), opts.tz, now);

  let results: BusinessListItem[];
  if (query.terms.length) {
    results = scoreDocs(rows, query)
      .sort((x, y) => y.score - x.score || isOpen(y.doc) - isOpen(x.doc) || x.doc.name.localeCompare(y.doc.name))
      .map((s) => s.doc);
  } else {
    results = rows; // already A to Z
  }
  // "Open now" hides closed matches, but a closed match is still a match: say so
  // instead of claiming nothing in town matches.
  let closedMatches: BusinessListItem[] = [];
  if (opts.openNow) {
    const matching = results;
    results = results.filter((r) => r.open.kind === "open");
    if (!results.length) closedMatches = matching;
  }

  const near = results.length || closedMatches.length ? [] : closest(rows, query);
  return { query, results, closest: near, closedMatches };
}

export async function listCategories() {
  return db
    .select({ id: c.id, name: c.name, count: sql<number>`count(${b.id})::int` })
    .from(c)
    .leftJoin(b, eq(b.category, c.id))
    .groupBy(c.id, c.name)
    .orderBy(asc(c.name));
}

export async function getBusiness(id: string) {
  const [row] = await db
    .select({ business: b, categoryName: c.name })
    .from(b)
    .innerJoin(c, eq(c.id, b.category))
    .where(eq(b.id, id))
    .limit(1);
  return row ?? null;
}

export async function getBusinessUpdates(id: string) {
  const u = schema.businessUpdates;
  return db
    .select({ id: u.id, kind: u.kind, created: u.created, text: u.text, url: u.url, expires: u.expires })
    .from(u)
    .where(eq(u.businessId, id))
    .orderBy(sql`${u.created} desc`)
    .limit(5);
}

// ---------- Anonymous activity ----------
// Without consent we record only what happened, never who: no visitor ID,
// session ID, user ID or IP. (See /what-we-collect.)

type ActivityInput = {
  event: "search" | "page_view" | "contact_click" | "report_missing";
  query?: string | null;
  resultsCount?: number | null;
  businessId?: string | null;
  action?: string | null;
  device?: "mobile" | "desktop" | null;
  referrer?: "ai_assistant" | "api" | null; // how the question arrived, never who asked
};

// Automated visitors aren't residents: crawlers, link-preview fetchers
// (WhatsApp, Facebook, Slack) and our own smoke test would otherwise inflate
// the counts the town and businesses rely on.
const AUTOMATED = /bot|crawler|spider|slurp|preview|facebookexternalhit|whatsapp|embedly|lighthouse|headless|fergie-smoke-test/i;

async function isAutomated() {
  try {
    const { headers } = await import("next/headers");
    return AUTOMATED.test((await headers()).get("user-agent") ?? "");
  } catch {
    return false; // not inside a request (e.g. a script): count it
  }
}

export async function logActivity(a: ActivityInput, tz: string) {
  if (await isAutomated()) return;
  // Personal-looking search text is dropped, but the event still counts.
  const query = a.query && !looksPersonal(a.query) ? a.query.trim().toLowerCase().slice(0, 120) : null;
  try {
    await db.insert(schema.activity).values({
      timestamp: localTimestamp(new Date(), tz),
      event: a.event,
      query,
      resultsCount: a.resultsCount ?? null,
      businessId: a.businessId ?? null,
      action: a.action ?? null,
      device: a.device ?? null,
      referrer: a.referrer ?? null,
      consent: "not_answered",
      origin: "live",
    });
  } catch (err) {
    // Counting must never break the page someone is trying to use.
    console.error("activity log failed", err);
  }
}

/**
 * True for a real page visit. False for form posts (server actions re-render
 * the page) and router prefetches, so neither counts as a search or a view.
 */
export function isRealVisit(h: Headers) {
  if (h.get("next-action")) return false;
  if ((h.get("content-type") ?? "").includes("multipart/form-data")) return false;
  if (h.get("next-router-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch")) return false;
  return true;
}

export const deviceFrom = (ua: string | null): "mobile" | "desktop" | null =>
  ua ? (/Mobi|Android|iPhone|iPad/i.test(ua) ? "mobile" : "desktop") : null;

/** How many times people searched for this and found nothing, or reported it missing. */
export async function missedCount(query: string) {
  const q = query.trim().toLowerCase();
  const a = schema.activity;
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(a)
    .where(
      and(
        sql`lower(${a.query}) = ${q}`,
        sql`((${a.event} = 'search' and ${a.resultsCount} = 0) or ${a.event} = 'report_missing')`,
      ),
    );
  return row?.n ?? 0;
}
