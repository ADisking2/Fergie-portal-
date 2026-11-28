// Applies the SQL migrations in ./drizzle to DATABASE_URL.
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { sslFor } from "../src/db/index";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const sql = postgres(url, { max: 1, ssl: sslFor(url), onnotice: () => {} });
await migrate(drizzle(sql), { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
console.log("migrations applied");
await sql.end();
