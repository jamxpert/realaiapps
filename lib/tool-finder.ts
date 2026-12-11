// The AI Tool Finder's matching. Pure functions with no React, so they run in the browser,
// at build time and in `node --test`. Nothing the visitor types leaves the browser.

import Fuse from "fuse.js";
import type { Task } from "./finder-validate.ts";

export const taskCategories = [
  "design",
  "writing",
  "video",
  "voice",
  "study",
  "work",
  "business",
  "social",
  "research",
  "presentation",
] as const;
export type TaskCategory = (typeof taskCategories)[number];

/** The parts of a tool the finder needs. Kept small because it is sent to the browser. */
export interface FinderTool {
  slug: string;
  name: string;
  shortDescription: string;
  bestFor: string;
  keywords: string[];
  useCases: string[];
  freePlan: boolean;
  cheapestPaidPlan: string;
  priceCheckedOn: string;
  /** True only when the tool's platforms list an Android or iPhone app. */
  worksOnMobile: boolean;
  /** True only when set in the tool's data. */
  bestForBeginners: boolean;
  website: string;
  affiliateUrl: string;
  reviewSlug?: string;
}

export interface FinderFilters {
  free: boolean;
  beginner: boolean;
  mobile: boolean;
}

/** The home page finder box hands its search to /tool-finder under this sessionStorage key (never the URL). */
export const handoffKey = "realaiapps:finder-query";

export const noFilters: FinderFilters = { free: false, beginner: false, mobile: false };

export type FinderMatch =
  /** A task matched well: show its ranked picks. `alsoMatches` are close second choices. */
  | { kind: "task"; task: string; alsoMatches: string[] }
  /** No task matched, but some tools did: show them as "Closest matches". */
  | { kind: "tools"; tools: string[] }
  | { kind: "none" };

export const taskCategoryLabels: Record<TaskCategory, string> = {
  design: "Design",
  writing: "Writing",
  video: "Video",
  voice: "Voice and audio",
  study: "Study",
  work: "Work",
  business: "Business",
  social: "Social media",
  research: "Research",
  presentation: "Presentation",
};

/** Mobile apps only. "Mobile web" and a phone keyboard don't count. */
export function hasMobileApp(platforms: readonly string[] | undefined): boolean {
  return (platforms ?? []).some((p) => /\b(android|iphone)\b/i.test(p) && !/keyboard/i.test(p));
}

// Words that say nothing about the task. Removed from the query and from task names before matching,
// so "mujhe thumbnail banana hai" and "make a thumbnail" both become "thumbnail".
const fillerWords = new Set([
  // Roman Urdu
  "hai", "hain", "he", "karna", "karni", "karne", "karo", "karein", "banana", "banani", "banane", "banao", "bnana", "bnani",
  "chahiye", "chahie", "mujhe", "muje", "mere", "mera", "meri", "ke", "ki", "ka", "ko", "liye", "lie", "se", "ek", "koi",
  "kaise", "kese", "kya", "mein", "main", "aur", "likhna", "likhni", "likhne", "please", "plz", "pls",
  // English
  "a", "an", "the", "to", "for", "of", "in", "on", "with", "and", "or", "my", "me", "i", "want", "need", "how", "do",
  "can", "make", "create", "write", "get", "best", "ai", "tool", "tools", "app", "apps", "free",
]);

/** Lowercase, no punctuation, single spaces, no filler words. */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word !== "" && !fillerWords.has(word))
    .join(" ");
}

/**
 * How good a match must be to count, from 0 (nothing) to 1 (exact).
 * Each word of the query is matched on its own with Fuse (fuzzy, so small typos still match),
 * and a task's score is the average over the words. 0.6 means most words matched closely:
 * "video ke liye awaaz" → voiceover (both words match), not every video task (only one word matches).
 */
export const MATCH_THRESHOLD = 0.6;
/** A second task within this distance of the best one is offered as "Did you mean". */
const CLOSE_SECOND = 0.12;
const MAX_TOOL_MATCHES = 5;

interface Term {
  id: string;
  term: string;
}

function termIndex(terms: Term[]): Fuse<Term> {
  return new Fuse(terms, {
    keys: ["term"],
    includeScore: true,
    ignoreLocation: true,
    // Short words inside long names ("cv" in "cv resume") shouldn't be punished for the name's length.
    ignoreFieldNorm: true,
    threshold: 0.35,
  });
}

/**
 * How well one query word matches one term, best first:
 * the whole term ("plan" = synonym "plan") > a whole word in it ("plan" in "business plan")
 * > the start of a word ("thumb" in "thumbnail") > fuzzy or mid-word ("script" in "description").
 */
function wordScore(word: string, result: { item: Term; score?: number }): number {
  const { term } = result.item;
  if (term === word) return 1;
  const termWords = term.split(" ");
  if (termWords.includes(word)) return 0.96;
  if (termWords.some((w) => w.startsWith(word))) return 0.92;
  return (1 - (result.score ?? 1)) * 0.85;
}

/** Scores every id against the query words: the average, over words, of that word's best match. */
function scoreIds(index: Fuse<Term>, words: string[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const word of words) {
    const best = new Map<string, number>();
    for (const result of index.search(word)) {
      const score = wordScore(word, result);
      if (score > (best.get(result.item.id) ?? 0)) best.set(result.item.id, score);
    }
    for (const [id, score] of best) totals.set(id, (totals.get(id) ?? 0) + score);
  }
  const scores = new Map<string, number>();
  for (const [id, total] of totals) scores.set(id, total / words.length);
  return scores;
}

function sorted(scores: Map<string, number>): [string, number][] {
  return [...scores].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Builds the matcher once; call the result for each query. */
export function createFinder(tasks: readonly Task[], tools: readonly FinderTool[]): (query: string) => FinderMatch {
  const taskTerms: Term[] = tasks.flatMap((task) =>
    [task.title, task.titleRomanUrdu, task.slug.replaceAll("-", " "), ...task.synonyms]
      .map((text) => ({ id: task.slug, term: normalize(text) }))
      .filter((t) => t.term !== ""),
  );
  const toolTerms: Term[] = tools.flatMap((tool) =>
    [tool.name, ...tool.keywords, ...tool.useCases]
      .map((text) => ({ id: tool.slug, term: normalize(text) }))
      .filter((t) => t.term !== ""),
  );
  const taskIndex = termIndex(taskTerms);
  const toolIndex = termIndex(toolTerms);

  return (query: string): FinderMatch => {
    const words = normalize(query).split(" ").filter(Boolean);
    if (words.length === 0) return { kind: "none" };

    const taskScores = sorted(scoreIds(taskIndex, words)).filter(([, score]) => score >= MATCH_THRESHOLD);
    const top = taskScores[0];
    if (top) {
      const alsoMatches = taskScores
        .slice(1, 3)
        .filter(([, score]) => top[1] - score <= CLOSE_SECOND)
        .map(([id]) => id);
      return { kind: "task", task: top[0], alsoMatches };
    }

    const toolMatches = sorted(scoreIds(toolIndex, words))
      .filter(([, score]) => score >= MATCH_THRESHOLD)
      .slice(0, MAX_TOOL_MATCHES)
      .map(([id]) => id);
    return toolMatches.length > 0 ? { kind: "tools", tools: toolMatches } : { kind: "none" };
  };
}

export function passesFilters(tool: FinderTool, filters: FinderFilters): boolean {
  return (
    (!filters.free || tool.freePlan) &&
    (!filters.beginner || tool.bestForBeginners) &&
    (!filters.mobile || tool.worksOnMobile)
  );
}
