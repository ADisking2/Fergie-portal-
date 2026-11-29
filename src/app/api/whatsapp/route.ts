import { handleMessage } from "@/lib/whatsapp/pairing";
import { metaVerifyChallenge, parseMetaWebhook, sendMetaText, validMetaSignature } from "@/lib/whatsapp/meta";
import { answerQuestion, dbStore, getCrypto, postFromWhatsApp, whatsappProvider } from "@/lib/whatsapp/server";
import { twiml, validTwilioSignature } from "@/lib/whatsapp/twilio";

export const dynamic = "force-dynamic";

const xml = (body: string) => new Response(twiml(body), { headers: { "content-type": "text/xml; charset=utf-8", "cache-control": "no-store" } });
const siteUrl = (req: Request) => (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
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

// Meta's one-time webhook check when the callback URL is saved in the app dashboard.
export async function GET(req: Request) {
  if (whatsappProvider() !== "meta") return new Response("Not found", { status: 404 });
  const challenge = metaVerifyChallenge(new URL(req.url).searchParams, process.env.META_WA_VERIFY_TOKEN);
  if (challenge === null) return new Response("Forbidden", { status: 403 });
  return new Response(challenge, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  return whatsappProvider() === "meta" ? postMeta(req) : postTwilio(req);
}

// Meta's WhatsApp Cloud API. Only requests signed with our app secret are read;
// replies are sent back through the Graph API, and the webhook always gets a quick 200.
async function postMeta(req: Request) {
  const secret = process.env.META_APP_SECRET;
  const token = process.env.META_WA_TOKEN;
  const phoneNumberId = process.env.META_WA_PHONE_NUMBER_ID;
  if (!secret || !token || !phoneNumberId) return new Response("The WhatsApp line isn't set up.", { status: 503 });

  const raw = await req.text();
  if (!validMetaSignature(secret, raw, req.headers.get("x-hub-signature-256"))) return new Response("Forbidden", { status: 403 });

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const site = siteUrl(req);
  for (const m of parseMetaWebhook(payload)) {
    let text: string;
    try {
      text = m.text === null ? TYPE_IT : await reply(site, m.from, m.text);
    } catch (err) {
      console.error("whatsapp(meta): message failed", err instanceof Error ? err.message : err);
      text = SORRY;
    }
    try {
      await sendMetaText({ token, phoneNumberId, to: m.from, body: text });
    } catch (err) {
      console.error("whatsapp(meta): reply failed", err instanceof Error ? err.message : err);
    }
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
  const site = siteUrl(req);
  if (!validTwilioSignature(token, `${site}/api/whatsapp`, params, req.headers.get("x-twilio-signature")))
    return new Response("Forbidden", { status: 403 });

  const from = params.From ?? "";
  if (!from) return new Response("Missing sender", { status: 400 });

  try {
    return xml(await reply(site, from, params.Body ?? ""));
  } catch (err) {
    console.error("whatsapp: message failed", err instanceof Error ? err.message : err);
    return xml(SORRY);
  }
}
