import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import type postgres from "postgres";

/**
 * Apply the SQL migrations in ./drizzle. Safe to run any number of times.
 * Retries briefly, because two runs at once (Render booting while a seed runs
 * from a laptop) can collide on creating the migrations table; the loser just
 * tries again and finds everything already applied.
 */
export async function runMigrations(sql: ReturnType<typeof postgres>, attempts = 4) {
  const db = drizzle(sql);
  for (let i = 1; ; i++) {
    try {
      await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
      return;
    } catch (err) {
      if (i >= attempts) throw err;
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
}
