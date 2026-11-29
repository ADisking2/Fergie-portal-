import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoSignIn } from "@/app/actions/auth";
import { SignInForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

const DEMOS = [
  { id: "u_demo_resident", label: "Demo resident", note: "Post to the board, claim a business, flag a mistake" },
  { id: "u_demo_owner", label: "Demo business owner", note: "Verified owner of Bannock Bakehouse" },
  { id: "u_demo_admin", label: "Demo admin", note: "Work the review queue" },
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
        <p className="text-muted-foreground">You don&apos;t need an account to search or read. You need one to post, claim a business or flag a mistake.</p>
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
                  className="flex min-h-14 w-full flex-col items-start rounded-card border border-border bg-white bg-white px-4 py-2 text-left hover:bg-muted"
                >
                  <span className="font-semibold text-foreground">{d.label}</span>
                  <span className="text-sm text-muted-foreground">{d.note}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="email" className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 id="email" className="text-lg font-bold">Sign in with email</h2>
        <SignInForm next={next} />
      </section>
    </div>
  );
}
