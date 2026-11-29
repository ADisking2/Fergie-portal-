// Keeping WhatsApp numbers safe at rest. Pure functions over node:crypto.
//
// WHATSAPP_ENCRYPTION_KEY is 32 random bytes, as base64 or hex. Two separate
// keys are derived from it: one encrypts numbers (AES-256-GCM), the other keys
// the hashes (HMAC-SHA256) that incoming messages and pairing codes are looked
// up by. The hash is salted with that secret key, so it can't be reversed by
// hashing every phone number without the key.

import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

export type WhatsAppCrypto = {
  encrypt(text: string): string;
  decrypt(blob: string): string;
  hashNumber(number: string): string;
  hashCode(code: string): string;
};

/** "whatsapp:+1 519-555-0123" -> "+15195550123" */
export function normalizeNumber(from: string) {
  const s = from.replace(/^whatsapp:/i, "").trim();
  return `${s.startsWith("+") ? "+" : ""}${s.replace(/\D/g, "")}`;
}

/** The key as 32 bytes, or null if it's missing or the wrong length. */
export function parseKey(raw: string | undefined): Buffer | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const buf = /^[0-9a-f]{64}$/i.test(s) ? Buffer.from(s, "hex") : Buffer.from(s, "base64");
  return buf.length === 32 ? buf : null;
}

const derive = (key: Buffer, label: string) => Buffer.from(hkdfSync("sha256", key, Buffer.alloc(0), `fergie-whatsapp-${label}`, 32));

export function makeCrypto(raw: string | undefined): WhatsAppCrypto | null {
  const key = parseKey(raw);
  if (!key) return null;
  const encKey = derive(key, "encrypt");
  const hashKey = derive(key, "hash");
  const hmac = (s: string) => createHmac("sha256", hashKey).update(s).digest("hex");

  return {
    encrypt(text) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", encKey, iv);
      const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
      return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), body.toString("base64url")].join(".");
    },
    decrypt(blob) {
      const [v, iv, tag, body] = blob.split(".");
      if (v !== "v1" || !iv || !tag || !body) throw new Error("Not a stored WhatsApp number");
      const decipher = createDecipheriv("aes-256-gcm", encKey, Buffer.from(iv, "base64url"));
      decipher.setAuthTag(Buffer.from(tag, "base64url"));
      return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
    },
    hashNumber: (number) => hmac(`number:${normalizeNumber(number)}`),
    hashCode: (code) => hmac(`code:${code.toUpperCase()}`),
  };
}
