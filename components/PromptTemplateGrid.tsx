"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { type PromptCategory, promptCategories, promptCategoryLabels } from "@/lib/prompt-template";

export interface PromptTemplateSummary {
  slug: string;
  title: string;
  titleRomanUrdu: string;
  description: string;
  category: PromptCategory;
}

const clean = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Every template as a card, with a category filter and a search box. All cards are in the page's HTML. */
export function PromptTemplateGrid({ templates }: { templates: PromptTemplateSummary[] }) {
  const [category, setCategory] = useState<PromptCategory | undefined>(undefined);
  const [query, setQuery] = useState("");
  const inputId = useId();

  const words = clean(query).split(" ").filter(Boolean);
  const shown = templates.filter((t) => {
    if (category && t.category !== category) return false;
    const haystack = clean(`${t.title} ${t.titleRomanUrdu} ${t.description} ${promptCategoryLabels[t.category]}`);
    return words.every((w) => haystack.includes(w));
  });
  const used = promptCategories.filter((c) => templates.some((t) => t.category === c));

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="max-w-xl">
        <label htmlFor={inputId} className="sr-only">
          Search prompt templates
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search templates, e.g. CV, Fiverr, YouTube"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-line bg-surface px-4 placeholder:text-muted focus:border-accent"
        />
      </form>

      <ul aria-label="Filter by category" className="mt-4 flex flex-wrap gap-2">
        <li>
          <button
            type="button"
            aria-pressed={category === undefined}
            onClick={() => setCategory(undefined)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${
              category === undefined ? "border-button bg-button text-white" : "border-line bg-surface hover:border-accent"
            }`}
          >
            All
          </button>
        </li>
        {used.map((c) => (
          <li key={c}>
            <button
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(category === c ? undefined : c)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${
                category === c ? "border-button bg-button text-white" : "border-line bg-surface hover:border-accent"
              }`}
            >
              {promptCategoryLabels[c]}
            </button>
          </li>
        ))}
      </ul>

      <p aria-live="polite" className="sr-only">
        {shown.length} {shown.length === 1 ? "template" : "templates"}
      </p>

      {shown.length > 0 ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/prompt-generator/${t.slug}`}
                className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 card-hover"
              >
                <span className="text-xs font-semibold text-muted">{promptCategoryLabels[t.category]}</span>
                <span className="mt-1 text-lg font-bold">{t.title}</span>
                <span className="mt-2 flex-1 text-sm">{t.description}</span>
                <span className="mt-3 text-sm font-semibold text-accent">Make this prompt →</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-6 text-center">
          <p className="font-semibold">No templates match.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory(undefined);
            }}
            className="mt-3 min-h-11 rounded-lg border border-line px-4 text-sm font-semibold hover:border-accent"
          >
            Show all templates
          </button>
        </div>
      )}
    </div>
  );
}
