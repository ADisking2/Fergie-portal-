import { describe, expect, it } from "vitest";
import { applyProposal, parseEditForm, type Current } from "@/lib/edits";

const week = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, [["07:00", "17:00"]]]));
const cur: Current = {
  description: "Bread and tarts.",
  phone: "+1-519-555-0102",
  website: "https://bakery.example",
  bookingUrl: null,
  hoursNote: null,
  hours: week,
  ownerContent: { text: "Since 2009.", edited: "2026-11-02", edited_by: "u_demo_owner" },
  sources: [{ fields: ["hours"], source: "seed import", as_of: "2025-03-01" }],
};

function form(fields: Record<string, string>) {
  const f = new FormData();
  const base = { description: cur.description!, phone: cur.phone!, website: cur.website!, booking_url: "", hours_note: "" };
  for (const [k, v] of Object.entries({ ...base, ...fields })) f.set(k, v);
  return f;
}

describe("parseEditForm", () => {
  it("only proposes what changed", () => {
    const { proposal, errors } = parseEditForm(form({ phone: "+1-519-555-0199" }), cur, { owner: false });
    expect(errors).toEqual([]);
    expect(proposal).toEqual({ phone: "+1-519-555-0199" });
  });

  it("rejects bad links and phone numbers", () => {
    const { errors } = parseEditForm(form({ website: "not a url", phone: "call me" }), cur, { owner: false });
    expect(errors).toHaveLength(2);
  });

  it("compares hours only when asked, and needs every day set", () => {
    const f = form({ change_hours: "on", hours_mon_mode: "closed" });
    for (const d of ["tue", "wed", "thu", "fri", "sat", "sun"]) {
      f.set(`hours_${d}_mode`, "open");
      f.set(`hours_${d}_open`, "07:00");
      f.set(`hours_${d}_close`, "17:00");
    }
    expect(parseEditForm(f, cur, { owner: false }).proposal).toEqual({ "hours.mon": [] });
    f.delete("hours_sun_mode");
    expect(parseEditForm(f, cur, { owner: false }).errors[0]).toContain("sun");
  });

  it("only lets owners change their own words", () => {
    expect(parseEditForm(form({ owner_content: "New" }), cur, { owner: false }).proposal).toEqual({});
    expect(parseEditForm(form({ owner_content: "New" }), cur, { owner: true }).proposal).toEqual({ owner_content: "New" });
  });
});

describe("applyProposal", () => {
  const by = { source: "verified owner", userId: "u_demo_owner", today: "2026-11-28" };

  it("applies seed-format edits and records a fresh source", () => {
    const out = applyProposal(cur, { "hours.mon": [], website: "https://new.example" }, by);
    expect(out.hours?.mon).toEqual([]);
    expect(out.hours?.tue).toEqual([["07:00", "17:00"]]);
    expect(out.website).toBe("https://new.example");
    expect(out.lastUpdated).toBe("2026-11-28");
    expect(out.sources.at(-1)).toEqual({ fields: ["hours", "website"], source: "verified owner", as_of: "2026-11-28" });
  });

  it("won't invent six days of hours from one", () => {
    const out = applyProposal({ ...cur, hours: null }, { "hours.mon": [["11:30", "21:00"]] }, by);
    expect(out.hours).toBeUndefined();
    expect(out.sources).toHaveLength(1); // no "hours updated" claim added
  });

  it("stamps the owner's words with the date and editor", () => {
    expect(applyProposal(cur, { owner_content: "Hi" }, by).ownerContent).toEqual({ text: "Hi", edited: "2026-11-28", edited_by: "u_demo_owner" });
  });
});
