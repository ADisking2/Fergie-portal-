// Public, read-only JSON API helpers. Anyone (including AI assistants) can read.
export const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};
export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { ...CORS, "cache-control": "no-store" } });
export const preflight = () => new Response(null, { status: 204, headers: CORS });
