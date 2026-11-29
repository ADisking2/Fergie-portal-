import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db, schema } from "@/db";
import { CACHE_TAGS, REUSE_SECONDS } from "./cache";
import type { EventForLd } from "./jsonld";
import { addDays, localNow } from "./hours";
import { nextOccurrence, type Recurrence } from "./recurrence";

const E = schema.events;

type Ref = { kind: string; id: string };

async function names(refs: Ref[]) {
  const ids = (k: string) => [...new Set(refs.filter((r) => r.kind === k).map((r) => r.id))];
  const [biz, grp, plc] = await Promise.all([
    ids("business").length
      ? db.select({ id: schema.businesses.id, name: schema.businesses.name, street: schema.businesses.street, lat: schema.businesses.lat, lon: schema.businesses.lon, website: schema.businesses.website }).from(schema.businesses).where(inArray(schema.businesses.id, ids("business")))
      : [],
    ids("group").length
      ? db.select({ id: schema.groups.id, name: schema.groups.name, website: schema.groups.website }).from(schema.groups).where(inArray(schema.groups.id, ids("group")))
      : [],
    ids("place").length
      ? db.select({ id: schema.places.id, name: schema.places.name, address: schema.places.address, lat: schema.places.lat, lon: schema.places.lon, accessible: schema.places.accessible }).from(schema.places).where(inArray(schema.places.id, ids("place")))
      : [],
  ]);
  return {
    business: Object.fromEntries(biz.map((b) => [b.id, b])),
    group: Object.fromEntries(grp.map((g) => [g.id, g])),
    place: Object.fromEntries(plc.map((p) => [p.id, p])),
  };
}

export type EventView = Awaited<ReturnType<typeof loadApproved>>[number];

// Every approved event, the names it refers to and its RSVP count, shared for up
// to a minute; approving an event clears it (see lib/cache). Dates are worked out
// per request below, so "upcoming" is always exact.
const approvedEventData = unstable_cache(
  async () => {
    const rows = await db.select().from(E).where(eq(E.moderationStatus, "approved"));
    const refs: Ref[] = rows.flatMap((e) => [e.venue, e.organizer, ...((e.performers as Ref[]) ?? [])].filter(Boolean) as Ref[]);
    const n = await names(refs);
    const going = rows.length
      ? await db
          .select({ id: schema.rsvps.eventId, n: sql<number>`count(*)::int` })
          .from(schema.rsvps)
          .where(and(inArray(schema.rsvps.eventId, rows.map((r) => r.id)), eq(schema.rsvps.status, "going")))
          .groupBy(schema.rsvps.eventId)
      : [];
    return { rows, n, goingBy: Object.fromEntries(going.map((g) => [g.id, g.n])) as Record<string, number> };
  },
  ["approved-events"],
  { revalidate: REUSE_SECONDS, tags: [CACHE_TAGS.events] },
);

async function loadApproved(timeZone: string, now: Date) {
  const { rows, n, goingBy } = await approvedEventData();
  const parents = Object.fromEntries(rows.map((r) => [r.id, r.title]));

  return rows.map((e) => {
    const venueRef = e.venue as Ref | null;
    const orgRef = e.organizer as Ref | null;
    const place = venueRef?.kind === "place" ? n.place[venueRef.id] : undefined;
    const biz = venueRef?.kind === "business" ? n.business[venueRef.id] : undefined;
    const venue = place
      ? { name: place.name, street: (place.address as { street?: string } | null)?.street ?? null, lat: place.lat, lon: place.lon, accessible: place.accessible, businessId: null as string | null }
      : biz
        ? { name: biz.name, street: biz.street, lat: biz.lat, lon: biz.lon, accessible: null as string | null, businessId: biz.id }
        : null;
    const organizer =
      orgRef?.kind === "business"
        ? { kind: "business", name: n.business[orgRef.id]?.name ?? orgRef.id, businessId: orgRef.id, url: undefined as string | undefined }
        : orgRef?.kind === "group"
          ? { kind: "group", name: n.group[orgRef.id]?.name ?? orgRef.id, businessId: null, url: n.group[orgRef.id]?.website ?? undefined }
          : orgRef
            ? { kind: "town", name: "Town of Fergie", businessId: null, url: undefined }
            : null;
    const performers = ((e.performers as Ref[]) ?? []).map((p) => ({ name: (p.kind === "group" ? n.group[p.id]?.name : n.business[p.id]?.name) ?? p.id }));
    const occ = nextOccurrence(e, timeZone, now);
    return {
      ...e,
      occurrence: occ,
      venueInfo: venue,
      organizerInfo: organizer,
      performerNames: performers,
      going: goingBy[e.id] ?? 0,
      parentTitle: e.parentEventId ? (parents[e.parentEventId] ?? null) : null,
    };
  });
}

export type EventFilter = "week" | "weekend" | "free" | "kids" | "";

/** Approved events whose next occurrence hasn't ended, soonest first. */
export async function upcomingEvents(timeZone: string, filter: EventFilter = "", now = new Date()) {
  const all = await loadApproved(timeZone, now);
  const today = localNow(now, timeZone).date;
  const nowMs = now.getTime();
  let list = all.filter((e) => e.occurrence && new Date(e.occurrence.end ?? e.occurrence.start).getTime() >= nowMs);

  const localDate = (iso: string) => localNow(new Date(iso), timeZone).date;
  if (filter === "week") list = list.filter((e) => localDate(e.occurrence!.start) <= addDays(today, 6));
  if (filter === "weekend") {
    const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
    const sat = addDays(today, dow === 0 ? -1 : 6 - dow);
    list = list.filter((e) => {
      const d = localDate(e.occurrence!.start);
      return d >= today && d >= sat && d <= addDays(sat, 1);
    });
  }
  if (filter === "free") list = list.filter((e) => e.isFree);
  if (filter === "kids") list = list.filter((e) => e.type === "kids" || /kid|famil|child/i.test(`${e.title} ${e.description ?? ""}`));

  return list.sort((a, b) => new Date(a.occurrence!.start).getTime() - new Date(b.occurrence!.start).getTime());
}

export async function getEvent(id: string, timeZone: string, now = new Date()) {
  const e = (await loadApproved(timeZone, now)).find((x) => x.id === id);
  if (!e) return null;
  if (e.parentEventId && !e.parentTitle) {
    const [p] = await db.select({ title: E.title }).from(E).where(eq(E.id, e.parentEventId));
    e.parentTitle = p?.title ?? null;
  }
  return e;
}

/** The fields the JSON-LD builder needs, for the occurrence shown. */
export function eventForLd(e: EventView, timeZone: string): EventForLd {
  const occ = e.occurrence ?? { start: e.starts, end: e.ends };
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    start: occ.start,
    end: occ.end,
    eventStatus: e.eventStatus,
    attendanceMode: e.attendanceMode,
    onlineUrl: e.onlineUrl,
    isFree: e.isFree,
    tickets: (e.tickets as EventForLd["tickets"]) ?? [],
    capacity: e.capacity,
    ageRange: typeof e.ageRange === "string" ? e.ageRange : null,
    previousStarts: (e.previousStarts as string[]) ?? [],
    recurrence: e.recurrence as Recurrence | null,
    rsvpUrl: e.rsvpUrl,
    venue: e.venueInfo ? { name: e.venueInfo.name, street: e.venueInfo.street, lat: e.venueInfo.lat, lon: e.venueInfo.lon } : null,
    locationText: e.locationText,
    organizer: e.organizerInfo ? { kind: e.organizerInfo.kind, name: e.organizerInfo.name, url: e.organizerInfo.url } : null,
    performers: e.performerNames,
    parent: e.parentEventId && e.parentTitle ? { id: e.parentEventId, title: e.parentTitle } : null,
    timeZone,
  };
}
