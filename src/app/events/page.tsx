import type { Metadata } from "next";
import Link from "next/link";
import { eventWhen } from "@/lib/dates";
import { upcomingEvents, type EventFilter } from "@/lib/events";
import { describeRecurrence, type Recurrence } from "@/lib/recurrence";
import { getTown } from "@/lib/town";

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
  const chip =
    "inline-flex min-h-11 items-center rounded-full border border-stone-300 bg-white px-4 hover:border-river aria-[current=page]:border-river aria-[current=page]:bg-river aria-[current=page]:text-white";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-serif text-3xl font-semibold">What&apos;s on{active ? `: ${active.label.toLowerCase()}` : ""}</h1>
        <p className="text-ink-soft">Soonest first. Free to browse, no account needed.</p>
      </div>
      <ul aria-label="Filter events" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <li key={f.id || "all"} className="shrink-0">
            <Link href={f.id ? `/events?show=${f.id}` : "/events"} aria-current={filter === f.id ? "page" : undefined} className={chip}>{f.label}</Link>
          </li>
        ))}
      </ul>

      {events.length === 0 && <p className="rounded-xl border border-stone-200 bg-white p-4">Nothing listed for this filter yet.</p>}
      <ul className="flex flex-col gap-3">
        {events.map((e) => (
          <li key={e.id}>
            <article className="relative flex flex-col gap-1 rounded-xl border border-stone-200 bg-white p-4 hover:border-river">
              <h2 className="font-serif text-xl font-semibold leading-snug">
                <Link href={`/events/${e.id}`} className="after:absolute after:inset-0 after:content-['']">{e.title}</Link>
              </h2>
              <p className="font-medium text-ink">
                {eventWhen(e.occurrence!.start, tz)}
                {e.recurrence ? <span className="font-normal text-ink-soft"> · {describeRecurrence(e.recurrence as Recurrence)}</span> : null}
              </p>
              <p className="text-ink-soft">
                {[e.venueInfo?.name ?? e.locationText, e.isFree ? "Free" : (e.tickets as { price: number }[]).length ? `From $${Math.min(...(e.tickets as { price: number }[]).map((t) => t.price))}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {e.eventStatus !== "scheduled" && <p className="self-start rounded-md border-2 border-brick px-2 text-sm font-semibold uppercase text-brick-dark">{STATUS_WORDS[e.eventStatus] ?? e.eventStatus}</p>}
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
