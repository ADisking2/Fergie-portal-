"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A main-nav link that knows when you're in its section. */
export function NavLink({ href, children, tone = "plain" }: { href: string; children: React.ReactNode; tone?: "plain" | "owner" | "admin" }) {
  const path = usePathname();
  const here = path === href || (href !== "/admin" && path.startsWith(`${href}/`)) || (href === "/directory" && path.startsWith("/business/"));
  const color = tone === "owner" ? "text-river" : tone === "admin" ? "text-river-dark" : "text-ink-soft";
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 font-medium hover:bg-stone-200 hover:text-ink aria-[current=page]:bg-white aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:ring-1 aria-[current=page]:ring-stone-300 ${color}`}
    >
      {children}
    </Link>
  );
}
