// New businesses and new events sent in by residents. Pure functions, no database:
// a form becomes a proposal that waits in the admin review queue, and only an
// approved proposal becomes a listing or an event.

import { parseEditForm, type Current, type Proposal } from "./edits";
import { addDays, WEEK_ORDER, type Range, type WeeklyHours } from "./hours";
import { zonedIso } from "./recurrence";

export type { Proposal };

/** Event types, matching the seed's `type` values. "other" is stored as no type. */
export const EVENT_TYPES: Record<string, string> = {
  market: "Market",
  music: "Music",
  festival: "Festival",
  kids: "Kids & families",
  class: "Class or workshop",
  sport: "Sports",
  meeting: "Public meeting",
  fundraiser: "Fundraiser",
  theatre: "Theatre",
  tour: "Tour",
  other: "Something else",
};

/** How the person sending a business knows it. It decides how the listing's source reads. */
export const RELATIONSHIPS: Record<string, string> = {
  owner: "I own or run it",
  neighbour: "I'm a customer or neighbour",
};

/** Where each fact on a listing came from, as the business page will show it. */
export const businessSource = (relationship: unknown) =>
  relationship === "owner" ? "its owner (not yet verified), checked by Fergie admin" : "a resident, checked by Fergie admin";

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+$/;

const NO_LISTING: Current = {
  description: null, phone: null, website: null, bookingUrl: null, hoursNote: null, hours: null, ownerContent: null, sources: [],
};

/** "Bannock Bakehouse & Café" -> "bannock-bakehouse-and-cafe" */
export function slugify(name: string) {
  return (
    name
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || "business"
  );
}

/** Same name, ignoring case, punctuation and a leading "the". */
export const sameName = (a: string, b: string) => {
  const n = (s: string) => slugify(s).replace(/^the-/, "");
  return n(a) === n(b);
};

/** Rebuild a full week from the proposal's "hours.mon" keys, or null if no hours were given. */
export function hoursFromProposal(p: Proposal): WeeklyHours | null {
  if (!WEEK_ORDER.some((d) => `hours.${d}` in p)) return null;
  return Object.fromEntries(WEEK_ORDER.map((d) => [d, (p[`hours.${d}`] as Range[] | undefined) ?? []])) as WeeklyHours;
}

/**
 * The "Add a business" form. Contact details, description and hours use the same
 * rules as an edit to an existing listing, so a new listing can't hold anything an
 * edit couldn't.
 */
export function parseBusinessForm(form: FormData, ctx: { categories: string[]; hoods: string[] }) {
  const errors: string[] = [];
  const name = clean(form.get("name"));
  const category = clean(form.get("category"));
  const subcategory = clean(form.get("subcategory"));
  const street = clean(form.get("street"));
  const neighbourhood = clean(form.get("neighbourhood"));
  const relationship = clean(form.get("relationship"));

  if (name.length < 2 || name.length > 80) errors.push("Name: between 2 and 80 characters.");
  if (!ctx.categories.includes(category)) errors.push("Category: choose one from the list.");
  if (subcategory.length > 40) errors.push("What kind of business: keep it under 40 characters.");
  if (street.length < 3 || street.length > 80) errors.push("Street address: enter the number and street, like “59 Market Square”.");
  else if (/https?:|www\./i.test(street)) errors.push("Street address: enter a street, not a web address.");
  if (neighbourhood && !ctx.hoods.includes(neighbourhood)) errors.push("Neighbourhood: choose one from the list.");
  if (!RELATIONSHIPS[relationship]) errors.push("Say how you know this business.");

  // Contact, description and hours: the edit rules, compared against an empty listing.
  const edit = parseEditForm(form, NO_LISTING, { owner: false });
  errors.push(...edit.errors);

  const proposal: Proposal = {
    name,
    category,
    ...(subcategory ? { subcategory } : {}),
    street,
    ...(neighbourhood ? { neighbourhood } : {}),
    relationship,
    ...Object.fromEntries(Object.entries(edit.proposal).filter(([, v]) => v !== null)),
  };
  return { proposal, errors };
}

/** The "Add an event" form. Times are the town's local time. */
export function parseEventForm(form: FormData, ctx: { today: string; timeZone: string; organizers: string[] }) {
  const errors: string[] = [];
  const title = clean(form.get("title"));
  const type = clean(form.get("type"));
  const date = clean(form.get("date"));
  const start = clean(form.get("start"));
  const end = clean(form.get("end"));
  const where = clean(form.get("where"));
  const description = clean(form.get("description"));
  const cost = clean(form.get("cost"));
  const price = clean(form.get("price"));
  const link = clean(form.get("link"));
  const organizer = clean(form.get("organizer"));

  if (title.length < 4 || title.length > 100) errors.push("Event name: between 4 and 100 characters.");
  if (!EVENT_TYPES[type]) errors.push("Choose what kind of event it is.");
  if (!DATE.test(date)) errors.push("Date: choose the day it happens.");
  else if (date < ctx.today) errors.push("Date: that day has already passed.");
  else if (date > addDays(ctx.today, 366)) errors.push("Date: events can be added up to a year ahead.");
  if (!TIME.test(start)) errors.push("Starts: choose a start time.");
  if (end && !TIME.test(end)) errors.push("Ends: choose a time, or leave it empty.");
  if (end && end === start) errors.push("Ends: the end time is the same as the start time.");
  if (where.length < 3 || where.length > 120) errors.push("Where: name the place or the address.");
  if (description.length > 1000) errors.push("About the event: keep it under 1,000 characters.");
  if (!["free", "paid", "unknown"].includes(cost)) errors.push("Say whether it's free.");
  const amount = Number(price);
  if (cost === "paid" && (!price || !Number.isFinite(amount) || amount <= 0 || amount > 1000))
    errors.push("Price: enter the lowest ticket price in dollars, like 15.");
  if (link && !URL_RE.test(link)) errors.push("Link: enter a full web address starting with https://");
  if (organizer && !ctx.organizers.includes(organizer)) errors.push("Organised by: choose one of your businesses.");

  const proposal: Proposal = {};
  if (!errors.length) {
    // An end time earlier than the start means it runs past midnight.
    const endDate = end && end < start ? addDays(date, 1) : date;
    Object.assign(proposal, {
      title,
      ...(type !== "other" ? { type } : {}),
      starts: zonedIso(date, start, ctx.timeZone),
      ...(end ? { ends: zonedIso(endDate, end, ctx.timeZone) } : {}),
      location_text: where,
      ...(description ? { description } : {}),
      is_free: cost === "free" ? true : cost === "paid" ? false : null,
      ...(cost === "paid" ? { price: Math.round(amount * 100) / 100 } : {}),
      ...(link ? { rsvp_url: link } : {}),
      ...(organizer ? { organizer_business: organizer } : {}),
    });
  }
  return { proposal, errors };
}
