import { describe, expect, it } from "vitest";
import { hoursFromProposal, parseBusinessForm, parseEventForm, sameName, slugify } from "@/lib/submissionRules";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

const ctx = { categories: ["food-drink", "shopping"], hoods: ["downtown"] };
const goodBusiness = { relationship: "neighbour", name: "Joe's Pizza", category: "food-drink", street: "12 Mill Street" };

describe("parseBusinessForm", () => {
  it("accepts the minimum and leaves hours unknown", () => {
    const { proposal, errors } = parseBusinessForm(form(goodBusiness), ctx);
    expect(errors).toEqual([]);
    expect(proposal).toEqual({ name: "Joe's Pizza", category: "food-drink", street: "12 Mill Street", relationship: "neighbour" });
    expect(hoursFromProposal(proposal)).toBeNull();
  });

  it("uses the edit rules for contact details", () => {
    const { errors } = parseBusinessForm(form({ ...goodBusiness, phone: "call me", website: "joes.ca" }), ctx);
    expect(errors.join(" ")).toMatch(/phone number/);
    expect(errors.join(" ")).toMatch(/https:\/\//);
  });

  it("needs a real category, street and relationship", () => {
    const { errors } = parseBusinessForm(form({ name: "Joe's Pizza", category: "nope", street: "www.joes.ca" }), ctx);
    expect(errors).toHaveLength(3);
  });

  it("takes all seven days of hours when the box is ticked", () => {
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    const hours = Object.fromEntries(days.flatMap((d) => (d === "sun" ? [[`hours_${d}_mode`, "closed"]] : [[`hours_${d}_mode`, "open"], [`hours_${d}_open`, "11:00"], [`hours_${d}_close`, "21:00"]])));
    const { proposal, errors } = parseBusinessForm(form({ ...goodBusiness, change_hours: "on", ...hours }), ctx);
    expect(errors).toEqual([]);
    const week = hoursFromProposal(proposal)!;
    expect(week.mon).toEqual([["11:00", "21:00"]]);
    expect(week.sun).toEqual([]);
  });
});

describe("names", () => {
  it("makes readable ids", () => {
    expect(slugify("Bannock Bakehouse & Café")).toBe("bannock-bakehouse-and-cafe");
  });
  it("spots the same business written differently", () => {
    expect(sameName("The Thistle & Thorn", "thistle and thorn")).toBe(true);
    expect(sameName("Joe's Pizza", "Joe's Pasta")).toBe(false);
  });
});

describe("parseEventForm", () => {
  const ectx = { today: "2026-11-29", timeZone: "America/Toronto", organizers: ["bannock-bakehouse"] };
  const good = { title: "Winter Market", type: "market", date: "2026-12-12", start: "09:00", end: "13:00", where: "Legion Hall", cost: "free" };

  it("turns local times into Toronto times", () => {
    const { proposal, errors } = parseEventForm(form(good), ectx);
    expect(errors).toEqual([]);
    expect(proposal.starts).toBe("2026-12-12T09:00-05:00");
    expect(proposal.ends).toBe("2026-12-12T13:00-05:00");
    expect(proposal.is_free).toBe(true);
  });

  it("runs past midnight when it ends earlier than it starts", () => {
    const { proposal } = parseEventForm(form({ ...good, start: "21:00", end: "01:00" }), ectx);
    expect(proposal.ends).toBe("2026-12-13T01:00-05:00");
  });

  it("refuses past dates, missing prices and someone else's business", () => {
    const { errors } = parseEventForm(form({ ...good, date: "2026-11-01", cost: "paid", organizer: "riverside-pharmacy" }), ectx);
    expect(errors.join(" ")).toMatch(/already passed/);
    expect(errors.join(" ")).toMatch(/ticket price/);
    expect(errors.join(" ")).toMatch(/your businesses/);
  });

  it("stores a paid event's price and leaves 'other' untyped", () => {
    const { proposal } = parseEventForm(form({ ...good, type: "other", cost: "paid", price: "12.5" }), ectx);
    expect(proposal.price).toBe(12.5);
    expect(proposal.is_free).toBe(false);
    expect("type" in proposal).toBe(false);
  });
});
