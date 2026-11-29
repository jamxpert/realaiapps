"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavLink } from "@/data/site";

/** A menu link is active on its own page and on every page under it: /tools and /tools/cursor. */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The desktop menu in the header. The current section is highlighted. */
export function MainNav({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex gap-1">
        {links.map((link) => {
          const active = isActivePath(pathname, link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative block rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-surface hover:text-fg after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:transition-colors ${
                  active ? "text-fg after:bg-accent" : "text-muted after:bg-transparent"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
