import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { FergieLogo } from "./FergieLogo";

export async function Footer({ townName }: { townName: string }) {
  const user = await getCurrentUser();
  const link = "inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";
  return (
    <footer className="mt-16 border-t border-border bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <FergieLogo townName={townName} size="sm" />
          <p>Run for the town. Every listing is free and ranked the same.</p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/use-with-ai" className={link}>
            Use {townName} from your AI
          </Link>
          <Link href="/what-we-collect" className={link}>
            What we collect
          </Link>
          {/* The only standing sign-in link: the header doesn't ask visitors to sign in. */}
          {!user && (
            <Link href="/login" className={link}>
              Business or admin sign-in
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
