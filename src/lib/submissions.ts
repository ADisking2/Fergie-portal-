// New businesses and events from residents. Both wait in the admin review queue
// as proposals; nothing appears in the directory or on the events page until an
// admin approves it.
import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, eq, like, or } from "drizzle-orm";
import { db, schema } from "@/db";
import type { SessionUser } from "./auth";
import type { Source } from "./facts";
import { localNow, localTimestamp } from "./hours";
import {
  businessSource,
  hoursFromProposal,
  parseBusinessForm,
  parseEventForm,
  sameName,
  slugify,
  type Proposal,
} from "./submissionRules";
import { getTown } from "./town";

const B = schema.businesses;
const Q = schema.reviewQueue;
const MAX_PENDING = 3;

export class SubmitError extends Error {}

const queueId = () => `rq_${randomBytes(5).toString("hex")}`;
const tzOf = async () => (await getTown())?.timezone ?? "America/Toronto";

async function pendingCount(userId: string, kind: string) {
  const [{ n }] = await db.select({ n: count() }).from(Q).where(and(eq(Q.submittedBy, userId), eq(Q.kind, kind), eq(Q.status, "pending")));
  return n;
}

/** Businesses this person is the verified owner of: they can list events under those names. */
export async function ownedBusinesses(userId: string) {
  return db
    .select({ id: B.id, name: B.name })
    .from(B)
    .where(and(eq(B.claimOwnerUserId, userId), eq(B.claimStatus, "verified")))
    .orderBy(B.name);
}

// ---------- Sending ----------

export async function submitBusiness(user: SessionUser | null, form: FormData) {
  if (!user) throw new SubmitError("Sign in to add a business.");
  const [town, categories] = await Promise.all([getTown(), db.select({ id: schema.categories.id }).from(schema.categories)]);
  const hoods = ((town?.neighbourhoods as { id: string }[] | null) ?? []).map((n) => n.id);
  const { proposal, errors } = parseBusinessForm(form, { categories: categories.map((c) => c.id), hoods });
  if (errors.length) return { ok: false as const, errors };

  // Already listed, or already sent in by someone and waiting?
  const name = String(proposal.name);
  const match = (await db.select({ name: B.name }).from(B)).find((b) => sameName(b.name, name));
  if (match) return { ok: false as const, errors: [`“${match.name}” is already in the directory. To fix its details, open its page and choose “Suggest an edit”.`] };
  const waiting = await db.select({ proposed: Q.proposed }).from(Q).where(and(eq(Q.kind, "new_business"), eq(Q.status, "pending")));
  if (waiting.some((w) => sameName(String((w.proposed as Proposal | null)?.name ?? ""), name)))
    return { ok: false as const, errors: [`Someone has already sent in “${name}”. It's waiting for an admin to check it.`] };

  const n = await pendingCount(user.id, "new_business");
  if (n >= MAX_PENDING) return { ok: false as const, errors: [`You have ${n} businesses waiting for review. Please wait until they're checked.`] };

  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  await db.insert(Q).values({
    id: queueId(), kind: "new_business", submittedBy: user.id, submitted: localTimestamp(new Date(), await tzOf()), status: "pending",
    details: note || null, proposed: proposal,
  });
  return { ok: true as const, name };
}

export async function submitEvent(user: SessionUser | null, form: FormData) {
  if (!user) throw new SubmitError("Sign in to add an event.");
  const timeZone = await tzOf();
  const owned = await ownedBusinesses(user.id);
  const { proposal, errors } = parseEventForm(form, { today: localNow(new Date(), timeZone).date, timeZone, organizers: owned.map((o) => o.id) });
  if (errors.length) return { ok: false as const, errors };

  const n = await pendingCount(user.id, "new_event");
  if (n >= MAX_PENDING) return { ok: false as const, errors: [`You have ${n} events waiting for review. Please wait until they're checked.`] };

  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  await db.insert(Q).values({
    id: queueId(), kind: "new_event", submittedBy: user.id, submitted: localTimestamp(new Date(), timeZone), status: "pending",
    details: note || null, proposed: proposal,
  });
  return { ok: true as const, title: String(proposal.title) };
}

// ---------- Approving (called inside the admin's decision transaction) ----------

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Turn an approved "new business" proposal into a listing. Returns its id. */
export async function addBusinessFromProposal(tx: Tx, p: Proposal, today: string) {
  const town = await getTown();
  const base = slugify(String(p.name));
  const taken = new Set((await tx.select({ id: B.id }).from(B).where(or(eq(B.id, base), like(B.id, `${base}-%`)))).map((r) => r.id));
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;

  const hours = hoursFromProposal(p);
  const facts = ["name", "address", "category"];
  for (const [key, field] of [["phone", "phone"], ["website", "website"], ["booking_url", "booking_url"], ["description", "description"], ["hours_note", "hours"]] as const)
    if (p[key]) facts.push(field);
  if (hours && !facts.includes("hours")) facts.push("hours");
  const sources: Source[] = [{ fields: facts, source: businessSource(p.relationship), as_of: today }];

  await tx.insert(B).values({
    id,
    name: String(p.name),
    category: String(p.category),
    subcategory: (p.subcategory as string | undefined) ?? null,
    // The plain schema.org type; an admin or the owner can make it more specific later.
    schemaType: "LocalBusiness",
    description: (p.description as string | undefined) ?? null,
    status: "open",
    street: String(p.street),
    neighbourhood: (p.neighbourhood as string | undefined) ?? null,
    townName: town?.name ?? null,
    province: town?.province ?? null,
    phone: (p.phone as string | undefined) ?? null,
    website: (p.website as string | undefined) ?? null,
    bookingUrl: (p.booking_url as string | undefined) ?? null,
    hours,
    hoursNote: (p.hours_note as string | undefined) ?? null,
    claimStatus: "unclaimed",
    sources,
    lastUpdated: today,
  });
  return id;
}

/** Turn an approved "new event" proposal into a public event. Returns its id. */
export async function addEventFromProposal(tx: Tx, p: Proposal) {
  const id = `evt_${randomBytes(4).toString("hex")}`;
  const orgId = p.organizer_business as string | undefined;
  const [org] = orgId ? await tx.select({ name: B.name }).from(B).where(eq(B.id, orgId)) : [];
  await tx.insert(schema.events).values({
    id,
    title: String(p.title),
    type: (p.type as string | undefined) ?? null,
    starts: String(p.starts),
    ends: (p.ends as string | undefined) ?? null,
    locationText: String(p.location_text),
    organizer: org ? { kind: "business", id: orgId } : null,
    description: (p.description as string | undefined) ?? null,
    tickets: typeof p.price === "number" ? [{ name: "General", price: p.price, currency: "CAD", availability: "in_stock" }] : [],
    isFree: (p.is_free as boolean | null | undefined) ?? null,
    attendanceMode: "in_person",
    rsvpUrl: (p.rsvp_url as string | undefined) ?? null,
    eventStatus: "scheduled",
    moderationStatus: "approved",
    // Shown on the event page as "Listed by …".
    source: org ? `${org.name}, checked by Fergie admin` : "a resident, checked by Fergie admin",
  });
  return id;
}
