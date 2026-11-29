"use client";

import { usePathname, useSearchParams } from "next/navigation";

/**
 * The header search. On results pages it keeps the question, so refining doesn't
 * mean retyping it. The home page has its own big search box, so this one steps aside there.
 */
export function HeaderSearch({ townName }: { townName: string }) {
  const path = usePathname();
  const params = useSearchParams();
  if (path === "/") return null;
  const q = path === "/directory" ? (params.get("q") ?? "") : "";
  return <SearchForm townName={townName} q={q} key={q} />;
}

export function SearchForm({ townName, q = "" }: { townName: string; q?: string }) {
  return (
    <form action="/directory" role="search" className="flex flex-1 gap-2">
      <label htmlFor="site-search" className="sr-only">
        Search businesses in {townName}
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Pharmacy, plumber, bakery…"
        className="min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-ink"
      />
      <button type="submit" className="min-h-11 rounded-lg bg-river px-4 font-medium text-white hover:bg-river-dark">
        Search
      </button>
    </form>
  );
}
