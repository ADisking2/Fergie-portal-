// Pairing a WhatsApp number with a Fergie account, and what the line does with
// each message. No database here: storage comes in through PairingStore, so the
// same rules run in the app and in the unit tests.

import { randomInt } from "node:crypto";
import { normalizeNumber, type WhatsAppCrypto } from "./crypto";

export const CODE_TTL_MS = 10 * 60_000; // a code works for 10 minutes
export const MAX_CODES_PER_HOUR = 5; // per account
export const MAX_WRONG_CODES = 5; // per sending number, per hour
const HOUR_MS = 60 * 60_000;

export interface PairingStore {
  codesCreatedSince(userId: string, since: Date): Promise<number>;
  /** Ends any unused code the person still has, so only the newest one works. */
  retireOpenCodes(userId: string, now: Date): Promise<void>;
  insertCode(row: { userId: string; codeHash: string; createdAt: Date; expiresAt: Date }): Promise<void>;
  /** The newest code with this hash, used or not. */
  findCode(codeHash: string): Promise<{ id: number; userId: string; expiresAt: Date; usedAt: Date | null } | null>;
  /** Marks a code used. False if it was already used (two messages racing). */
  useCode(id: number, now: Date): Promise<boolean>;
  attempts(numberHash: string): Promise<{ failures: number; windowStart: Date } | null>;
  saveAttempts(numberHash: string, failures: number, windowStart: Date): Promise<void>;
  clearAttempts(numberHash: string): Promise<void>;
  /** Links the number to the account, replacing the account's old number and any other account's link to this number. */
  link(userId: string, numberEnc: string, numberHash: string, now: Date): Promise<void>;
  linkedUser(numberHash: string): Promise<string | null>;
  unlinkUser(userId: string): Promise<boolean>;
  unlinkNumber(numberHash: string): Promise<boolean>;
  /** The account's display name, or null if it isn't an active account. */
  displayName(userId: string): Promise<string | null>;
}

// ---------- Codes ----------

/** "FERGIE-482193": six random digits, so a code can't be guessed in a few tries. */
export const newCode = () => `FERGIE-${String(randomInt(0, 1_000_000)).padStart(6, "0")}`;

/** A message that's trying to be a pairing code, tidied up; null if it isn't one. */
export function codeIn(text: string): string | null {
  const m = text.trim().match(/^fergie[\s-]*(\d{3,10})[.!]?$/i);
  return m ? `FERGIE-${m[1]}` : null;
}

export async function createPairingCode(store: PairingStore, crypto: WhatsAppCrypto, userId: string, now: Date, make = newCode) {
  const recent = await store.codesCreatedSince(userId, new Date(now.getTime() - HOUR_MS));
  if (recent >= MAX_CODES_PER_HOUR) return { ok: false as const, error: "too_many" as const };
  await store.retireOpenCodes(userId, now);
  const code = make();
  const expiresAt = new Date(now.getTime() + CODE_TTL_MS);
  await store.insertCode({ userId, codeHash: crypto.hashCode(code), createdAt: now, expiresAt });
  return { ok: true as const, code, expiresAt };
}

export type PairResult =
  | { status: "linked"; userId: string; displayName: string }
  | { status: "wrong" | "expired" | "used" | "locked" };

/** Someone sent a code from WhatsApp. Link their number if it's a live code. */
export async function pair(store: PairingStore, crypto: WhatsAppCrypto, from: string, code: string, now: Date): Promise<PairResult> {
  const numberHash = crypto.hashNumber(from);

  // Wrong codes can only be counted against the number that sends them.
  const tries = await store.attempts(numberHash);
  const inWindow = tries && now.getTime() - tries.windowStart.getTime() < HOUR_MS;
  if (inWindow && tries.failures >= MAX_WRONG_CODES) return { status: "locked" };
  const fail = async () => {
    await store.saveAttempts(numberHash, inWindow ? tries.failures + 1 : 1, inWindow ? tries.windowStart : now);
  };

  const row = await store.findCode(crypto.hashCode(code));
  if (!row) {
    await fail();
    return { status: "wrong" };
  }
  if (row.usedAt) {
    await fail();
    return { status: "used" };
  }
  if (row.expiresAt.getTime() <= now.getTime()) return { status: "expired" };

  const name = await store.displayName(row.userId);
  if (!name) {
    await fail();
    return { status: "wrong" };
  }
  if (!(await store.useCode(row.id, now))) return { status: "used" };

  await store.link(row.userId, crypto.encrypt(normalizeNumber(from)), numberHash, now);
  await store.clearAttempts(numberHash);
  return { status: "linked", userId: row.userId, displayName: name };
}

// ---------- Posts ----------

/** "post: Lost cat near the mill. Grey tabby…" -> a short title and the whole message as the body. */
export function splitPost(text: string) {
  const body = text.trim();
  const first = body.split(/\n/)[0].split(/(?<=[.!?])\s/)[0].trim();
  let title = first.length > 80 ? `${first.slice(0, 78).replace(/\s+\S*$/, "")}…` : first;
  if (title.length < 4) title = body.slice(0, 80);
  return { title, body };
}

// ---------- The line ----------

export type LineDeps = {
  store: PairingStore;
  /** Null when WHATSAPP_ENCRYPTION_KEY isn't set: questions still work, pairing doesn't. */
  crypto: WhatsAppCrypto | null;
  siteUrl: string;
  answer(question: string): Promise<string>;
  post(userId: string, text: string): Promise<{ ok: true } | { ok: false; error: string }>;
};

const HELP = new Set(["help", "hi", "hello", "hey", "menu", "start", "?"]);
const DISCONNECT = new Set(["stop", "disconnect", "unlink"]);

/** The reply to one incoming WhatsApp message. */
export async function handleMessage(deps: LineDeps, from: string, body: string, now: Date): Promise<string> {
  const { store, crypto, siteUrl } = deps;
  const text = body.trim();
  const word = text.toLowerCase().replace(/[.!]+$/, "");
  const account = `${siteUrl}/account`;
  const notReady = "Connecting accounts isn't switched on yet. You can still ask about businesses in town.";
  const userId = crypto ? await store.linkedUser(crypto.hashNumber(from)) : null;

  const code = codeIn(text);
  if (code) {
    if (!crypto) return notReady;
    const r = await pair(store, crypto, from, code, now);
    if (r.status === "linked") return `You're connected to Fergie as ${r.displayName}. Send help to see what you can do.`;
    if (r.status === "locked") return `Too many wrong codes from this number. Wait an hour, then get a new code from your account page: ${account}`;
    return `That code didn't work. It may have expired or already been used. Get a new one from your account page: ${account}`;
  }

  if (DISCONNECT.has(word)) {
    if (!crypto || !(await store.unlinkNumber(crypto.hashNumber(from))))
      return "This number isn't connected to a Fergie account, so there's nothing to disconnect.";
    return `Disconnected. Fergie has deleted your number. You can still ask questions here, and connect again any time from ${account}`;
  }

  if (!text || HELP.has(word)) {
    const name = userId ? await store.displayName(userId) : null;
    return name
      ? `You're connected as ${name}.\n• Ask about any business, like "is the pharmacy open?"\n• Send "post:" and your message to post on the community board. A person checks it first.\n• Send "disconnect" to unlink this number.`
      : `Ask about any business in town, like "is the pharmacy open?" or "plumber".\nTo post on the community board, connect your account first: ${account}`;
  }

  const posting = text.match(/^post\s*:\s*([\s\S]*)$/i);
  if (posting) {
    if (!userId) return `Connect your account first: ${account}`;
    const r = await deps.post(userId, posting[1]);
    return r.ok
      ? "Thanks. Your post is waiting for review. A person checks every post, usually within a day."
      : `Your post wasn't sent: ${r.error}`;
  }

  if (text.length > 200) return 'Ask a shorter question, like "is the pharmacy open?"';
  return deps.answer(text);
}
