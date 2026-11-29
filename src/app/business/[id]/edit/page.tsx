import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editAction } from "@/app/actions/listing";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { DAY_NAMES, WEEK_ORDER, type WeeklyHours } from "@/lib/hours";
import { getBusinessForEdit, listingAccess } from "@/lib/moderation";
import { hintCls, inputCls, labelCls } from "@/lib/ui";

export const metadata: Metadata = { title: "Edit listing", robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default async function EditPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/business/${id}/edit`);
  const b = await getBusinessForEdit(id);
  if (!b) notFound();
  const access = await listingAccess(user, id);
  const hours = b.hours as WeeklyHours | null;
  const owner = b.ownerContent as { text?: string } | null;

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <Link href={`/business/${id}`} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Back to {b.name}</Link>
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">{access.canEditLive ? `Edit ${b.name}` : `Suggest an edit to ${b.name}`}</h1>
      <p className={`rounded-card p-4 ${access.canEditLive ? "border-2 border-success/40 bg-success/10" : "border border-border bg-white"}`}>
        {access.isOwner
          ? "You're the verified owner, so your changes go live as soon as you save. The listing will say they came from you, today."
          : access.isAdmin
            ? "You're an admin, so changes go live right away and are logged under your name."
            : "Your suggestion goes to an admin, who checks it before it changes the listing."}
      </p>

      <ActionForm
        action={editAction}
        submitLabel={access.canEditLive ? "Save changes" : "Send suggestion"}
        pendingLabel="Saving…"
        done={{ href: `/business/${id}`, label: `See ${b.name}` }}
        keepOpen={access.canEditLive}
      >
        <input type="hidden" name="businessId" value={id} />

        <label className={labelCls}>
          What they do
          <textarea name="description" defaultValue={b.description ?? ""} maxLength={400} rows={3} className={`${inputCls} py-2`} />
        </label>

        {access.isOwner && (
          <label className={labelCls}>
            In your own words
            <span className={hintCls}>What you sell or do, what&apos;s fresh, anything customers should know.</span>
            <textarea name="owner_content" defaultValue={owner?.text ?? ""} maxLength={1000} rows={4} className={`${inputCls} py-2`} />
          </label>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Phone
            <input name="phone" type="tel" defaultValue={b.phone ?? ""} className={inputCls} />
          </label>
          <label className={labelCls}>
            Website
            <input name="website" type="url" defaultValue={b.website ?? ""} placeholder="https://" className={inputCls} />
          </label>
          <label className={labelCls}>
            Booking link
            <input name="booking_url" type="url" defaultValue={b.bookingUrl ?? ""} placeholder="https://" className={inputCls} />
          </label>
          <label className={labelCls}>
            Hours note
            <span className={hintCls}>For example “By appointment”</span>
            <input name="hours_note" defaultValue={b.hoursNote ?? ""} maxLength={80} className={inputCls} />
          </label>
        </div>

        <fieldset className="flex flex-col gap-3 rounded-card border border-border bg-white p-4">
          <legend className="px-1 font-semibold">Hours</legend>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="change_hours" className="size-5 accent-plum" />
            {hours ? "Change the hours" : "Add the hours (all seven days)"}
          </label>
          <p className={hintCls}>
            {hours ? "Leave this unticked to keep the hours as they are." : "These hours are unknown right now. Only add them if you're sure."}
          </p>
          <div className="flex flex-col divide-y divide-border">
            {WEEK_ORDER.map((d) => {
              const r = hours?.[d];
              const mode = r === undefined ? "" : r.length ? "open" : "closed";
              return (
                <div key={d} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
                  <span className="w-28 font-medium">{DAY_NAMES[d]}</span>
                  <select name={`hours_${d}_mode`} defaultValue={mode} aria-label={`${DAY_NAMES[d]}: open or closed`} className={`${inputCls} w-auto`}>
                    <option value="" disabled>Choose</option>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                  </select>
                  <input type="time" name={`hours_${d}_open`} defaultValue={r?.[0]?.[0] ?? ""} aria-label={`${DAY_NAMES[d]} opens`} className={`${inputCls} w-auto`} />
                  <span aria-hidden>to</span>
                  <input type="time" name={`hours_${d}_close`} defaultValue={r?.[0]?.[1] ?? ""} aria-label={`${DAY_NAMES[d]} closes`} className={`${inputCls} w-auto`} />
                </div>
              );
            })}
          </div>
          <p className={hintCls}>Open past midnight? Set a closing time earlier than the opening time.</p>
        </fieldset>

        {!access.canEditLive && (
          <label className={labelCls}>
            How do you know? (optional)
            <span className={hintCls}>For example “I called them today.” Helps the admin check.</span>
            <input name="note" maxLength={500} className={inputCls} />
          </label>
        )}
      </ActionForm>
    </div>
  );
}
