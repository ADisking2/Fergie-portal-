import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/site";

// Search engines and AI crawlers are welcome on public pages.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await baseUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/owner", "/account", "/login", "/signup", "/board/new", "/api/admin", "/api/me", "/api/track"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
