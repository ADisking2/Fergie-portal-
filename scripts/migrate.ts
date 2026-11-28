// Applies the SQL migrations in ./drizzle to DATABASE_URL (local or Neon).
import postgres from "postgres";
import { connectionConfig } from "../src/db/connection";
import { runMigrations } from "../src/db/migrate";

const c = connectionConfig(process.env.DATABASE_URL ?? "");
const sql = postgres(c.url, { max: 1, ssl: c.ssl, prepare: c.prepare, onnotice: () => {} });
try {
  await runMigrations(sql);
  console.log(`migrate: up to date (${c.host})`);
} finally {
  await sql.end();
}
