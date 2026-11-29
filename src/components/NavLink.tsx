"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A main-nav link that knows when you're in its section. */
export function NavLink({ href, children, tone = "plain" }: { href: string; children: React.ReactNode; tone?: "plain" | "owner" | "admin" }) {
  const path = usePathname();
  const here = path === href || (href !== "/admin" && path.startsWith(`${href}/`)) || (href === "/directory" && path.startsWith("/business/"));
  const color = tone === "owner" || tone === "admin" ? "text-plum" : "text-muted-foreground";
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-pill px-3.5 text-[0.9375rem] font-semibold transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground ${color}`}
    >
      {children}
    </Link>
  );
}
