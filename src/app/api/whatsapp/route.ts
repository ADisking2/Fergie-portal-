import { handleMessage } from "@/lib/whatsapp/pairing";
import { answerQuestion, dbStore, getCrypto, postFromWhatsApp, whatsappProvider } from "@/lib/whatsapp/server";
import { publicBase, signedUrlCandidates, twiml, validTwilioSignature } from "@/lib/whatsapp/twilio";
import { parseVonageInbound, sendVonageText, validVonageJwt, validVonageKey } from "@/lib/whatsapp/vonage";

export const dynamic = "force-dynamic";

const xml = (body: string) => new Response(twiml(body), { headers: { "content-type": "text/xml; charset=utf-8", "cache-control": "no-store" } });
const SORRY = "Sorry, something went wrong on our side. Please try again in a minute.";
const TYPE_IT = "Please type your question for now. Fergie can't read voice notes, photos or files yet.";

/** Work out the reply to one message, with the same rules for every provider. */
function reply(site: string, from: string, body: string) {
  return handleMessage(
    { store: dbStore, crypto: getCrypto(), siteUrl: site, answer: (q) => answerQuestion(q, site), post: postFromWhatsApp },
    from,
    body,
    new Date(),
  );
}

export async function POST(req: Request) {
  return whatsappProvider() === "vonage" ? postVonage(req) : postTwilio(req);
}

// Vonage's Messages API sandbox. The inbound webhook URL carries our secret key;
// the reply is sent back through Vonage's API, and the webhook gets a quick 200
// (anything else makes Vonage retry for a day).
async function postVonage(req: Request) {
  const apiKey = process.env.VONAGE_API_KEY;
  const apiSecret = process.env.VONAGE_API_SECRET;
  const fromNumber = process.env.WHATSAPP_NUMBER;
  if (!apiKey || !apiSecret || !fromNumber || !process.env.VONAGE_WEBHOOK_KEY)
    return new Response("The WhatsApp line isn't set up.", { status: 503 });

  if (!validVonageKey(req.url, process.env.VONAGE_WEBHOOK_KEY)) {
    console.warn("whatsapp(vonage): refused a request without the webhook key. The inbound URL must end in ?key=<VONAGE_WEBHOOK_KEY>.");
    return new Response("Forbidden", { status: 403 });
  }

  const raw = await req.text();
  const sigSecret = process.env.VONAGE_SIGNATURE_SECRET;
  const auth = req.headers.get("authorization");
  if (sigSecret && auth && !validVonageJwt(auth, sigSecret, raw)) {
    console.warn("whatsapp(vonage): refused a request whose signed token didn't match VONAGE_SIGNATURE_SECRET.");
    return new Response("Forbidden", { status: 403 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("ok");
  }
  const m = parseVonageInbound(payload);
  if (!m) return new Response("ok");

  const site = publicBase(req.url, req.headers, process.env.SITE_URL);
  let text: string;
  try {
    text = m.text === null ? TYPE_IT : await reply(site, m.from, m.text);
  } catch (err) {
    console.error("whatsapp(vonage): message failed", err instanceof Error ? err.message : err);
    text = SORRY;
  }
  try {
    await sendVonageText({ apiKey, apiSecret, from: fromNumber, to: m.from, text });
  } catch (err) {
    console.error("whatsapp(vonage): reply failed", err instanceof Error ? err.message : err);
  }
  return new Response("ok", { headers: { "cache-control": "no-store" } });
}

// Twilio's WhatsApp webhook. Only requests signed with our Twilio auth token are
// answered; the reply goes back in the response, so nothing is sent from here.
async function postTwilio(req: Request) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return new Response("The WhatsApp line isn't set up.", { status: 503 });

  const form = await req.formData();
  const params: Record<string, string> = {};
  for (const [k, v] of form) if (typeof v === "string") params[k] = v;

  // Twilio signs the public URL it called, which behind Render's proxy isn't req.url.
  const signature = req.headers.get("x-twilio-signature");
  const urls = signedUrlCandidates(req.url, req.headers, process.env.SITE_URL);
  if (!urls.some((url) => validTwilioSignature(token, url, params, signature))) {
    // Shows up in the host's logs, so a refused message says why. No secrets in it.
    console.warn(
      signature
        ? `whatsapp: refused a message because its Twilio signature didn't match. Checked ${urls.join(", ")}. Check TWILIO_AUTH_TOKEN, and that Twilio's webhook is exactly one of those addresses.`
        : "whatsapp: refused a request with no Twilio signature.",
    );
    return new Response("Forbidden", { status: 403 });
  }
  const site = publicBase(req.url, req.headers, process.env.SITE_URL);

  const from = params.From ?? "";
  if (!from) return new Response("Missing sender", { status: 400 });

  try {
    return xml(await reply(site, from, params.Body ?? ""));
  } catch (err) {
    console.error("whatsapp: message failed", err instanceof Error ? err.message : err);
    return xml(SORRY);
  }
}
