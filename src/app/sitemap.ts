import type { MetadataRoute } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { upcomingEvents } from "@/lib/events";
import { baseUrl } from "@/lib/site";
import { getTown } from "@/lib/town";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await baseUrl();
  const tz = (await getTown())?.timezone ?? "America/Toronto";
  const [biz, events, posts] = await Promise.all([
    db.select({ id: schema.businesses.id, updated: schema.businesses.lastUpdated }).from(schema.businesses),
    upcomingEvents(tz),
    db.select({ id: schema.boardPosts.id, created: schema.boardPosts.created }).from(schema.boardPosts).where(eq(schema.boardPosts.status, "approved")).orderBy(desc(schema.boardPosts.created)).limit(200),
  ]);
  const fixed = ["", "/directory", "/events", "/board", "/use-with-ai", "/what-we-collect"].map((p) => ({ url: `${base}${p}`, changeFrequency: "daily" as const }));
  return [
    ...fixed,
    ...biz.map((b) => ({ url: `${base}/business/${b.id}`, lastModified: b.updated ?? undefined, changeFrequency: "weekly" as const })),
    ...events.map((e) => ({ url: `${base}/events/${e.id}`, changeFrequency: "weekly" as const })),
    ...posts.map((p) => ({ url: `${base}/board/${p.id}`, lastModified: p.created.slice(0, 10) })),
  ];
}
