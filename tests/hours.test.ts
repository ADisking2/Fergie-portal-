import { describe, expect, it } from "vitest";
import { formatTime, openStatus, statusDetail, statusHeadline, type HoursInput } from "@/lib/hours";

const TZ = "America/Toronto";
// Toronto is UTC-5 in winter (EST) and UTC-4 in summer (EDT).
const at = (local: string, offset = "-05:00") => new Date(`${local}${offset}`);

const week = (open: string, close: string, closedDays: string[] = []) =>
  Object.fromEntries(
    ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, closedDays.includes(d) ? [] : [[open, close]]]),
  );

const bakery: HoursInput = {
  status: "open",
  hours: week("07:00", "17:00", ["mon", "sun"]),
  hoursExceptions: [{ date: "2026-12-25", closed: true, note: "Christmas Day" }],
  seasonal: null,
};

describe("openStatus", () => {
  it("is open inside today's hours, with the closing time", () => {
    const s = openStatus(bakery, TZ, at("2026-11-27T10:00")); // Friday
    expect(s).toMatchObject({ kind: "open", closesAt: "17:00" });
    expect(statusDetail(s)).toBe("Closes at 5 p.m.");
  });

  it("is closed after hours and says when it opens next", () => {
    const s = openStatus(bakery, TZ, at("2026-11-28T18:00")); // Saturday evening
    expect(s.kind).toBe("closed");
    // Sunday and Monday closed, so next is Tuesday.
    expect(statusDetail(s)).toBe("Opens Tuesday at 7 a.m.");
  });

  it("says 'today' when it opens later the same day", () => {
    expect(statusDetail(openStatus(bakery, TZ, at("2026-11-27T06:00")))).toBe("Opens today at 7 a.m.");
  });

  it("applies a holiday closure", () => {
    const s = openStatus(bakery, TZ, at("2026-12-25T10:00"));
    expect(s).toMatchObject({ kind: "closed", reason: "exception" });
    expect(statusDetail(s)).toContain("Christmas Day");
  });

  it("handles past-midnight hours from the night before", () => {
    const pub: HoursInput = { status: "open", hours: { ...week("11:00", "23:00"), fri: [["11:00", "01:00"]] }, hoursExceptions: [], seasonal: null };
    expect(openStatus(pub, TZ, at("2026-11-28T00:30"))).toMatchObject({ kind: "open", closesAt: "01:00" }); // Sat 00:30
    expect(openStatus(pub, TZ, at("2026-11-28T01:30")).kind).toBe("closed");
    expect(openStatus(pub, TZ, at("2026-11-27T23:30"))).toMatchObject({ kind: "open", closesDaysAway: 1 });
  });

  it("treats a 00:00 close as midnight", () => {
    const pizza: HoursInput = { status: "open", hours: week("16:00", "00:00"), hoursExceptions: [], seasonal: null };
    expect(openStatus(pizza, TZ, at("2026-11-27T23:59")).kind).toBe("open");
    expect(formatTime("00:00")).toBe("midnight");
  });

  it("never guesses unknown hours", () => {
    const s = openStatus({ status: "open", hours: null, hoursExceptions: [], seasonal: null }, TZ, at("2026-11-27T10:00"));
    expect(s.kind).toBe("unknown");
    expect(statusHeadline(s)).toBe("Hours unknown");
  });

  it("shows 'By appointment' instead of unknown when that's the note", () => {
    const s = openStatus({ status: "open", hours: null, hoursExceptions: [], seasonal: null, hoursNote: "By appointment" }, TZ, at("2026-11-27T10:00"));
    expect(statusHeadline(s)).toBe("By appointment");
  });

  it("is closed out of season and opens on the season start", () => {
    const chips: HoursInput = { status: "open", hours: week("11:00", "20:00"), hoursExceptions: [], seasonal: { open_from: "04-15", open_to: "10-15" } };
    const s = openStatus(chips, TZ, at("2026-11-27T12:00"));
    expect(s).toMatchObject({ kind: "closed", reason: "season" });
    expect(statusHeadline(s)).toBe("Closed for the season");
    expect(statusDetail(s)).toBe("Opens April 15 at 11 a.m.");
  });

  it("handles a season that wraps the new year", () => {
    const curling: HoursInput = { status: "open", hours: week("09:00", "22:00"), hoursExceptions: [], seasonal: { open_from: "10-15", open_to: "03-31" } };
    expect(openStatus(curling, TZ, at("2027-01-10T12:00")).kind).toBe("open");
    expect(openStatus(curling, TZ, at("2026-07-10T12:00", "-04:00")).kind).toBe("closed");
  });

  it("reports a permanently closed business as such", () => {
    expect(openStatus({ ...bakery, status: "closed" }, TZ).kind).toBe("closed_permanently");
  });

  it("uses Toronto wall-clock time across the DST change (Nov 1, 2026)", () => {
    // 2026-11-01 is a Sunday; clocks fall back at 2 a.m. Use a Saturday-to-Monday check around it.
    const s1 = openStatus(bakery, TZ, new Date("2026-10-31T11:00:00Z")); // Sat 7 a.m. EDT -> open
    expect(s1.kind).toBe("open");
    const s2 = openStatus(bakery, TZ, new Date("2026-11-02T12:00:00Z")); // Mon 7 a.m. EST -> closed (Mon)
    expect(s2.kind).toBe("closed");
    expect(statusDetail(s2)).toBe("Opens tomorrow at 7 a.m.");
  });
});
