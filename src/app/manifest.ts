import type { MetadataRoute } from "next";
import { getTown } from "@/lib/town";

// "Add to home screen": residents can keep the town site like an app, no store needed.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const town = await getTown();
  const name = town?.name ?? "Fergie";
  return {
    name: `${name} Front Door`,
    short_name: name,
    description: `What's open in ${name}, who does what, and what's on.`,
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f1",
    theme_color: "#1e5a5c",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}

// Reads the town name from the database, so it is built per request, not at build time.
export const dynamic = "force-dynamic";
