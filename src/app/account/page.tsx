import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Your account" };

const ROLE_NAMES: Record<string, string> = {
  resident: "Resident",
  business_owner: "Business owner",
  admin: "Admin",
  staff: "Staff",
  organiser: "Organiser",
  creator: "Creator",
  reporter: "Reporter",
};

export default async function Account() {
  const user = await requireUser("/account");
  const owned = await db
    .select({ id: schema.businesses.id, name: schema.businesses.name })
    .from(schema.businesses)
    .where(and(eq(schema.businesses.claimOwnerUserId, user.id), eq(schema.businesses.claimStatus, "verified")));

  return (
    <div className="flex max-w-prose flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">{user.displayName}</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="font-medium">Email</dt>
        <dd>{user.email ?? "None"}</dd>
        <dt className="font-medium">Roles</dt>
        <dd>{user.roles.map((r) => ROLE_NAMES[r] ?? r).join(", ") || "Resident"}</dd>
        <dt className="font-medium">Verified owner of</dt>
        <dd>{owned.length ? owned.map((b) => b.name).join(", ") : "No businesses"}</dd>
      </dl>
    </div>
  );
}
