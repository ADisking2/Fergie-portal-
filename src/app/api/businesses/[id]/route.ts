import { json, preflight } from "@/lib/api";
import { businessDetail } from "@/lib/publicData";
import { baseUrl } from "@/lib/site";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await businessDetail(id, await baseUrl());
  return b ? json(b) : json({ error: "No business with that id" }, 404);
}
export const OPTIONS = preflight;
