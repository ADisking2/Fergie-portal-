import { handleMessage } from "@/lib/whatsapp/pairing";
import { answerQuestion, dbStore, getCrypto, postFromWhatsApp } from "@/lib/whatsapp/server";
import { twiml, validTwilioSignature } from "@/lib/whatsapp/twilio";

export const dynamic = "force-dynamic";

const xml = (body: string) => new Response(twiml(body), { headers: { "content-type": "text/xml; charset=utf-8", "cache-control": "no-store" } });

// Twilio's WhatsApp webhook. Only requests signed with our Twilio auth token are
// answered; the reply goes back in the response, so nothing is sent from here.
export async function POST(req: Request) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return new Response("The WhatsApp line isn't set up.", { status: 503 });

  const form = await req.formData();
  const params: Record<string, string> = {};
  for (const [k, v] of form) if (typeof v === "string") params[k] = v;

  // Twilio signs the public URL it called, which behind Render's proxy isn't req.url.
  const site = (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  if (!validTwilioSignature(token, `${site}/api/whatsapp`, params, req.headers.get("x-twilio-signature")))
    return new Response("Forbidden", { status: 403 });

  const from = params.From ?? "";
  if (!from) return new Response("Missing sender", { status: 400 });

  try {
    const reply = await handleMessage(
      { store: dbStore, crypto: getCrypto(), siteUrl: site, answer: (q) => answerQuestion(q, site), post: postFromWhatsApp },
      from,
      params.Body ?? "",
      new Date(),
    );
    return xml(reply);
  } catch (err) {
    console.error("whatsapp: message failed", err instanceof Error ? err.message : err);
    return xml("Sorry, something went wrong on our side. Please try again in a minute.");
  }
}
