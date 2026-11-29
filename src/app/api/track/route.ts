import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { deviceFrom, logActivity } from "@/lib/businesses";
import { getTown } from "@/lib/town";

const ACTIONS = new Set(["call", "directions", "website", "booking"]);

// Public: anyone tapping Call or Directions is counted, signed in or not.
// Stores the business and the action only, never who tapped.
export async function POST(req: Request) {
  let body: { businessId?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const businessId = typeof body.businessId === "string" ? body.businessId : "";
  const action = typeof body.action === "string" ? body.action : "";
  if (!ACTIONS.has(action)) return Response.json({ error: "Unknown action" }, { status: 400 });

  const [exists] = await db.select({ id: schema.businesses.id }).from(schema.businesses).where(eq(schema.businesses.id, businessId));
  if (!exists) return Response.json({ error: "Unknown business" }, { status: 404 });

  const town = await getTown();
  await logActivity(
    { event: "contact_click", businessId, action, device: deviceFrom((await headers()).get("user-agent")) },
    town?.timezone ?? "America/Toronto",
  );
  return new Response(null, { status: 204 });
}
