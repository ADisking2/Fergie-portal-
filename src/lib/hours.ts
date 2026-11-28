// Today's hours for a business, in the town's time zone. Never guesses:
// null hours stay "unknown".
export type Hours = Record<string, [string, string][]> | null;
type Exception = { date: string; closed?: boolean; hours?: [string, string][]; note?: string };
type Seasonal = { open_from: string; open_to: string } | null;

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

function localParts(now: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, mmdd: `${p.month}-${p.day}`, weekday: p.weekday.slice(0, 3).toLowerCase() };
}

function inSeason(mmdd: string, s: NonNullable<Seasonal>) {
  return s.open_from <= s.open_to ? mmdd >= s.open_from && mmdd <= s.open_to : mmdd >= s.open_from || mmdd <= s.open_to;
}

export type TodayHours =
  | { kind: "unknown" }
  | { kind: "closed_permanently" }
  | { kind: "out_of_season"; opensFrom: string }
  | { kind: "closed_today"; note?: string }
  | { kind: "open_today"; ranges: [string, string][]; note?: string };

export function todayHours(
  b: { status: string; hours: unknown; hoursExceptions: unknown; seasonal: unknown },
  timeZone: string,
  now = new Date(),
): TodayHours {
  if (b.status === "closed") return { kind: "closed_permanently" };
  const { date, mmdd, weekday } = localParts(now, timeZone);
  const seasonal = b.seasonal as Seasonal;
  if (seasonal && !inSeason(mmdd, seasonal)) return { kind: "out_of_season", opensFrom: seasonal.open_from };
  const ex = ((b.hoursExceptions as Exception[]) ?? []).find((e) => e.date === date);
  if (ex?.closed) return { kind: "closed_today", note: ex.note };
  if (ex?.hours?.length) return { kind: "open_today", ranges: ex.hours, note: ex.note };
  const hours = b.hours as Hours;
  if (!hours) return { kind: "unknown" };
  const day = DAYS.find((d) => d === weekday) ?? "mon";
  const ranges = hours[day] ?? [];
  return ranges.length ? { kind: "open_today", ranges } : { kind: "closed_today" };
}

export function describeToday(t: TodayHours): string {
  switch (t.kind) {
    case "unknown": return "Hours unknown";
    case "closed_permanently": return "Permanently closed";
    case "out_of_season": return `Closed for the season (opens ${t.opensFrom})`;
    case "closed_today": return t.note ? `Closed today: ${t.note}` : "Closed today";
    case "open_today": return `Today ${t.ranges.map(([o, c]) => `${o}–${c}`).join(", ")}${t.note ? ` (${t.note})` : ""}`;
  }
}
