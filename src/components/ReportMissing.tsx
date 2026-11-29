"use client";

import { useActionState } from "react";
import { reportMissing } from "@/app/actions/search";

export function ReportMissing({ query, townName }: { query: string; townName: string }) {
  const [state, action, pending] = useActionState(reportMissing, undefined);

  if (state?.done)
    return (
      <div role="status" className="rounded-card border-2 border-success/40 bg-success/10 p-4">
        <p className="font-semibold text-foreground">Thanks. We&apos;ve added “{query}” to {townName}&apos;s list of things people can&apos;t find.</p>
        <p className="text-muted-foreground">
          {state.others > 0
            ? `You're not alone: people looked for this ${state.others} ${state.others === 1 ? "other time" : "other times"} and found nothing.`
            : "You're the first to ask for this."}{" "}
          The town and local business groups use this list to see what&apos;s missing.
        </p>
      </div>
    );

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="query" value={query} />
      {state && !state.done && <p role="alert" className="text-danger-ink">{state.error}</p>}
      <button
        disabled={pending}
        className="min-h-11 self-start rounded-button bg-lavender px-5 font-semibold text-foreground hover:bg-lavender-hover disabled:opacity-60"
      >
        {pending ? "Sending…" : "Report missing"}
      </button>
      <p className="text-sm text-muted-foreground">Tells the town people want this. Nothing about you is saved.</p>
    </form>
  );
}
