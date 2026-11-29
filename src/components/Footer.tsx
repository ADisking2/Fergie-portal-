import Link from "next/link";
import { FergieLogo } from "./FergieLogo";

export function Footer({ townName }: { townName: string }) {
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
        </div>
      </div>
    </footer>
  );
}
