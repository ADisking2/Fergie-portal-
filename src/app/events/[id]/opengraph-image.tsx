import { ImageResponse } from "next/og";
import { getEvent } from "@/lib/events";
import { OG_SIZE, OgCard } from "@/lib/ogCard";
import { describeRecurrence, type Recurrence } from "@/lib/recurrence";
import { getTown } from "@/lib/town";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "An event in town";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const name = town?.name ?? "Fergie";
  const e = await getEvent(id, tz);
  if (!e) return new ImageResponse(<OgCard town={name} kicker="Events" title={`What's on in ${name}`} footer="Free to browse, no account needed" />, size);
  const r = e.recurrence as Recurrence | null;
  const when = r
    ? describeRecurrence(r)
    : new Intl.DateTimeFormat("en-CA", { timeZone: tz, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(e.starts));
  return new ImageResponse(
    <OgCard town={name} kicker={[when, e.venueInfo?.name ?? e.locationText].filter(Boolean).join(" · ")} title={e.title} footer={e.eventStatus === "scheduled" ? (e.isFree ? "Free" : "Event") : e.eventStatus.replace("_", " ")} />,
    size,
  );
}
