import { ImageResponse } from "next/og";
import { getTown } from "@/lib/town";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const initial = ((await getTown())?.name ?? "F").charAt(0).toUpperCase();
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#121130", color: "#ffffff", fontSize: 120, fontWeight: 700, fontFamily: "serif" }}>
      {initial}
    </div>,
    size,
  );
}

// Reads the town name from the database, so it is built per request, not at build time.
export const dynamic = "force-dynamic";
