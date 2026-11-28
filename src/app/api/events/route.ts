import { json, preflight } from "@/lib/api";
import type { EventFilter } from "@/lib/events";
import { eventsForAssistants } from "@/lib/publicData";
import { baseUrl } from "@/lib/site";

const FILTERS = ["week", "weekend", "free", "kids"];

// GET /api/events?when=weekend&q=market&limit=10
export async function GET(req: Request) {
  const u = new URL(req.url);
  const when = u.searchParams.get("when") ?? "";
  return json(
    await eventsForAssistants({
      filter: (FILTERS.includes(when) ? when : "") as EventFilter,
      q: u.searchParams.get("q") ?? undefined,
      limit: Number(u.searchParams.get("limit")) || undefined,
      base: await baseUrl(),
    }),
  );
}
export const OPTIONS = preflight;
