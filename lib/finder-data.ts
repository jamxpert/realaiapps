// Loads and checks data/tasks.json and data/prompts.json at build time.
// Any problem (unknown tool, missing article, broken template...) fails the build.

import fs from "node:fs";
import path from "node:path";
import { type Article, allArticleSlugs, getArticles, liveReviewUrl, typeConfig } from "./content";
import { type PromptTemplate, type Task, parseFinderData } from "./finder-validate";
import { type FinderTool, hasMobileApp } from "./tool-finder";
import { tools } from "./tools";

function readJson(file: string): unknown {
  const full = path.join(process.cwd(), "data", file);
  try {
    // Some Windows editors add an invisible BOM at the start of the file; ignore it.
    return JSON.parse(fs.readFileSync(full, "utf8").replace(/^﻿/, ""));
  } catch (error) {
    throw new Error(`data/${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const articles = getArticles();

const data = parseFinderData(readJson("tasks.json"), readJson("prompts.json"), {
  tools: new Map(tools.map((t) => [t.slug, { freePlan: t.freePlan }])),
  // Every article file counts here; links to unpublished ones are dropped when the pages are built.
  articles: allArticleSlugs(),
});

export const tasks: Task[] = data.tasks;
export const prompts: PromptTemplate[] = data.prompts;

/** Shown when a search finds nothing, and on the Tool Finder before anything is chosen. */
export const popularTaskSlugs = [
  "cv-resume",
  "youtube-thumbnail",
  "voiceover",
  "presentation",
  "fiverr-gig",
  "ai-image",
] as const;

for (const slug of popularTaskSlugs) {
  if (!tasks.some((t) => t.slug === slug)) {
    throw new Error(`lib/finder-data.ts: popular task "${slug}" is not in data/tasks.json`);
  }
}

export function getTask(taskSlug: string): Task | undefined {
  return tasks.find((t) => t.slug === taskSlug);
}

export function getPromptTemplate(templateSlug: string): PromptTemplate | undefined {
  return prompts.find((p) => p.slug === templateSlug);
}

/** Tasks where this tool is one of the picks, best rank first. Used for "Best for these tasks". */
export function getTasksForTool(toolSlug: string): Task[] {
  const rankOf = (task: Task) => task.picks.find((p) => p.tool === toolSlug)?.rank ?? 99;
  return tasks.filter((task) => rankOf(task) < 99).sort((a, b) => rankOf(a) - rankOf(b));
}

/** The first task that points to this prompt template, if any. */
export function getTaskForPrompt(templateSlug: string): Task | undefined {
  return tasks.find((t) => t.promptTemplate === templateSlug);
}

// ---------- What the Tool Finder sends to the browser ----------

/** Every tool, cut down to what the finder shows and matches on. */
export const finderTools: FinderTool[] = tools.map((t) => ({
  slug: t.slug,
  name: t.name,
  shortDescription: t.shortDescription,
  bestFor: t.bestFor,
  keywords: t.keywords ?? [],
  useCases: t.useCases,
  freePlan: t.freePlan,
  cheapestPaidPlan: t.cheapestPaidPlan,
  priceCheckedOn: t.priceCheckedOn,
  worksOnMobile: hasMobileApp(t.platforms),
  bestForBeginners: t.bestForBeginners ?? false,
  website: t.website,
  affiliateUrl: t.affiliateUrl,
  ...(liveReviewUrl(t.reviewSlug) ? { reviewSlug: t.reviewSlug } : {}),
}));

export interface ArticleLink {
  url: string;
  title: string;
  /** "Tutorial", "Review"... */
  label: string;
}

export interface FinderExtras {
  /** Related guides for each task that has any. */
  related: Record<string, ArticleLink[]>;
  /** Prompt template titles, for the "Ready-made prompt" link. */
  promptTitles: Record<string, string>;
}

function articleLink(article: Article): ArticleLink {
  return { url: article.url, title: article.title, label: typeConfig[article.type].label };
}

export const finderExtras: FinderExtras = {
  related: Object.fromEntries(
    tasks
      .filter((t) => t.relatedArticles.length > 0)
      .map((t) => [
        t.slug,
        t.relatedArticles.flatMap((slug) => {
          const article = articles.find((a) => a.slug === slug);
          return article ? [articleLink(article)] : [];
        }),
      ]),
  ),
  promptTitles: Object.fromEntries(prompts.map((p) => [p.slug, p.title])),
};
