// Listing edits: what can change, how a form becomes a proposal, and how a
// proposal is applied. Pure functions, no database.
//
// Proposals use the seed's own review_queue format, e.g.
//   { "hours.mon": [], "website": "https://lucky-dragon.example" }
// so seeded edits and new ones are approved the same way.

import type { Source } from "./facts";
import { DAY_KEYS, WEEK_ORDER, type DayKey, type Range, type WeeklyHours } from "./hours";


export const TEXT_FIELDS = ["description", "phone", "website", "booking_url", "hours_note"] as const;
export type TextField = (typeof TEXT_FIELDS)[number];
export type Proposal = Record<string, unknown>;

export const FIELD_LABELS: Record<string, string> = {
  description: "What they do",
  phone: "Phone",
  website: "Website",
  booking_url: "Booking link",
  hours_note: "Hours note",
  owner_content: "In the owner's words",
  hours: "Hours",
  status: "Open or closed for good",
};

export type Current = {
  description: string | null;
  phone: string | null;
  website: string | null;
  bookingUrl: string | null;
  hoursNote: string | null;
  hours: unknown;
  ownerContent: unknown;
  sources: unknown;
};

const column: Record<TextField, keyof Current> = {
  description: "description",
  phone: "phone",
  website: "website",
  booking_url: "bookingUrl",
  hours_note: "hoursNote",
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

function validText(field: TextField, v: string): string | null {
  if (!v) return null;
  if (field === "phone" && !/^\+?[\d\s().-]{7,20}$/.test(v)) return "Enter a phone number using digits, spaces or dashes.";
  if ((field === "website" || field === "booking_url") && !/^https?:\/\/[^\s]+\.[^\s]+$/.test(v))
    return "Enter a full web address starting with https://";
  if (field === "description" && v.length > 400) return "Keep the description under 400 characters.";
  if (field === "hours_note" && v.length > 80) return "Keep the hours note under 80 characters.";
  return null;
}

export type ParseResult = { proposal: Proposal; errors: string[] };

/**
 * Turn the edit form into a proposal containing only what changed.
 * Hours are only compared when "change hours" is ticked, and then every day
 * must be set, so nobody accidentally marks a day closed.
 */
export function parseEditForm(form: FormData, cur: Current, opts: { owner: boolean }): ParseResult {
  const proposal: Proposal = {};
  const errors: string[] = [];

  for (const f of TEXT_FIELDS) {
    const v = clean(form.get(f));
    const err = validText(f, v);
    if (err) errors.push(`${FIELD_LABELS[f]}: ${err}`);
    const before = (cur[column[f]] as string | null) ?? "";
    if (v !== before) proposal[f] = v || null;
  }

  if (form.get("change_hours") === "on") {
    const before = (cur.hours as WeeklyHours | null) ?? null;
    for (const d of WEEK_ORDER) {
      const mode = clean(form.get(`hours_${d}_mode`));
      let next: Range[];
      if (mode === "closed") next = [];
      else if (mode === "open") {
        const o = clean(form.get(`hours_${d}_open`));
        const c = clean(form.get(`hours_${d}_close`));
        if (!TIME.test(o) || !TIME.test(c)) {
          errors.push(`Hours: set an opening and closing time for ${d}.`);
          continue;
        }
        if (o === c) {
          errors.push(`Hours: opening and closing times for ${d} are the same.`);
          continue;
        }
        next = [[o, c]];
      } else {
        errors.push(`Hours: choose open or closed for ${d}.`);
        continue;
      }
      if (!before || JSON.stringify(before[d] ?? []) !== JSON.stringify(next)) proposal[`hours.${d}`] = next;
    }
  }

  if (opts.owner) {
    const text = clean(form.get("owner_content"));
    if (text.length > 1000) errors.push("In your words: keep it under 1,000 characters.");
    const before = ((cur.ownerContent as { text?: string } | null)?.text ?? "").trim();
    if (text !== before) proposal.owner_content = text || null;
  }

  return { proposal, errors };
}

/** Top-level fact names a proposal touches, for the source line ("hours.mon" -> "hours"). */
export const touchedFields = (p: Proposal) => [...new Set(Object.keys(p).map((k) => k.split(".")[0]))];

export type Applied = {
  description?: string | null;
  phone?: string | null;
  website?: string | null;
  bookingUrl?: string | null;
  hoursNote?: string | null;
  hours?: WeeklyHours | null;
  ownerContent?: { text: string; edited: string; edited_by: string } | null;
  status?: string;
  sources: Source[];
  lastUpdated: string;
};

/**
 * Apply a proposal to the current listing. Adds one source entry naming who
 * the change came from and today's date, so the page shows the new freshness.
 */
export function applyProposal(
  cur: Current,
  p: Proposal,
  by: { source: string; userId: string; today: string },
): Applied {
  const out: Applied = { sources: [...((cur.sources as Source[] | null) ?? [])], lastUpdated: by.today };

  for (const f of TEXT_FIELDS) if (f in p) (out as Record<string, unknown>)[column[f]] = (p[f] as string | null) ?? null;

  const dayKeys = Object.keys(p).filter((k) => k.startsWith("hours."));
  let hoursApplied = false;
  if (dayKeys.length) {
    const base = { ...((cur.hours as WeeklyHours | null) ?? {}) } as WeeklyHours;
    for (const k of dayKeys) {
      const d = k.slice(6);
      if ((DAY_KEYS as readonly string[]).includes(d)) base[d] = p[k] as Range[];
    }
    // Filling in one day of a listing whose hours are unknown would invent the
    // other six, so hours only change once all seven days are known.
    if (DAY_KEYS.every((d) => Array.isArray(base[d]))) {
      out.hours = base;
      hoursApplied = true;
    }
  }

  if ("owner_content" in p) {
    const text = p.owner_content as string | null;
    out.ownerContent = text ? { text, edited: by.today, edited_by: by.userId } : null;
  }

  if ("status" in p && (p.status === "open" || p.status === "closed")) out.status = p.status;

  const fields = touchedFields(p).filter((f) => f !== "hours" || hoursApplied);
  if (fields.length) out.sources.push({ fields, source: by.source, as_of: by.today });
  return out;
}

/** Human-readable before/after for the review queue. */
export function describeChange(cur: Current, key: string, value: unknown): { label: string; before: string; after: string } {
  const show = (v: unknown) =>
    v === null || v === undefined || v === ""
      ? "(blank)"
      : Array.isArray(v)
        ? v.length ? (v as Range[]).map(([o, c]) => `${o}–${c}`).join(", ") : "Closed"
        : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (key.startsWith("hours.")) {
    const d = key.slice(6) as DayKey;
    const hours = cur.hours as WeeklyHours | null;
    return { label: `Hours, ${d}`, before: hours ? show(hours[d] ?? []) : "Unknown", after: show(value) };
  }
  if (key === "owner_content") {
    return { label: FIELD_LABELS.owner_content, before: show((cur.ownerContent as { text?: string } | null)?.text), after: show(value) };
  }
  const col = column[key as TextField];
  return { label: FIELD_LABELS[key] ?? key, before: show(col ? cur[col] : undefined), after: show(value) };
}
