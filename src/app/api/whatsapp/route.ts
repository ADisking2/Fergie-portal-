import { baseUrl } from "@/lib/site";
import { handleMessage } from "@/lib/whatsapp/pairing";
import { answerQuestion, dbStore, getCrypto, postFromWhatsApp } from "@/lib/whatsapp/server";
import { parseVonageInbound, sendVonageText, validVonageJwt, validVonageKey } from "@/lib/whatsapp/vonage";

export const dynamic = "force-dynamic";

const SORRY = "Sorry, something went wrong on our side. Please try again in a minute.";
const TYPE_IT = "Please type your question for now. Fergie can't read voice notes, photos or files yet.";
const ok = () => new Response("ok", { headers: { "cache-control": "no-store" } });

/** Error text for the logs, with anything that looks like a phone number taken out. */
const scrub = (err: unknown) => (err instanceof Error ? err.message : String(err)).replace(/\+?\d[\d\s().-]{6,}\d/g, "[number]");

// Vonage's Messages API sandbox. The inbound webhook URL carries our secret key;
// the reply is sent back through Vonage's API, and the webhook gets a quick 200
// (anything else makes Vonage retry for a day).
export async function POST(req: Request) {
  const apiKey = process.env.VONAGE_API_KEY;
  const apiSecret = process.env.VONAGE_API_SECRET;
  const lineNumber = process.env.WHATSAPP_NUMBER;
  // Every call leaves one line in the host's logs, so "nothing happened" can be told
  // apart from "Vonage never called". Names and counts only: no numbers, keys or text.
  if (!apiKey || !apiSecret || !lineNumber || !process.env.VONAGE_WEBHOOK_KEY) {
    const settings = { VONAGE_API_KEY: apiKey, VONAGE_API_SECRET: apiSecret, WHATSAPP_NUMBER: lineNumber, VONAGE_WEBHOOK_KEY: process.env.VONAGE_WEBHOOK_KEY };
    const missing = Object.keys(settings).filter((k) => !settings[k as keyof typeof settings]);
    console.warn(`whatsapp: a request came in, but the line isn't set up. Missing: ${missing.join(", ")}.`);
    return new Response("The WhatsApp line isn't set up.", { status: 503 });
  }

  if (!validVonageKey(req.url, process.env.VONAGE_WEBHOOK_KEY)) {
    const sent = new URL(req.url).searchParams.has("key");
    console.warn(
      sent
        ? "whatsapp: refused a request whose ?key= doesn't match VONAGE_WEBHOOK_KEY. Copy the key into Vonage's Inbound URL again."
        : "whatsapp: refused a request without the webhook key. The inbound URL must end in ?key=<VONAGE_WEBHOOK_KEY>.",
    );
    return new Response("Forbidden", { status: 403 });
  }

  const raw = await req.text();
  const sigSecret = process.env.VONAGE_SIGNATURE_SECRET;
  const auth = req.headers.get("authorization");
  if (sigSecret && auth && !validVonageJwt(auth, sigSecret, raw)) {
    console.warn("whatsapp: refused a request whose signed token didn't match VONAGE_SIGNATURE_SECRET.");
    return new Response("Forbidden", { status: 403 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    console.warn(`whatsapp: ignored a webhook whose body isn't JSON (content-type: ${req.headers.get("content-type") ?? "none"}).`);
    return ok();
  }
  const m = parseVonageInbound(payload);
  // Not a WhatsApp message to us (a delivery receipt, another channel, or our own number): nothing to answer.
  if (!m || m.from.replace(/\D/g, "") === lineNumber.replace(/\D/g, "")) {
    const o = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
    const kind = typeof o.status === "string" ? `a "${o.status}" receipt` : m ? "a message from the line's own number" : "a webhook that isn't an incoming WhatsApp message";
    console.log(`whatsapp: ignored ${kind} (fields: ${Object.keys(o).join(", ") || "none"}; channel: ${String(o.channel ?? "-")}).`);
    return ok();
  }

  const site = await baseUrl();
  let text: string;
  try {
    text =
      m.text === null
        ? TYPE_IT
        : await handleMessage(
            { store: dbStore, crypto: getCrypto(), siteUrl: site, answer: (q) => answerQuestion(q, site), post: postFromWhatsApp },
            m.from,
            m.text,
            new Date(),
          );
  } catch (err) {
    console.error("whatsapp: message failed:", scrub(err));
    text = SORRY;
  }
  try {
    await sendVonageText({ apiKey, apiSecret, from: lineNumber, to: m.from, text });
    console.log(`whatsapp: answered a ${m.type} message.`);
  } catch (err) {
    console.error("whatsapp: reply failed:", scrub(err));
  }
  return ok();
}
