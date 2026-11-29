import { ImageResponse } from "next/og";
import { getTown } from "@/lib/town";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// A simple monogram: the town's initial on river teal (from the town config).
export default async function Icon() {
  const initial = ((await getTown())?.name ?? "F").charAt(0).toUpperCase();
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1e5a5c", color: "#faf7f1", fontSize: 340, fontWeight: 700, fontFamily: "serif" }}>
      {initial}
    </div>,
    size,
  );
}

// Reads the town name from the database, so it is built per request, not at build time.
export const dynamic = "force-dynamic";
