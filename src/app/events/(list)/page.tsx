import type { Metadata } from "next";
import { CalendarX, Plus } from "lucide-react";
import Link from "next/link";
import { clockTime, eventDay, eventWhen } from "@/lib/dates";
import { upcomingEvents, type EventFilter } from "@/lib/events";
import { describeRecurrence, type Recurrence } from "@/lib/recurrence";
import { getTown } from "@/lib/town";
import { btn, chip, chipRow, listGroup, listRowLink, pill } from "@/lib/ui";

export const metadata: Metadata = { title: "Events", description: "What's on in town: markets, music, meetings and more. Free to browse, no account needed." };

const FILTERS: { id: EventFilter; label: string }[] = [
  { id: "", label: "All upcoming" },
  { id: "week", label: "Next 7 days" },
  { id: "weekend", label: "This weekend" },
  { id: "free", label: "Free" },
  { id: "kids", label: "Kids & families" },
];

const STATUS_WORDS: Record<string, string> = { cancelled: "Cancelled", postponed: "Postponed", rescheduled: "New date", moved_online: "Now online" };

type Props = { searchParams: Promise<{ show?: string }> };

export default async function Events({ searchParams }: Props) {
  const { show = "" } = await searchParams;
  const filter = (FILTERS.find((f) => f.id === show)?.id ?? "") as EventFilter;
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const events = await upcomingEvents(tz, filter);
  const active = FILTERS.find((f) => f.id === filter && f.id);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-2 sm:items-end sm:gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">What&apos;s on{active ? `: ${active.label.toLowerCase()}` : ""}</h1>
          <p className="text-sm text-muted-foreground sm:text-base">Soonest first. Free to browse, no account needed.</p>
        </div>
        <Link href="/events/new" className={`${btn.dark} shrink-0 max-sm:gap-1.5 max-sm:px-3.5 sm:min-h-12`}>
          <Plus aria-hidden="true" className="size-4" />
          Add event
        </Link>
      </div>
      <ul aria-label="Filter events" className={chipRow}>
        {FILTERS.map((f) => (
          <li key={f.id || "all"} className="shrink-0">
            <Link href={f.id ? `/events?show=${f.id}` : "/events"} aria-current={filter === f.id ? "page" : undefined} className={chip}>{f.label}</Link>
          </li>
        ))}
      </ul>

      {events.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-white px-5 py-10 text-center">
          <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <CalendarX className="size-6" />
          </span>
          <p className="text-lg font-semibold">Nothing listed for this filter yet.</p>
          <Link href="/events" className={btn.secondary}>All upcoming</Link>
        </div>
      )}
      {events.length > 0 && (
        <ul className={listGroup}>
          {events.map((e) => {
            const start = e.occurrence!.start;
            const day = eventDay(start, tz);
            const venue = e.venueInfo?.name ?? e.locationText;
            const tickets = e.tickets as { price: number }[];
            const changed = e.eventStatus !== "scheduled";
            // Pills that still show on phones, where the date and time move into the tile and the line under the title.
            const extras = changed || Boolean(e.recurrence) || Boolean(e.isFree) || tickets.length > 0;
            return (
              <li key={e.id}>
                <article className={`relative flex gap-3.5 ${listRowLink}`}>
                  {/* Phones: a calendar tile. Wider screens show the date as a pill instead. */}
                  <div
                    aria-hidden="true"
                    className="flex w-14 shrink-0 flex-col items-center justify-center self-start rounded-button bg-lavender/25 px-1 py-1.5 leading-none text-plum sm:hidden"
                  >
                    <span className="text-sm font-semibold">{day.month}</span>
                    <span className="text-[1.75rem] font-bold leading-[1.1] tabular-nums">{day.day}</span>
                    <span className="text-sm font-semibold">{day.weekday}</span>
                    {day.year && <span className="pt-0.5 text-sm font-semibold tabular-nums">{day.year}</span>}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
                    <div className="flex flex-col gap-0.5 sm:gap-1">
                      <h2 className="text-lg font-bold leading-tight">
                        <Link href={`/events/${e.id}`} className="after:absolute after:inset-0 after:content-['']">{e.title}</Link>
                      </h2>
                      <p className="text-muted-foreground sm:hidden">
                        <span className="sr-only">{day.label}, </span>
                        {clockTime(start, tz)}
                        {venue ? ` · ${venue}` : ""}
                      </p>
                      {venue && <p className="text-muted-foreground max-sm:hidden">{venue}</p>}
                    </div>
                    <p className={`flex flex-wrap items-center gap-1.5 ${extras ? "" : "max-sm:hidden"}`}>
                      {changed && <span className={`${pill.base} ${pill.closed}`}>{STATUS_WORDS[e.eventStatus] ?? e.eventStatus}</span>}
                      <span className={`${pill.base} ${pill.when} max-sm:hidden`}>{eventWhen(start, tz)}</span>
                      {e.recurrence ? <span className={`${pill.base} ${pill.tag}`}>{describeRecurrence(e.recurrence as Recurrence)}</span> : null}
                      {e.isFree ? (
                        <span className={`${pill.base} ${pill.open}`}>Free</span>
                      ) : tickets.length ? (
                        <span className={`${pill.base} ${pill.tag}`}>From ${Math.min(...tickets.map((t) => t.price))}</span>
                      ) : null}
                    </p>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
