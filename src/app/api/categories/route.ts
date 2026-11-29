import { json, preflight } from "@/lib/api";
import { listCategories } from "@/lib/businesses";

export async function GET() {
  return json({ categories: await listCategories() });
}
export const OPTIONS = preflight;
