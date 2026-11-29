import Link from "next/link";
import type { BusinessListItem } from "@/lib/businesses";
import { describeSource, sourceFor, staleHoursSince } from "@/lib/facts";
import { DAY_NAMES, hoursOnDay, type DayKey } from "@/lib/hours";
import { directionsUrl } from "@/lib/links";
import { ContactButtons } from "./ContactButtons";
import { card, listRow } from "@/lib/ui";
import { StatusSign } from "./StatusSign";

/** Where the hours came from. (Old hours are flagged on the door sign itself.) */
export function HoursFreshness({ b }: { b: Pick<BusinessListItem, "sources" | "hours"> }) {
  const src = sourceFor(b.sources, "hours");
  if (!b.hours && !src) return null;
  return <p className="text-sm text-muted-foreground">{src ? <>Hours from {describeSource(src)}.</> : "No source recorded for these hours."}</p>;
}

export function BusinessCard({
  b,
  day,
  featured = false,
  level = 3,
  inList = false,
}: {
  b: BusinessListItem;
  day?: DayKey | null;
  featured?: boolean;
  /** A row in a listGroup: condensed on phones (no description, only Call and Directions), a card from 640px up. */
  inList?: boolean;
  /** Heading level for the name, so it follows the page's own headings. */
  level?: 2 | 3;
}) {
  const Name = level === 2 ? "h2" : "h3";
  return (
    <article
      className={
        inList
          ? `flex flex-col gap-2.5 sm:gap-3 ${listRow}`
          : `flex flex-col gap-3 ${card} ${featured ? "border-lavender shadow-[0_20px_60px_-12px_rgba(30,20,60,0.16)]" : ""}`
      }
    >
      <div className={`flex flex-col ${inList ? "gap-0.5 sm:gap-1" : "gap-1"}`}>
        <Name className={`font-bold leading-tight ${featured ? "text-2xl" : "text-lg"}`}>
          <Link href={`/business/${b.id}`} prefetch={false} className="-my-2.5 inline-block py-2.5 text-foreground underline-offset-4 hover:text-plum hover:underline">
            {b.name}
          </Link>
        </Name>
        <p className="text-sm text-muted-foreground">
          {b.subcategory ?? b.categoryName}
          {b.street ? ` · ${b.street}` : ""}
        </p>
      </div>

      <StatusSign status={b.open} size={featured ? "lg" : "md"} staleSince={staleHoursSince(b.sources, b.hours)} />

      {day && (
        <p className="text-foreground">
          <span className="font-semibold">{DAY_NAMES[day]}:</span> {hoursOnDay(b, day)}
        </p>
      )}

      {b.description && <p className={`text-muted-foreground ${featured ? "" : "line-clamp-2"} ${inList ? "max-sm:hidden" : ""}`}>{b.description}</p>}

      <ContactButtons
        businessId={b.id}
        phone={b.phone}
        website={b.website}
        bookingUrl={b.bookingUrl}
        directions={directionsUrl(b)}
        closedForGood={b.status === "closed"}
        size={featured ? "lg" : "md"}
        compact={inList}
      />

      <HoursFreshness b={b} />
    </article>
  );
}
