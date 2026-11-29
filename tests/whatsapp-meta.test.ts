import { describe, expect, it, vi } from "vitest";
import {
  metaSignature,
  metaTextBody,
  metaVerifyChallenge,
  parseMetaWebhook,
  sendMetaText,
  validMetaSignature,
} from "@/lib/whatsapp/meta";

// A trimmed copy of the payload Meta sends for one incoming text message.
const textPayload = {
  object: "whatsapp_business_account",
  entry: [
    {
      id: "WABA_ID",
      changes: [
        {
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: { display_phone_number: "15550000000", phone_number_id: "PHONE_ID" },
            contacts: [{ profile: { name: "Test" }, wa_id: "15550100100" }],
            messages: [{ from: "15550100100", id: "wamid.1", timestamp: "1764400000", type: "text", text: { body: "is the pharmacy open?" } }],
          },
        },
      ],
    },
  ],
};

describe("Meta webhook verification", () => {
  const q = (s: string) => new URLSearchParams(s);

  it("echoes the challenge when the token matches", () => {
    expect(metaVerifyChallenge(q("hub.mode=subscribe&hub.verify_token=fergie-word&hub.challenge=12345"), "fergie-word")).toBe("12345");
  });

  it("refuses a wrong token, a wrong mode or a missing token setting", () => {
    expect(metaVerifyChallenge(q("hub.mode=subscribe&hub.verify_token=nope&hub.challenge=1"), "fergie-word")).toBeNull();
    expect(metaVerifyChallenge(q("hub.mode=unsubscribe&hub.verify_token=fergie-word&hub.challenge=1"), "fergie-word")).toBeNull();
    expect(metaVerifyChallenge(q("hub.mode=subscribe&hub.verify_token=&hub.challenge=1"), undefined)).toBeNull();
  });
});

describe("Meta signatures", () => {
  const raw = JSON.stringify(textPayload);

  it("accepts the signature Meta would send", () => {
    expect(validMetaSignature("app-secret", raw, metaSignature("app-secret", raw))).toBe(true);
  });

  it("rejects a missing, wrong-secret or tampered signature", () => {
    expect(validMetaSignature("app-secret", raw, null)).toBe(false);
    expect(validMetaSignature("app-secret", raw, metaSignature("other-secret", raw))).toBe(false);
    expect(validMetaSignature("app-secret", raw + " ", metaSignature("app-secret", raw))).toBe(false);
    expect(validMetaSignature("app-secret", raw, "sha256=short")).toBe(false);
  });
});

describe("parseMetaWebhook", () => {
  it("reads the sender (with a +) and the text", () => {
    expect(parseMetaWebhook(textPayload)).toEqual([{ id: "wamid.1", from: "+15550100100", type: "text", text: "is the pharmacy open?" }]);
  });

  it("gives null text for a voice note", () => {
    const voice = structuredClone(textPayload);
    voice.entry[0].changes[0].value.messages = [{ from: "15550100100", id: "wamid.2", timestamp: "1", type: "audio" } as never];
    expect(parseMetaWebhook(voice)).toEqual([{ id: "wamid.2", from: "+15550100100", type: "audio", text: null }]);
  });

  it("ignores status updates, other objects and junk", () => {
    const status = structuredClone(textPayload) as { entry: { changes: { value: Record<string, unknown> }[] }[] };
    delete status.entry[0].changes[0].value.messages;
    status.entry[0].changes[0].value.statuses = [{ id: "wamid.1", status: "delivered" }];
    expect(parseMetaWebhook(status)).toEqual([]);
    expect(parseMetaWebhook({ object: "page", entry: [] })).toEqual([]);
    expect(parseMetaWebhook(null)).toEqual([]);
    expect(parseMetaWebhook("text")).toEqual([]);
  });
});

describe("sending a reply", () => {
  it("builds the Cloud API text body with digits only", () => {
    expect(metaTextBody("+15550100100", "Hi")).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "15550100100",
      type: "text",
      text: { preview_url: true, body: "Hi" },
    });
  });

  it("posts to the phone number's messages endpoint with the token", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendMetaText({ token: "TOKEN", phoneNumberId: "PHONE_ID", to: "+15550100100", body: "Hi" }, fetchImpl as unknown as typeof fetch);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://graph.facebook.com/v21.0/PHONE_ID/messages");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer TOKEN");
    expect(JSON.parse(String(init.body)).to).toBe("15550100100");
  });

  it("throws on an error answer without leaking the token", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: { code: 131030, message: "Recipient not in allowed list" } }), { status: 400 }));
    const p = sendMetaText({ token: "SECRET-TOKEN", phoneNumberId: "PHONE_ID", to: "+15550100100", body: "Hi" }, fetchImpl as unknown as typeof fetch);
    await expect(p).rejects.toThrow(/400.*131030/);
    await expect(p).rejects.not.toThrow(/SECRET-TOKEN/);
  });
});
