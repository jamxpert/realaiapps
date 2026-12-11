"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { handoffKey } from "@/lib/tool-finder";

/**
 * The Tool Finder search box on the home page. On Enter it opens /tool-finder with the search filled in.
 * The text goes through sessionStorage (this tab only), never the URL, and is never sent anywhere.
 */
export function HomeFinderBox() {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const inputId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    try {
      if (text) window.sessionStorage.setItem(handoffKey, text);
    } catch {
      // Storage blocked: the finder opens empty and the visitor types again.
    }
    router.push("/tool-finder");
  }

  return (
    <form role="search" onSubmit={submit} className="mt-4 flex gap-2">
      <label htmlFor={inputId} className="sr-only">
        Describe your task to find the right AI tool
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. make a YouTube thumbnail"
        autoComplete="off"
        enterKeyHint="search"
        className="h-12 min-w-0 flex-1 rounded-lg border border-line bg-bg px-4 placeholder:text-muted focus:border-accent"
      />
      <button type="submit" className="h-12 shrink-0 rounded-lg bg-button px-5 font-semibold text-white hover:bg-button-hover">
        Find
      </button>
    </form>
  );
}
