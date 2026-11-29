import type { Metadata } from "next";
import Link from "next/link";
import { addBusinessAction } from "@/app/actions/submit";
import { ActionForm } from "@/components/ActionForm";
import { HoursFields } from "@/components/HoursFields";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/businesses";
import { RELATIONSHIPS } from "@/lib/submissionRules";
import { getTown } from "@/lib/town";
import { hintCls, inputCls, labelCls } from "@/lib/ui";

export const metadata: Metadata = { title: "Add a business", robots: { index: false } };

type Props = { searchParams: Promise<{ name?: string }> };

export default async function NewBusiness({ searchParams }: Props) {
  const { name = "" } = await searchParams;
  await requireUser(name ? `/directory/new?name=${encodeURIComponent(name)}` : "/directory/new");
  const [town, categories] = await Promise.all([getTown(), listCategories()]);
  const townName = town?.name ?? "town";
  const hoods = (town?.neighbourhoods as { id: string; name: string }[] | null) ?? [];

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <Link href="/directory" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Back to the directory</Link>
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Add a business</h1>

      <section aria-labelledby="rules" className="rounded-card border border-border bg-white p-4">
        <h2 id="rules" className="font-bold">Before you add one</h2>
        <ul className="mt-1 list-disc pl-5 text-muted-foreground">
          <li>A person checks every new business before it appears, usually within a day.</li>
          <li>Only businesses in {townName} that are open now. Closed for good? Leave it out.</li>
          <li>The listing will say its details came from you, with today&apos;s date, like every fact in the directory.</li>
          <li>Run it yourself? Once it&apos;s listed, choose &ldquo;Is this your business? Claim it&rdquo; on its page to manage it.</li>
        </ul>
      </section>

      <ActionForm action={addBusinessAction} submitLabel="Send for review" pendingLabel="Sending…" done={{ href: "/directory", label: "Back to the directory" }}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">How do you know this business?</legend>
          {Object.entries(RELATIONSHIPS).map(([k, label]) => (
            <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-button border border-border bg-white px-3 py-2 transition-colors hover:border-foreground/25 has-[:checked]:border-lavender has-[:checked]:bg-lavender/15">
              <input type="radio" name="relationship" value={k} required className="size-5 accent-plum" />
              <span className="font-medium">{label}</span>
            </label>
          ))}
        </fieldset>

        <label className={labelCls}>
          Business name
          <input name="name" required minLength={2} maxLength={80} defaultValue={name} autoComplete="organization" className={inputCls} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Category
            <select name="category" required defaultValue="" className={inputCls}>
              <option value="" disabled>Choose one</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            What kind of business (optional)
            <input name="subcategory" maxLength={40} placeholder="Bakery, plumber, yoga studio" className={inputCls} />
          </label>
          <label className={labelCls}>
            Street address
            <span className={hintCls}>Number and street, like &ldquo;59 Market Square&rdquo;</span>
            <input name="street" required minLength={3} maxLength={80} autoComplete="address-line1" className={inputCls} />
          </label>
          <label className={labelCls}>
            Neighbourhood (optional)
            <span className={hintCls}>Leave it if you&apos;re not sure.</span>
            <select name="neighbourhood" defaultValue="" className={inputCls}>
              <option value="">Not sure</option>
              {hoods.map((n) => (
                <option key={n.id} value={n.id}>{n.name}</option>
              ))}
            </select>
          </label>
        </div>

        <label className={labelCls}>
          What they do (optional)
          <span className={hintCls}>One or two plain sentences. Up to 400 characters.</span>
          <textarea name="description" maxLength={400} rows={3} className={`${inputCls} py-2`} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Phone (optional)
            <input name="phone" type="tel" autoComplete="tel" className={inputCls} />
          </label>
          <label className={labelCls}>
            Website (optional)
            <input name="website" type="url" placeholder="https://" className={inputCls} />
          </label>
          <label className={labelCls}>
            Booking link (optional)
            <input name="booking_url" type="url" placeholder="https://" className={inputCls} />
          </label>
          <label className={labelCls}>
            Hours note (optional)
            <span className={hintCls}>For example &ldquo;By appointment&rdquo;</span>
            <input name="hours_note" maxLength={80} className={inputCls} />
          </label>
        </div>

        <HoursFields hours={null} isNew />

        <label className={labelCls}>
          How can an admin check it? (optional)
          <span className={hintCls}>For example &ldquo;I shop there every week&rdquo; or a link to its sign or page. Only the admin sees this.</span>
          <input name="note" maxLength={500} className={inputCls} />
        </label>
      </ActionForm>
    </div>
  );
}
