import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { flagAction } from "@/app/actions/listing";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { FLAG_TOPICS, getBusinessForEdit } from "@/lib/moderation";
import { hintCls, inputCls, labelCls } from "@/lib/ui";

export const metadata: Metadata = { title: "Flag a mistake", robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default async function FlagPage({ params }: Props) {
  const { id } = await params;
  await requireUser(`/business/${id}/flag`);
  const b = await getBusinessForEdit(id);
  if (!b) notFound();

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <Link href={`/business/${id}`} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Back to {b.name}</Link>
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Flag a mistake on {b.name}</h1>
      <p className="text-muted-foreground">
        An admin checks every flag. If you know the right answer, you can{" "}
        <Link href={`/business/${id}/edit`} className="text-plum underline underline-offset-4">suggest an edit</Link> instead.
      </p>
      <ActionForm action={flagAction} submitLabel="Send flag" done={{ href: `/business/${id}`, label: `Back to ${b.name}` }}>
        <input type="hidden" name="businessId" value={id} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-medium">What&apos;s wrong?</legend>
          {Object.entries(FLAG_TOPICS).map(([k, label]) => (
            <label key={k} className="flex min-h-11 items-center gap-3 rounded-button border border-border bg-white px-3">
              <input type="radio" name="topic" value={k} required className="size-5 accent-plum" />
              {label}
            </label>
          ))}
        </fieldset>
        <label className={labelCls}>
          Tell us more
          <span className={hintCls}>What did you see? Please don&apos;t name private people.</span>
          <textarea name="details" required minLength={5} maxLength={500} rows={3} className={`${inputCls} py-2`} />
        </label>
      </ActionForm>
    </div>
  );
}
