import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { assertRole, authErrorResponse } from "@/lib/auth";

// Admin only: 401 if signed out, 403 for any other role.
export async function GET() {
  try {
    await assertRole("admin");
  } catch (err) {
    return authErrorResponse(err);
  }
  const items = await db
    .select()
    .from(schema.reviewQueue)
    .where(eq(schema.reviewQueue.status, "pending"))
    .orderBy(asc(schema.reviewQueue.submitted));
  return Response.json({ items });
}
