// Turns DATABASE_URL into postgres.js options. Pure, so it's unit-tested.
//
// - Local Docker Postgres (host localhost / 127.0.0.1 / db): no TLS.
// - Neon and other hosted Postgres: TLS. Neon's strings carry
//   ?sslmode=require&channel_binding=require; we read sslmode ourselves and
//   drop both, because postgres.js would forward unknown URL parameters to the
//   server as settings.
// - Neon's pooled host ("-pooler") runs PgBouncer in transaction mode, so
//   prepared statements are turned off there.
// - DATABASE_SSL=true|false overrides the TLS choice.

export type Ssl = false | "require" | "verify-full";
export type ConnectionConfig = { url: string; ssl: Ssl; prepare: boolean; host: string; isLocal: boolean };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "db"]);
const DROP_PARAMS = ["sslmode", "channel_binding", "ssl"];

export function connectionConfig(raw: string, env: Record<string, string | undefined> = process.env): ConnectionConfig {
  if (!raw) throw new Error("DATABASE_URL is not set");
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("DATABASE_URL isn't a valid postgres:// connection string");
  }
  if (!/^postgres(ql)?:$/.test(u.protocol)) throw new Error("DATABASE_URL must start with postgres:// or postgresql://");

  const host = u.hostname;
  const isLocal = LOCAL_HOSTS.has(host);
  const sslmode = (u.searchParams.get("sslmode") ?? "").toLowerCase();
  for (const p of DROP_PARAMS) u.searchParams.delete(p);

  let ssl: Ssl;
  if (env.DATABASE_SSL === "false") ssl = false;
  else if (env.DATABASE_SSL === "true") ssl = "require";
  else if (sslmode === "disable") ssl = false;
  else if (sslmode === "verify-full" || sslmode === "verify-ca") ssl = "verify-full";
  else if (sslmode) ssl = "require"; // require / prefer / allow, as libpq means them
  else ssl = isLocal ? false : "require";

  return { url: u.toString(), ssl, prepare: !host.includes("-pooler"), host, isLocal };
}
