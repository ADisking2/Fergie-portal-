import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { JsonLd } from "@/components/JsonLd";
import { localNow } from "@/lib/hours";
import { websiteJsonLd } from "@/lib/jsonld";
import { baseUrl } from "@/lib/site";
import { listCategories, searchBusinesses } from "@/lib/businesses";
import { getTown } from "@/lib/town";

const ASKS = ["Is the pharmacy open?", "Plumber", "Bakery", "Vet", "Open now"];

export default async function Home() {
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const [{ results }, categories] = await Promise.all([searchBusinesses({ tz }), listCategories()]);
  const name = town?.name ?? "town";
  const base = await baseUrl();

  return (
    <div className="flex flex-col gap-8">
      {websiteJsonLd({ base, townName: town?.name ?? "Fergie", province: town?.province ?? "Ontario", today: localNow(new Date(), tz).date, summary: town?.summary }).map((d, i) => (
        <JsonLd key={i} data={d} />
      ))}
      <section className="flex flex-col gap-4">
        <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">
          What&apos;s open in {name}, and who does what
        </h1>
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
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Try asking">
          {ASKS.map((a) => (
            <li key={a}>
              <Link
                href={a === "Open now" ? "/directory?open=1" : `/directory?q=${encodeURIComponent(a)}`}
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-full bg-stone-100 px-4 text-ink hover:bg-stone-200"
              >
                {a}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cats" className="flex flex-col gap-3">
        <h2 id="cats" className="text-lg font-semibold">Browse by category</h2>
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
      </section>

      <section aria-labelledby="all" className="flex flex-col gap-3">
        <h2 id="all" className="text-lg font-semibold">
          All {results.length} businesses <span className="font-normal text-ink-soft">(A to Z)</span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((b) => (
            <BusinessCard key={b.id} b={b} />
          ))}
        </div>
      </section>
    </div>
  );
}
