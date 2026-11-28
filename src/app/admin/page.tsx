import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Review queue" };

export default async function Admin() {
  // Checked on the server: non-admins are redirected before any data is read.
  await requireRole("admin", "/admin");
  const items = await db
    .select({
      id: schema.reviewQueue.id,
      kind: schema.reviewQueue.kind,
      submitted: schema.reviewQueue.submitted,
      details: schema.reviewQueue.details,
      businessId: schema.reviewQueue.businessId,
    })
    .from(schema.reviewQueue)
    .where(eq(schema.reviewQueue.status, "pending"))
    .orderBy(asc(schema.reviewQueue.submitted));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-serif text-3xl font-semibold">Review queue</h1>
      <p className="text-ink-soft">{items.length} items waiting, oldest first.</p>
      <ul className="flex flex-col gap-3">
        {items.map((i) => (
          <li key={i.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm font-medium uppercase tracking-wide text-brick-dark">{i.kind.replace("_", " ")}</p>
            {i.businessId && <p className="font-semibold">{i.businessId}</p>}
            {i.details && <p className="text-ink-soft">{i.details}</p>}
            <p className="pt-1 text-xs text-ink-soft">Submitted {i.submitted.slice(0, 10)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
