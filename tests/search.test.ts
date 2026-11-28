import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { closest, looksPersonal, needKey, parseQuery, scoreDocs, type SearchDoc } from "@/lib/search";

// Read-only use of the real seed, so tests match what residents see.
const seed = (f: string) => JSON.parse(readFileSync(path.join(__dirname, "..", "data", "seed", f), "utf8"));
const cats: Record<string, string> = Object.fromEntries(seed("categories.json").map((c: { id: string; name: string }) => [c.id, c.name]));
/* eslint-disable @typescript-eslint/no-explicit-any */
const docs: SearchDoc[] = seed("businesses.json").map((b: any) => ({
  id: b.id, name: b.name, subcategory: b.subcategory, categoryName: cats[b.category], tags: b.tags,
  description: b.description, neighbourhood: b.address?.neighbourhood, street: b.address?.street,
}));

const top = (q: string) =>
  scoreDocs(docs, parseQuery(q)).sort((a, b) => b.score - a.score || a.doc.name.localeCompare(b.doc.name)).map((s) => s.doc.id);

describe("parseQuery", () => {
  it("pulls the need out of a plain question", () => {
    expect(parseQuery("Is the pharmacy open?")).toMatchObject({ terms: ["pharmacy"], wantsOpen: true, day: null });
    expect(parseQuery("furnace repair open Saturday")).toMatchObject({ terms: ["furnace", "repair"], wantsOpen: true, day: "sat" });
  });
});

describe("search", () => {
  it("finds the pharmacy by name, kind, typo and plain question", () => {
    for (const q of ["Riverside Pharmacy", "pharmacy", "farmacy", "pharmasy", "is the pharmacy open?", "drugstore"])
      expect(top(q)[0], q).toBe("riverside-pharmacy");
  });

  it("finds furnace repair through tags and plurals", () => {
    expect(top("furnace")[0]).toBe("two-rivers-hvac");
    expect(top("furnace repair open saturday")[0]).toBe("two-rivers-hvac");
  });

  it("ranks a name match above a description mention", () => {
    expect(top("bakehouse")[0]).toBe("bannock-bakehouse");
  });

  it("returns nothing for something Fergie doesn't have", () => {
    expect(top("bike repair")).toEqual([]);
    expect(top("sushi")).toEqual([]);
  });

  it("offers real, close alternatives instead of a dead end", () => {
    const near = closest(docs, parseQuery("bike repair")).map((d) => `${d.name} ${d.subcategory}`.toLowerCase());
    expect(near.length).toBeGreaterThan(0);
    expect(near.every((s) => s.includes("repair"))).toBe(true);
  });
});

describe("looksPersonal", () => {
  it("drops phone numbers, emails and street addresses", () => {
    expect(looksPersonal("call 519 555 0123")).toBe(true);
    expect(looksPersonal("jane@example.com")).toBe(true);
    expect(looksPersonal("12 River Road")).toBe(true);
    expect(looksPersonal("bike repair")).toBe(false);
  });
});

describe("needKey", () => {
  it("groups the same need typed different ways", () => {
    expect(needKey("Bike repairs?")).toBe(needKey("bike repair"));
    expect(needKey("swimming lessons")).toBe(needKey("Swimming Lesson"));
    expect(needKey("dog groomer")).not.toBe(needKey("dog walker"));
  });
});
