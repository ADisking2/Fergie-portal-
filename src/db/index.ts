import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionConfig } from "./connection";
import * as schema from "./schema";

type Db = PostgresJsDatabase<typeof schema>;
const g = globalThis as unknown as { fergieDb?: Db; fergieSql?: ReturnType<typeof postgres> };

/** Raw postgres.js client, created on first use from DATABASE_URL. */
export function sqlClient() {
  if (!g.fergieSql) {
    const c = connectionConfig(process.env.DATABASE_URL ?? "");
    // Small pool: Render's free instance and Neon's free tier both have tight limits.
    // Idle connections are kept for 10 minutes: opening a new TLS connection to Neon
    // costs a noticeable part of a page load on a quiet site.
    g.fergieSql = postgres(c.url, { max: 5, ssl: c.ssl, prepare: c.prepare, idle_timeout: 600, connect_timeout: 15 });
  }
  return g.fergieSql;
}

function getDb(): Db {
  g.fergieDb ??= drizzle(sqlClient(), { schema });
  return g.fergieDb;
}

// Connects on first use, so `next build` doesn't need a database.
export const db = new Proxy({} as Db, {
  get: (_t, prop) => Reflect.get(getDb(), prop),
});

export { schema };
