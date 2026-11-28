import { json, preflight } from "@/lib/api";
import { searchForAssistants } from "@/lib/publicData";
import { baseUrl } from "@/lib/site";

// GET /api/businesses?q=pharmacy&category=health-wellness&open_now=1&limit=10
export async function GET(req: Request) {
  const u = new URL(req.url);
  const data = await searchForAssistants({
    q: u.searchParams.get("q") ?? undefined,
    category: u.searchParams.get("category") ?? undefined,
    openNow: ["1", "true", "yes"].includes(u.searchParams.get("open_now") ?? ""),
    limit: Number(u.searchParams.get("limit")) || undefined,
    base: await baseUrl(),
    channel: "api",
  });
  return json(data);
}
export const OPTIONS = preflight;
