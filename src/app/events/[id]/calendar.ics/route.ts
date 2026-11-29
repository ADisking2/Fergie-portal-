import { icsFor } from "@/lib/calendar";
import { getEvent } from "@/lib/events";
import type { Recurrence } from "@/lib/recurrence";
import { baseUrl } from "@/lib/site";
import { getTown } from "@/lib/town";

// Opens in the phone's calendar app (Apple, Google, Outlook all read .ics).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tz = (await getTown())?.timezone ?? "America/Toronto";
  const e = await getEvent(id, tz);
  if (!e) return new Response("Not found", { status: 404 });
  const base = await baseUrl();
  const occ = e.occurrence ?? { start: e.starts, end: e.ends };
  const body = icsFor(
    {
      id: e.id,
      title: e.title,
      description: e.description,
      // A repeating event's calendar entry starts at its first date, so the rule lines up.
      start: e.recurrence ? e.starts : occ.start,
      end: e.recurrence ? e.ends : occ.end,
      location: [e.venueInfo?.name, e.venueInfo?.street ?? e.locationText].filter(Boolean).join(", ") || null,
      url: `${base}/events/${e.id}`,
      recurrence: e.recurrence as Recurrence | null,
      cancelled: e.eventStatus === "cancelled",
      host: new URL(base).host,
    },
    tz,
  );
  return new Response(body, {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${e.id}.ics"` },
  });
}
