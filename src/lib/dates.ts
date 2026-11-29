import { formatTime, localTimestamp } from "./hours";

/** "Nov 19" this year, "Nov 19, 2025" otherwise. Input is a Toronto-local timestamp. */
export function shortDate(local: string, now = new Date()) {
  const d = new Date(`${local.slice(0, 10)}T12:00:00Z`);
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear();
  return d.toLocaleDateString("en-CA", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" });
}

/** "Nov 19 at 7:42 a.m." */
export function dateTime(local: string) {
  const [h, m] = local.slice(11, 16).split(":").map(Number);
  const time = Number.isNaN(h) ? "" : ` at ${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
  return `${shortDate(local)}${time}`;
}

/** An instant as Fergie time, written the way business hours are: "8 a.m.", "12:30 p.m.", "noon". */
export function clockTime(iso: string, timeZone: string) {
  return formatTime(localTimestamp(new Date(iso), timeZone).slice(11, 16));
}

/** "Sat, Nov 28 · 8 a.m.", with the year when it isn't this year. */
export function eventWhen(iso: string, timeZone: string, now = new Date()) {
  const local = localTimestamp(new Date(iso), timeZone);
  const sameYear = local.slice(0, 4) === localTimestamp(now, timeZone).slice(0, 4);
  const day = new Date(`${local.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-CA", {
    weekday: "short", month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC",
  });
  return `${day} · ${clockTime(iso, timeZone)}`;
}

/** The parts of an event's date for a calendar tile: "Dec", "9", "Wed", plus the year when it isn't this year. */
export function eventDay(iso: string, timeZone: string, now = new Date()) {
  const local = localTimestamp(new Date(iso), timeZone);
  const d = new Date(`${local.slice(0, 10)}T12:00:00Z`);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-CA", { ...o, timeZone: "UTC" });
  const sameYear = local.slice(0, 4) === localTimestamp(now, timeZone).slice(0, 4);
  return {
    month: part({ month: "short" }).replace(".", ""),
    day: String(d.getUTCDate()),
    weekday: part({ weekday: "short" }).replace(".", ""),
    year: sameYear ? null : local.slice(0, 4),
    /** "Wed, Dec 9" (with the year when needed), for screen readers. */
    label: part({ weekday: "short", month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) }),
  };
}
