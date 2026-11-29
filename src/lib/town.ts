import "server-only";
import { cache } from "react";
import { and, desc, gte, isNull, lte, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { localTimestamp } from "./hours";

// The town config comes from the database (loaded from data/seed/town.json),
// so another town can swap in its own seed without code changes.
export const getTown = cache(async () => {
  const [t] = await db.select().from(schema.town).limit(1);
  return t ?? null;
});

/** Town notices in force right now (road closures, outages, parking bans), newest first. */
export async function currentNotices(timeZone: string, now = new Date()) {
  const N = schema.notices;
  const at = localTimestamp(now, timeZone);
  return db
    .select({ id: N.id, kind: N.kind, text: N.text, issued: N.issued, expires: N.expires, source: N.source })
    .from(N)
    .where(and(isNull(N.resolved), lte(N.issued, at), or(isNull(N.expires), gte(N.expires, at))))
    .orderBy(desc(N.issued))
    .limit(3);
}
