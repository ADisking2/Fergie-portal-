import type { Metadata } from "next";
import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { listBusinesses, listCategories } from "@/lib/businesses";
import { getTown } from "@/lib/town";

export const metadata: Metadata = { title: "Directory" };

type Props = { searchParams: Promise<{ q?: string; category?: string }> };

export default async function Directory({ searchParams }: Props) {
  const { q = "", category = "" } = await searchParams;
  const [town, categories] = await Promise.all([getTown(), listCategories()]);
  const cat = categories.find((c) => c.id === category);
  const results = await listBusinesses({ q, category: cat?.id });
  const tz = town?.timezone ?? "America/Toronto";

  const heading = q ? `Results for “${q}”` : cat ? cat.name : "All businesses";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-3xl font-semibold">{heading}</h1>
        <p className="text-ink-soft">
          {results.length} {results.length === 1 ? "business" : "businesses"}
          {cat && q ? ` in ${cat.name}` : ""}, sorted A to Z.
        </p>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Categories">
        <li>
          <Link
            href={q ? `/directory?q=${encodeURIComponent(q)}` : "/directory"}
            aria-current={!cat ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-stone-300 bg-white px-4 aria-[current=page]:border-river aria-[current=page]:bg-river aria-[current=page]:text-white"
          >
            All
          </Link>
        </li>
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={`/directory?category=${c.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={cat?.id === c.id ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-full border border-stone-300 bg-white px-4 aria-[current=page]:border-river aria-[current=page]:bg-river aria-[current=page]:text-white"
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>

      {results.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <p className="font-medium">No business in {town?.name ?? "town"} matches that yet.</p>
          <p className="text-ink-soft">Try a shorter word, or browse a category above.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((b) => (
            <BusinessCard key={b.id} b={b} timeZone={tz} />
          ))}
        </div>
      )}
    </div>
  );
}
