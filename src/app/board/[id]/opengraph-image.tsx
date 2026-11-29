import { ImageResponse } from "next/og";
import { getPublicPost } from "@/lib/board";
import { POST_KINDS } from "@/lib/boardRules";
import { OG_SIZE, OgCard } from "@/lib/ogCard";
import { getTown } from "@/lib/town";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "A post on the community board";

// Only approved posts get their own card; anything else gets a generic one.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, town] = await Promise.all([getPublicPost(id), getTown()]);
  const name = town?.name ?? "Fergie";
  return new ImageResponse(
    <OgCard
      town={name}
      kicker={post ? (POST_KINDS[post.kind]?.label ?? "Post") : "Community board"}
      title={post ? post.title : `News from neighbours in ${name}`}
      footer="Community board · checked by a person before it's posted"
    />,
    size,
  );
}
