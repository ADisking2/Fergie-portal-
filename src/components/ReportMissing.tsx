"use client";

import { useActionState } from "react";
import { reportMissing } from "@/app/actions/search";

export function ReportMissing({ query, townName }: { query: string; townName: string }) {
  const [state, action, pending] = useActionState(reportMissing, undefined);

  if (state?.done)
    return (
      <div role="status" className="rounded-xl border-2 border-moss bg-moss/10 p-4">
        <p className="font-semibold text-ink">Thanks. We&apos;ve added “{query}” to {townName}&apos;s list of things people can&apos;t find.</p>
        <p className="text-ink-soft">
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
      {state && !state.done && <p role="alert" className="text-brick-dark">{state.error}</p>}
      <button
        disabled={pending}
        className="min-h-11 self-start rounded-lg bg-brick px-5 font-semibold text-white hover:bg-brick-dark disabled:opacity-60"
      >
        {pending ? "Sending…" : "Report missing"}
      </button>
      <p className="text-sm text-ink-soft">Tells the town people want this. Nothing about you is saved.</p>
    </form>
  );
}
