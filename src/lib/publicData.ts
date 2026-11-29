// One shape for business and event facts, shared by the JSON API, the MCP
// server and llms.txt, so every channel tells the same truth: open or not,
// where each fact came from, how fresh it is, and "unknown" when it's unknown.
import "server-only";
import { getBusiness, getBusinessUpdates, logActivity, searchBusinesses, type BusinessListItem } from "./businesses";
import { upcomingEvents, getEvent, type EventFilter, type EventView } from "./events";
import { isStale, sourceFor, type Source } from "./facts";
import {
  DAY_NAMES, WEEK_ORDER, addDays, formatRanges, hoursOnDay, localNow, openStatus, scheduleFor, statusDetail, statusHeadline,
  type HoursException, type OpenStatus, type Seasonal, type WeeklyHours,
} from "./hours";
import { describeRecurrence, type Recurrence } from "./recurrence";
import { getTown } from "./town";

export type Channel = "api" | "mcp";

const openNow = (s: OpenStatus) => (s.kind === "open" ? true : s.kind === "unknown" ? null : false);

function todayText(b: Parameters<typeof scheduleFor>[0], today: string) {
  const s = scheduleFor(b, today);
  if (s.kind === "open") return formatRanges(s.ranges) + (s.note ? ` (${s.note})` : "");
  if (s.kind === "closed") return s.reason === "permanent" ? "Permanently closed" : s.reason === "season" ? "Closed for the season" : `Closed${s.note ? ` (${s.note})` : ""}`;
  return "Hours unknown";
}

export function businessSummary(b: BusinessListItem, base: string, today: string) {
  const src = sourceFor(b.sources, "hours");
  return {
    id: b.id,
    name: b.name,
    kind: b.subcategory ?? b.categoryName,
    category: b.categoryName,
    address: b.street,
    neighbourhood: b.neighbourhood,
    phone: b.phone,
    website: b.website,
    booking_url: b.bookingUrl,
    page: `${base}/business/${b.id}`,
    open_now: openNow(b.open),
    status: statusHeadline(b.open),
    status_detail: statusDetail(b.open),
    today_hours: todayText(b, today),
    hours_source: src ? { source: src.source, as_of: src.as_of } : null,
    hours_may_be_out_of_date: b.hours !== null && b.status !== "closed" && isStale(src?.as_of),
    last_updated: b.lastUpdated,
  };
}

async function ctx() {
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  return { town, tz, today: localNow(new Date(), tz).date };
}

export async function searchForAssistants(opts: { q?: string; category?: string; openNow?: boolean; limit?: number; base: string; channel: Channel }) {
  const { tz, today } = await ctx();
  const { query, results, closest, closedMatches } = await searchBusinesses({ q: opts.q, category: opts.category, openNow: opts.openNow, tz });
  if (opts.q?.trim()) {
    // A match that's only closed right now isn't a missed search.
    await logActivity({ event: "search", query: opts.q, resultsCount: results.length || closedMatches.length, referrer: opts.channel === "mcp" ? "ai_assistant" : "api" }, tz);
  }
  const limit = Math.min(Math.max(opts.limit ?? 10, 1), 50);
  return {
    query: opts.q ?? null,
    understood_as: { words: query.terms, wants_open: query.wantsOpen, day: query.day ? DAY_NAMES[query.day] : null },
    ranking: "Best match first; among equal matches, open now first; then A to Z. Never paid placement.",
    total: results.length,
    results: results.slice(0, limit).map((b) => ({
      ...businessSummary(b, opts.base, today),
      // "open Saturday?": that day's regular hours, alongside today's.
      ...(query.day ? { asked_day: DAY_NAMES[query.day], hours_that_day: hoursOnDay(b, query.day) } : {}),
    })),
    // With open_now: places that match but are closed right now, so "nothing open" is never read as "nothing exists".
    closed_matches: closedMatches.slice(0, limit).map((b) => businessSummary(b, opts.base, today)),
    closest_alternatives: results.length ? [] : closest.map((b) => businessSummary(b, opts.base, today)),
    note: results.length
      ? null
      : closedMatches.length
        ? `${closedMatches.length} ${closedMatches.length === 1 ? "business matches" : "businesses match"} "${opts.q ?? ""}" but none is open right now. See closed_matches for when each opens.`
        : `No business in town matches "${opts.q ?? ""}". Don't suggest a business that isn't listed here. The search was counted so the town can see what's missing.`,
  };
}

export async function businessDetail(id: string, base: string) {
  const { tz, today } = await ctx();
  const row = await getBusiness(id);
  if (!row) return null;
  const b = row.business;
  const status = openStatus(b, tz);
  const hours = b.hours as WeeklyHours | null;
  const sources = (b.sources as Source[]) ?? [];
  const updates = await getBusinessUpdates(b.id);
  const src = sourceFor(b.sources, "hours");
  return {
    ...businessSummary({ ...b, categoryName: row.categoryName, open: status } as unknown as BusinessListItem, base, today),
    description: b.description,
    in_the_owners_words: (b.ownerContent as { text: string; edited: string } | null) ?? null,
    permanently_closed: b.status === "closed",
    weekly_hours: hours ? Object.fromEntries(WEEK_ORDER.map((d) => [DAY_NAMES[d], (hours[d] ?? []).length ? formatRanges(hours[d]) : "Closed"])) : null,
    hours_note: b.hoursNote ?? (hours ? null : "Hours unknown. Call ahead."),
    seasonal: (b.seasonal as Seasonal | null) ?? null,
    upcoming_hours_changes: ((b.hoursExceptions as HoursException[]) ?? []).filter((e) => e.date >= today && e.date <= addDays(today, 60)),
    hours_source: src ? { source: src.source, as_of: src.as_of } : null,
    deals: ((b.deals as { text: string; url: string | null; starts: string; ends: string }[]) ?? []).filter((d) => d.starts <= today && d.ends >= today),
    accessibility_and_premises: b.attributes,
    payment: b.payment,
    languages: b.languages,
    price_level: b.priceLevel,
    area_served: b.areaServed,
    accepting_new_patients: b.acceptingNewPatients,
    credentials: b.credentials,
    recent_updates_from_owner: updates.map((u) => ({ date: u.created.slice(0, 10), text: u.text })),
    claimed_by_owner: b.claimStatus === "verified",
    sources,
    data_note: b.dataNote,
  };
}

export function eventSummary(e: EventView, base: string, tz: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: tz, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  const occ = e.occurrence ?? { start: e.starts, end: e.ends };
  return {
    id: e.id,
    title: e.title,
    type: e.type,
    when: fmt.format(new Date(occ.start)),
    starts: occ.start,
    ends: occ.end,
    repeats: e.recurrence ? describeRecurrence(e.recurrence as Recurrence) : null,
    status: e.eventStatus,
    where: e.venueInfo?.name ?? e.locationText,
    address: e.venueInfo?.street ?? null,
    free: e.isFree,
    tickets: e.tickets,
    organizer: e.organizerInfo?.name ?? null,
    description: e.description,
    going_count: e.going,
    page: `${base}/events/${e.id}`,
    add_to_calendar: `${base}/events/${e.id}/calendar.ics`,
  };
}

export async function eventsForAssistants(opts: { filter?: EventFilter; q?: string; limit?: number; base: string }) {
  const { tz } = await ctx();
  let list = await upcomingEvents(tz, opts.filter ?? "");
  const q = opts.q?.trim().toLowerCase();
  if (q) list = list.filter((e) => `${e.title} ${e.description ?? ""} ${e.type ?? ""} ${e.venueInfo?.name ?? ""}`.toLowerCase().includes(q));
  const limit = Math.min(Math.max(opts.limit ?? 15, 1), 50);
  return { total: list.length, events: list.slice(0, limit).map((e) => eventSummary(e, opts.base, tz)) };
}

export async function eventDetail(id: string, base: string) {
  const { tz } = await ctx();
  const e = await getEvent(id, tz);
  return e ? eventSummary(e, base, tz) : null;
}

export async function reportMissingForAssistants(query: string, channel: Channel) {
  const { tz } = await ctx();
  await logActivity({ event: "report_missing", query, referrer: channel === "mcp" ? "ai_assistant" : "api" }, tz);
}
