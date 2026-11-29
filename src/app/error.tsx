"use client";

import Link from "next/link";
import { useEffect } from "react";

// Shown if a page fails unexpectedly (for example, the database is briefly
// unreachable). Says what to do instead of showing a stack trace.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex max-w-prose flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">Something went wrong on our side</h1>
      <p className="text-ink-soft">This page didn&apos;t load. It&apos;s usually brief: try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <button onClick={reset} className="min-h-11 rounded-lg bg-river px-5 font-semibold text-white hover:bg-river-dark">Try again</button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg border-2 border-river px-5 font-semibold text-river">Go home</Link>
      </div>
      {error.digest && <p className="text-sm text-ink-soft">Reference: {error.digest}</p>}
    </div>
  );
}
