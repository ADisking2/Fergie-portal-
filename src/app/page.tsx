import { ArrowRight, Megaphone, Search } from "lucide-react";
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
import { btn, cardHover, chip, linkCls, pill } from "@/lib/ui";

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
    <div className="flex flex-col gap-12">
      {websiteJsonLd({ base, townName: town?.name ?? "Fergie", province: town?.province ?? "Ontario", today: localNow(new Date(), tz).date, summary: town?.summary }).map((d, i) => (
        <JsonLd key={i} data={d} />
      ))}

      <section className="relative isolate grid gap-8 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start lg:gap-14 lg:pt-8">
        {/* Soft lavender glow behind the headline. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[34rem] overflow-hidden [mask-image:radial-gradient(ellipse_at_60%_35%,black_35%,transparent_72%)]"
        >
          <div className="absolute -top-10 right-[5%] size-[26rem] rounded-full bg-lavender/25 blur-[100px]" />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-4">
            <h1 className="text-[2.375rem] font-bold leading-[1.08] tracking-[-0.03em] sm:text-5xl lg:text-[3.5rem]">
              What&apos;s open in {name}, and who does what
            </h1>
            {town?.nickname && (
              <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
                {town.name}, {town.province}: {town.nickname}
              </p>
            )}
          </div>

          <form action="/directory" role="search" className="flex flex-col gap-3">
            <label htmlFor="home-search" className="sr-only">Ask about a business in {name}</label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <input
                id="home-search"
                name="q"
                type="search"
                placeholder="Try “is the pharmacy open?”"
                className="min-h-14 w-full rounded-button border border-border bg-white pl-12 pr-4 text-lg shadow-[0_8px_24px_-16px_rgba(30,20,60,0.25)] transition-colors hover:border-foreground/25"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button className={`${btn.primary} group min-h-12 px-8 text-lg`}>
                Search
                <ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-0.5" />
              </button>
              <Link href="/directory" className={`${btn.secondary} min-h-12 px-8 text-lg`}>
                Browse all {results.length} businesses
              </Link>
            </div>
          </form>

          {/* One swipeable row on phones, so what's happening today stays near the top. */}
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Try asking">
            {ASKS.map((a) => (
              <li key={a} className="shrink-0">
                <Link href={a === "Open now" ? "/directory?open=1" : `/directory?q=${encodeURIComponent(a)}`} prefetch={false} className={chip}>
                  {a}
                </Link>
              </li>
            ))}
          </ul>

          {notices.length > 0 && (
            <section aria-labelledby="notices" className="flex flex-col gap-2 rounded-card border border-caution/50 bg-caution/10 p-4">
              <h2 id="notices" className="flex items-center gap-2 font-bold text-caution-ink">
                <Megaphone aria-hidden="true" className="size-[18px]" />
                From the town
              </h2>
              <ul className="flex flex-col gap-2">
                {notices.map((n) => (
                  <li key={n.id}>
                    <p className="text-lg font-semibold text-foreground">{n.text}</p>
                    <p className="text-sm text-muted-foreground">
                      {sourceName(n.source ?? "Town notice")}, posted {formatDate(n.issued)}
                      {n.expires ? `. Until ${formatDate(n.expires)}` : ""}.
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* A stack of real business cards: the essentials, with today's status. */}
        <section aria-labelledby="essentials" className="flex flex-col gap-3 rounded-card border border-border bg-white p-4 shadow-[0_20px_60px_-12px_rgba(30,20,60,0.14)]">
          <div className="flex flex-col">
            <h2 id="essentials" className="text-lg font-bold">Everyday essentials, right now</h2>
            <Link href="/directory?open=1" prefetch={false} className={`${linkCls} inline-flex min-h-11 items-center self-start text-sm`}>
              {openCount} {openCount === 1 ? "business is" : "businesses are"} open now
            </Link>
          </div>
          <ul className="flex flex-col gap-2">
            {essentials.map((b) => (
              <li key={b.id} className="relative flex flex-col gap-2 rounded-[12px] border border-border/80 bg-white p-3 card-lift hover:border-lavender">
                <div>
                  <h3 className="font-bold leading-snug">
                    <Link href={`/business/${b.id}`} prefetch={false} className="after:absolute after:inset-0 after:content-['']">
                      {b.name}
                    </Link>
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {b.subcategory}
                    {b.street ? ` · ${b.street}` : ""}
                  </p>
                </div>
                <StatusSign status={b.open} staleSince={staleHoursSince(b.sources, b.hours)} />
              </li>
            ))}
          </ul>
        </section>
      </section>

      {events.length > 0 && (
        <section aria-labelledby="whats-on" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="whats-on" className="text-2xl font-bold sm:text-3xl">{weekend.length ? "This weekend" : "Coming up"}</h2>
            <Link href="/events" className={`${linkCls} inline-flex min-h-11 items-center`}>
              Everything on
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {events.map((e) => (
              <li key={e.id} className={`relative flex flex-col gap-3 ${cardHover}`}>
                <h3 className="text-lg font-bold leading-tight">
                  <Link href={`/events/${e.id}`} className="after:absolute after:inset-0 after:content-['']">{e.title}</Link>
                </h3>
                <p className="flex flex-wrap gap-1.5">
                  <span className={`${pill.base} ${pill.when}`}>{eventWhen(e.occurrence!.start, tz)}</span>
                  {e.isFree && <span className={`${pill.base} ${pill.open}`}>Free</span>}
                </p>
                {(e.venueInfo?.name ?? e.locationText) && <p className="text-sm text-muted-foreground">{e.venueInfo?.name ?? e.locationText}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="cats" className="flex flex-col gap-4">
        <h2 id="cats" className="text-2xl font-bold sm:text-3xl">Browse by category</h2>
        <ul className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/directory?category=${c.id}`} className={chip}>
                {c.name}
                <span className="font-medium text-muted-foreground">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/directory" className={`${btn.secondary} self-start`}>
          Browse all {results.length} businesses, A to Z
        </Link>
      </section>
    </div>
  );
}
