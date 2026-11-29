"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ActionState } from "@/app/actions/listing";

type Props = {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  submitLabel: string;
  pendingLabel?: string;
  children?: React.ReactNode;
  done?: { href: string; label: string };
  keepOpen?: boolean; // keep the form after success (e.g. owner edits)
  tone?: "primary" | "quiet";
};

export function ActionForm({ action, submitLabel, pendingLabel, children, done, keepOpen, tone = "primary" }: Props) {
  const [state, run, pending] = useActionState(action, undefined);
  const success = state?.ok ? (
    <div role="status" className="rounded-card border-2 border-success/40 bg-success/10 p-4">
      <p className="font-semibold">{state.message}</p>
      {done && (
        <Link href={done.href} className="mt-1 inline-block font-medium text-plum underline underline-offset-4">
          {done.label}
        </Link>
      )}
    </div>
  ) : null;

  if (success && !keepOpen) return success;

  return (
    <form action={run} className="flex flex-col gap-4">
      {success}
      {state && !state.ok && (
        <div role="alert" className="rounded-card border-2 border-danger/40 bg-danger/10 p-4 text-danger-ink">
          <ul className="list-disc pl-5">
            {state.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      {children}
      <button
        disabled={pending}
        className={`min-h-12 self-start rounded-button px-6 font-semibold disabled:opacity-60 ${
          tone === "primary" ? "bg-lavender text-white hover:bg-lavender-hover" : "border border-border bg-white text-plum hover:bg-muted"
        }`}
      >
        {pending ? (pendingLabel ?? "Sending…") : submitLabel}
      </button>
    </form>
  );
}
