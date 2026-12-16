"use client";

import { useEffect, useRef } from "react";
import type { Heading } from "@/lib/mdx";

/**
 * One table of contents for every screen size: a collapsible box below the cover on mobile,
 * and an always-open, sticky list in the right-hand column on desktop.
 * Hidden when there are fewer than 2 headings.
 */
export function TableOfContents({ headings }: { headings: Heading[] }) {
  const ref = useRef<HTMLDetailsElement>(null);

  // Closed by default on mobile, always open on desktop (where the summary can't be clicked).
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const sync = () => {
      if (ref.current) ref.current.open = desktop.matches;
    };
    sync();
    desktop.addEventListener("change", sync);
    return () => desktop.removeEventListener("change", sync);
  }, []);

  if (headings.length < 2) return null;
  return (
    <details
      ref={ref}
      className="rounded-2xl border border-line px-4 py-2 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:rounded-none lg:border-0 lg:p-0"
    >
      <summary className="cursor-pointer py-1 font-semibold lg:pointer-events-none lg:mb-2 lg:list-none lg:py-0 lg:text-sm">
        On this page
      </summary>
      <nav aria-label="Table of contents" className="pt-2 pb-1 lg:p-0">
        <ol className="space-y-1 text-sm">
          {headings.map((h) => (
            <li key={h.id} className={h.level === 3 ? "pl-4" : ""}>
              <a href={`#${h.id}`} className="block py-1 text-muted hover:text-fg hover:underline">
                {h.text}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}
