import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { btn, pill } from "@/lib/ui";
import { lineConfig, isWhatsAppConnected } from "@/lib/whatsapp/server";
import { CircleCheck, LogOut, MessageCircle, UserRound } from "lucide-react";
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
  // The WhatsApp button shows only once the line has a number, so it never leads nowhere.
  const whatsapp = lineConfig().digits ? { connected: user ? (await isWhatsAppConnected([user.id])).has(user.id) : false } : null;
  return (
    <header className="relative z-10 border-b border-border bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-button" aria-label={`${townName} Front Door, home`}>
            <FergieLogo townName={townName} compact={!!user && !!whatsapp} />
          </Link>
          <div className="flex items-center gap-1 text-sm sm:hidden">
            {whatsapp && <WhatsAppLink signedIn={!!user} connected={whatsapp.connected} />}
            <AccountLinks user={user} />
          </div>
        </div>

        <Suspense fallback={<SearchForm townName={townName} />}>
          <HeaderSearch townName={townName} />
        </Suspense>

        <div className="hidden items-center gap-2 text-sm sm:ml-auto sm:flex">
          {whatsapp && <WhatsAppLink signedIn={!!user} connected={whatsapp.connected} />}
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

/**
 * Top right on every page. Visitors go straight to the WhatsApp line (asking needs
 * no account); signed-in residents go to their pairing code.
 */
function WhatsAppLink({ signedIn, connected }: { signedIn: boolean; connected: boolean }) {
  const label = connected ? "WhatsApp connected" : "Connect to WhatsApp";
  const Icon = connected ? CircleCheck : MessageCircle;
  return (
    <Link
      href={signedIn ? "/account#whatsapp" : "/ask#whatsapp"}
      aria-label={label}
      title={label}
      className={`${btn.secondary} min-h-11 min-w-11 gap-1.5 text-sm max-lg:px-0 lg:px-3`}
    >
      <Icon aria-hidden="true" className="size-[18px] text-success-ink" />
      <span className="max-lg:hidden">{label}</span>
    </Link>
  );
}

// Visitors aren't asked to sign in: everything public works without an account.
// Sign-in is linked from the footer, and anything that needs an account
// (posting, adding a business or event, claiming) asks for it at that moment.
function AccountLinks({ user }: { user: Awaited<ReturnType<typeof getCurrentUser>> }) {
  if (!user) return null;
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
