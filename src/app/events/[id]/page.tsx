import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { ShareButtons } from "@/components/ShareButtons";
import { googleCalendarUrl } from "@/lib/calendar";
import { clockTime } from "@/lib/dates";
import { getEvent, eventForLd } from "@/lib/events";
import { localNow } from "@/lib/hours";
import { breadcrumbJsonLd, eventJsonLd } from "@/lib/jsonld";
import { directionsUrl } from "@/lib/links";
import { describeRecurrence, type Recurrence } from "@/lib/recurrence";
import { baseUrl } from "@/lib/site";
import { getTown } from "@/lib/town";

type Props = { params: Promise<{ id: string }> };

const STATUS: Record<string, string> = {
  cancelled: "This event is cancelled.",
  postponed: "This event is postponed. A new date hasn't been set yet.",
  rescheduled: "This event has a new date.",
  moved_online: "This event has moved online.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const town = await getTown();
  const e = await getEvent(id, town?.timezone ?? "America/Toronto");
  if (!e) return { title: "Event not found" };
  return {
    title: e.title,
    description: e.description ?? undefined,
    alternates: { canonical: `/events/${e.id}` },
    openGraph: { type: "website", title: e.title, description: e.description ?? undefined, url: `/events/${e.id}` },
  };
}

export default async function EventPage({ params }: Props) {
  const { id } = await params;
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const e = await getEvent(id, tz);
  if (!e) notFound();
  const base = await baseUrl();
  const today = localNow(new Date(), tz).date;
  const occ = e.occurrence;
  const shown = occ ?? { start: e.starts, end: e.ends };
  const r = e.recurrence as Recurrence | null;
  const ended = !occ || new Date(occ.end ?? occ.start).getTime() < Date.now();

  const day = new Intl.DateTimeFormat("en-CA", { timeZone: tz, weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const tickets = (e.tickets as { name: string; price: number; currency: string }[]) ?? [];
  const where = [e.venueInfo?.name, e.venueInfo?.street !== e.venueInfo?.name ? e.venueInfo?.street : null].filter(Boolean).join(", ") || e.locationText;
  const calendar = {
    id: e.id, title: e.title, description: e.description, start: r ? e.starts : shown.start, end: r ? e.ends : shown.end,
    location: where ?? null, url: `${base}/events/${e.id}`, recurrence: r, cancelled: e.eventStatus === "cancelled", host: new URL(base).host,
  };
  const ld = eventJsonLd(eventForLd(e, tz), { base, townName: town?.name ?? "Fergie", province: "ON", today });

  const btn = "inline-flex min-h-12 items-center justify-center rounded-button px-5 font-semibold";
  return (
    <article className="flex max-w-2xl flex-col gap-5">
      <JsonLd data={ld} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Events", url: `${base}/events` }, { name: e.title, url: `${base}/events/${e.id}` }])} />
      <Link href="/events" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">All events</Link>

      {e.eventStatus !== "scheduled" && (
        <p className="rounded-card border border-danger/40 bg-danger/10 p-4 font-semibold text-danger-ink">{STATUS[e.eventStatus] ?? e.eventStatus}</p>
      )}
      {ended && <p className="rounded-card border border-border bg-white p-4 font-medium">This event has already happened.</p>}

      <header className="flex flex-col gap-2">
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">{e.title}</h1>
        <p className="text-xl font-semibold text-foreground">
          {day.format(new Date(shown.start))}, {clockTime(shown.start, tz)}
          {shown.end ? ` to ${clockTime(shown.end, tz)}` : ""}
        </p>
        {r && <p className="text-muted-foreground">{describeRecurrence(r)}{r.until ? `, until ${day.format(new Date(`${r.until}T12:00:00Z`))}` : ""}.</p>}
        {(e.previousStarts as string[]).length > 0 && (
          <p className="text-muted-foreground">Was {(e.previousStarts as string[]).map((p) => day.format(new Date(p))).join(", ")}.</p>
        )}
        {where && <p className="text-lg">{where}</p>}
        {e.parentTitle && e.parentEventId && (
          <p className="text-muted-foreground">Part of <Link href={`/events/${e.parentEventId}`} className="text-plum underline underline-offset-4">{e.parentTitle}</Link></p>
        )}
      </header>

      <div className="flex flex-wrap gap-2">
        {!ended && e.eventStatus !== "cancelled" && (
          <>
            <a href={`/events/${e.id}/calendar.ics`} className={`${btn} bg-lavender text-white hover:bg-lavender-hover`}>Add to calendar</a>
            <a href={googleCalendarUrl(calendar, tz)} target="_blank" rel="noopener" className={`${btn} border border-border bg-white text-plum hover:bg-muted`}>Add to Google Calendar</a>
          </>
        )}
        {e.venueInfo && e.attendanceMode !== "online" && (
          <a href={directionsUrl({ lat: e.venueInfo.lat, lon: e.venueInfo.lon, street: e.venueInfo.street, name: e.venueInfo.name }, town?.name)} rel="noopener" className={`${btn} border border-border bg-white text-plum hover:bg-muted`}>Directions</a>
        )}
        {e.onlineUrl && e.attendanceMode !== "in_person" && (
          <a href={e.onlineUrl} rel="noopener" className={`${btn} border border-border bg-white text-plum hover:bg-muted`}>Join online</a>
        )}
        {e.rsvpUrl && <a href={e.rsvpUrl} rel="noopener" className={`${btn} border border-border bg-white text-plum hover:bg-muted`}>Tickets and RSVP</a>}
      </div>

      {e.description && <p className="max-w-prose whitespace-pre-line text-lg">{e.description}</p>}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-4">
        <dt className="font-medium">Cost</dt>
        <dd>{e.isFree ? "Free" : tickets.length ? tickets.map((t) => `${t.name} $${t.price}`).join(", ") : "Not listed"}</dd>
        {e.organizerInfo && (
          <>
            <dt className="font-medium">Organized by</dt>
            <dd>
              {e.organizerInfo.businessId ? (
                <Link href={`/business/${e.organizerInfo.businessId}`} className="text-plum underline underline-offset-4">{e.organizerInfo.name}</Link>
              ) : e.organizerInfo.url ? (
                <a href={e.organizerInfo.url} rel="noopener" className="text-plum underline underline-offset-4">{e.organizerInfo.name}</a>
              ) : (
                e.organizerInfo.name
              )}
            </dd>
          </>
        )}
        {e.performerNames.length > 0 && (<><dt className="font-medium">With</dt><dd>{e.performerNames.map((p) => p.name).join(", ")}</dd></>)}
        {typeof e.ageRange === "string" && (<><dt className="font-medium">Ages</dt><dd>{e.ageRange}</dd></>)}
        {e.capacity && (<><dt className="font-medium">Space for</dt><dd>{e.capacity} people</dd></>)}
        {e.venueInfo?.accessible && (<><dt className="font-medium">Step-free access</dt><dd className="capitalize">{e.venueInfo.accessible}</dd></>)}
        <dt className="font-medium">Going</dt>
        <dd>{e.going} {e.going === 1 ? "person" : "people"} said they&apos;re going</dd>
      </dl>

      <ShareButtons url={`${base}/events/${e.id}`} title={e.title} text={e.description ?? e.title} />
      <p className="text-sm text-muted-foreground">Listed by {e.source === "seed import" ? "the town's events list" : e.source}.</p>
    </article>
  );
}
