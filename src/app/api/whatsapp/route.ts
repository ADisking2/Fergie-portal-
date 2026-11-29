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
  if (!apiKey || !apiSecret || !lineNumber || !process.env.VONAGE_WEBHOOK_KEY)
    return new Response("The WhatsApp line isn't set up.", { status: 503 });

  if (!validVonageKey(req.url, process.env.VONAGE_WEBHOOK_KEY)) {
    console.warn("whatsapp: refused a request without the webhook key. The inbound URL must end in ?key=<VONAGE_WEBHOOK_KEY>.");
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
    return ok();
  }
  const m = parseVonageInbound(payload);
  // Not a WhatsApp message to us (a delivery receipt, another channel, or our own number): nothing to answer.
  if (!m || m.from.replace(/\D/g, "") === lineNumber.replace(/\D/g, "")) return ok();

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
  } catch (err) {
    console.error("whatsapp: reply failed:", scrub(err));
  }
  return ok();
}
