import type { BusinessListItem } from "@/lib/businesses";
import { describeToday, todayHours } from "@/lib/hours";

const STALE_DAYS = 90;

function formatDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" });
}

export function BusinessCard({ b, timeZone }: { b: BusinessListItem; timeZone: string }) {
  const today = todayHours(b, timeZone);
  const sources = (b.sources as { fields: string[]; source: string; as_of: string }[]) ?? [];
  // Several sources can cover hours; the newest one is the one that counts.
  const hoursSource = sources
    .filter((s) => s.fields.includes("hours"))
    .sort((a, b) => b.as_of.localeCompare(a.as_of))[0];
  const checked = hoursSource?.as_of ?? b.lastUpdated;
  const stale = b.hours !== null && (!checked || (Date.now() - new Date(checked).getTime()) / 86_400_000 > STALE_DAYS);

  const statusTone =
    today.kind === "open_today"
      ? "border-moss/40 bg-moss/10 text-moss"
      : today.kind === "unknown"
        ? "border-stone-300 bg-stone-100 text-ink-soft"
        : "border-brick/40 bg-brick/10 text-brick-dark";

  return (
    <article className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-serif text-xl font-semibold leading-snug text-ink">{b.name}</h3>
        {b.subcategory && <span className="text-sm text-ink-soft">{b.subcategory}</span>}
      </div>

      <p className={`self-start rounded-md border px-2 py-0.5 text-sm font-medium ${statusTone}`}>{describeToday(today)}</p>

      {b.description && <p className="text-ink-soft">{b.description}</p>}

      {b.street && <p className="text-sm text-ink">{b.street}</p>}

      <div className="flex flex-wrap gap-2 pt-1">
        {b.phone && b.status !== "closed" && (
          <a href={`tel:${b.phone}`} className="inline-flex min-h-11 items-center rounded-lg bg-river px-4 font-medium text-white hover:bg-river-dark">
            Call
          </a>
        )}
        {b.website && (
          <a
            href={b.website}
            rel="noopener"
            className="inline-flex min-h-11 items-center rounded-lg border border-river px-4 font-medium text-river hover:bg-river/5"
          >
            Website
          </a>
        )}
      </div>

      <p className="text-xs text-ink-soft">
        {hoursSource ? `Hours: ${hoursSource.source}, ${formatDate(hoursSource.as_of)}. ` : ""}
        {b.lastUpdated ? `Listing updated ${formatDate(b.lastUpdated)}.` : ""}
        {stale && <span className="font-medium text-brick-dark"> Hours may be out of date.</span>}
      </p>
    </article>
  );
}
