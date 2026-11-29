// Applies the SQL migrations in ./drizzle to DATABASE_URL (local or Neon).
import postgres from "postgres";
import { connectionConfig } from "../src/db/connection";
import { runMigrations } from "../src/db/migrate";

// Use .env when DATABASE_URL isn't set in the shell (e.g. `npm run seed` after copying .env.example).
if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile();
  } catch {
    /* no .env file: rely on the environment */
  }
}

const c = connectionConfig(process.env.DATABASE_URL ?? "");
const sql = postgres(c.url, { max: 1, ssl: c.ssl, prepare: c.prepare, onnotice: () => {} });
try {
  await runMigrations(sql);
  console.log(`migrate: up to date (${c.host})`);
} finally {
  await sql.end();
}
