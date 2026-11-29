import type { Metadata } from "next";
import Link from "next/link";
import { confirmHoursAction } from "@/app/actions/listing";
import { ActionForm } from "@/components/ActionForm";
import { btn, card, linkCls } from "@/lib/ui";
import { YourPosts } from "@/components/YourPosts";
import { requireUser } from "@/lib/auth";
import { unpublishedPostsBy } from "@/lib/board";
import { describeSource, isStale, sourceFor } from "@/lib/facts";
import { customerFigures, isSmall } from "@/lib/groupCounts";
import { ownerSummary } from "@/lib/moderation";

export const metadata: Metadata = { title: "Your businesses", robots: { index: false } };

const fmt = (n: number) => n.toLocaleString("en-CA");

export default async function OwnerPage() {
  const user = await requireUser("/owner");
  const [{ owned, pendingClaims }, posts] = await Promise.all([ownerSummary(user), unpublishedPostsBy(user.id)]);
  const waiting = posts.filter((p) => p.status === "pending");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Your businesses</h1>
        <p className="max-w-prose text-muted-foreground">
          How many customers Fergie sent you in the last 30 days. Totals only: we never show who, and any group under 5 is hidden.
        </p>
      </div>

      {owned.length === 0 && (
        <p className="rounded-card border border-border bg-white p-4">
          You&apos;re not the verified owner of a business yet. Find your business in the{" "}
          <Link href="/directory" className={linkCls}>directory</Link> and choose &ldquo;Claim it&rdquo;.
        </p>
      )}

      {owned.map((b) => {
        const hoursSrc = sourceFor(b.sources, "hours");
        const { total, tiles } = customerFigures([
          { label: "Calls", n: b.calls },
          { label: "Directions", n: b.directions },
          { label: "Website visits", n: b.website },
          { label: "Bookings", n: b.booking },
        ]);
        return (
          <section key={b.id} className={`flex flex-col gap-5 ${card}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">{b.name}</h2>
              <div className="flex gap-2 text-sm">
                <Link href={`/business/${b.id}`} className={`${btn.secondary} px-4`}>See listing</Link>
                <Link href={`/business/${b.id}/edit`} className={`${btn.dark} px-4`}>Edit</Link>
              </div>
            </div>

            <div>
              <p className="text-5xl font-bold tabular-nums tracking-[-0.03em] text-foreground">{total}</p>
              <p className="font-bold">customers sent in the last 30 days</p>
              <p className="text-sm text-muted-foreground">People who tapped Call, Directions, Website or Book on your listing.</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map((t) => (
                <div key={t.label} className="rounded-[12px] border border-border bg-white p-3">
                  <dt className="text-sm text-muted-foreground">{t.label}</dt>
                  <dd className="text-xl font-bold tabular-nums">{t.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-muted-foreground">
              Your listing was viewed {isSmall(b.views) ? "fewer than 5" : fmt(b.views)} {b.views === 1 ? "time" : "times"} in the same 30 days.
            </p>

            <div className="flex flex-col gap-2 rounded-[12px] bg-muted p-4">
              <h3 className="font-bold">Are your hours still right?</h3>
              <p className="text-sm text-muted-foreground">
                {hoursSrc ? `Last confirmed: ${describeSource(hoursSrc)}.` : "Your hours have never been confirmed."}
                {isStale(hoursSrc?.as_of) && " Visitors see a note on your door sign saying they may be out of date."}
              </p>
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <ActionForm action={confirmHoursAction} submitLabel="Yes, still accurate" tone="quiet">
                  <input type="hidden" name="businessId" value={b.id} />
                </ActionForm>
                <Link
                  href={`/business/${b.id}/edit`}
                  className={`${btn.secondary} min-h-12`}
                >
                  No, update my hours
                </Link>
              </div>
            </div>
          </section>
        );
      })}

      {(pendingClaims.length > 0 || waiting.length > 0) && (
        <section className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold">Waiting for an admin</h2>
          {pendingClaims.length > 0 && (
            <ul className="list-disc pl-5">
              {pendingClaims.map((c) => (
                <li key={c.id}>
                  Your claim on <Link href={`/business/${c.businessId}`} className={linkCls}>{c.name}</Link>. Until it&apos;s verified, your edits to it are sent for review.
                </li>
              ))}
            </ul>
          )}
          <YourPosts posts={waiting} />
        </section>
      )}
    </div>
  );
}
