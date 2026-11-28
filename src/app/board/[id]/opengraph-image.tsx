import { ImageResponse } from "next/og";
import { getPublicPost } from "@/lib/board";
import { POST_KINDS } from "@/lib/boardRules";
import { getTown } from "@/lib/town";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A post on the community board";

// The preview card WhatsApp, Facebook and texts show. Only approved posts get
// their own card; anything else gets a generic one.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, town] = await Promise.all([getPublicPost(id), getTown()]);
  const townName = town?.name ?? "Fergie";
  const kind = post ? (POST_KINDS[post.kind]?.label ?? "Post") : "Community board";
  const title = post ? (post.title.length > 90 ? `${post.title.slice(0, 87)}…` : post.title) : `News from neighbours in ${townName}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#faf7f1", padding: 72, borderBottom: "24px solid #1e5a5c" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#1e5a5c", fontWeight: 700 }}>{townName}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 34, color: "#9c3d24", textTransform: "uppercase", letterSpacing: 2 }}>{kind}</div>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, color: "#1f2a2a", fontWeight: 700 }}>{title}</div>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#4a5553" }}>Community board · checked by a person before it&apos;s posted</div>
      </div>
    ),
    size,
  );
}
