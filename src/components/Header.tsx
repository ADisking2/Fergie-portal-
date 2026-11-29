import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { btn, pill } from "@/lib/ui";
import { LogOut, UserRound } from "lucide-react";
import { FergieLogo } from "./FergieLogo";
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
    <header className="relative z-10 border-b border-border bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-button" aria-label={`${townName} Front Door, home`}>
            <FergieLogo townName={townName} />
          </Link>
          <div className="flex items-center gap-1 text-sm sm:hidden">
            <AccountLinks user={user} />
          </div>
        </div>

        <Suspense fallback={<SearchForm townName={townName} />}>
          <HeaderSearch townName={townName} />
        </Suspense>

        <div className="hidden items-center gap-2 text-sm sm:ml-auto sm:flex">
          <AccountLinks user={user} />
        </div>
      </div>

      {/* Wraps instead of scrolling, so no section is hidden off the edge of a phone. */}
      <nav aria-label="Main" className="mx-auto max-w-5xl px-3 py-2">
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
      <Link href="/login" className={`${btn.secondary} min-h-11 px-4 text-sm`}>
        Sign in
      </Link>
    );
  const role = hasRole(user, "admin") ? "Admin" : user.roles.includes("business_owner") ? "Owner" : null;
  return (
    <>
      <Link
        href="/account"
        aria-label="Your account"
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-button text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:px-2"
      >
        <UserRound aria-hidden="true" className="size-[18px] sm:hidden" />
        <span className="hidden max-w-40 truncate sm:block">{user.displayName}</span>
        {role && <span className={`${pill.base} ${pill.when} hidden px-1.5 text-xs sm:inline-flex`}>{role}</span>}
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="flex size-11 items-center justify-center rounded-button text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LogOut aria-hidden="true" className="size-[18px]" />
        </button>
      </form>
    </>
  );
}
