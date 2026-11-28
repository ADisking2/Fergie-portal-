import { sqlClient } from "@/db";

export const dynamic = "force-dynamic";

// Uptime check. Runs a real query so a ping also wakes the database (Neon
// suspends when idle). 503 if the database doesn't answer within 8 seconds.
export async function GET() {
  try {
    await Promise.race([
      sqlClient()`select 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000)),
    ]);
    return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("health: database check failed", err instanceof Error ? err.message : err);
    return Response.json({ ok: false, error: "database unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
