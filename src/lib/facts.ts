// Where each fact on a listing came from, and how fresh it is.
// Uses the seed's `sources` list ({ fields, source, as_of }) as-is.

export type Source = { fields: string[]; source: string; as_of: string };

export const STALE_DAYS = 90;

/** The newest source that covers a field, or null if none is recorded. */
export function sourceFor(sources: unknown, field: string): Source | null {
  const list = (sources as Source[] | null) ?? [];
  return list.filter((s) => s.fields.includes(field)).sort((a, b) => b.as_of.localeCompare(a.as_of))[0] ?? null;
}

export function daysSince(date: string, now = new Date()) {
  return Math.floor((now.getTime() - new Date(`${date}T12:00:00Z`).getTime()) / 86_400_000);
}

export const isStale = (date: string | null | undefined, now = new Date()) => !date || daysSince(date, now) > STALE_DAYS;

/** For known hours older than 90 days: the date they were last confirmed ("" if never). Otherwise null. */
export function staleHoursSince(sources: unknown, hours: unknown, now = new Date()): string | null {
  if (hours === null || hours === undefined) return null;
  const src = sourceFor(sources, "hours");
  return isStale(src?.as_of, now) ? (src?.as_of ?? "") : null;
}

export function formatDate(d: string) {
  return new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-CA", {
    year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
  });
}

// Plain-language names for the seed's source labels. The raw label stays in
// the data, the API and JSON-LD; this is only how a page reads to a resident.
const SOURCE_NAMES: Record<string, string> = { "seed import": "the town's original listings" };
export const sourceName = (s: string) => SOURCE_NAMES[s] ?? s;

/** "verified owner, Nov 2, 2026" */
export const describeSource = (s: Source) => `${sourceName(s.source)}, ${formatDate(s.as_of).replace(/ /g, "\u00a0")}`;
