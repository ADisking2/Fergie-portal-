"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type FormState } from "@/app/actions/auth";

const input = "min-h-11 w-full rounded-button border border-border bg-white px-3 text-foreground";
const label = "flex flex-col gap-1 font-medium";
const button = "min-h-11 rounded-button bg-lavender px-4 font-medium text-white hover:bg-lavender-hover disabled:opacity-60";

function ErrorLine({ state }: { state: FormState }) {
  return state?.error ? (
    <p role="alert" className="rounded-button border border-caution/50 bg-danger/10 px-3 py-2 text-danger-ink">
      {state.error}
    </p>
  ) : null;
}

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <ErrorLine state={state} />
      <label className={label}>
        Email
        <input className={input} name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
      </label>
      <label className={label}>
        Password
        <input className={input} name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className={button} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-muted-foreground">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-plum underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signUp, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <ErrorLine state={state} />
      <label className={label}>
        Your name, as neighbours will see it
        <input className={input} name="displayName" autoComplete="nickname" required minLength={2} maxLength={60} defaultValue={state?.displayName} />
      </label>
      <label className={label}>
        Email
        <input className={input} name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
      </label>
      <label className={label}>
        Password <span className="text-sm font-normal text-muted-foreground">At least 8 characters</span>
        <input className={input} name="password" type="password" autoComplete="new-password" required minLength={8} />
      </label>
      <button className={button} disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-muted-foreground">
        Already have one?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-plum underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}
