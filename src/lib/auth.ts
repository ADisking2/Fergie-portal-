// Sessions and role checks. Everything here runs on the server only.
// Pages and API routes call requireUser / requireRole themselves; hiding a
// link in the UI is never the check.
import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";

export const SESSION_COOKIE = "fergie_session";
const SESSION_DAYS = 30;

export const DEMO_USER_IDS = ["u_demo_admin", "u_demo_resident", "u_demo_owner"] as const;

export type Role = "resident" | "business_owner" | "admin";
export type SessionUser = {
  id: string;
  displayName: string;
  email: string | null;
  roles: string[];
  isDemo: boolean;
};

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set in production");
  return "dev-only-not-secret";
}

// Only a keyed hash of the token is stored, so a database leak can't be replayed as a cookie.
const tokenId = (token: string) => createHmac("sha256", secret()).update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(schema.sessions).values({ id: tokenId(token), userId, expiresAt: expires.toISOString() });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure everywhere except plain-http local runs (COOKIE_SECURE=false in docker-compose).
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE !== "false" : process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, tokenId(token)));
  jar.delete(SESSION_COOKIE);
}

// One lookup per request, shared by every component that asks.
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      id: schema.users.id,
      displayName: schema.users.displayName,
      email: schema.users.email,
      roles: schema.users.roles,
      isDemo: schema.users.isDemo,
      accountStatus: schema.users.accountStatus,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, tokenId(token)), gt(schema.sessions.expiresAt, new Date().toISOString())))
    .limit(1);
  if (!row || row.accountStatus !== "active") return null;
  const { accountStatus: _status, ...user } = row;
  return user;
});

// Admin can do everything. A business owner can do everything a resident can.
// Any active account counts as a resident: signing up is all it takes.
export function hasRole(user: SessionUser | null, role: Role): boolean {
  if (!user) return false;
  if (user.roles.includes("admin")) return true;
  if (role === "resident") return true;
  return user.roles.includes(role);
}

// ---- For pages and server actions: redirect on failure ----

export async function requireUser(next = "/"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireRole(role: Role, next = "/"): Promise<SessionUser> {
  const user = await requireUser(next);
  if (!hasRole(user, role)) redirect("/forbidden");
  return user;
}

// ---- For API routes: throw AuthError, turned into 401/403 by withAuth ----

export async function assertRole(role: Role): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError(401, "Sign in required");
  if (!hasRole(user, role)) throw new AuthError(403, "Not allowed");
  return user;
}

export function authErrorResponse(err: unknown): Response {
  if (err instanceof AuthError) return Response.json({ error: err.message }, { status: err.status });
  throw err;
}

// Edits to a business go live without review only for its verified owner.
export async function isVerifiedOwner(userId: string, businessId: string): Promise<boolean> {
  const [b] = await db
    .select({ id: schema.businesses.id })
    .from(schema.businesses)
    .where(
      and(
        eq(schema.businesses.id, businessId),
        eq(schema.businesses.claimStatus, "verified"),
        eq(schema.businesses.claimOwnerUserId, userId),
      ),
    )
    .limit(1);
  return !!b;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const newUserId = () => `u_${randomBytes(6).toString("hex")}`;
