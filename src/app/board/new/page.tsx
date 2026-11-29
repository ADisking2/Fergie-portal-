import type { Metadata } from "next";
import Link from "next/link";
import { createPostAction } from "@/app/actions/board";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { POST_KINDS } from "@/lib/boardRules";
import { getTown } from "@/lib/town";
import { hintCls, inputCls, labelCls } from "@/lib/ui";

export const metadata: Metadata = { title: "Post to the board", robots: { index: false } };

export default async function NewPost() {
  await requireUser("/board/new");
  const town = await getTown();
  const hoods = (town?.neighbourhoods as { id: string; name: string }[] | null) ?? [];

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <Link href="/board" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-muted-foreground hover:text-foreground">Back to the board</Link>
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Post to the board</h1>

      <section aria-labelledby="rules" className="rounded-card border border-border bg-white p-4">
        <h2 id="rules" className="font-bold">Before you post</h2>
        <ul className="mt-1 list-disc pl-5 text-muted-foreground">
          <li>A person checks every post before it appears, usually within a day.</li>
          <li>Don&apos;t name or shame private people, or share anyone&apos;s address or phone number. Neighbours can reply to your post instead.</li>
          <li>Never ask for money or payment details. Posts that do are held and marked with a warning.</li>
          <li>Selling or advertising? Use your business listing instead.</li>
        </ul>
      </section>

      <ActionForm action={createPostAction} submitLabel="Send for review" pendingLabel="Sending…">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-medium">What kind of post?</legend>
          {Object.entries(POST_KINDS).map(([k, v]) => (
            <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-button border border-border bg-white px-3 py-2 transition-colors hover:border-foreground/25 has-[:checked]:border-lavender has-[:checked]:bg-lavender/15">
              <input type="radio" name="kind" value={k} required className="size-5 accent-plum" />
              <span>
                <span className="font-medium">{v.label}</span>
                <span className="block text-sm text-muted-foreground">{v.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <label className={labelCls}>
          Title
          <input name="title" required minLength={4} maxLength={100} placeholder="Lost dog near the river" className={inputCls} />
        </label>
        <label className={labelCls}>
          Your post
          <span className={hintCls}>What happened, where and when. Up to 1,000 characters.</span>
          <textarea name="body" required minLength={10} maxLength={1000} rows={5} className={`${inputCls} py-2`} />
        </label>
        <label className={labelCls}>
          Neighbourhood (optional)
          <select name="neighbourhood" defaultValue="" className={inputCls}>
            <option value="">Not in one place</option>
            {hoods.map((n) => (
              <option key={n.id} value={n.id}>{n.name}</option>
            ))}
          </select>
        </label>
      </ActionForm>
    </div>
  );
}
