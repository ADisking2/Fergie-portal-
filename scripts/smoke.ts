// End-to-end smoke test against a running site (local or live).
//   npm run smoke                                   # http://localhost:3000
//   BASE_URL=https://your-app.onrender.com npm run smoke
// Read-only: it signs in with the demo buttons and reads pages, nothing else.

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
let failures = 0;

function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// Identifies itself so the site doesn't count these checks as real visits.
const UA = { "user-agent": "fergie-smoke-test/1.0" };

async function get(path: string, cookie?: string) {
  return fetch(`${BASE}${path}`, { redirect: "manual", headers: { ...UA, ...(cookie ? { cookie } : {}) } });
}

/** Sign in with a one-click demo button, the way a browser without JS would. */
async function demoLogin(userId: string): Promise<string | null> {
  const html = await (await get("/login")).text();
  const form = html.match(/<form\b[\s\S]*?<\/form>/g)?.find((f) => f.includes(`value="${userId}"`));
  if (!form) return null;
  const body = new FormData();
  for (const m of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const name = m[0].match(/name="([^"]*)"/)?.[1];
    const value = m[0].match(/value="([^"]*)"/)?.[1] ?? "";
    if (name) body.append(name, value.replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
  }
  const res = await fetch(`${BASE}/login`, { method: "POST", body, redirect: "manual", headers: UA });
  const cookie = res.headers.get("set-cookie")?.match(/fergie_session=[^;]+/)?.[0];
  return cookie ?? null;
}

async function mcp(method: string, params: object = {}) {
  const res = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { ...UA, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return res.json();
}

async function main() {
  console.log(`Smoke test: ${BASE}\n`);

  const health = await get("/api/health");
  check("health check queries the database", health.status === 200 && (await health.json()).ok === true);

  const home = await (await get("/")).text();
  check("home shows everyday essentials from the database", home.includes("Riverside Pharmacy") && home.includes("Browse all"));
  const all = await (await get("/directory")).text();
  check("directory lists every business", (all.match(/<article/g) ?? []).length >= 50);

  const pharmacy = await (await get("/directory?q=is%20the%20pharmacy%20open%3F")).text();
  check("first journey: 'is the pharmacy open?' finds Riverside Pharmacy", pharmacy.includes("Riverside Pharmacy") && /Open now|Closed now/.test(pharmacy));
  const openOnly = await (await get("/directory?q=is%20the%20pharmacy%20open%3F&open=1")).text();
  check("'Open now' never says a closed match doesn't exist", openOnly.includes("Riverside Pharmacy") && !openOnly.includes("No business in"));
  check("typo 'farmacy' still finds it", (await (await get("/directory?q=farmacy")).text()).includes("Riverside Pharmacy"));
  check("no match offers Report missing", (await (await get("/directory?q=bike%20repair")).text()).includes("Report missing"));

  const biz = await (await get("/business/riverside-pharmacy")).text();
  check("business page has JSON-LD with hours", biz.includes('"@type":"Pharmacy"') && biz.includes("openingHoursSpecification"));
  check("business page shows its sources", biz.includes("Where these facts come from"));

  const ev = await (await get("/events/evt_002")).text();
  check("event page has Event JSON-LD", ev.includes('"@type":"Event"'));
  check("event calendar file", (await get("/events/evt_002/calendar.ics")).headers.get("content-type")?.includes("text/calendar") ?? false);
  check("llms.txt", (await (await get("/llms.txt")).text()).includes("MCP server"));
  check("Ask Fergie page explains WhatsApp pairing", (await (await get("/ask")).text()).includes('id="whatsapp"'));
  // No webhook key, so it's refused before anything is read or stored: safe to run against the live site.
  const unsigned = await fetch(`${BASE}/api/whatsapp`, { method: "POST", body: new URLSearchParams({ From: "whatsapp:+10000000000", Body: "help" }), headers: UA });
  check("WhatsApp webhook refuses requests without its key", unsigned.status === 403 || unsigned.status === 503);

  const init = await mcp("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "1" } });
  check("MCP server initializes", init?.result?.serverInfo?.name?.endsWith("front-door") ?? false);
  const tools = await mcp("tools/list");
  check("MCP lists 6 tools", tools?.result?.tools?.length === 6);
  const open = await mcp("tools/call", { name: "is_open_now", arguments: { business: "pharmacy" } });
  check("MCP is_open_now answers for the pharmacy", (open?.result?.content?.[0]?.text ?? "").includes("Riverside Pharmacy"));

  check("pending board post is hidden from the public", (await get("/board/post_027")).status === 404);
  check("admin API refuses signed-out visitors", (await get("/api/admin/review-queue")).status === 401);

  for (const [id, expectAdmin, expectOwner] of [
    ["u_demo_admin", 200, false],
    ["u_demo_resident", 403, false],
    ["u_demo_owner", 403, true],
  ] as const) {
    const cookie = await demoLogin(id);
    check(`demo login: ${id}`, !!cookie);
    if (!cookie) continue;
    const me = await (await get("/api/me", cookie)).json();
    check(`  signed in as ${id}`, me.id === id);
    check(`  admin API returns ${expectAdmin}`, (await get("/api/admin/review-queue", cookie)).status === expectAdmin);
    if (expectOwner) check("  owner is verified for Bannock Bakehouse", (await (await get("/account", cookie)).text()).includes("Bannock Bakehouse"));
  }

  console.log(`\n${failures ? `${failures} check(s) failed` : "All checks passed"}`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error("Smoke test could not run:", err.message);
  process.exit(1);
});
