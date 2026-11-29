import Link from "next/link";
import type { BusinessListItem } from "@/lib/businesses";
import { describeSource, isStale, sourceFor } from "@/lib/facts";
import { DAY_NAMES, hoursOnDay, type DayKey } from "@/lib/hours";
import { directionsUrl } from "@/lib/links";
import { ContactButtons } from "./ContactButtons";
import { StatusSign } from "./StatusSign";

export function HoursFreshness({ b }: { b: Pick<BusinessListItem, "sources" | "hours"> }) {
  const src = sourceFor(b.sources, "hours");
  if (!b.hours && !src) return null;
  return (
    <p className="text-sm text-ink-soft">
      {src ? <>Hours from {describeSource(src)}.</> : "No source recorded for these hours."}
      {b.hours !== null && isStale(src?.as_of) && <span className="font-semibold text-brick-dark"> May be out of date: call ahead.</span>}
    </p>
  );
}

export function BusinessCard({
  b,
  day,
  featured = false,
}: {
  b: BusinessListItem;
  day?: DayKey | null;
  featured?: boolean;
}) {
  return (
    <article
      className={`flex flex-col gap-3 rounded-xl border bg-white p-4 ${featured ? "border-2 border-river shadow-sm sm:p-5" : "border-stone-200"}`}
    >
      <div className="flex flex-col gap-0.5">
        <h3 className={`font-serif font-semibold leading-snug ${featured ? "text-2xl" : "text-xl"}`}>
          <Link href={`/business/${b.id}`} prefetch={false} className="text-ink underline-offset-4 hover:text-river hover:underline">
            {b.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-soft">
          {b.subcategory ?? b.categoryName}
          {b.street ? ` · ${b.street}` : ""}
        </p>
      </div>

      <StatusSign status={b.open} size={featured ? "lg" : "md"} />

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
