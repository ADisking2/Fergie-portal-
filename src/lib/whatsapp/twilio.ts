// Talking to Twilio without its SDK: check that a webhook really came from
// Twilio, and answer it with TwiML. Pure functions.

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Twilio's X-Twilio-Signature: HMAC-SHA1, keyed with the auth token, of the full
 * URL Twilio called followed by every POST parameter (sorted by name) as name+value.
 */
export function twilioSignature(authToken: string, url: string, params: Record<string, string>) {
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  return createHmac("sha1", authToken).update(data, "utf8").digest("base64");
}

export function validTwilioSignature(authToken: string, url: string, params: Record<string, string>, header: string | null) {
  if (!header) return false;
  const want = Buffer.from(twilioSignature(authToken, url, params));
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

type Headers = { get(name: string): string | null };

/** The public base address this request came in on, as a visitor would type it. */
export function publicBase(requestUrl: string, headers: Headers, siteUrl?: string) {
  if (siteUrl) return siteUrl.replace(/\/$/, "");
  const u = new URL(requestUrl);
  const host = (headers.get("x-forwarded-host") ?? headers.get("host") ?? u.host).split(",")[0].trim();
  const proto = (headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "")).split(",")[0].trim();
  return `${proto}://${host}`;
}

/**
 * Every address Twilio may have signed for this request. Behind a proxy (Render)
 * the URL the app sees is http and internal, while Twilio signed the public https
 * one, so try SITE_URL, the forwarded host and protocol, and plain https too.
 * Each one still has to carry a valid signature made with our auth token.
 */
export function signedUrlCandidates(requestUrl: string, headers: Headers, siteUrl?: string) {
  const u = new URL(requestUrl);
  const path = u.pathname + u.search;
  const host = (headers.get("x-forwarded-host") ?? headers.get("host") ?? u.host).split(",")[0].trim();
  const out = new Set<string>();
  if (siteUrl) out.add(siteUrl.replace(/\/$/, "") + path);
  out.add(publicBase(requestUrl, headers) + path);
  out.add(`https://${host}${path}`);
  out.add(requestUrl);
  return [...out];
}

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** One reply message as TwiML. */
export const twiml = (text: string) => `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${xml(text)}</Message></Response>`;
