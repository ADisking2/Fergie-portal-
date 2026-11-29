import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { getTown } from "@/lib/town";
import { btn, linkCls } from "@/lib/ui";
import { CODE_TTL_MS, MAX_CODES_PER_HOUR, MAX_WRONG_CODES } from "@/lib/whatsapp/pairing";
import { lineConfig } from "@/lib/whatsapp/server";

export const metadata: Metadata = {
  title: "Ask Fergie",
  description: "Ask about businesses in town on WhatsApp, and post to the community board once your account is connected.",
};

export default async function Ask() {
  const town = await getTown();
  const { digits, join, provider } = lineConfig();
  const shown = digits ? `+${digits}` : "";
  const wa = (text: string) => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

  return (
    <article className="flex max-w-prose flex-col gap-4">
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Ask Fergie</h1>
      <p>Ask about any business in {town?.name ?? "town"} and get the same answer the directory gives, with where its hours came from.</p>

      <section id="whatsapp" aria-labelledby="whatsapp-title" className="flex scroll-mt-4 flex-col gap-3">
        <h2 id="whatsapp-title" className="pt-2 text-xl font-bold">On WhatsApp</h2>
        {digits ? (
          <>
            <p>Anyone can use it. You don&apos;t need an account to ask.</p>
            <ol className="flex flex-col gap-4">
              {provider === "meta" ? (
                <li className="flex flex-col gap-2">
                  <p>
                    <span className="font-semibold">1. Check you can use it.</span> While Fergie tries this out, the line runs on
                    WhatsApp&apos;s free test number, which only answers phones the town has added. Everyone will be able to use it
                    once the town registers its own WhatsApp Business number.
                  </p>
                </li>
              ) : (
                <li className="flex flex-col gap-2">
                  <p>
                    <span className="font-semibold">1. Join Fergie&apos;s line, the first time only.</span> It runs on Twilio&apos;s test sandbox,
                    which only answers numbers that have sent its join message{join ? "" : ". The site's admin can tell you the join words"}.
                  </p>
                  {join && (
                    <a href={wa(`join ${join}`)} rel="noopener" className={`${btn.secondary} w-full sm:w-auto sm:self-start`}>
                      Send &ldquo;join {join}&rdquo;
                    </a>
                  )}
                </li>
              )}
              <li className="flex flex-col gap-2">
                <p>
                  <span className="font-semibold">2. Ask anything.</span> Like &ldquo;is the pharmacy open?&rdquo; or &ldquo;plumber&rdquo;.
                </p>
                <a href={wa("help")} rel="noopener" className={`${btn.primary} w-full sm:w-auto sm:self-start`}>
                  <MessageCircle aria-hidden="true" className="size-4" />
                  Open WhatsApp
                </a>
              </li>
            </ol>
            <p className="text-sm text-muted-foreground">
              Or message{" "}
              <a href={`https://wa.me/${digits}`} rel="noopener" className={linkCls}>
                {shown}
              </a>{" "}
              yourself.
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">The WhatsApp line isn&apos;t switched on yet.</p>
        )}

        <h3 className="pt-1 font-bold">What you can send</h3>
        <ul className="list-disc pl-5">
          <li>
            A question, like &ldquo;is the pharmacy open?&rdquo; or &ldquo;plumber&rdquo;. You get the best match: whether it&apos;s open now,
            where its hours came from, its phone number and a link.
          </li>
          <li>&ldquo;help&rdquo; for this list.</li>
          <li>
            &ldquo;post:&rdquo; followed by your message, to post on the community board. Your account has to be connected first, and a person
            checks every post before it appears, just like posts sent from this site.
          </li>
          <li>&ldquo;disconnect&rdquo; or &ldquo;stop&rdquo; to unlink your number.</li>
        </ul>

        <h3 className="pt-1 font-bold">Connecting your account</h3>
        <ol className="list-decimal pl-5">
          <li>
            Sign in and open <Link href="/account#whatsapp" className={linkCls}>Your account</Link>. Under &ldquo;Connect WhatsApp&rdquo;, choose
            &ldquo;Get a pairing code&rdquo;.
          </li>
          <li>Send the code, like FERGIE-482193, to Fergie on WhatsApp. &ldquo;Open in WhatsApp&rdquo; types it in for you.</li>
          <li>Fergie replies that you&apos;re connected, with your name.</li>
        </ol>
        <p>
          Each code works once, for {CODE_TTL_MS / 60_000} minutes, and you can get {MAX_CODES_PER_HOUR} an hour. After {MAX_WRONG_CODES} wrong
          codes, a number has to wait an hour before trying again.
        </p>
        <p>
          What we keep when you connect, and how to delete it, is on{" "}
          <Link href="/what-we-collect#whatsapp" className={linkCls}>What we collect</Link>.
        </p>
      </section>
    </article>
  );
}
