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
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Something went wrong on our side</h1>
      <p className="text-muted-foreground">This page didn&apos;t load. It&apos;s usually brief: try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <button onClick={reset} className="min-h-11 rounded-button bg-lavender px-5 font-semibold text-foreground hover:bg-lavender-hover">Try again</button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-button border border-border bg-white px-5 font-semibold text-plum">Go home</Link>
      </div>
      {error.digest && <p className="text-sm text-muted-foreground">Reference: {error.digest}</p>}
    </div>
  );
}
