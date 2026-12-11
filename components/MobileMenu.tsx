"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NavItem } from "@/data/site";
import { isActivePath } from "./MainNav";

export function MobileMenu({ links }: { links: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-lg transition-colors hover:bg-surface"
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      <nav
        id="mobile-menu"
        aria-label="Mobile"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-bg px-4 py-2"
      >
        <ul>
          {links.flatMap((item) => {
            // A menu with sub-links becomes a small group: its name, then the links under it.
            const rows = item.children
              ? [{ label: item.label, href: "", heading: true }, ...item.children.map((c) => ({ ...c, heading: false }))]
              : [{ ...item, heading: false }];
            return rows.map((row) => {
              if (row.heading) {
                return (
                  <li key={`group-${row.label}`} className="mt-2 border-t border-line px-3 pt-4 pb-1 text-sm font-semibold text-muted">
                    {row.label}
                  </li>
                );
              }
              const active = isActivePath(pathname, row.href);
              return (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-lg border-l-4 px-3 py-3 text-lg font-medium transition-colors hover:bg-surface hover:text-accent ${
                      active ? "border-accent bg-surface text-accent" : "border-transparent"
                    }`}
                  >
                    {row.label}
                  </Link>
                </li>
              );
            });
          })}
        </ul>
      </nav>
    </div>
  );
}
