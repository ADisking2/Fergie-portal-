"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import {
  DEMO_USER_IDS,
  createSession,
  destroySession,
  newUserId,
  normalizeEmail,
} from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

export type FormState = { error?: string; email?: string; displayName?: string } | undefined;

// Only allow same-site relative paths, so ?next= can't send people off-site.
function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const displayName = String(form.get("displayName") ?? "").trim();
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");

  if (displayName.length < 2 || displayName.length > 60)
    return { error: "Enter a name between 2 and 60 characters.", email, displayName };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", email, displayName };
  if (password.length < 8) return { error: "Use a password of at least 8 characters.", email, displayName };

  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
  if (existing) return { error: "That email already has an account. Sign in instead.", email, displayName };

  const id = newUserId();
  await db.insert(schema.users).values({
    id,
    displayName,
    email,
    passwordHash: await hashPassword(password),
    roles: ["resident"],
    joined: new Date().toISOString().slice(0, 10),
  });
  await createSession(id);
  redirect(safeNext(form.get("next")));
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");

  const [user] = await db
    .select({ id: schema.users.id, passwordHash: schema.users.passwordHash, status: schema.users.accountStatus })
    .from(schema.users)
    .where(eq(schema.users.email, email));

  // Same message whether the email or the password is wrong.
  if (!user || user.status !== "active" || !(await verifyPassword(password, user.passwordHash)))
    return { error: "That email and password don't match an account.", email };

  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function demoSignIn(form: FormData) {
  const id = String(form.get("userId") ?? "");
  if (!(DEMO_USER_IDS as readonly string[]).includes(id)) throw new Error("Unknown demo account");

  const [user] = await db
    .select({ id: schema.users.id, isDemo: schema.users.isDemo })
    .from(schema.users)
    .where(eq(schema.users.id, id));
  if (!user?.isDemo) throw new Error("Demo account not found. Has the seed run?");

  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  await destroySession();
  redirect("/");
}
