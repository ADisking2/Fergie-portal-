// Talking to Meta's WhatsApp Cloud API without its SDK: answer the webhook's
// one-time verification, check that a webhook really came from Meta, read the
// messages out of it, and send a reply. Pure functions except sendMetaText.

import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v21.0";

/**
 * Meta's subscribe check: GET ?hub.mode=subscribe&hub.verify_token=…&hub.challenge=…
 * Returns the challenge to echo back, or null if the token doesn't match.
 */
export function metaVerifyChallenge(params: URLSearchParams, verifyToken: string | undefined): string | null {
  if (!verifyToken) return null;
  if (params.get("hub.mode") !== "subscribe") return null;
  const got = Buffer.from(params.get("hub.verify_token") ?? "");
  const want = Buffer.from(verifyToken);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  return params.get("hub.challenge");
}

/** X-Hub-Signature-256: "sha256=" + HMAC-SHA256 of the raw request body, keyed with the app secret. */
export function metaSignature(appSecret: string, rawBody: string) {
  return "sha256=" + createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
}

export function validMetaSignature(appSecret: string, rawBody: string, header: string | null) {
  if (!header) return false;
  const want = Buffer.from(metaSignature(appSecret, rawBody));
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

export type MetaIncoming = {
  id: string;
  /** Sender in international form with a leading +, e.g. +16475550100. */
  from: string;
  type: string;
  /** The text, or null for voice notes, photos and other non-text messages. */
  text: string | null;
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/**
 * The incoming messages in a webhook payload. Status updates (sent, delivered,
 * read) carry no messages and give an empty list.
 */
export function parseMetaWebhook(payload: unknown): MetaIncoming[] {
  if (!isObj(payload) || payload.object !== "whatsapp_business_account") return [];
  const out: MetaIncoming[] = [];
  for (const entry of arr(payload.entry)) {
    if (!isObj(entry)) continue;
    for (const change of arr(entry.changes)) {
      if (!isObj(change) || !isObj(change.value)) continue;
      for (const m of arr(change.value.messages)) {
        if (!isObj(m) || typeof m.from !== "string" || !m.from) continue;
        const type = typeof m.type === "string" ? m.type : "unknown";
        const text = type === "text" && isObj(m.text) && typeof m.text.body === "string" ? m.text.body : null;
        const digits = m.from.replace(/\D/g, "");
        if (!digits) continue;
        out.push({ id: typeof m.id === "string" ? m.id : "", from: `+${digits}`, type, text });
      }
    }
  }
  return out;
}

/** The JSON body for one text reply. `to` may include a leading +. */
export const metaTextBody = (to: string, body: string) => ({
  messaging_product: "whatsapp",
  recipient_type: "individual",
  to: to.replace(/\D/g, ""),
  type: "text",
  text: { preview_url: true, body },
});

/** Send one text reply through the Cloud API. Throws on a non-2xx answer, without echoing the token or number. */
export async function sendMetaText(
  opts: { token: string; phoneNumberId: string; to: string; body: string },
  fetchImpl: typeof fetch = fetch,
) {
  const res = await fetchImpl(`${GRAPH}/${encodeURIComponent(opts.phoneNumberId)}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${opts.token}`, "content-type": "application/json" },
    body: JSON.stringify(metaTextBody(opts.to, opts.body)),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const j = (await res.json()) as { error?: { code?: number; message?: string } };
      detail = j.error ? ` (${j.error.code ?? "?"}: ${j.error.message ?? ""})` : "";
    } catch {
      /* not JSON */
    }
    throw new Error(`Meta send failed with ${res.status}${detail}`);
  }
}
