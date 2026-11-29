import { ImageResponse } from "next/og";
import { getBusiness } from "@/lib/businesses";
import { OG_SIZE, OgCard } from "@/lib/ogCard";
import { getTown } from "@/lib/town";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "A local business";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row, town] = await Promise.all([getBusiness(id), getTown()]);
  const name = town?.name ?? "Fergie";
  if (!row) return new ImageResponse(<OgCard town={name} kicker="Directory" title={`Local businesses in ${name}`} footer="Every listing free and ranked the same" />, size);
  const b = row.business;
  return new ImageResponse(
    <OgCard
      town={name}
      kicker={[b.subcategory ?? row.categoryName, b.street].filter(Boolean).join(" · ")}
      title={b.name}
      // Previews get cached by apps, so no "open now" here: it would go stale.
      footer={b.status === "closed" ? "Permanently closed" : "Hours, directions and how to reach them"}
    />,
    size,
  );
}
