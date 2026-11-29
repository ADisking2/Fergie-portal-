import { handleMessage } from "@/lib/whatsapp/pairing";
import { answerQuestion, dbStore, getCrypto, postFromWhatsApp } from "@/lib/whatsapp/server";
import { publicBase, signedUrlCandidates, twiml, validTwilioSignature } from "@/lib/whatsapp/twilio";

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
