import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Heroku Postgres needs TLS; local Docker Postgres doesn't.
// DATABASE_SSL=true|false overrides the guess.
export function sslFor(url: string) {
  if (process.env.DATABASE_SSL === "false") return false;
  if (process.env.DATABASE_SSL === "true") return { rejectUnauthorized: false };
  return /@(localhost|127\.0\.0\.1|db)[:/]/.test(url) ? false : { rejectUnauthorized: false };
}

type Db = PostgresJsDatabase<typeof schema>;
const g = globalThis as unknown as { fergieDb?: Db };

function getDb(): Db {
  if (!g.fergieDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    g.fergieDb = drizzle(postgres(url, { max: 10, ssl: sslFor(url) }), { schema });
  }
  return g.fergieDb;
}

// Connects on first use, so `next build` doesn't need a database.
export const db = new Proxy({} as Db, {
  get: (_t, prop) => Reflect.get(getDb(), prop),
});

export { schema };
