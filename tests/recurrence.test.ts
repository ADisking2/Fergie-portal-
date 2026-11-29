import { describe, expect, it } from "vitest";
import { describeRecurrence, nextOccurrence, occurrenceDates, offsetAt } from "@/lib/recurrence";

const TZ = "America/Toronto";

describe("offsetAt", () => {
  it("knows Toronto's offset either side of DST", () => {
    expect(offsetAt("2026-07-10", "19:00", TZ)).toBe("-04:00");
    expect(offsetAt("2026-12-10", "19:00", TZ)).toBe("-05:00");
    expect(offsetAt("2026-11-01", "08:00", TZ)).toBe("-05:00"); // the change day, after 2 a.m.
  });
});

describe("occurrences", () => {
  const market = { freq: "weekly" as const, by_day: ["Sa"], from: "2026-11-07", until: "2027-04-24", except: ["2026-12-26"] };

  it("walks weekly dates and skips exceptions", () => {
    expect(occurrenceDates(market, "2026-12-15", 3)).toEqual(["2026-12-19", "2027-01-02", "2027-01-09"]);
  });

  it("handles 'last Sunday' and 'second Tuesday' monthly rules", () => {
    expect(occurrenceDates({ freq: "monthly", by_month_week: "last-Su", from: "2026-05-31", until: "2026-09-27" }, "2026-06-01", 2)).toEqual(["2026-06-28", "2026-07-26"]);
    expect(occurrenceDates({ freq: "monthly", by_month_week: "2-Tu", from: "2026-01-13", until: null }, "2026-11-28", 2)).toEqual(["2026-12-08", "2027-01-12"]);
  });

  it("finds the next market after today, at the same local time, in winter time", () => {
    const e = { starts: "2026-11-21T08:00-05:00", ends: "2026-11-21T12:00-05:00", recurrence: market };
    const o = nextOccurrence(e, TZ, new Date("2026-11-28T18:00:00Z")); // Sat 1 p.m. Toronto: today's has ended
    expect(o?.start).toBe("2026-12-05T08:00-05:00");
    expect(new Date(o!.end!).getTime() - new Date(o!.start).getTime()).toBe(4 * 3600_000);
  });

  it("returns null when a series is over, and the event itself when it isn't recurring", () => {
    expect(nextOccurrence({ starts: "2026-05-31T10:00-04:00", ends: null, recurrence: { freq: "monthly", by_month_week: "last-Su", from: "2026-05-31", until: "2026-09-27" } }, TZ, new Date("2026-11-28T12:00:00Z"))).toBeNull();
    expect(nextOccurrence({ starts: "2026-12-01T19:00-05:00", ends: null, recurrence: null }, TZ)?.start).toBe("2026-12-01T19:00-05:00");
  });

  it("describes rules in plain words", () => {
    expect(describeRecurrence(market)).toBe("Every Saturday");
    expect(describeRecurrence({ freq: "monthly", by_month_week: "last-Su", from: "", until: null })).toBe("Last Sunday of the month");
  });
});
