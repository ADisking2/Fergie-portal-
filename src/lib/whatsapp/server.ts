// The WhatsApp line's connection to the database, the directory search and the
// board. The rules themselves live in ./pairing.
import "server-only";
import { and, count, desc, eq, gt, gte, inArray, isNull, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import type { SessionUser } from "@/lib/auth";
import { BoardError, createPost } from "@/lib/board";
import { searchBusinesses } from "@/lib/businesses";
import { describeSource, sourceFor, staleHoursSince } from "@/lib/facts";
import { answerSentence } from "@/lib/hours";
import { getTown } from "@/lib/town";
import { makeCrypto, normalizeNumber } from "./crypto";
import { splitPost, type PairingStore } from "./pairing";

const L = schema.whatsappLinks;
const C = schema.whatsappCodes;
const A = schema.whatsappAttempts;
const iso = (d: Date) => d.toISOString();

export const getCrypto = () => makeCrypto(process.env.WHATSAPP_ENCRYPTION_KEY);

export type WhatsAppProvider = "twilio" | "vonage";

/** Which service carries the line: Vonage's Messages API sandbox, or Twilio (the default). */
export const whatsappProvider = (): WhatsAppProvider =>
  (process.env.WHATSAPP_PROVIDER ?? "").trim().toLowerCase() === "vonage" ? "vonage" : "twilio";

/**
 * The line's number (digits only, for wa.me links), the exact message a phone
 * sends to join the provider's test sandbox (empty if unknown), and who runs it.
 */
export function lineConfig() {
  const provider = whatsappProvider();
  let raw: string;
  let joinMessage: string;
  if (provider === "vonage") {
    raw = process.env.WHATSAPP_NUMBER || "";
    joinMessage = (process.env.WHATSAPP_SANDBOX_JOIN ?? "").trim();
  } else {
    raw = process.env.TWILIO_SANDBOX_NUMBER || process.env.TWILIO_WHATSAPP_FROM || "";
    const words = (process.env.TWILIO_SANDBOX_JOIN ?? "").trim().replace(/^join\s+/i, "");
    joinMessage = words ? `join ${words}` : "";
  }
  const digits = normalizeNumber(raw).replace(/^\+/, "");
  return { digits: digits.length >= 8 ? digits : "", joinMessage, provider, providerName: provider === "vonage" ? "Vonage" : "Twilio" };
}

/** Pairing can be offered only when both the key and the number are set. */
export const pairingReady = () => Boolean(getCrypto() && lineConfig().digits);

export const dbStore: PairingStore = {
  async codesCreatedSince(userId, since) {
    const [{ n }] = await db.select({ n: count() }).from(C).where(and(eq(C.userId, userId), gte(C.createdAt, iso(since))));
    return n;
  },
  async retireOpenCodes(userId, now) {
    await db.update(C).set({ expiresAt: iso(now) }).where(and(eq(C.userId, userId), isNull(C.usedAt), gt(C.expiresAt, iso(now))));
  },
  async insertCode(row) {
    await db.insert(C).values({ userId: row.userId, codeHash: row.codeHash, createdAt: iso(row.createdAt), expiresAt: iso(row.expiresAt) });
  },
  async findCode(codeHash) {
    const [r] = await db.select().from(C).where(eq(C.codeHash, codeHash)).orderBy(desc(C.createdAt)).limit(1);
    return r ? { id: r.id, userId: r.userId, expiresAt: new Date(r.expiresAt), usedAt: r.usedAt ? new Date(r.usedAt) : null } : null;
  },
  async useCode(id, now) {
    const done = await db.update(C).set({ usedAt: iso(now) }).where(and(eq(C.id, id), isNull(C.usedAt))).returning({ id: C.id });
    return done.length > 0;
  },
  async attempts(numberHash) {
    const [r] = await db.select().from(A).where(eq(A.numberHash, numberHash));
    return r ? { failures: r.failures, windowStart: new Date(r.windowStart) } : null;
  },
  async saveAttempts(numberHash, failures, windowStart) {
    await db
      .insert(A)
      .values({ numberHash, failures, windowStart: iso(windowStart) })
      .onConflictDoUpdate({ target: A.numberHash, set: { failures, windowStart: iso(windowStart) } });
  },
  async clearAttempts(numberHash) {
    await db.delete(A).where(eq(A.numberHash, numberHash));
  },
  async link(userId, numberEnc, numberHash, now) {
    await db.transaction(async (tx) => {
      // A number belongs to one account: pairing it again moves it.
      await tx.delete(L).where(and(eq(L.numberHash, numberHash), ne(L.userId, userId)));
      await tx
        .insert(L)
        .values({ userId, numberEnc, numberHash, linkedAt: iso(now) })
        .onConflictDoUpdate({ target: L.userId, set: { numberEnc, numberHash, linkedAt: iso(now) } });
    });
  },
  async linkedUser(numberHash) {
    const [r] = await db.select({ userId: L.userId }).from(L).where(eq(L.numberHash, numberHash));
    return r?.userId ?? null;
  },
  async unlinkUser(userId) {
    return (await db.delete(L).where(eq(L.userId, userId)).returning({ u: L.userId })).length > 0;
  },
  async unlinkNumber(numberHash) {
    return (await db.delete(L).where(eq(L.numberHash, numberHash)).returning({ u: L.userId })).length > 0;
  },
  async displayName(userId) {
    const [u] = await db
      .select({ name: schema.users.displayName })
      .from(schema.users)
      .where(and(eq(schema.users.id, userId), eq(schema.users.accountStatus, "active")));
    return u?.name ?? null;
  },
};

/**
 * For the account page: whether this person's account is connected, and the
 * last digits of their own number. Only ever called for the signed-in person.
 */
export async function ownWhatsAppStatus(userId: string) {
  const [r] = await db.select().from(L).where(eq(L.userId, userId));
  if (!r) return { connected: false as const };
  let ending: string | null = null;
  try {
    ending = getCrypto()?.decrypt(r.numberEnc).slice(-4) ?? null;
  } catch {
    // The key changed since pairing, so this link no longer matches incoming messages. Reconnecting fixes it.
    ending = null;
  }
  return { connected: true as const, linkedAt: r.linkedAt, ending };
}

/** For admins: connected or not, never the number. */
export async function isWhatsAppConnected(userIds: string[]) {
  if (!userIds.length) return new Set<string>();
  const rows = await db.select({ userId: L.userId }).from(L).where(inArray(L.userId, userIds));
  return new Set(rows.map((r) => r.userId));
}

/** A question from WhatsApp, answered with the same search as the website. */
export async function answerQuestion(question: string, siteUrl: string) {
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const { results } = await searchBusinesses({ q: question, tz });
  if (!results.length)
    return `I couldn't find "${question}" in ${town?.name ?? "town"}'s directory. If it should be there, let the town know: ${siteUrl}/directory?q=${encodeURIComponent(question)}`;

  const [b, ...more] = results;
  const src = sourceFor(b.sources, "hours");
  const lines = [answerSentence(b.name, b.open)];
  if (src) lines.push(`Hours from ${describeSource(src).replace(/ /g, " ")}.${staleHoursSince(b.sources, b.hours) !== null ? " They may be out of date." : ""}`);
  if (b.phone && b.status !== "closed") lines.push(`Call ${b.phone}`);
  lines.push(`${siteUrl}/business/${b.id}`);
  if (more.length) lines.push(`Also: ${more.slice(0, 2).map((m) => m.name).join(", ")}`);
  return lines.join("\n");
}

/** "post: …" from a connected number: a pending board post under their own account. */
export async function postFromWhatsApp(userId: string, text: string) {
  const [u] = await db
    .select({ id: schema.users.id, displayName: schema.users.displayName, email: schema.users.email, roles: schema.users.roles, isDemo: schema.users.isDemo })
    .from(schema.users)
    .where(and(eq(schema.users.id, userId), eq(schema.users.accountStatus, "active")));
  if (!u) return { ok: false as const, error: "this account can't post right now." };
  const user: SessionUser = u;
  const { title, body } = splitPost(text);
  try {
    const r = await createPost(user, { kind: "general", title, body, neighbourhood: "" }, { via: "whatsapp" });
    return r.ok ? { ok: true as const } : { ok: false as const, error: r.errors.join(" ") };
  } catch (err) {
    if (err instanceof BoardError) return { ok: false as const, error: err.message };
    throw err;
  }
}
