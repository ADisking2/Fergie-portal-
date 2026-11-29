import type { Metadata } from "next";
import { CalendarX } from "lucide-react";
import Link from "next/link";
import { eventWhen } from "@/lib/dates";
import { upcomingEvents, type EventFilter } from "@/lib/events";
import { describeRecurrence, type Recurrence } from "@/lib/recurrence";
import { getTown } from "@/lib/town";
import { btn, cardHover, chip, pill } from "@/lib/ui";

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
      <div>
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">What&apos;s on{active ? `: ${active.label.toLowerCase()}` : ""}</h1>
        <p className="text-muted-foreground">Soonest first. Free to browse, no account needed.</p>
      </div>
      <ul aria-label="Filter events" className="flex flex-wrap gap-2">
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
      <ul className="flex flex-col gap-3">
        {events.map((e) => (
          <li key={e.id}>
            <article className={`relative flex flex-col gap-3 ${cardHover}`}>
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold leading-tight">
                  <Link href={`/events/${e.id}`} className="after:absolute after:inset-0 after:content-['']">{e.title}</Link>
                </h2>
                {(e.venueInfo?.name ?? e.locationText) && <p className="text-muted-foreground">{e.venueInfo?.name ?? e.locationText}</p>}
              </div>
              <p className="flex flex-wrap items-center gap-1.5">
                {e.eventStatus !== "scheduled" && <span className={`${pill.base} ${pill.closed}`}>{STATUS_WORDS[e.eventStatus] ?? e.eventStatus}</span>}
                <span className={`${pill.base} ${pill.when}`}>{eventWhen(e.occurrence!.start, tz)}</span>
                {e.recurrence ? <span className={`${pill.base} ${pill.tag}`}>{describeRecurrence(e.recurrence as Recurrence)}</span> : null}
                {e.isFree ? (
                  <span className={`${pill.base} ${pill.open}`}>Free</span>
                ) : (e.tickets as { price: number }[]).length ? (
                  <span className={`${pill.base} ${pill.tag}`}>From ${Math.min(...(e.tickets as { price: number }[]).map((t) => t.price))}</span>
                ) : null}
              </p>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
