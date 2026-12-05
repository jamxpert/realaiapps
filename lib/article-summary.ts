// The small, serialisable view of an article used by cards, filters and search.
// No zod, fs or MDX imports here, so client components can use this file.
import type { Category } from "./tool-utils";

export type ArticleKind = "blog" | "review" | "list" | "comparison" | "tutorial";

export const kindLabels = {
  blog: "Blog",
  review: "Review",
  list: "Best tools",
  comparison: "Comparison",
  tutorial: "Tutorial",
} as const satisfies Record<ArticleKind, string>;

export const blogCategoryLabels = {
  guide: "Guide",
  opinion: "Opinion",
  update: "Update",
  experiment: "Experiment",
} as const;

export interface ArticleSummary {
  type: ArticleKind;
  slug: string;
  url: string;
  title: string;
  description: string;
  language: "en" | "roman-urdu";
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  /** webp and card are smaller copies of src, when they exist (see lib/images.ts). */
  cover: { src: string; width: number; height: number; alt: string; webp?: string; card?: string };
  tags: string[];
  toolSlugs: string[];
  /** Reviews only: the category of the reviewed tool. */
  category?: Category;
  /** Blog posts only. */
  blogCategory?: "guide" | "opinion" | "update" | "experiment";
  /** Tutorials only. */
  difficulty?: "beginner" | "intermediate";
  draft: boolean;
}
