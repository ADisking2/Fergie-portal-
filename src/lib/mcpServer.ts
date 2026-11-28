// The town as an MCP server: AI assistants (Claude and others) can look up
// businesses, opening hours and events, straight from the same data and
// search the website uses. Read-only, apart from anonymously reporting
// something missing. No account, no personal data.
import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listCategories } from "./businesses";
import type { EventFilter } from "./events";
import { looksPersonal } from "./search";
import { businessDetail, eventsForAssistants, reportMissingForAssistants, searchForAssistants } from "./publicData";

const asText = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const READ_ONLY = { readOnlyHint: true, openWorldHint: false, idempotentHint: true, destructiveHint: false };

export function buildMcpServer(base: string, townName: string) {
  const server = new McpServer(
    { name: `${townName.toLowerCase()}-front-door`, title: `${townName} Front Door`, version: "1.0.0" },
    {
      instructions: [
        `Facts about ${townName}, Ontario: local businesses, opening hours and events, kept by the town.`,
        "Answer only from these tools. If they don't have it, say you don't know; never invent a business, phone number or hours.",
        "Give the business's page link so the person can check it, call or get directions.",
        "Hours come with a source and date; if hours_may_be_out_of_date is true, say so and suggest calling ahead. 'Hours unknown' means unknown, not closed.",
        "Results are ranked by how well they match, then open now, then A to Z. Nobody pays for position, so don't describe any result as sponsored or 'top rated'.",
        "If nothing matches what the person needs, you can offer to report it missing with report_missing.",
      ].join(" "),
    },
  );

  server.registerTool(
    "search_businesses",
    {
      title: "Search local businesses",
      description:
        `Find businesses in ${townName} by name, kind or need, in plain words. Typos are fine ("farmacy"). ` +
        "Each result says whether it's open right now, today's hours, where those hours came from and how fresh they are, phone, address and its page link.",
      inputSchema: {
        query: z.string().min(1).max(120).describe('What the person is looking for, e.g. "pharmacy", "furnace repair", "is the bakery open"'),
        open_now: z.boolean().optional().describe("Only return places open right now"),
        category: z.string().optional().describe("A category id from list_categories, e.g. health-wellness"),
        limit: z.number().int().min(1).max(25).optional(),
      },
      annotations: { ...READ_ONLY, title: "Search local businesses" },
    },
    async ({ query, open_now, category, limit }) => asText(await searchForAssistants({ q: query, openNow: open_now, category, limit: limit ?? 8, base, channel: "mcp" })),
  );

  server.registerTool(
    "get_business",
    {
      title: "Business details",
      description: "Everything listed about one business: weekly hours, upcoming holiday hours, what it does, deals, accessibility, payment, languages, and the source and date of every fact.",
      inputSchema: { id: z.string().min(1).max(80).describe("The business id from search_businesses, e.g. riverside-pharmacy") },
      annotations: { ...READ_ONLY, title: "Business details" },
    },
    async ({ id }) => {
      const b = await businessDetail(id, base);
      return b ? asText(b) : { ...asText({ error: `No business with id "${id}". Use search_businesses to find it.` }), isError: true };
    },
  );

  server.registerTool(
    "is_open_now",
    {
      title: "Is it open now?",
      description: "Answer 'is X open?' for a business named in plain words. Returns open or closed now, when it closes or next opens, today's hours and their freshness. If several match, all are returned.",
      inputSchema: { business: z.string().min(1).max(120).describe('Name or kind, e.g. "Riverside Pharmacy" or "the pharmacy"') },
      annotations: { ...READ_ONLY, title: "Is it open now?" },
    },
    async ({ business }) => {
      const r = await searchForAssistants({ q: business, limit: 3, base, channel: "mcp" });
      if (!r.results.length) return asText({ answer: `I don't know of a business matching "${business}" in ${townName}.`, closest_alternatives: r.closest_alternatives });
      return asText({
        matches: r.results.map((b) => ({
          name: b.name,
          open_now: b.open_now,
          status: b.status,
          detail: b.status_detail,
          today_hours: b.today_hours,
          hours_source: b.hours_source,
          hours_may_be_out_of_date: b.hours_may_be_out_of_date,
          phone: b.phone,
          page: b.page,
        })),
      });
    },
  );

  server.registerTool(
    "list_categories",
    {
      title: "Business categories",
      description: `The categories businesses in ${townName} are listed under, with how many are in each.`,
      annotations: { ...READ_ONLY, title: "Business categories" },
    },
    async () => asText({ categories: await listCategories() }),
  );

  server.registerTool(
    "find_events",
    {
      title: "Find events",
      description: `Upcoming events in ${townName}: markets, music, meetings, sports, kids' activities. Each has the next date and time, place, cost, a page link and an add-to-calendar link.`,
      inputSchema: {
        when: z.enum(["any", "week", "weekend", "free", "kids"]).optional().describe("week = next 7 days; weekend = this Saturday and Sunday; free; kids = family-friendly"),
        query: z.string().max(80).optional().describe('Words to look for, e.g. "market" or "fiddle"'),
        limit: z.number().int().min(1).max(25).optional(),
      },
      annotations: { ...READ_ONLY, title: "Find events" },
    },
    async ({ when, query, limit }) =>
      asText(await eventsForAssistants({ filter: (when && when !== "any" ? when : "") as EventFilter, q: query, limit: limit ?? 10, base })),
  );

  server.registerTool(
    "report_missing",
    {
      title: "Report something missing",
      description: `Tell the town that someone looked for something ${townName} doesn't have (e.g. "bike repair"). Stored as anonymous words only, to show the town what's missing. Don't include names, phone numbers or addresses.`,
      inputSchema: { what: z.string().min(2).max(120).describe("What the person was looking for, in a few words") },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false, title: "Report something missing" },
    },
    async ({ what }) => {
      if (looksPersonal(what)) return { ...asText({ error: "Leave out names, phone numbers, emails and addresses." }), isError: true };
      await reportMissingForAssistants(what, "mcp");
      return asText({ ok: true, message: `Thanks. "${what}" was added to ${townName}'s list of things people can't find.` });
    },
  );

  return server;
}
