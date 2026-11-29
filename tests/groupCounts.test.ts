import { describe, expect, it } from "vitest";
import { customerFigures } from "@/lib/groupCounts";

const cells = (calls: number, directions: number, website: number, booking: number) => [
  { label: "Calls", n: calls },
  { label: "Directions", n: directions },
  { label: "Website visits", n: website },
  { label: "Bookings", n: booking },
];

describe("customer counts for owners", () => {
  it("shows everything when no group is small", () => {
    const r = customerFigures(cells(12, 7, 9, 0));
    expect(r.total).toBe("28");
    expect(r.tiles.map((t) => t.value)).toEqual(["12", "7", "9", "0"]);
  });

  it("pools two small groups when together they reach 5 (Bannock Bakehouse: 4 calls, 4 website)", () => {
    const r = customerFigures(cells(4, 7, 4, 0));
    expect(r.total).toBe("15");
    expect(r.tiles).toContainEqual({ label: "Calls and website visits", value: "8" });
    expect(r.tiles.some((t) => t.label === "Calls")).toBe(false);
  });

  it("rounds the total when one small group can't be pooled, so it can't be subtracted out", () => {
    const r = customerFigures(cells(3, 7, 9, 0));
    expect(r.total).toBe("About 20");
    expect(r.tiles).toContainEqual({ label: "Calls", value: "Fewer than 5" });
    expect(r.tiles.some((t) => t.value === "3")).toBe(false);
  });

  it("hides a tiny total", () => {
    expect(customerFigures(cells(2, 0, 1, 0)).total).toBe("Fewer than 5");
  });
});
