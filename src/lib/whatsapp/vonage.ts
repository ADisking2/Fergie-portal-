// Talking to Vonage's Messages API sandbox without its SDK: check the webhook's
// shared key, read the message out of it, and send a reply. Pure functions
// except sendVonageText.
//
// Vonage's sandbox docs don't promise signed webhooks, so the inbound URL
// carries a secret key (…/api/whatsapp?key=…) that only we and Vonage know.
// If VONAGE_SIGNATURE_SECRET is set and Vonage sends a signed JWT, that is
// checked as well.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const VONAGE_SANDBOX_URL = "https://messages-sandbox.nexmo.com/v1/messages";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** The ?key= on the webhook URL must match VONAGE_WEBHOOK_KEY. */
export function validVonageKey(url: string, expected: string | undefined) {
  if (!expected) return false;
  let got = "";
  try {
    got = new URL(url).searchParams.get("key") ?? "";
  } catch {
    return false;
  }
  return got.length > 0 && same(got, expected);
}

const b64url = (b: Buffer) => b.toString("base64url");

/**
 * Vonage's signed webhooks: Authorization: Bearer <JWT, HS256, keyed with the
 * account's signature secret>, whose payload_hash is the SHA-256 of the body.
 */
export function validVonageJwt(authHeader: string | null, secret: string, rawBody: string) {
  const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [h, p, s] = parts;
  let header: { alg?: string };
  let payload: { payload_hash?: string; exp?: number };
  try {
    header = JSON.parse(Buffer.from(h, "base64url").toString("utf8"));
    payload = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));
  } catch {
    return false;
  }
  if (header.alg !== "HS256") return false;
  if (!same(b64url(createHmac("sha256", secret).update(`${h}.${p}`).digest()), s)) return false;
  if (payload.exp && payload.exp * 1000 < Date.now()) return false;
  if (payload.payload_hash && payload.payload_hash !== createHash("sha256").update(rawBody, "utf8").digest("hex")) return false;
  return true;
}

export type VonageIncoming = {
  /** Sender in international form with a leading +. */
  from: string;
  type: string;
  /** The text, or null for voice notes, photos and other non-text messages. */
  text: string | null;
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * The message in an inbound webhook. Handles the Messages API v1 shape
 * ({ channel, from, message_type, text }) and the older v0.1 shape
 * ({ from: { type, number }, message: { content: { type, text } } }).
 * Anything that isn't a WhatsApp message gives null.
 */
export function parseVonageInbound(payload: unknown): VonageIncoming | null {
  if (!isObj(payload)) return null;

  let fromRaw: unknown = payload.from;
  let type: unknown = payload.message_type;
  let text: unknown = payload.text;
  let channel: unknown = payload.channel;

  if (isObj(payload.from)) {
    fromRaw = payload.from.number;
    channel = payload.from.type;
    const content = isObj(payload.message) && isObj(payload.message.content) ? payload.message.content : null;
    type = content?.type;
    text = content?.text;
  }

  if (channel !== undefined && channel !== "whatsapp") return null;
  // A delivery receipt ("submitted", "delivered", "read"…), not a message: answering it would loop.
  if (typeof payload.status === "string" && type === undefined) return null;
  if (typeof fromRaw !== "string") return null;
  const digits = fromRaw.replace(/\D/g, "");
  if (!digits) return null;
  const kind = typeof type === "string" ? type : "unknown";
  return { from: `+${digits}`, type: kind, text: kind === "text" && typeof text === "string" ? text : null };
}

/** The JSON body for one sandbox text reply. Numbers go without a +. */
export const vonageTextBody = (from: string, to: string, text: string) => ({
  from: from.replace(/\D/g, ""),
  to: to.replace(/\D/g, ""),
  channel: "whatsapp",
  message_type: "text",
  text,
});

/** Send one text reply through the sandbox with the account's API key and secret. */
export async function sendVonageText(
  opts: { apiKey: string; apiSecret: string; from: string; to: string; text: string; url?: string },
  fetchImpl: typeof fetch = fetch,
) {
  const auth = Buffer.from(`${opts.apiKey}:${opts.apiSecret}`).toString("base64");
  const res = await fetchImpl(opts.url ?? VONAGE_SANDBOX_URL, {
    method: "POST",
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(vonageTextBody(opts.from, opts.to, opts.text)),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const j = (await res.json()) as { title?: string; detail?: string };
      detail = j.title || j.detail ? ` (${[j.title, j.detail].filter(Boolean).join(": ")})` : "";
    } catch {
      /* not JSON */
    }
    throw new Error(`Vonage send failed with ${res.status}${detail}`);
  }
}
