// Add-to-calendar: an .ics file and a Google Calendar link. Pure functions.
import { localNow } from "./hours";
import type { Recurrence } from "./recurrence";

const ICS_DAY: Record<string, string> = { Su: "SU", Mo: "MO", Tu: "TU", We: "WE", Th: "TH", Fr: "FR", Sa: "SA" };

/** 2026-12-05T08:00-05:00 -> 20261205T080000 in the town's wall-clock time. */
function localStamp(iso: string, timeZone: string) {
  const d = new Date(iso);
  const { date, minutes } = localNow(d, timeZone);
  return `${date.replace(/-/g, "")}T${String(Math.floor(minutes / 60)).padStart(2, "0")}${String(minutes % 60).padStart(2, "0")}00`;
}
const utcStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function rrule(r: Recurrence | null): string | null {
  if (!r) return null;
  const until = r.until ? `;UNTIL=${r.until.replace(/-/g, "")}T235959Z` : "";
  if (r.freq === "weekly") return `FREQ=WEEKLY;BYDAY=${(r.by_day ?? []).map((d) => ICS_DAY[d]).join(",")}${until}`;
  if (r.by_month_week) {
    const [which, day] = r.by_month_week.split("-");
    return `FREQ=MONTHLY;BYDAY=${which === "last" ? "-1" : which}${ICS_DAY[day]}${until}`;
  }
  return null;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Lines longer than 75 octets are folded, as the iCalendar format requires.
const fold = (line: string) => line.match(/.{1,73}/g)!.join("\r\n ");

export type CalendarEvent = {
  id: string;
  title: string;
  description: string | null;
  start: string;
  end: string | null;
  location: string | null;
  url: string;
  recurrence: Recurrence | null;
  cancelled: boolean;
  host: string;
};

export function icsFor(e: CalendarEvent, timeZone: string, now = new Date()) {
  const end = e.end ?? new Date(new Date(e.start).getTime() + 3600_000).toISOString();
  const rule = rrule(e.recurrence);
  const ex = (e.recurrence?.except ?? []).map((d) => `EXDATE;TZID=${timeZone}:${d.replace(/-/g, "")}T${localStamp(e.start, timeZone).slice(9)}`);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${e.host}//Fergie Front Door//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.id}@${e.host}`,
    `DTSTAMP:${utcStamp(now.toISOString())}`,
    `DTSTART;TZID=${timeZone}:${localStamp(e.start, timeZone)}`,
    `DTEND;TZID=${timeZone}:${localStamp(end, timeZone)}`,
    ...(rule ? [`RRULE:${rule}`, ...ex] : []),
    `SUMMARY:${esc(e.title)}`,
    ...(e.description ? [`DESCRIPTION:${esc(`${e.description}\n\n${e.url}`)}`] : [`DESCRIPTION:${esc(e.url)}`]),
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
    `URL:${e.url}`,
    `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(e: CalendarEvent, timeZone: string) {
  const end = e.end ?? new Date(new Date(e.start).getTime() + 3600_000).toISOString();
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${utcStamp(e.start)}/${utcStamp(end)}`,
    details: `${e.description ?? ""}\n\n${e.url}`.trim(),
    ctz: timeZone,
  });
  if (e.location) p.set("location", e.location);
  const rule = rrule(e.recurrence);
  if (rule) p.set("recur", `RRULE:${rule}`);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
