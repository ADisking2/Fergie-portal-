import Link from "next/link";

export function Footer({ townName }: { townName: string }) {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-stone-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-ink-soft sm:flex-row sm:justify-between">
        <p>{townName} Front Door, run for the town. Every listing is free and ranked the same.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/use-with-ai" className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">
            Use {townName} from your AI
          </Link>
          <Link href="/what-we-collect" className="inline-flex min-h-11 items-center font-medium text-river underline underline-offset-4">
            What we collect
          </Link>
        </div>
      </div>
    </footer>
  );
}
