import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { StatusSign } from "@/components/StatusSign";
import { listCategories, searchBusinesses } from "@/lib/businesses";
import { eventWhen } from "@/lib/dates";
import { upcomingEvents } from "@/lib/events";
import { formatDate, sourceName, staleHoursSince } from "@/lib/facts";
import { localNow } from "@/lib/hours";
import { websiteJsonLd } from "@/lib/jsonld";
import { baseUrl } from "@/lib/site";
import { currentNotices, getTown } from "@/lib/town";

const ASKS = ["Is the pharmacy open?", "Plumber", "Bakery", "Vet", "Open now"];

// The places people most often need in a hurry, in this order.
const ESSENTIALS = ["Pharmacy", "Grocery", "Medical clinic", "Hardware", "Banking", "Taxi"];

export default async function Home() {
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const name = town?.name ?? "town";
  const [{ results }, categories, weekend, upcoming, notices, base] = await Promise.all([
    searchBusinesses({ tz }),
    listCategories(),
    upcomingEvents(tz, "weekend"),
    upcomingEvents(tz),
    currentNotices(tz),
    baseUrl(),
  ]);

  const essentials = ESSENTIALS.flatMap((s) => results.filter((b) => b.subcategory === s && b.status !== "closed"));
  const openCount = results.filter((b) => b.open.kind === "open").length;
  const events = (weekend.length ? weekend : upcoming).slice(0, 3);

  return (
    <div className="flex flex-col gap-10">
      {websiteJsonLd({ base, townName: town?.name ?? "Fergie", province: town?.province ?? "Ontario", today: localNow(new Date(), tz).date, summary: town?.summary }).map((d, i) => (
        <JsonLd key={i} data={d} />
      ))}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">What&apos;s open in {name}, and who does what</h1>
          {town?.nickname && (
            <p className="text-ink-soft">
              {town.name}, {town.province}: {town.nickname}
            </p>
          )}
        </div>
        <form action="/directory" role="search" className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="home-search" className="sr-only">Ask about a business in {name}</label>
          <input
            id="home-search"
            name="q"
            type="search"
            placeholder="Try “is the pharmacy open?”"
            className="min-h-12 w-full rounded-lg border-2 border-stone-300 bg-white px-4 text-lg"
          />
          <button className="min-h-12 rounded-lg bg-river px-6 text-lg font-semibold text-white hover:bg-river-dark">Search</button>
        </form>
        {/* One swipeable row on phones, so what's happening today stays near the top. */}
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Try asking">
          {ASKS.map((a) => (
            <li key={a} className="shrink-0">
              <Link
                href={a === "Open now" ? "/directory?open=1" : `/directory?q=${encodeURIComponent(a)}`}
                prefetch={false}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-stone-100 px-4 text-ink hover:bg-stone-200"
              >
                {a}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {notices.length > 0 && (
        <section aria-labelledby="notices" className="flex flex-col gap-2 rounded-xl border-2 border-brick/40 bg-brick/5 p-4">
          <h2 id="notices" className="font-semibold text-brick-dark">From the town</h2>
          <ul className="flex flex-col gap-2">
            {notices.map((n) => (
              <li key={n.id}>
                <p className="text-lg text-ink">{n.text}</p>
                <p className="text-sm text-ink-soft">
                  {sourceName(n.source ?? "Town notice")}, posted {formatDate(n.issued)}
                  {n.expires ? `. Until ${formatDate(n.expires)}` : ""}.
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="essentials" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="essentials" className="font-serif text-2xl font-semibold">Everyday essentials, right now</h2>
          <Link href="/directory?open=1" prefetch={false} className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">
            {openCount} {openCount === 1 ? "business is" : "businesses are"} open now
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {essentials.map((b) => (
            <li key={b.id} className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4">
              <div>
                <h3 className="font-serif text-xl font-semibold leading-snug">
                  <Link href={`/business/${b.id}`} prefetch={false} className="underline-offset-4 hover:text-river hover:underline">
                    {b.name}
                  </Link>
                </h3>
                <p className="text-sm text-ink-soft">
                  {b.subcategory}
                  {b.street ? ` · ${b.street}` : ""}
                </p>
              </div>
              <StatusSign status={b.open} staleSince={staleHoursSince(b.sources, b.hours)} />
            </li>
          ))}
        </ul>
      </section>

      {events.length > 0 && (
        <section aria-labelledby="whats-on" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="whats-on" className="font-serif text-2xl font-semibold">{weekend.length ? "This weekend" : "Coming up"}</h2>
            <Link href="/events" className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">
              Everything on
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {events.map((e) => (
              <li key={e.id} className="relative flex flex-col gap-1 rounded-xl border border-stone-200 bg-white p-4 hover:border-river">
                <h3 className="font-serif text-xl font-semibold leading-snug">
                  <Link href={`/events/${e.id}`} className="after:absolute after:inset-0 after:content-['']">{e.title}</Link>
                </h3>
                <p className="font-medium text-ink">{eventWhen(e.occurrence!.start, tz)}</p>
                <p className="text-sm text-ink-soft">{[e.venueInfo?.name ?? e.locationText, e.isFree ? "Free" : null].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="cats" className="flex flex-col gap-3">
        <h2 id="cats" className="font-serif text-2xl font-semibold">Browse by category</h2>
        <ul className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/directory?category=${c.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-stone-300 bg-white px-4 text-ink hover:border-river hover:text-river"
              >
                {c.name}
                <span className="text-sm text-ink-soft">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/directory"
          className="inline-flex min-h-11 items-center justify-center self-start rounded-lg border-2 border-river px-5 font-semibold text-river hover:bg-river/5"
        >
          Browse all {results.length} businesses, A to Z
        </Link>
      </section>
    </div>
  );
}
