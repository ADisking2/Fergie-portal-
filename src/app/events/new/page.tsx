import type { Metadata } from "next";
import Link from "next/link";
import { addEventAction } from "@/app/actions/submit";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { addDays, localNow } from "@/lib/hours";
import { EVENT_TYPES } from "@/lib/submissionRules";
import { ownedBusinesses } from "@/lib/submissions";
import { getTown } from "@/lib/town";
import { hintCls, inputCls, labelCls } from "@/lib/ui";

export const metadata: Metadata = { title: "Add an event", robots: { index: false } };

const COST = [
  { id: "free", label: "Free" },
  { id: "paid", label: "It costs money" },
  { id: "unknown", label: "Not sure" },
];

const radioCard =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-button border border-border bg-white px-3 py-2 transition-colors hover:border-foreground/25 has-[:checked]:border-lavender has-[:checked]:bg-lavender/15";

export default async function NewEvent() {
  const user = await requireUser("/events/new");
  const town = await getTown();
  const today = localNow(new Date(), town?.timezone ?? "America/Toronto").date;
  const owned = await ownedBusinesses(user.id);

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <Link href="/events" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Back to events</Link>
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Add an event</h1>

      <section aria-labelledby="rules" className="rounded-card border border-border bg-white p-4">
        <h2 id="rules" className="font-bold">Before you add one</h2>
        <ul className="mt-1 list-disc pl-5 text-muted-foreground">
          <li>A person checks every event before it appears, usually within a day.</li>
          <li>Events in or near {town?.name ?? "town"} that anyone can come to, up to a year ahead.</li>
          <li>Selling something every day? That belongs on your business listing instead.</li>
        </ul>
      </section>

      <ActionForm action={addEventAction} submitLabel="Send for review" pendingLabel="Sending…" done={{ href: "/events", label: "Back to events" }}>
        <label className={labelCls}>
          Event name
          <input name="title" required minLength={4} maxLength={100} placeholder="Winter Market" className={inputCls} />
        </label>

        <label className={labelCls}>
          What kind of event?
          <select name="type" required defaultValue="" className={inputCls}>
            <option value="" disabled>Choose one</option>
            {Object.entries(EVENT_TYPES).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className={labelCls}>
            Date
            <input name="date" type="date" required min={today} max={addDays(today, 366)} className={inputCls} />
          </label>
          <label className={labelCls}>
            Starts
            <input name="start" type="time" required className={inputCls} />
          </label>
          <label className={labelCls}>
            Ends (optional)
            <input name="end" type="time" className={inputCls} />
          </label>
        </div>

        <label className={labelCls}>
          Where
          <span className={hintCls}>The place and street, like &ldquo;Legion Hall, 12 Mill Street&rdquo;</span>
          <input name="where" required minLength={3} maxLength={120} className={inputCls} />
        </label>

        <label className={labelCls}>
          About the event (optional)
          <span className={hintCls}>What happens, who it&apos;s for, what to bring. Up to 1,000 characters.</span>
          <textarea name="description" maxLength={1000} rows={4} className={`${inputCls} py-2`} />
        </label>

        {/* The price box only shows once "It costs money" is picked. */}
        <div className="group flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold">Is it free?</legend>
            {COST.map((c) => (
              <label key={c.id} className={radioCard}>
                <input type="radio" name="cost" value={c.id} required className="size-5 accent-plum" />
                <span className="font-medium">{c.label}</span>
              </label>
            ))}
          </fieldset>
          <div className="hidden group-has-[input[value=paid]:checked]:block">
            <label className={labelCls}>
              Lowest ticket price, in dollars
              <input name="price" type="number" inputMode="decimal" min="0.01" max="1000" step="0.01" placeholder="15" className={`${inputCls} sm:max-w-48`} />
            </label>
          </div>
        </div>

        <label className={labelCls}>
          Link for tickets or details (optional)
          <input name="link" type="url" placeholder="https://" className={inputCls} />
        </label>

        {owned.length > 0 && (
          <label className={labelCls}>
            Organised by (optional)
            <span className={hintCls}>You&apos;re the verified owner of these, so the event can show one as the organiser.</span>
            <select name="organizer" defaultValue="" className={inputCls}>
              <option value="">Just me</option>
              {owned.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </label>
        )}

        <label className={labelCls}>
          Anything the admin should know? (optional)
          <span className={hintCls}>Only the admin sees this.</span>
          <input name="note" maxLength={500} className={inputCls} />
        </label>
      </ActionForm>
    </div>
  );
}
