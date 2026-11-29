"use client";

import Link from "next/link";
import { btn, linkCls } from "@/lib/ui";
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
    <div role="status" className="rounded-card border border-success/40 bg-success/10 p-4">
      <p className="font-semibold">{state.message}</p>
      {done && (
        <Link href={done.href} className={`${linkCls} mt-1 inline-flex min-h-11 items-center`}>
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
        <div role="alert" className="rounded-card border border-danger/40 bg-danger/10 p-4 text-danger-ink">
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
        className={`${tone === "primary" ? btn.primary : btn.secondary} min-h-12 self-start px-6`}
      >
        {pending ? (pendingLabel ?? "Sending…") : submitLabel}
      </button>
    </form>
  );
}
