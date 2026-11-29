import type { Metadata } from "next";
import { ArrowRight, ShieldCheck, Store, UserRound } from "lucide-react";
import { redirect } from "next/navigation";
import { card } from "@/lib/ui";
import { demoSignIn } from "@/app/actions/auth";
import { SignInForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

// Sign-in is mainly for businesses and the town's admins, so those lead.
// The demo resident stays one click away, below them.
const DEMOS = [
  { id: "u_demo_owner", label: "Demo business owner", note: "Verified owner of Bannock Bakehouse", Icon: Store },
  { id: "u_demo_admin", label: "Demo admin", note: "Work the review queue", Icon: ShieldCheck },
];

type Props = { searchParams: Promise<{ next?: string }> };

export default async function Login({ searchParams }: Props) {
  const { next: rawNext } = await searchParams;
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Sign in</h1>
        <p className="text-muted-foreground">
          For business owners and the town&apos;s admins. Residents can use everything without an account, and only need one to post,
          add a business or event, or claim a listing.
        </p>
      </section>

      <section aria-labelledby="demo" className="flex flex-col gap-3">
        <h2 id="demo" className="text-lg font-bold">Try a demo account</h2>
        <ul className="flex flex-col gap-2">
          {DEMOS.map((d) => (
            <li key={d.id}>
              <form action={demoSignIn}>
                <input type="hidden" name="userId" value={d.id} />
                <input type="hidden" name="next" value={next} />
                <button
                  type="submit"
                  className="group card-lift flex min-h-16 w-full items-center gap-3 rounded-card border border-border bg-white px-4 py-3 text-left hover:border-lavender hover:shadow-[0_12px_32px_-16px_rgba(30,20,60,0.18)]"
                >
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-button bg-lavender/30 text-plum">
                    <d.Icon className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold text-foreground">{d.label}</span>
                    <span className="text-sm text-muted-foreground">{d.note}</span>
                  </span>
                  <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={demoSignIn} className="flex flex-wrap items-center gap-x-2">
          <input type="hidden" name="userId" value="u_demo_resident" />
          <input type="hidden" name="next" value={next} />
          <span className="text-sm text-muted-foreground">Here as a resident?</span>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-button text-sm font-semibold text-plum underline decoration-plum/40 underline-offset-4 hover:decoration-plum"
          >
            <UserRound aria-hidden="true" className="size-4" />
            Try it as the demo resident
          </button>
        </form>
      </section>

      <section aria-labelledby="email" className={`flex flex-col gap-3 ${card}`}>
        <h2 id="email" className="text-lg font-bold">Sign in with email</h2>
        <SignInForm next={next} />
      </section>
    </div>
  );
}
