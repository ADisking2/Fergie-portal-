import type { Metadata } from "next";

export const metadata: Metadata = { title: "What we collect" };

export default function WhatWeCollect() {
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">What we collect</h1>
      <p>We learn about the town, not about you. This page is being expanded as the site grows.</p>

      <h2 className="pt-2 text-xl font-semibold">When you search or tap a button</h2>
      <ul className="list-disc pl-5">
        <li>We count what was searched, how many results it found, which business page was opened, and which button was tapped (Call, Directions, Website or Book).</li>
        <li>We also note whether you&apos;re on a phone or a computer.</li>
        <li>We don&apos;t store who you are with any of it: no account, no tracking ID, no IP address.</li>
        <li>Searches that look like they contain a phone number, email or street address aren&apos;t saved.</li>
        <li>Searches that find nothing go on a list of things people can&apos;t find in town. &ldquo;Report missing&rdquo; adds to the same list.</li>
      </ul>

      <h2 className="pt-2 text-xl font-semibold">If you make an account</h2>
      <ul className="list-disc pl-5">
        <li>We store your name, email and a scrambled (hashed) version of your password, never the password itself.</li>
        <li>When you sign in, one cookie keeps you signed in. It&apos;s removed when you sign out.</li>
      </ul>

      <h2 className="pt-2 text-xl font-semibold">How results are ordered</h2>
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
