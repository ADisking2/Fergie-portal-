import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex max-w-prose flex-col gap-4">
      <h1 className="text-[1.75rem] font-bold leading-[1.12] sm:text-4xl">We couldn&apos;t find that page</h1>
      <p className="text-muted-foreground">
        It may have moved, or a post may still be waiting for review. Try searching for what you need instead.
      </p>
      <form action="/directory" role="search" className="flex gap-2">
        <label htmlFor="nf-search" className="sr-only">Search businesses</label>
        <input id="nf-search" name="q" type="search" placeholder="Pharmacy, plumber, bakery…" className="min-h-11 w-full rounded-button border border-border bg-white px-3" />
        <button className="min-h-11 rounded-button bg-lavender px-4 font-semibold text-foreground hover:bg-lavender-hover">Search</button>
      </form>
      <ul className="flex flex-wrap gap-x-5 gap-y-2">
        <li><Link href="/" className="font-medium text-plum underline underline-offset-4">Home</Link></li>
        <li><Link href="/directory" className="font-medium text-plum underline underline-offset-4">Directory</Link></li>
        <li><Link href="/events" className="font-medium text-plum underline underline-offset-4">Events</Link></li>
        <li><Link href="/board" className="font-medium text-plum underline underline-offset-4">Community board</Link></li>
      </ul>
    </div>
  );
}
