"use client";

import { Search } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { btn } from "@/lib/ui";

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
      <div className="relative flex-1">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="site-search"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Pharmacy, plumber, bakery…"
          className="min-h-11 w-full rounded-button border border-border bg-white pl-9 pr-3 text-foreground transition-colors hover:border-foreground/25"
        />
      </div>
      <button type="submit" className={`${btn.primary} px-4`}>
        Search
      </button>
    </form>
  );
}
