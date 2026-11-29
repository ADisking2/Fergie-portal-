import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { claimAction } from "@/app/actions/listing";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { getBusinessForEdit, listingAccess } from "@/lib/moderation";
import { hintCls, inputCls, labelCls } from "@/lib/ui";

export const metadata: Metadata = { title: "Claim a business", robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default async function ClaimPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/business/${id}/claim`);
  const b = await getBusinessForEdit(id);
  if (!b) notFound();
  const access = await listingAccess(user, id);

  let blocked: string | null = null;
  if (access.isOwner) blocked = "You're already the verified owner of this business.";
  else if (b.claimStatus === "verified") blocked = "This business already has a verified owner. If you think that's wrong, flag it and an admin will look.";
  else if (access.pendingClaim) blocked = "Your claim is already waiting for an admin to check it.";

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <Link href={`/business/${id}`} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Back to {b.name}</Link>
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Claim {b.name}</h1>
      <p className="text-muted-foreground">
        Claiming is free and never changes where the business shows up in search. Once an admin verifies you, your
        changes to this listing go live right away. Until then, they&apos;re sent for review.
      </p>

      {blocked ? (
        <p className="rounded-card border border-border bg-white p-4 font-medium">{blocked}</p>
      ) : (
        <ActionForm action={claimAction} submitLabel="Send claim" done={{ href: `/business/${id}`, label: `Back to ${b.name}` }}>
          <input type="hidden" name="businessId" value={id} />
          <label className={labelCls}>
            How can an admin confirm you run it?
            <span className={hintCls}>For example: “Call the shop number and ask for me.” Don&apos;t include documents or personal numbers.</span>
            <textarea name="details" required minLength={10} maxLength={600} rows={4} className={`${inputCls} py-2`} />
          </label>
        </ActionForm>
      )}
    </div>
  );
}
