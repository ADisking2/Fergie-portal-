import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { listBusinesses, listCategories } from "@/lib/businesses";
import { getTown } from "@/lib/town";

export default async function Home() {
  const [town, businesses, categories] = await Promise.all([getTown(), listBusinesses(), listCategories()]);
  const tz = town?.timezone ?? "America/Toronto";

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">
          What&apos;s open in {town?.name ?? "town"}, and who does what
        </h1>
        {town?.summary && <p className="max-w-prose text-ink-soft">{town.summary}</p>}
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
          All {businesses.length} businesses <span className="font-normal text-ink-soft">(A to Z)</span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {businesses.map((b) => (
            <BusinessCard key={b.id} b={b} timeZone={tz} />
          ))}
        </div>
      </section>
    </div>
  );
}
