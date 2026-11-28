"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/facts";
import { FIELD_LABELS } from "@/lib/edits";
import { NotAllowed, confirmHours, submitClaim, submitEdit, submitFlag } from "@/lib/moderation";

export type ActionState = { ok: true; message: string } | { ok: false; errors: string[] } | undefined;

const id = (form: FormData) => String(form.get("businessId") ?? "");

// Signed-out visitors are sent to sign in and brought back.
async function userOrLogin(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

async function guard(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof NotAllowed) return { ok: false, errors: [err.message] };
    throw err;
  }
}

export async function claimAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin(`/business/${id(form)}/claim`);
  return guard(async () => {
    const r = await submitClaim(user, id(form), String(form.get("details") ?? ""));
    return r.ok
      ? { ok: true, message: "Claim sent. An admin will check it and verify you. Until then, your edits are sent for review." }
      : { ok: false, errors: [r.error] };
  });
}

export async function flagAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin(`/business/${id(form)}/flag`);
  return guard(async () => {
    const r = await submitFlag(user, id(form), String(form.get("topic") ?? ""), String(form.get("details") ?? ""));
    return r.ok ? { ok: true, message: "Thanks. An admin will check it and correct the listing if it's wrong." } : { ok: false, errors: [r.error] };
  });
}

export async function editAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin(`/business/${id(form)}/edit`);
  return guard(async () => {
    const r = await submitEdit(user, id(form), form);
    if (!r.ok) return { ok: false, errors: r.errors };
    const what = r.fields.map((f) => FIELD_LABELS[f] ?? f).join(", ");
    return r.live
      ? { ok: true, message: `Saved and live now: ${what}. The listing shows today's date as the source.` }
      : { ok: true, message: `Thanks. Your suggestion (${what}) is waiting for an admin to check it.` };
  });
}

export async function confirmHoursAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin("/owner");
  return guard(async () => {
    const r = await confirmHours(user, id(form));
    return { ok: true, message: `Your listing is up to date. Hours confirmed ${formatDate(r.date)}.` };
  });
}
