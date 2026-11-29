import "server-only";
import { cache } from "react";
import { db, schema } from "@/db";

// The town config comes from the database (loaded from data/seed/town.json),
// so another town can swap in its own seed without code changes.
export const getTown = cache(async () => {
  const [t] = await db.select().from(schema.town).limit(1);
  return t ?? null;
});
