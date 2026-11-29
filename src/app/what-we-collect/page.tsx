import type { Metadata } from "next";
import Link from "next/link";
import { whatsappProvider } from "@/lib/whatsapp/server";

export const metadata: Metadata = { title: "What we collect" };

export default function WhatWeCollect() {
  const carrier = whatsappProvider() === "meta" ? "Meta, which owns WhatsApp and runs the line, carries" : "Twilio, which runs the line, and WhatsApp carry";
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">What we collect</h1>
      <p>We learn about the town, not about you.</p>

      <h2 className="pt-2 text-xl font-bold">When you search or tap a button</h2>
      <ul className="list-disc pl-5">
        <li>We count what was searched, how many results it found, which business page was opened, and which button was tapped (Call, Directions, Website or Book).</li>
        <li>We also note whether you&apos;re on a phone or a computer.</li>
        <li>We don&apos;t store who you are with any of it: no account, no tracking ID, no IP address.</li>
        <li>Searches that look like they contain a phone number, email or street address aren&apos;t saved.</li>
        <li>Searches that find nothing go on a list of things people can&apos;t find in town. &ldquo;Report missing&rdquo; adds to the same list.</li>
      </ul>

      <h2 className="pt-2 text-xl font-bold">If you make an account</h2>
      <ul className="list-disc pl-5">
        <li>We store your name, email and a scrambled (hashed) version of your password, never the password itself.</li>
        <li>When you sign in, one cookie keeps you signed in. It&apos;s removed when you sign out.</li>
      </ul>

      <h2 id="whatsapp" className="scroll-mt-4 pt-2 text-xl font-bold">If you use WhatsApp</h2>
      <ul className="list-disc pl-5">
        <li>Questions you send are answered and not saved by Fergie. {carrier} the messages to us.</li>
        <li>
          If you connect your account, we keep your number encrypted, a scrambled (hashed) copy that lets us recognise your messages, and
          when you connected. Admins can see that an account is connected, never the number. Your account page shows you its last four digits.
        </li>
        <li>Pairing codes are kept only in scrambled form. Each works once and expires after 10 minutes.</li>
        <li>If wrong codes are sent from a number, we count them against its scrambled copy for an hour, to stop codes being guessed.</li>
        <li>Posts you send with &ldquo;post:&rdquo; are kept like any board post, marked &ldquo;via WhatsApp&rdquo;.</li>
        <li>
          Disconnecting, on <Link href="/account#whatsapp" className="underline underline-offset-4">Your account</Link> or by sending
          &ldquo;disconnect&rdquo;, deletes your number and its scrambled copy.
        </li>
      </ul>

      <h2 id="ranking" className="scroll-mt-4 pt-2 text-xl font-bold">How results are ordered</h2>
      <ol className="list-decimal pl-5">
        <li>How well the business matches the words you typed.</li>
        <li>Among equally good matches, businesses open right now come first.</li>
        <li>Then A to Z.</li>
      </ol>
      <p>
        Paying, claiming a listing or being popular never changes a business&apos;s position. &ldquo;Open now first&rdquo; helps
        you find somewhere you can go right away, but it favours places with longer hours, so we say so here.
      </p>
    </article>
  );
}
