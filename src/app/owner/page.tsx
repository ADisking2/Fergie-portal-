import type { Metadata } from "next";
import Link from "next/link";
import { confirmHoursAction } from "@/app/actions/listing";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { describeSource, isStale, sourceFor } from "@/lib/facts";
import { ownerSummary } from "@/lib/moderation";

export const metadata: Metadata = { title: "Your businesses", robots: { index: false } };

// Counts under 5 are hidden so no single customer can be picked out.
const MIN_GROUP = 5;
const show = (n: number) => (n === 0 ? "0" : n < MIN_GROUP ? "Fewer than 5" : n.toLocaleString("en-CA"));

export default async function OwnerPage() {
  const user = await requireUser("/owner");
  const { owned, pendingClaims } = await ownerSummary(user);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Your businesses</h1>
        <p className="text-ink-soft">Customers {owned.length === 1 ? "this listing" : "your listings"} sent your way in the last 30 days. Totals only: we never show who.</p>
      </div>

      {owned.length === 0 && (
        <p className="rounded-xl border-2 border-stone-300 bg-white p-4">
          You&apos;re not the verified owner of a business yet. Find your business in the{" "}
          <Link href="/directory" className="text-river underline underline-offset-4">directory</Link> and choose &ldquo;Claim it&rdquo;.
        </p>
      )}

      {owned.map((b) => {
        const hoursSrc = sourceFor(b.sources, "hours");
        const sent = b.calls + b.directions + b.website + b.booking;
        return (
          <section key={b.id} className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-2xl font-semibold">{b.name}</h2>
              <div className="flex gap-3 text-sm">
                <Link href={`/business/${b.id}`} className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">See listing</Link>
                <Link href={`/business/${b.id}/edit`} className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">Edit</Link>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-ink-soft">Customers sent</p>
              <p className="font-serif text-4xl font-semibold text-river-dark">{show(sent)}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                ["Calls", b.calls],
                ["Directions", b.directions],
                ["Website visits", b.website],
                ["Bookings", b.booking],
                ["Page views", b.views],
              ].map(([label, n]) => (
                <div key={label as string} className="rounded-lg bg-stone-100 p-3">
                  <dt className="text-sm text-ink-soft">{label}</dt>
                  <dd className="text-xl font-semibold">{show(n as number)}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2 border-t border-stone-200 pt-4">
              <h3 className="font-semibold">Are your hours still right?</h3>
              <p className="text-sm text-ink-soft">
                {hoursSrc ? `Last confirmed: ${describeSource(hoursSrc)}.` : "Your hours have never been confirmed."}
                {isStale(hoursSrc?.as_of) && " Visitors are told they may be out of date."}
              </p>
              <ActionForm action={confirmHoursAction} submitLabel="Yes, still accurate" tone="quiet">
                <input type="hidden" name="businessId" value={b.id} />
              </ActionForm>
            </div>
          </section>
        );
      })}

      {pendingClaims.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Waiting for an admin</h2>
          <ul className="list-disc pl-5">
            {pendingClaims.map((c) => (
              <li key={c.id}>
                Your claim on <Link href={`/business/${c.businessId}`} className="text-river underline underline-offset-4">{c.name}</Link>. Until it&apos;s verified, your edits to it are sent for review.
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
