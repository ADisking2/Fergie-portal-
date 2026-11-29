import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account" };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function SignUp({ searchParams }: Props) {
  const { next: rawNext } = await searchParams;
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">Create an account</h1>
      <p className="text-muted-foreground">We only ask for a name, an email and a password. Nothing else.</p>
      <SignUpForm next={next} />
    </div>
  );
}
