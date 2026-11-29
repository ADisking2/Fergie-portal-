import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { getCurrentUser, hasRole } from "@/lib/auth";

const NAV = [
  { href: "/directory", label: "Directory" },
  { href: "/board", label: "Board" },
  { href: "/events", label: "Events" },
];

export async function Header({ townName }: { townName: string }) {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-stone-200 bg-stone-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold tracking-tight text-river-dark">
            {townName}
          </Link>
          <div className="flex items-center gap-2 text-sm sm:hidden">
            <AccountLinks user={user} />
          </div>
        </div>

        <form action="/directory" role="search" className="flex flex-1 gap-2">
          <label htmlFor="site-search" className="sr-only">
            Search businesses in {townName}
          </label>
          <input
            id="site-search"
            name="q"
            type="search"
            placeholder="Pharmacy, plumber, bakery…"
            className="min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-ink placeholder:text-ink-soft/70"
          />
          <button
            type="submit"
            className="min-h-11 rounded-lg bg-river px-4 font-medium text-white hover:bg-river-dark"
          >
            Search
          </button>
        </form>

        <div className="hidden items-center gap-3 text-sm sm:flex">
          <AccountLinks user={user} />
        </div>
      </div>

      <nav aria-label="Main" className="mx-auto max-w-5xl px-2">
        <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-t-md px-3 font-medium text-ink-soft hover:bg-stone-200 hover:text-ink"
              >
                {n.label}
              </Link>
            </li>
          ))}
          {user?.roles.includes("business_owner") && (
            <li>
              <Link
                href="/owner"
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-t-md px-3 font-medium text-river hover:bg-stone-200"
              >
                Your businesses
              </Link>
            </li>
          )}
          {hasRole(user, "admin") && (
            <li>
              <Link
                href="/admin"
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-t-md px-3 font-medium text-brick hover:bg-stone-200"
              >
                Review queue
              </Link>
            </li>
          )}
          {hasRole(user, "admin") && (
            <li>
              <Link
                href="/admin/insights"
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-t-md px-3 font-medium text-brick hover:bg-stone-200"
              >
                Insights
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}

function AccountLinks({ user }: { user: Awaited<ReturnType<typeof getCurrentUser>> }) {
  if (!user)
    return (
      <Link href="/login" className="inline-flex min-h-11 items-center px-2 font-medium text-river underline-offset-4 hover:underline">
        Sign in
      </Link>
    );
  return (
    <>
      <Link href="/account" className="inline-flex min-h-11 max-w-40 items-center truncate px-2 text-ink-soft hover:text-ink">
        {user.displayName}
      </Link>
      <form action={signOut}>
        <button type="submit" className="min-h-11 px-2 font-medium text-river underline-offset-4 hover:underline">
          Sign out
        </button>
      </form>
    </>
  );
}
