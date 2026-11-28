import type { Metadata } from "next";

export const metadata: Metadata = { title: "What we collect" };

export default function WhatWeCollect() {
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">What we collect</h1>
      <p>
        This page will explain, in plain words, what this site records, why, how long we keep it, and how results are
        ordered. It&apos;s being written now.
      </p>
      <h2 className="pt-2 text-xl font-semibold">So far</h2>
      <ul className="list-disc pl-5">
        <li>If you sign up, we store your name, email and a scrambled (hashed) version of your password. Never the password itself.</li>
        <li>When you sign in, we set one cookie so the site remembers you. It&apos;s removed when you sign out.</li>
        <li>Businesses are listed A to Z. Paying or claiming a listing never changes its position.</li>
      </ul>
    </article>
  );
}
