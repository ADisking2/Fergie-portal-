import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { businessJsonLd, eventJsonLd, seasonWindow, type BusinessForLd } from "@/lib/jsonld";

/* eslint-disable @typescript-eslint/no-explicit-any */
const seed = JSON.parse(readFileSync(path.join(__dirname, "..", "data", "seed", "businesses.json"), "utf8"));
const ctx = { base: "https://fergie.example", townName: "Fergie", province: "ON", today: "2026-11-28" };
const toLd = (id: string): BusinessForLd => {
  const b = seed.find((x: any) => x.id === id);
  return {
    id: b.id, name: b.name, schemaType: b.schema_type, description: b.description, status: b.status,
    street: b.address.street, townName: b.address.town, province: b.address.province, lat: b.geo?.lat, lon: b.geo?.lon,
    phone: b.phone, website: b.website, bookingUrl: b.booking_url, social: b.social, hours: b.hours,
    hoursExceptions: b.hours_exceptions, seasonal: b.seasonal, priceLevel: b.price_level, cuisine: b.cuisine,
    languages: b.languages, foundedYear: b.founded_year, areaServed: b.area_served, payment: b.payment,
    attributes: b.attributes, deals: b.deals, lastUpdated: b.last_updated,
  };
};

describe("businessJsonLd", () => {
  it("describes the pharmacy with its type, address, geo and hours", () => {
    const ld: any = businessJsonLd(toLd("riverside-pharmacy"), ctx);
    expect(ld["@type"]).toBe("Pharmacy");
    expect(ld.address).toMatchObject({ "@type": "PostalAddress", streetAddress: "132 Market Square", addressLocality: "Fergie", addressCountry: "CA" });
    expect(ld.geo["@type"]).toBe("GeoCoordinates");
    expect(ld.telephone).toBe("+1-519-555-0133");
    expect(ld.openingHoursSpecification.length).toBeGreaterThan(0);
    for (const s of ld.openingHoursSpecification) expect(s.opens).toMatch(/^\d\d:\d\d$/);
  });

  it("groups days with the same hours and keeps closed days out", () => {
    const ld: any = businessJsonLd(toLd("bannock-bakehouse"), ctx);
    const days = ld.openingHoursSpecification.flatMap((s: any) => s.dayOfWeek);
    expect(days).not.toContain("Monday");
    expect(days).not.toContain("Sunday");
    expect(ld.specialOpeningHoursSpecification.find((s: any) => s.validFrom === "2026-12-25")).toMatchObject({ opens: "00:00", closes: "00:00" });
    expect(ld.servesCuisine).toEqual(["bakery"]);
    expect(ld.makesOffer[0]["@type"]).toBe("Offer");
  });

  it("leaves hours out when they're unknown, never guessing", () => {
    const id = seed.find((x: any) => x.hours === null && x.status === "open").id;
    expect((businessJsonLd(toLd(id), ctx) as any).openingHoursSpecification).toBeUndefined();
  });

  it("says a closed business is closed and gives no hours", () => {
    const ld: any = businessJsonLd(toLd("second-look-vintage"), ctx);
    expect(ld.description).toMatch(/^Permanently closed/);
    expect(ld.openingHoursSpecification).toBeUndefined();
  });

  it("dates seasonal hours to the coming season", () => {
    expect(seasonWindow({ open_from: "04-15", open_to: "10-15" }, "2026-11-28")).toEqual({ validFrom: "2027-04-15", validThrough: "2027-10-15" });
    expect(seasonWindow({ open_from: "10-15", open_to: "03-31" }, "2026-11-28")).toEqual({ validFrom: "2026-10-15", validThrough: "2027-03-31" });
    expect(seasonWindow({ open_from: "10-15", open_to: "03-31" }, "2027-02-01")).toEqual({ validFrom: "2026-10-15", validThrough: "2027-03-31" });
  });

  it("only uses valid-looking schema.org types and never emits empty values", () => {
    for (const b of seed) {
      const ld: any = businessJsonLd(toLd(b.id), ctx);
      for (const t of [ld["@type"]].flat()) expect(t).toMatch(/^[A-Z][A-Za-z]+$/);
      for (const v of Object.values(ld)) expect(v === null || v === undefined || (Array.isArray(v) && v.length === 0)).toBe(false);
    }
  });
});

describe("eventJsonLd", () => {
  const base = {
    id: "evt_001", title: "Santa Claus Parade", description: "Floats and the pipe band.", start: "2026-11-28T17:00-05:00",
    end: "2026-11-28T19:00-05:00", eventStatus: "scheduled", attendanceMode: "in_person", onlineUrl: null, isFree: true,
    tickets: [], capacity: null, ageRange: null, previousStarts: [], recurrence: null, rsvpUrl: null,
    venue: { name: "Market Square", street: "Market Square", lat: 43.7, lon: -80.37 }, locationText: null,
    organizer: { kind: "group", name: "Fergie Pipe Band" }, performers: [], parent: null, timeZone: "America/Toronto",
  };

  it("has the fields Google's event rich result needs", () => {
    const ld: any = eventJsonLd(base, ctx);
    expect(ld).toMatchObject({ "@type": "Event", name: "Santa Claus Parade", startDate: "2026-11-28T17:00-05:00" });
    expect(ld.location["@type"]).toBe("Place");
    expect(ld.location.address.streetAddress).toBe("Market Square");
    expect(ld.eventStatus).toBe("https://schema.org/EventScheduled");
    expect(ld.offers[0]).toMatchObject({ price: 0, priceCurrency: "CAD" });
    expect(ld.image).toBe("https://fergie.example/events/evt_001/opengraph-image");
  });

  it("maps cancellations, ticket prices and weekly schedules", () => {
    const ld: any = eventJsonLd(
      {
        ...base, eventStatus: "cancelled", isFree: false,
        tickets: [{ name: "Adult", price: 34, currency: "CAD", availability: "in_stock" }],
        recurrence: { freq: "weekly", by_day: ["Sa"], from: "2026-11-07", until: "2027-04-24", except: ["2026-12-26"] },
      },
      ctx,
    );
    expect(ld.eventStatus).toBe("https://schema.org/EventCancelled");
    expect(ld.offers[0]).toMatchObject({ price: 34, availability: "https://schema.org/InStock" });
    expect(ld.eventSchedule).toMatchObject({ repeatFrequency: "P1W", byDay: ["https://schema.org/Saturday"], exceptDate: ["2026-12-26"] });
  });
});
