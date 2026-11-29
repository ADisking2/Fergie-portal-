// Opening hours, worked out in the town's own time zone.
//
// Rules, straight from the seed format:
// - hours: mon..sun -> list of [open, close] in 24h time. [] = closed that day.
//   null = unknown, and we never guess.
// - A close time at or before the open time runs past midnight into the next day.
// - hours_exceptions override a single date (closed, or special hours).
// - seasonal: closed outside open_from..open_to (MM-DD, may wrap the new year).
// - status "closed" means the business has closed for good.
//
// Everything works on local wall-clock dates, so daylight-saving changes don't
// shift anything.

export type Range = [string, string];
export type WeeklyHours = Record<string, Range[]>;
export type HoursException = { date: string; closed?: boolean; hours?: Range[]; note?: string };
export type Seasonal = { open_from: string; open_to: string };

export type HoursInput = {
  status: string;
  hours: unknown;
  hoursExceptions: unknown;
  seasonal: unknown;
  hoursNote?: string | null;
};

export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_NAMES: Record<DayKey, string> = {
  sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday",
};
export const WEEK_ORDER: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const overnight = ([o, c]: Range) => toMin(c) <= toMin(o);

/** Local date (YYYY-MM-DD) and minutes past midnight for an instant, in a time zone. */
export function localNow(now: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** Local timestamp string (no offset), the format activity rows use. */
export function localTimestamp(now: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const dayKeyOf = (date: string): DayKey => DAY_KEYS[new Date(`${date}T12:00:00Z`).getUTCDay()];

function inSeason(date: string, s: Seasonal) {
  const mmdd = date.slice(5);
  return s.open_from <= s.open_to ? mmdd >= s.open_from && mmdd <= s.open_to : mmdd >= s.open_from || mmdd <= s.open_to;
}

type DaySchedule =
  | { kind: "unknown" }
  | { kind: "closed"; reason: "permanent" | "season" | "exception" | "weekly"; note?: string }
  | { kind: "open"; ranges: Range[]; note?: string };

/** What the listing says about one local date. */
export function scheduleFor(b: HoursInput, date: string): DaySchedule {
  if (b.status === "closed") return { kind: "closed", reason: "permanent" };
  const seasonal = b.seasonal as Seasonal | null;
  if (seasonal && !inSeason(date, seasonal)) return { kind: "closed", reason: "season" };
  const ex = ((b.hoursExceptions as HoursException[] | null) ?? []).find((e) => e.date === date);
  if (ex?.closed) return { kind: "closed", reason: "exception", note: ex.note };
  if (ex?.hours?.length) return { kind: "open", ranges: ex.hours, note: ex.note };
  const hours = b.hours as WeeklyHours | null;
  if (!hours) return { kind: "unknown" };
  const ranges = hours[dayKeyOf(date)] ?? [];
  return ranges.length ? { kind: "open", ranges } : { kind: "closed", reason: "weekly" };
}

export type NextOpen = { date: string; time: string; daysAway: number };

export type OpenStatus =
  | { kind: "closed_permanently" }
  | { kind: "unknown"; note?: string }
  | { kind: "open"; closesAt: string; closesDaysAway: number; note?: string }
  | { kind: "closed"; nextOpen: NextOpen | null; reason: "season" | "exception" | "weekly" | "between"; note?: string; seasonOpensFrom?: string };

/** Open or closed at an instant, and when that changes. */
export function openStatus(b: HoursInput, timeZone: string, now = new Date()): OpenStatus {
  if (b.status === "closed") return { kind: "closed_permanently" };
  const { date, minutes } = localNow(now, timeZone);
  const today = scheduleFor(b, date);
  const yesterday = scheduleFor(b, addDays(date, -1));

  // Still inside last night's past-midnight range?
  if (yesterday.kind === "open") {
    for (const r of yesterday.ranges) {
      if (overnight(r) && minutes < toMin(r[1])) return { kind: "open", closesAt: r[1], closesDaysAway: 0, note: yesterday.note };
    }
  }

  if (today.kind === "unknown") return { kind: "unknown", note: b.hoursNote ?? undefined };

  if (today.kind === "open") {
    for (const r of today.ranges) {
      const [o, c] = [toMin(r[0]), toMin(r[1])];
      if (overnight(r) ? minutes >= o : minutes >= o && minutes < c)
        return { kind: "open", closesAt: r[1], closesDaysAway: overnight(r) ? 1 : 0, note: today.note };
    }
  }

  const reason = today.kind === "closed" ? today.reason : "between";
  const seasonal = b.seasonal as Seasonal | null;
  return {
    kind: "closed",
    nextOpen: nextOpening(b, date, minutes),
    reason: reason === "permanent" ? "weekly" : reason,
    note: today.note,
    seasonOpensFrom: reason === "season" ? seasonal?.open_from : undefined,
  };
}

/** First opening after (date, minutes), looking up to a year ahead for seasonal places. */
export function nextOpening(b: HoursInput, date: string, minutes: number): NextOpen | null {
  for (let i = 0; i <= 366; i++) {
    const d = addDays(date, i);
    const s = scheduleFor(b, d);
    if (s.kind === "unknown") return null; // can't say without guessing
    if (s.kind !== "open") continue;
    const starts = s.ranges.map((r) => r[0]).sort().find((o) => i > 0 || toMin(o) > minutes);
    if (starts) return { date: d, time: starts, daysAway: i };
  }
  return null;
}

// ---------- Words ----------

/** 7:00 -> "7 a.m.", 17:30 -> "5:30 p.m.", 00:00 -> "midnight". */
export function formatTime(t: string) {
  const h = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  if (h === 0 && m === "00") return "midnight";
  if (h === 12 && m === "00") return "noon";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m === "00" ? "" : `:${m}`} ${h < 12 ? "a.m." : "p.m."}`;
}

export const formatRanges = (ranges: Range[]) => ranges.map(([o, c]) => `${formatTime(o)} to ${formatTime(c)}`).join(", ");

function dayWord(n: NextOpen) {
  if (n.daysAway === 0) return "today";
  if (n.daysAway === 1) return "tomorrow";
  if (n.daysAway < 7) return DAY_NAMES[dayKeyOf(n.date)];
  return new Date(`${n.date}T12:00:00Z`).toLocaleDateString("en-CA", { month: "long", day: "numeric", timeZone: "UTC" });
}

/** Headline, e.g. "Open now" / "Closed now". */
export function statusHeadline(s: OpenStatus): string {
  switch (s.kind) {
    case "open": return "Open now";
    case "closed": return s.reason === "season" ? "Closed for the season" : "Closed now";
    case "closed_permanently": return "Permanently closed";
    case "unknown": return s.note ? s.note : "Hours unknown";
  }
}

/** Follow-up line, e.g. "Closes at 5 p.m." / "Opens Tuesday at 7 a.m." */
export function statusDetail(s: OpenStatus): string | null {
  switch (s.kind) {
    case "open":
      return `Closes at ${formatTime(s.closesAt)}${s.closesDaysAway ? " (after midnight)" : ""}${s.note ? `. ${s.note}` : ""}`;
    case "closed": {
      const why = s.reason === "exception" && s.note ? `${s.note}. ` : "";
      return s.nextOpen ? `${why}Opens ${dayWord(s.nextOpen)} at ${formatTime(s.nextOpen.time)}` : why || null;
    }
    case "closed_permanently":
      return null;
    case "unknown":
      return s.note ? "Call ahead to check hours" : "Call ahead to check";
  }
}

/** A whole-sentence answer, e.g. "Riverside Pharmacy is closed now. Opens tomorrow at 11 a.m." */
export function answerSentence(name: string, s: OpenStatus): string {
  const detail = statusDetail(s);
  const tail = detail ? ` ${detail}${detail.endsWith(".") ? "" : "."}` : "";
  switch (s.kind) {
    case "open":
      return `${name} is open now.${tail}`;
    case "closed":
      return `${name} is ${s.reason === "season" ? "closed for the season" : "closed now"}.${tail}`;
    case "closed_permanently":
      return `${name} has closed for good.`;
    case "unknown":
      return `We don't know ${name}'s hours.${tail}`;
  }
}

/** Short one-liner for list cards. */
export function statusLine(s: OpenStatus) {
  const d = statusDetail(s);
  return d ? `${statusHeadline(s)} · ${d}` : statusHeadline(s);
}

/** Hours for a given weekday, for "open Saturday?" style questions. */
export function hoursOnDay(b: HoursInput, day: DayKey): string {
  if (b.status === "closed") return "Permanently closed";
  const hours = b.hours as WeeklyHours | null;
  if (!hours) return b.hoursNote ?? "Hours unknown";
  const r = hours[day] ?? [];
  return r.length ? formatRanges(r) : "Closed";
}
