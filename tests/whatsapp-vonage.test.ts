import { createHash, createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  VONAGE_SANDBOX_URL,
  parseVonageInbound,
  sendVonageText,
  validVonageJwt,
  validVonageKey,
  vonageTextBody,
} from "@/lib/whatsapp/vonage";

// A Messages API v1 inbound WhatsApp text, as the sandbox sends it.
const inbound = {
  channel: "whatsapp",
  message_uuid: "aaaaaaaa-bbbb-cccc-dddd-0123456789ab",
  to: "14157386102",
  from: "15550100100",
  timestamp: "2026-11-29T10:50:00Z",
  message_type: "text",
  text: "is the pharmacy open?",
  profile: { name: "Test" },
};

describe("webhook key", () => {
  it("accepts the right key", () => {
    expect(validVonageKey("https://site.example/api/whatsapp?key=abc123", "abc123")).toBe(true);
  });

  it("refuses a missing, wrong or unset key", () => {
    expect(validVonageKey("https://site.example/api/whatsapp", "abc123")).toBe(false);
    expect(validVonageKey("https://site.example/api/whatsapp?key=abc124", "abc123")).toBe(false);
    expect(validVonageKey("https://site.example/api/whatsapp?key=", "abc123")).toBe(false);
    expect(validVonageKey("https://site.example/api/whatsapp?key=abc123", undefined)).toBe(false);
  });
});

describe("signed webhooks (optional JWT)", () => {
  const raw = JSON.stringify(inbound);
  const sign = (secret: string, payload: object, header: object = { alg: "HS256", typ: "JWT" }) => {
    const h = Buffer.from(JSON.stringify(header)).toString("base64url");
    const p = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const s = createHmac("sha256", secret).update(`${h}.${p}`).digest("base64url");
    return `Bearer ${h}.${p}.${s}`;
  };
  const hash = createHash("sha256").update(raw).digest("hex");

  it("accepts a token signed with the secret whose payload_hash matches", () => {
    expect(validVonageJwt(sign("sig-secret", { payload_hash: hash, exp: Date.now() / 1000 + 60 }), "sig-secret", raw)).toBe(true);
  });

  it("refuses a wrong secret, a changed body, an expired token or another algorithm", () => {
    expect(validVonageJwt(sign("other", { payload_hash: hash }), "sig-secret", raw)).toBe(false);
    expect(validVonageJwt(sign("sig-secret", { payload_hash: hash }), "sig-secret", raw + " ")).toBe(false);
    expect(validVonageJwt(sign("sig-secret", { payload_hash: hash, exp: 1 }), "sig-secret", raw)).toBe(false);
    expect(validVonageJwt(sign("sig-secret", { payload_hash: hash }, { alg: "none" }), "sig-secret", raw)).toBe(false);
    expect(validVonageJwt(null, "sig-secret", raw)).toBe(false);
    expect(validVonageJwt("Bearer not.a.jwt", "sig-secret", raw)).toBe(false);
  });
});

describe("parseVonageInbound", () => {
  it("reads a v1 text message, sender with a +", () => {
    expect(parseVonageInbound(inbound)).toEqual({ from: "+15550100100", type: "text", text: "is the pharmacy open?" });
  });

  it("gives null text for a voice note", () => {
    expect(parseVonageInbound({ ...inbound, message_type: "audio", text: undefined, audio: { url: "https://x" } })).toEqual({
      from: "+15550100100",
      type: "audio",
      text: null,
    });
  });

  it("reads the older v0.1 shape", () => {
    const old = {
      message_uuid: "x",
      from: { type: "whatsapp", number: "15550100100" },
      to: { type: "whatsapp", number: "14157386102" },
      message: { content: { type: "text", text: "help" } },
    };
    expect(parseVonageInbound(old)).toEqual({ from: "+15550100100", type: "text", text: "help" });
  });

  it("ignores other channels, status updates and junk", () => {
    expect(parseVonageInbound({ ...inbound, channel: "sms" })).toBeNull();
    expect(parseVonageInbound({ message_uuid: "x", status: "delivered", to: "15550100100" })).toBeNull();
    // A real receipt names both numbers; it must still not be read as a message to answer.
    expect(parseVonageInbound({ message_uuid: "x", status: "read", channel: "whatsapp", from: "14157386102", to: "15550100100" })).toBeNull();
    expect(parseVonageInbound(null)).toBeNull();
    expect(parseVonageInbound("text")).toBeNull();
  });
});

describe("sending a reply", () => {
  it("builds the sandbox body with digits only", () => {
    expect(vonageTextBody("+14157386102", "+15550100100", "Hi")).toEqual({
      from: "14157386102",
      to: "15550100100",
      channel: "whatsapp",
      message_type: "text",
      text: "Hi",
    });
  });

  it("posts to the sandbox with basic auth", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 202 }));
    await sendVonageText({ apiKey: "KEY", apiSecret: "SECRET", from: "14157386102", to: "+15550100100", text: "Hi" }, fetchImpl as unknown as typeof fetch);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(VONAGE_SANDBOX_URL);
    expect((init.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from("KEY:SECRET").toString("base64")}`);
    expect(JSON.parse(String(init.body)).to).toBe("15550100100");
  });

  it("throws on an error answer without leaking the secret", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ title: "Unauthorized", detail: "bad credentials" }), { status: 401 }));
    const p = sendVonageText({ apiKey: "KEY", apiSecret: "TOP-SECRET", from: "1", to: "2", text: "Hi" }, fetchImpl as unknown as typeof fetch);
    await expect(p).rejects.toThrow(/401.*Unauthorized/);
    await expect(p).rejects.not.toThrow(/TOP-SECRET/);
  });
});
