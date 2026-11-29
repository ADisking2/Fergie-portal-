import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { HeaderSearch, SearchForm } from "./HeaderSearch";
import { NavLink } from "./NavLink";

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
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-baseline gap-1.5 whitespace-nowrap font-serif font-semibold tracking-tight text-river-dark">
            <span className="text-2xl">{townName}</span>
            <span className="text-lg font-normal">Front Door</span>
          </Link>
          <div className="flex items-center gap-1 text-sm sm:hidden">
            <AccountLinks user={user} />
          </div>
        </div>

        <Suspense fallback={<SearchForm townName={townName} />}>
          <HeaderSearch townName={townName} />
        </Suspense>

        <div className="hidden items-center gap-3 text-sm sm:ml-auto sm:flex">
          <AccountLinks user={user} />
        </div>
      </div>

      {/* Wraps instead of scrolling, so no section is hidden off the edge of a phone. */}
      <nav aria-label="Main" className="mx-auto max-w-5xl px-2 pb-2">
        <ul className="flex flex-wrap gap-1">
          {NAV.map((n) => (
            <li key={n.href}>
              <NavLink href={n.href}>{n.label}</NavLink>
            </li>
          ))}
          {user?.roles.includes("business_owner") && (
            <li>
              <NavLink href="/owner" tone="owner">Your businesses</NavLink>
            </li>
          )}
          {hasRole(user, "admin") && (
            <li>
              <NavLink href="/admin" tone="admin">Review queue</NavLink>
            </li>
          )}
          {hasRole(user, "admin") && (
            <li>
              <NavLink href="/admin/insights" tone="admin">Insights</NavLink>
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
      <Link href="/account" className="inline-flex min-h-11 items-center whitespace-nowrap px-2 text-ink-soft hover:text-ink">
        <span className="sm:hidden">Account</span>
        <span className="hidden max-w-40 truncate sm:block">{user.displayName}</span>
      </Link>
      <form action={signOut}>
        <button type="submit" className="min-h-11 whitespace-nowrap px-2 font-medium text-river underline-offset-4 hover:underline">
          Sign out
        </button>
      </form>
    </>
  );
}
