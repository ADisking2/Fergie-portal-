// Next occurrence of a seed event, in the town's time zone. Pure functions.
//
// Seed recurrence shapes:
//   { freq: "weekly",  by_day: ["Sa"], from, until|null, except: [dates] }
//   { freq: "monthly", by_month_week: "last-Su" | "2-Tu", from, until|null, except }
// An event's own `starts` gives the time of day and the first date.

import { addDays, localNow } from "./hours";

export type Recurrence = {
  freq: "weekly" | "monthly";
  by_day?: string[];
  by_month_week?: string;
  from: string;
  until: string | null;
  except?: string[];
};

const DOW: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
const DOW_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const dowOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/** UTC offset of a zone at a local wall-clock time, e.g. "-05:00" or "-04:00". */
export function offsetAt(date: string, time: string, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" });
  const at = (ms: number) => {
    const name = fmt.formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    return name === "GMT" ? "+00:00" : name.slice(3);
  };
  // Read the offset at the wall-clock time taken as UTC, then once more at the
  // corrected instant, so dates either side of a DST change come out right.
  const wall = Date.parse(`${date}T${time}:00Z`);
  const toMs = (o: string) => (o[0] === "-" ? 1 : -1) * (Number(o.slice(1, 3)) * 60 + Number(o.slice(4, 6))) * 60000;
  const first = at(wall);
  return at(wall + toMs(first));
}

/** ISO string with the right Toronto offset for a local date and time. */
export const zonedIso = (date: string, time: string, timeZone: string) => `${date}T${time}${offsetAt(date, time, timeZone)}`;

function matchesMonthly(date: string, rule: string) {
  const [which, day] = rule.split("-");
  if (dowOf(date) !== DOW[day]) return false;
  const d = Number(date.slice(8, 10));
  if (which === "last") return Number(addDays(date, 7).slice(5, 7)) !== Number(date.slice(5, 7));
  return Math.ceil(d / 7) === Number(which);
}

/** All dates on/after `fromDate` (inclusive), up to `limit`, that the rule produces. */
export function occurrenceDates(r: Recurrence, fromDate: string, limit = 10): string[] {
  const out: string[] = [];
  let d = fromDate > r.from ? fromDate : r.from;
  const except = new Set(r.except ?? []);
  for (let i = 0; i < 800 && out.length < limit; i++, d = addDays(d, 1)) {
    if (r.until && d > r.until) break;
    const hit =
      r.freq === "weekly" ? (r.by_day ?? []).some((x) => DOW[x] === dowOf(d)) : r.by_month_week ? matchesMonthly(d, r.by_month_week) : false;
    if (hit && !except.has(d)) out.push(d);
  }
  return out;
}

export type Occurrence = { start: string; end: string | null };

/**
 * The occurrence a visitor cares about: the next one that hasn't ended.
 * One-off events return themselves (past or not).
 */
export function nextOccurrence(
  e: { starts: string; ends: string | null; recurrence: unknown },
  timeZone: string,
  now = new Date(),
): Occurrence | null {
  const r = e.recurrence as Recurrence | null;
  if (!r) return { start: e.starts, end: e.ends };
  const firstStart = new Date(e.starts);
  const duration = e.ends ? new Date(e.ends).getTime() - firstStart.getTime() : 0;
  const local = localNow(firstStart, timeZone);
  const time = `${String(Math.floor(local.minutes / 60)).padStart(2, "0")}:${String(local.minutes % 60).padStart(2, "0")}`;
  const today = localNow(now, timeZone).date;
  for (const d of occurrenceDates(r, addDays(today, -1), 5)) {
    const start = zonedIso(d, time, timeZone);
    const endMs = new Date(start).getTime() + duration;
    if ((duration ? endMs : new Date(start).getTime()) >= now.getTime()) {
      return { start, end: duration ? new Date(endMs).toISOString() : null };
    }
  }
  return null; // series has ended
}

/** "Every Saturday", "Last Sunday of the month", "Second Tuesday of the month" */
export function describeRecurrence(r: Recurrence) {
  if (r.freq === "weekly") {
    const days = (r.by_day ?? []).map((d) => DOW_NAMES[DOW[d]]);
    return `Every ${days.join(" and ")}`;
  }
  if (r.by_month_week) {
    const [which, day] = r.by_month_week.split("-");
    const ord: Record<string, string> = { "1": "First", "2": "Second", "3": "Third", "4": "Fourth", last: "Last" };
    return `${ord[which] ?? which} ${DOW_NAMES[DOW[day]]} of the month`;
  }
  return "Repeats";
}
