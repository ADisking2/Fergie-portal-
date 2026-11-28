import { json, preflight } from "@/lib/api";
import { eventDetail } from "@/lib/publicData";
import { baseUrl } from "@/lib/site";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await eventDetail(id, await baseUrl());
  return e ? json(e) : json({ error: "No event with that id" }, 404);
}
export const OPTIONS = preflight;
