import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { and, desc, gte, isNull, lte, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { CACHE_TAGS } from "./cache";
import { localTimestamp } from "./hours";

// The town config comes from the database (loaded from data/seed/town.json),
// so another town can swap in its own seed without code changes.
// It only changes when the seed is reloaded, so it's kept for an hour.
export const getTown = cache(
  unstable_cache(
    async () => {
      const [t] = await db.select().from(schema.town).limit(1);
      return t ?? null;
    },
    ["town"],
    { revalidate: 3600, tags: [CACHE_TAGS.town] },
  ),
);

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
