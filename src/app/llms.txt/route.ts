import { listCategories } from "@/lib/businesses";
import { baseUrl } from "@/lib/site";
import { getTown } from "@/lib/town";

export const dynamic = "force-dynamic";

// /llms.txt: a plain-language map of the site for AI assistants (llmstxt.org format).
export async function GET() {
  const [town, base, cats] = await Promise.all([getTown(), baseUrl(), listCategories()]);
  const name = town?.name ?? "Fergie";
  const body = `# ${name} Front Door

> The town-run guide to ${name}, ${town?.province ?? "Ontario"}: every local business with its hours, whether it's open now, how to reach it, and where each fact came from; upcoming events; and a moderated community board. Free to read, no account needed.

${town?.summary ?? ""}

How to use these facts:
- Every business fact has a source and a date. If hours are more than 90 days old, the data says so ("hours_may_be_out_of_date"). "Hours unknown" means unknown, not closed.
- If something isn't listed, the town doesn't have it on record. Please don't invent businesses, numbers or hours.
- Results are ranked by match, then open now, then A to Z. No business pays for position.
- Times are in ${town?.timezone ?? "America/Toronto"}.

## For AI assistants

- [MCP server](${base}/mcp): Streamable HTTP, no sign-in. Tools: search_businesses, is_open_now, get_business, list_categories, find_events, report_missing
- [Guide: use ${name} from your own AI](${base}/use-with-ai): how to connect Claude and what to ask
- [Business search API](${base}/api/businesses?q=pharmacy): JSON; parameters q, category, open_now=1, limit
- [One business](${base}/api/businesses/riverside-pharmacy): JSON, with weekly hours and every source
- [Events API](${base}/api/events?when=week): JSON; when = week | weekend | free | kids, q, limit
- [Categories](${base}/api/categories): JSON

## Main pages

- [Directory](${base}/directory): search and browse all businesses; each page carries schema.org JSON-LD
- [Events](${base}/events): what's on; each event page carries schema.org Event JSON-LD and an .ics calendar file
- [Community board](${base}/board): posts from residents, each checked by a person before it appears
- [What we collect](${base}/what-we-collect): privacy, and how results are ordered

## Categories

${cats.map((c) => `- [${c.name}](${base}/directory?category=${c.id}): ${c.count} businesses`).join("\n")}

## Optional

- [Sitemap](${base}/sitemap.xml)
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
