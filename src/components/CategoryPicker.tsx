"use client";

import { ChevronDown, ListFilter } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { OpenFilter } from "@/lib/businesses";
import { btn } from "@/lib/ui";

/**
 * The directory's category filter on phones: one native select, so the phone's own
 * picker opens instead of a long wall of chips. Choosing a category goes straight
 * there; without JavaScript it's a plain form with a Show button.
 */
export function CategoryPicker({
  categories,
  current,
  q,
  show,
}: {
  categories: { id: string; name: string }[];
  current: string;
  q: string;
  show: OpenFilter;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const go = (category: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category);
    if (show === "open") sp.set("open", "1");
    if (show === "closed") sp.set("closed", "1");
    const s = sp.toString();
    start(() => router.push(s ? `/directory?${s}` : "/directory"));
  };

  return (
    <form action="/directory" method="get" className="sm:hidden">
      {q && <input type="hidden" name="q" value={q} />}
      {show === "open" && <input type="hidden" name="open" value="1" />}
      {show === "closed" && <input type="hidden" name="closed" value="1" />}
      <label className="relative flex items-center">
        <span className="sr-only">Category</span>
        <ListFilter aria-hidden="true" className="pointer-events-none absolute left-3.5 size-[18px] text-muted-foreground" />
        <select
          key={current}
          name="category"
          defaultValue={current}
          aria-busy={pending || undefined}
          onChange={(e) => go(e.target.value)}
          className="min-h-12 w-full cursor-pointer appearance-none rounded-button border border-border bg-white pl-11 pr-11 font-semibold text-foreground transition-[border-color,opacity] hover:border-foreground/25 aria-busy:opacity-60"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3.5 size-5 text-muted-foreground" />
      </label>
      <noscript>
        <button type="submit" className={`${btn.secondary} mt-2 w-full`}>
          Show
        </button>
      </noscript>
    </form>
  );
}
