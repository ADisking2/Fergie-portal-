// schema.org JSON-LD for businesses, events and the site. Pure functions.
// Built only from facts in the database: anything unknown is left out, never
// guessed (no hours for "hours unknown", no price for a free event's tickets).

import type { HoursException, Seasonal, WeeklyHours } from "./hours";
import { DAY_NAMES, WEEK_ORDER, addDays } from "./hours";
import { describeRecurrence, type Recurrence } from "./recurrence";

type Json = Record<string, unknown>;
const clean = <T extends Json>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0))) as T;

const FOOD_TYPES = new Set(["Bakery", "BarOrPub", "Brewery", "CafeOrCoffeeShop", "FastFoodRestaurant", "FoodEstablishment", "IceCreamShop", "Restaurant", "Winery"]);
const PAYMENT: Record<string, string> = { cash: "Cash", debit: "Debit card", credit: "Credit card", contactless: "Contactless", "e-transfer": "Interac e-Transfer", cheque: "Cheque" };
const AMENITIES: Record<string, string> = {
  wheelchair: "Wheelchair accessible entrance",
  toilets_wheelchair: "Wheelchair accessible washroom",
  changing_table: "Changing table",
  outdoor_seating: "Outdoor seating",
  takeaway: "Takeout",
  delivery: "Delivery",
  internet_access: "Wi-Fi",
  dog: "Dogs allowed",
  air_conditioning: "Air conditioning",
};

export type Ctx = { base: string; townName: string; province: string; today: string };

export type BusinessForLd = {
  id: string;
  name: string;
  schemaType: unknown;
  description: string | null;
  status: string;
  street: string | null;
  townName: string | null;
  province: string | null;
  lat: number | null;
  lon: number | null;
  phone: string | null;
  website: string | null;
  bookingUrl: string | null;
  social: unknown;
  hours: unknown;
  hoursExceptions: unknown;
  seasonal: unknown;
  priceLevel: string | null;
  cuisine: string[] | null;
  languages: string[] | null;
  foundedYear: number | null;
  areaServed: string | null;
  payment: string[] | null;
  attributes: unknown;
  deals: unknown;
  lastUpdated: string | null;
  categoryName?: string;
  subcategory?: string | null;
};

export const postalAddress = (street: string | null, ctx: Ctx, town?: string | null, province?: string | null) =>
  clean({ "@type": "PostalAddress", streetAddress: street, addressLocality: town ?? ctx.townName, addressRegion: province ?? ctx.province, addressCountry: "CA" });

/** This season's (or next season's) dates for a MM-DD window. */
export function seasonWindow(s: Seasonal, today: string) {
  const y = Number(today.slice(0, 4));
  const wraps = s.open_from > s.open_to;
  const mmdd = today.slice(5);
  let fromYear = y;
  if (wraps) fromYear = mmdd <= s.open_to ? y - 1 : y;
  else if (mmdd > s.open_to) fromYear = y + 1;
  return { validFrom: `${fromYear}-${s.open_from}`, validThrough: `${wraps ? fromYear + 1 : fromYear}-${s.open_to}` };
}

/** Group days with identical hours into OpeningHoursSpecification entries. */
export function openingHoursSpec(hours: WeeklyHours, seasonal: Seasonal | null, today: string): Json[] {
  const groups = new Map<string, { days: string[]; opens: string; closes: string }>();
  for (const d of WEEK_ORDER) {
    for (const [opens, closes] of hours[d] ?? []) {
      const key = `${opens}-${closes}`;
      const g = groups.get(key) ?? { days: [], opens, closes };
      g.days.push(DAY_NAMES[d]);
      groups.set(key, g);
    }
  }
  const window = seasonal ? seasonWindow(seasonal, today) : null;
  return [...groups.values()].map((g) =>
    clean({ "@type": "OpeningHoursSpecification", dayOfWeek: g.days, opens: g.opens, closes: g.closes, ...(window ?? {}) }),
  );
}

export function businessJsonLd(b: BusinessForLd, ctx: Ctx): Json {
  const page = `${ctx.base}/business/${b.id}`;
  const types = Array.isArray(b.schemaType) ? (b.schemaType as string[]) : [String(b.schemaType || "LocalBusiness")];
  const isFood = types.some((t) => FOOD_TYPES.has(t));
  const attrs = (b.attributes as Record<string, unknown> | null) ?? {};
  const closedForGood = b.status === "closed";
  const hours = b.hours as WeeklyHours | null;

  const social = Object.values((b.social as Record<string, string> | null) ?? {}).filter(Boolean);
  const exceptions = ((b.hoursExceptions as HoursException[] | null) ?? []).filter((e) => e.date >= ctx.today && e.date <= addDays(ctx.today, 90));
  const deals = ((b.deals as { text: string; url: string | null; starts: string; ends: string }[] | null) ?? []).filter((d) => d.ends >= ctx.today);

  const amenities = Object.entries(AMENITIES)
    .filter(([k]) => attrs[k] !== undefined && attrs[k] !== "unknown")
    .map(([k, name]) => {
      const v = attrs[k];
      const value = v === "yes" || v === true ? true : v === "no" || v === false ? false : String(v);
      return { "@type": "LocationFeatureSpecification", name, value };
    });

  const reservation = attrs.reservation;
  return clean({
    "@context": "https://schema.org",
    "@type": types.length === 1 ? types[0] : types,
    "@id": `${page}#business`,
    name: b.name,
    description: closedForGood ? `Permanently closed. ${b.description ?? ""}`.trim() : b.description,
    url: b.website ?? page,
    mainEntityOfPage: clean({ "@type": "WebPage", "@id": page, url: page, dateModified: b.lastUpdated }),
    sameAs: social.length ? social : undefined,
    image: `${page}/opengraph-image`,
    telephone: b.phone,
    address: postalAddress(b.street, ctx, b.townName, b.province),
    geo: b.lat != null && b.lon != null ? { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lon } : undefined,
    hasMap: b.lat != null ? `https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}` : undefined,
    openingHoursSpecification: !closedForGood && hours ? openingHoursSpec(hours, b.seasonal as Seasonal | null, ctx.today) : undefined,
    specialOpeningHoursSpecification:
      !closedForGood && exceptions.length
        ? exceptions.map((e) =>
            clean({
              "@type": "OpeningHoursSpecification",
              validFrom: e.date,
              validThrough: e.date,
              opens: e.closed ? "00:00" : e.hours?.[0]?.[0],
              closes: e.closed ? "00:00" : e.hours?.[0]?.[1],
              description: e.note,
            }),
          )
        : undefined,
    priceRange: b.priceLevel,
    servesCuisine: isFood ? b.cuisine : undefined,
    acceptsReservations: isFood && typeof reservation === "string" ? reservation !== "no" : undefined,
    paymentAccepted: b.payment?.length ? b.payment.map((p) => PAYMENT[p] ?? p).join(", ") : undefined,
    currenciesAccepted: "CAD",
    knowsLanguage: b.languages,
    areaServed: b.areaServed ?? undefined,
    foundingDate: b.foundedYear ? String(b.foundedYear) : undefined,
    amenityFeature: amenities,
    potentialAction: b.bookingUrl && !closedForGood ? { "@type": "ReserveAction", target: b.bookingUrl } : undefined,
    makesOffer: deals.length
      ? deals.map((d) => clean({ "@type": "Offer", description: d.text, url: d.url, validFrom: d.starts, validThrough: d.ends }))
      : undefined,
  });
}

// ---------- Events ----------

const STATUS: Record<string, string> = {
  scheduled: "https://schema.org/EventScheduled",
  cancelled: "https://schema.org/EventCancelled",
  postponed: "https://schema.org/EventPostponed",
  rescheduled: "https://schema.org/EventRescheduled",
  moved_online: "https://schema.org/EventMovedOnline",
};
const MODE: Record<string, string> = {
  in_person: "https://schema.org/OfflineEventAttendanceMode",
  online: "https://schema.org/OnlineEventAttendanceMode",
  mixed: "https://schema.org/MixedEventAttendanceMode",
};
const AVAILABILITY: Record<string, string> = {
  in_stock: "https://schema.org/InStock",
  sold_out: "https://schema.org/SoldOut",
  limited: "https://schema.org/LimitedAvailability",
  pre_order: "https://schema.org/PreOrder",
};
const SCHEMA_DAY: Record<string, string> = { Su: "Sunday", Mo: "Monday", Tu: "Tuesday", We: "Wednesday", Th: "Thursday", Fr: "Friday", Sa: "Saturday" };

export type EventForLd = {
  id: string;
  title: string;
  description: string | null;
  start: string; // the occurrence shown
  end: string | null;
  eventStatus: string;
  attendanceMode: string | null;
  onlineUrl: string | null;
  isFree: boolean | null;
  tickets: { name: string; price: number; currency: string; availability: string }[];
  capacity: number | null;
  ageRange: string | null;
  previousStarts: string[];
  recurrence: Recurrence | null;
  rsvpUrl: string | null;
  venue: { name: string; street: string | null; lat: number | null; lon: number | null; url?: string } | null;
  locationText: string | null;
  organizer: { kind: string; name: string; url?: string } | null;
  performers: { name: string }[];
  parent: { id: string; title: string } | null;
  timeZone: string;
};

export function eventJsonLd(e: EventForLd, ctx: Ctx): Json {
  const page = `${ctx.base}/events/${e.id}`;
  const physical =
    e.attendanceMode !== "online" && (e.venue || e.locationText)
      ? clean({
          "@type": "Place",
          name: e.venue?.name ?? e.locationText,
          address: postalAddress(e.venue?.street ?? e.locationText, ctx),
          geo: e.venue?.lat != null ? { "@type": "GeoCoordinates", latitude: e.venue.lat, longitude: e.venue.lon } : undefined,
          url: e.venue?.url,
        })
      : null;
  const virtual = e.onlineUrl && e.attendanceMode !== "in_person" ? { "@type": "VirtualLocation", url: e.onlineUrl } : null;
  const location = [physical, virtual].filter(Boolean);

  const offers = e.tickets.length
    ? e.tickets.map((t) =>
        clean({ "@type": "Offer", name: t.name, price: t.price, priceCurrency: t.currency || "CAD", availability: AVAILABILITY[t.availability], url: e.rsvpUrl ?? page }),
      )
    : e.isFree
      ? [{ "@type": "Offer", price: 0, priceCurrency: "CAD", availability: "https://schema.org/InStock", url: page }]
      : undefined;

  const orgType = e.organizer?.kind === "town" ? "GovernmentOrganization" : e.organizer?.kind === "business" ? "LocalBusiness" : "Organization";
  const r = e.recurrence;

  return clean({
    "@context": "https://schema.org",
    "@type": "Event",
    "@id": `${page}#event`,
    name: e.title,
    description: e.description,
    url: page,
    image: `${page}/opengraph-image`,
    startDate: e.start,
    endDate: e.end,
    eventStatus: STATUS[e.eventStatus] ?? STATUS.scheduled,
    eventAttendanceMode: MODE[e.attendanceMode ?? "in_person"],
    previousStartDate: e.previousStarts.length ? e.previousStarts : undefined,
    location: location.length === 1 ? location[0] : location.length ? location : undefined,
    organizer: e.organizer ? clean({ "@type": orgType, name: e.organizer.name, url: e.organizer.url }) : undefined,
    performer: e.performers.length ? e.performers.map((p) => ({ "@type": "PerformingGroup", name: p.name })) : undefined,
    offers,
    isAccessibleForFree: e.isFree ?? undefined,
    maximumAttendeeCapacity: e.capacity ?? undefined,
    typicalAgeRange: e.ageRange ?? undefined,
    superEvent: e.parent ? { "@type": "Event", name: e.parent.title, url: `${ctx.base}/events/${e.parent.id}` } : undefined,
    eventSchedule: r
      ? clean({
          "@type": "Schedule",
          repeatFrequency: r.freq === "weekly" ? "P1W" : "P1M",
          byDay: r.freq === "weekly" ? (r.by_day ?? []).map((d) => `https://schema.org/${SCHEMA_DAY[d]}`) : undefined,
          startDate: r.from,
          endDate: r.until,
          exceptDate: r.except?.length ? r.except : undefined,
          scheduleTimezone: e.timeZone,
          description: describeRecurrence(r),
        })
      : undefined,
  });
}

// ---------- Site ----------

export function websiteJsonLd(ctx: Ctx & { summary?: string | null }): Json[] {
  return [
    clean({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${ctx.base}/#website`,
      name: `${ctx.townName} Front Door`,
      url: ctx.base,
      description: ctx.summary,
      inLanguage: "en-CA",
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${ctx.base}/directory?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    }),
    clean({
      "@context": "https://schema.org",
      "@type": "Place",
      "@id": `${ctx.base}/#town`,
      name: `${ctx.townName}, ${ctx.province}`,
      description: ctx.summary,
      address: { "@type": "PostalAddress", addressLocality: ctx.townName, addressRegion: ctx.province, addressCountry: "CA" },
    }),
  ];
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  };
}
