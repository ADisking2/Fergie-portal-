import Link from "next/link";
import type { BusinessListItem } from "@/lib/businesses";
import { describeSource, sourceFor, staleHoursSince } from "@/lib/facts";
import { DAY_NAMES, hoursOnDay, type DayKey } from "@/lib/hours";
import { directionsUrl } from "@/lib/links";
import { ContactButtons } from "./ContactButtons";
import { StatusSign } from "./StatusSign";

/** Where the hours came from. (Old hours are flagged on the door sign itself.) */
export function HoursFreshness({ b }: { b: Pick<BusinessListItem, "sources" | "hours"> }) {
  const src = sourceFor(b.sources, "hours");
  if (!b.hours && !src) return null;
  return <p className="text-sm text-ink-soft">{src ? <>Hours from {describeSource(src)}.</> : "No source recorded for these hours."}</p>;
}

export function BusinessCard({
  b,
  day,
  featured = false,
  level = 3,
}: {
  b: BusinessListItem;
  day?: DayKey | null;
  featured?: boolean;
  /** Heading level for the name, so it follows the page's own headings. */
  level?: 2 | 3;
}) {
  const Name = level === 2 ? "h2" : "h3";
  return (
    <article
      className={`flex flex-col gap-3 rounded-xl border bg-white p-4 ${featured ? "border-2 border-river shadow-sm sm:p-5" : "border-stone-200"}`}
    >
      <div className="flex flex-col gap-0.5">
        <Name className={`font-serif font-semibold leading-snug ${featured ? "text-2xl" : "text-xl"}`}>
          <Link href={`/business/${b.id}`} prefetch={false} className="text-ink underline-offset-4 hover:text-river hover:underline">
            {b.name}
          </Link>
        </Name>
        <p className="text-sm text-ink-soft">
          {b.subcategory ?? b.categoryName}
          {b.street ? ` · ${b.street}` : ""}
        </p>
      </div>

      <StatusSign status={b.open} size={featured ? "lg" : "md"} staleSince={staleHoursSince(b.sources, b.hours)} />

      {day && (
        <p className="text-ink">
          <span className="font-semibold">{DAY_NAMES[day]}:</span> {hoursOnDay(b, day)}
        </p>
      )}

      {b.description && <p className="text-ink-soft">{b.description}</p>}

      <ContactButtons
        businessId={b.id}
        phone={b.phone}
        website={b.website}
        bookingUrl={b.bookingUrl}
        directions={directionsUrl(b)}
        closedForGood={b.status === "closed"}
        size={featured ? "lg" : "md"}
      />

      <HoursFreshness b={b} />
    </article>
  );
}
