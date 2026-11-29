"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SubmitError, submitBusiness, submitEvent } from "@/lib/submissions";
import type { ActionState } from "./listing";

// Signed-out visitors are sent to sign in and brought back. Everything else is
// checked again in lib/submissions, on the server.
async function userOrLogin(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function addBusinessAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin("/directory/new");
  try {
    const r = await submitBusiness(user, form);
    if (!r.ok) return { ok: false, errors: r.errors };
    return { ok: true, message: `Thanks. “${r.name}” is waiting for an admin to check it, usually within a day. It appears in the directory once it's approved.` };
  } catch (err) {
    if (err instanceof SubmitError) return { ok: false, errors: [err.message] };
    throw err;
  }
}

export async function addEventAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await userOrLogin("/events/new");
  try {
    const r = await submitEvent(user, form);
    if (!r.ok) return { ok: false, errors: r.errors };
    return { ok: true, message: `Thanks. “${r.title}” is waiting for an admin to check it, usually within a day. It appears on the events page once it's approved.` };
  } catch (err) {
    if (err instanceof SubmitError) return { ok: false, errors: [err.message] };
    throw err;
  }
}
