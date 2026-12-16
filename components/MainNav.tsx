"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { NavItem, NavLink } from "@/data/site";

/** A menu link is active on its own page and on every page under it: /tools and /tools/cursor. */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** True when the item, or one of its sub-links, is the current section. */
export function isActiveItem(pathname: string | null, item: NavItem): boolean {
  return item.children ? item.children.some((c) => isActivePath(pathname, c.href)) : isActivePath(pathname, item.href);
}

const linkClass = (active: boolean) =>
  `relative block rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-surface hover:text-fg after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:transition-colors ${
    active ? "text-fg after:bg-accent" : "text-muted after:bg-transparent"
  }`;

/** A header item with a small menu under it. Opens on click, closes on Escape, outside click or navigation. */
function DropdownItem({ item, pathname }: { item: NavItem & { children: NavLink[] }; pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLLIElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const active = isActiveItem(pathname, item);

  // Close when the page changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <li ref={rootRef} className="relative flex items-center">
      {/* The label is a real link to the section; the arrow next to it opens the menu. */}
      <Link
        href={item.href}
        aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
        className={`${linkClass(active)} pr-1`}
      >
        {item.label}
      </Link>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${item.label} menu`}
        onClick={() => setOpen(!open)}
        className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-fg"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-3 w-56 rounded-xl border border-line bg-bg p-1.5 shadow-lg"
      >
        {item.children.map((child) => {
          const current = isActivePath(pathname, child.href);
          return (
            <li key={child.href}>
              <Link
                href={child.href}
                onClick={() => setOpen(false)}
                aria-current={current ? "page" : undefined}
                className={`block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface hover:text-accent ${
                  current ? "text-accent" : "text-fg"
                }`}
              >
                {child.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

/** The desktop menu in the header. The current section is highlighted. */
export function MainNav({ links }: { links: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex gap-1">
        {links.map((item) => {
          if (item.children) {
            return <DropdownItem key={item.label} item={{ ...item, children: item.children }} pathname={pathname} />;
          }
          const active = isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={active ? "page" : undefined} className={linkClass(active)}>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
