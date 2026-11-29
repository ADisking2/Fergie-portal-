// Business search. Pure functions, no database, so the web page, the JSON API
// and (later) the MCP server all rank the same way.
//
// Ranking rule, also shown to visitors:
//   1. how well the business matches the words
//   2. among equally good matches, open now first
//   3. then A to Z
// Payment, claim status and popularity never change the order.

import type { DayKey } from "./hours";

export type SearchDoc = {
  id: string;
  name: string;
  subcategory: string | null;
  categoryName: string;
  tags: string[] | null;
  description: string | null;
  neighbourhood: string | null;
  street: string | null;
};

export type ParsedQuery = {
  raw: string;
  terms: string[]; // the words that matter, stop words removed
  wantsOpen: boolean; // "open", "open now", "is it open"
  day: DayKey | null; // "saturday", "sat"
};

const STOP = new Set(
  ("a an and any are around at be best by can close closest could do does find for from get good got have " +
    "how i in is it its local me my near nearby need of on or place places please right shop some somewhere " +
    "store that the there to today tonight what whats where which who will with you your fergie town " +
    "open opened opening now currently still hours time times when").split(" "),
);

const DAYS: Record<string, DayKey> = {
  monday: "mon", mon: "mon", tuesday: "tue", tue: "tue", tues: "tue", wednesday: "wed", wed: "wed",
  thursday: "thu", thu: "thu", thurs: "thu", friday: "fri", fri: "fri", saturday: "sat", sat: "sat",
  sunday: "sun", sun: "sun",
};

// Everyday words for what businesses call themselves. Search behaviour, not data.
const SYNONYMS: Record<string, string[]> = {
  drugstore: ["pharmacy"], chemist: ["pharmacy"], prescription: ["pharmacy"], meds: ["pharmacy"],
  doctor: ["medical", "clinic"], doc: ["medical", "clinic"], gp: ["medical", "clinic"], walkin: ["clinic"],
  vet: ["veterinarian"], dentist: ["dentist", "dental"], eye: ["optometrist"], glasses: ["optometrist"],
  daycare: ["child", "care"], babysitter: ["child", "care"], groceries: ["grocery"], food: ["grocery", "restaurant", "diner", "cafe"],
  coffee: ["cafe"], pub: ["pub"], bar: ["pub", "brewery"], beer: ["brewery", "pub"], pizza: ["pizza"],
  heating: ["hvac", "furnace"], furnace: ["hvac", "furnace"], ac: ["hvac"], aircon: ["hvac"],
  mechanic: ["auto", "repair"], car: ["auto"], hairdresser: ["hair", "salon"], haircut: ["barber", "hair"],
  hotel: ["inn", "bed", "breakfast"], motel: ["inn"], bnb: ["bed", "breakfast"], lawyer: ["lawyer"],
  handyman: ["handyperson", "handyman"], plumbing: ["plumber"], electrical: ["electrician"],
  taxi: ["taxi"], cab: ["taxi"], ride: ["taxi"], books: ["bookshop"], library: ["library"],
};

// Generic service words: they help a match when present but never rule a
// business out ("furnace repair" should still find a heating company).
const SOFT = new Set("repair repairs fix fixing service services company business shop store guy person people".split(" "));

/** Lowercase, strip accents and punctuation. */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Crude English stem so "furnaces" finds "furnace" and "bakeries" finds "bakery". */
export function stem(w: string) {
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ses") || w.endsWith("xes") || w.endsWith("ches") || w.endsWith("shes")) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/** Sound-alike spelling so "farmacy" meets "pharmacy". */
const phonetic = (w: string) => w.replace(/ph/g, "f").replace(/ck/g, "k").replace(/(.)\1+/g, "$1");

function editDistance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function fuzzyEqual(a: string, b: string) {
  if (a.length < 4 || b.length < 4) return false;
  const pa = phonetic(a);
  const pb = phonetic(b);
  if (pa === pb) return true;
  const max = Math.min(pa.length, pb.length) >= 7 ? 2 : 1;
  return editDistance(pa, pb, max) <= max;
}

export function parseQuery(raw: string): ParsedQuery {
  const words = normalize(raw).split(" ").filter(Boolean);
  let day: DayKey | null = null;
  let wantsOpen = false;
  const terms: string[] = [];
  for (const w of words) {
    if (DAYS[w]) day = DAYS[w];
    else if (w === "open" || w === "opened") wantsOpen = true;
    else if (!STOP.has(w)) terms.push(w);
  }
  return { raw: raw.trim(), terms, wantsOpen, day };
}

type Field = { words: string[]; weight: number };

function fieldsOf(d: SearchDoc): Field[] {
  const w = (s: string | null | undefined) => (s ? normalize(s).split(" ").filter(Boolean).map(stem) : []);
  return [
    { words: w(d.name), weight: 10 },
    { words: [...w(d.subcategory), ...(d.tags ?? []).flatMap(w)], weight: 8 },
    { words: w(d.categoryName), weight: 5 },
    { words: w(d.description), weight: 3 },
    { words: [...w(d.neighbourhood), ...w(d.street)], weight: 2 },
  ];
}

/** Score one search word against a business. 0 means no match. */
function termScore(term: string, fields: Field[]): number {
  const variants = [stem(term), ...(SYNONYMS[term] ?? SYNONYMS[stem(term)] ?? []).map(stem)];
  let best = 0;
  for (const f of fields) {
    for (const v of variants) {
      for (const w of f.words) {
        let s = 0;
        if (w === v) s = f.weight;
        else if (v.length >= 3 && w.startsWith(v)) s = f.weight * 0.8;
        else if (f.weight >= 5 && fuzzyEqual(v, w)) s = f.weight * 0.6; // typo, only on name/kind fields
        if (v !== variants[0]) s *= 0.9; // synonym, slightly behind a direct hit
        if (s > best) best = s;
      }
    }
  }
  return best;
}

export type Scored<T> = { doc: T; score: number };

/** Every term must match something. Returns matches, best first (ties left to the caller). */
export function scoreDocs<T extends SearchDoc>(docs: T[], q: ParsedQuery): Scored<T>[] {
  if (!q.terms.length) return docs.map((doc) => ({ doc, score: 0 }));
  const phrase = normalize(q.terms.join(" "));
  const out: Scored<T>[] = [];
  for (const doc of docs) {
    const fields = fieldsOf(doc);
    const hard = q.terms.filter((t) => !SOFT.has(t));
    let total = 0;
    let all = true;
    for (const t of q.terms) {
      const s = termScore(t, fields);
      if (!s && (hard.length === 0 || !SOFT.has(t))) { all = false; break; }
      total += s;
    }
    if (!all) continue;
    if (normalize(doc.name).includes(phrase)) total += 5;
    out.push({ doc, score: Math.round(total * 10) / 10 });
  }
  return out;
}

/**
 * Closest names when nothing matched, so "no result" isn't a dead end.
 * Loose: any single term fuzzily close to a name, kind or tag word.
 */
export function closest<T extends SearchDoc>(docs: T[], q: ParsedQuery, limit = 3): T[] {
  if (!q.terms.length) return [];
  return scoreDocs(docs, { ...q, terms: [] })
    .map(({ doc }) => {
      const fields = fieldsOf(doc).slice(0, 2);
      const s = Math.max(...q.terms.map((t) => termScore(t, fields)));
      return { doc, s };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.doc.name.localeCompare(b.doc.name))
    .slice(0, limit)
    .map((x) => x.doc);
}

/** Queries that look like they hold personal details are never stored. */
export function looksPersonal(q: string) {
  return (
    /\S+@\S+/.test(q) || // email
    /(\d[\s().-]*){7,}/.test(q) || // phone-like run of digits
    /\b\d{1,5}\s+[a-z]+\s+(st|street|rd|road|ave|avenue|dr|drive|cres|crescent|lane|ln|line|concession)\b/i.test(q) // street address
  );
}

/** Groups missed searches by need: "Bike repairs?" and "bike repair" are one. */
export function needKey(q: string) {
  const terms = parseQuery(q).terms.map(stem);
  return terms.length ? terms.join(" ") : normalize(q);
}
