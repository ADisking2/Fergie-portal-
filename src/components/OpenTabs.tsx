import Link from "next/link";
import type { OpenFilter } from "@/lib/businesses";

const TABS: { id: OpenFilter; label: string; dot?: string }[] = [
  { id: "open", label: "Open now", dot: "bg-success" },
  { id: "closed", label: "Closed", dot: "bg-danger" },
  { id: "", label: "All" },
];

/**
 * Open now / Closed / All, as one segmented control with a count on each part.
 * The dot is a hint only: every part is labelled in words.
 */
export function OpenTabs({
  current,
  counts,
  href,
}: {
  current: OpenFilter;
  counts: { all: number; open: number; closed: number };
  href: (show: OpenFilter) => string;
}) {
  const count = { open: counts.open, closed: counts.closed, "": counts.all };
  return (
    <nav aria-label="Open or closed">
      <ul className="flex gap-1 rounded-[12px] bg-muted p-1 sm:max-w-md">
        {TABS.map((t) => (
          <li key={t.id || "all"} className="flex-1">
            <Link
              href={href(t.id)}
              aria-current={current === t.id ? "page" : undefined}
              className="flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-button px-1.5 text-[0.9375rem] font-semibold text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-white aria-[current=page]:text-foreground aria-[current=page]:ring-1 aria-[current=page]:ring-border"
            >
              {t.dot && <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${t.dot}`} />}
              {t.label}
              <span className="font-medium tabular-nums text-muted-foreground">{count[t.id]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
