import type { Metadata } from "next";
import { and, asc, eq, gte } from "drizzle-orm";
import { db, schema } from "@/db";
import { getTown } from "@/lib/town";

export const metadata: Metadata = { title: "Events" };

export default async function Events() {
  const town = await getTown();
  const tz = town?.timezone ?? "America/Toronto";
  const events = await db
    .select({
      id: schema.events.id,
      title: schema.events.title,
      starts: schema.events.starts,
      locationText: schema.events.locationText,
      isFree: schema.events.isFree,
      eventStatus: schema.events.eventStatus,
    })
    .from(schema.events)
    .where(and(eq(schema.events.moderationStatus, "approved"), gte(schema.events.starts, new Date().toISOString())))
    .orderBy(asc(schema.events.starts))
    .limit(30);

  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">Upcoming events</h1>
      {events.length === 0 && <p className="text-ink-soft">No upcoming events listed.</p>}
      <ul className="flex flex-col gap-3">
        {events.map((e) => (
          <li key={e.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <h2 className="font-semibold">{e.title}</h2>
            <p className="text-ink-soft">
              {fmt.format(new Date(e.starts))}
              {e.locationText ? ` · ${e.locationText}` : ""}
              {e.isFree ? " · Free" : ""}
            </p>
            {e.eventStatus !== "scheduled" && (
              <p className="text-sm font-medium capitalize text-brick-dark">{e.eventStatus.replace("_", " ")}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
