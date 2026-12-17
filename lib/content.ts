import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { type ImageInfo, getImageInfo } from "./images";
import type { ArticleSummary } from "./article-summary";
import { getTool, tools } from "./tools";
import { site } from "../data/site";
import { publishIssues, realAuthorIds } from "./publish-gate";

// ---------- Article types ----------

export const articleTypes = ["blog", "review", "list", "comparison", "tutorial"] as const;
export type ArticleType = (typeof articleTypes)[number];

/** Folder in /content and URL prefix for each type. */
export const typeConfig: Record<ArticleType, { folder: string; base: string; label: string; plural: string }> = {
  blog: { folder: "blog", base: "/blog", label: "Blog", plural: "Blog" },
  review: { folder: "reviews", base: "/reviews", label: "Review", plural: "Reviews" },
  list: { folder: "lists", base: "/best", label: "Best tools", plural: "Best Tools" },
  comparison: { folder: "comparisons", base: "/compare", label: "Comparison", plural: "Compare" },
  tutorial: { folder: "tutorials", base: "/tutorials", label: "Tutorial", plural: "Tutorials" },
};

// ---------- Frontmatter schema ----------

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only");

// YAML turns an unquoted 2026-11-24 into a Date; accept both forms.
const isoDate = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z.iso.date({ error: "Must be a date written as YYYY-MM-DD" }),
);

const common = {
  title: z.string().min(1).max(110),
  description: z.string().min(1).max(155, "Keep the description at 155 characters or less"),
  slug,
  language: z.enum(["en", "roman-urdu"]),
  publishedAt: isoDate,
  updatedAt: isoDate,
  author: z.string().min(1),
  coverImage: z.string().regex(/^\/images\/.+\.(png|jpe?g|webp|avif)$/, "Use a path like /images/<slug>/cover.png"),
  coverAlt: z
    .string({ error: "coverAlt is required: describe the cover image in a few words" })
    .min(1, "coverAlt is required: describe the cover image in a few words"),
  tags: z.array(z.string().min(1)).default([]),
  tools: z.array(slug).default([]),
  draft: z.boolean().default(false),
  faq: z.array(z.strictObject({ question: z.string().min(1), answer: z.string().min(1) })).optional(),
};

export const blogCategories = ["guide", "opinion", "update", "experiment"] as const;

/** Blog post slugs that would clash with the /blog/page/N and /blog/type/... listing routes. */
const reservedBlogSlugs = ["page", "type"];

const frontmatterSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...common,
    type: z.literal("blog"),
    category: z.enum(blogCategories),
    // false = news that can go out of date; the post then shows a notice with its date.
    evergreen: z.boolean(),
  }),
  z.strictObject({
    ...common,
    type: z.literal("review"),
    toolSlug: slug,
    // true only after hands-on testing. Untested reviews are never published.
    tested: z.boolean().default(false),
    verdict: z.strictObject({
      // null = not rated yet ("Rating coming soon").
      rating: z.number().min(0).max(10).nullable(),
      // Optional: the Best for / Not for boxes only show when filled in.
      bestFor: z.string().min(1).optional(),
      notFor: z.string().min(1).optional(),
      summary: z.string().min(1),
    }),
    pros: z.array(z.string().min(1)).min(1),
    cons: z.array(z.string().min(1)).min(1),
  }),
  z.strictObject({ ...common, type: z.literal("list"), audience: z.string().min(1) }),
  z.strictObject({
    ...common,
    type: z.literal("comparison"),
    toolA: slug,
    toolB: slug,
    winner: z.union([slug, z.literal("depends")]),
    useCase: z.string().min(1),
  }),
  z.strictObject({
    ...common,
    type: z.literal("tutorial"),
    difficulty: z.enum(["beginner", "intermediate"]),
    timeNeeded: z.string().min(1),
    videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "Use the 11-character YouTube video ID").optional(),
    // The date the video went live on YouTube (needed for video search results).
    videoUploadDate: isoDate.optional(),
    translationOf: slug.optional(),
  }),
]);

export type Frontmatter = z.output<typeof frontmatterSchema>;

export type Article = Frontmatter & {
  /** Path from the project root, used in error messages. */
  file: string;
  body: string;
  url: string;
  readingMinutes: number;
  cover: ImageInfo;
  /** Every tool the article uses: frontmatter plus tools used by components in the body. */
  toolSlugs: string[];
  hasAffiliateLinks: boolean;
  /** Why the publish gate holds this article back (lib/publish-gate.ts). Empty = ready to publish. */
  publishIssues: string[];
};

// ---------- Loading ----------

const CONTENT_DIR = path.join(process.cwd(), "content");
const showDrafts = process.env.NODE_ENV !== "production";

// ---------- Authors (data/authors.json) ----------

const authorId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens (it is the URL)");
const profileUrl = z.string().url();

const authorSchema = z.strictObject({
  id: authorId,
  name: z.string().min(1),
  role: z.string().min(1).optional(),
  bio: z.string().min(1).optional(),
  photo: z.string().startsWith("/images/").optional(),
  location: z.string().min(1).optional(),
  expertise: z.array(z.string().min(1)).default([]),
  links: z
    .strictObject({
      linkedin: profileUrl.optional(),
      youtube: profileUrl.optional(),
      x: profileUrl.optional(),
      facebook: profileUrl.optional(),
    })
    .default({}),
});

export type Author = Omit<z.output<typeof authorSchema>, "photo"> & {
  photo?: ImageInfo;
  /** The author page, e.g. /author/junaid-ali. */
  url: string;
};

const AUTHORS_FILE = path.join(process.cwd(), "data/authors.json");
const authorsData: unknown = fs.existsSync(AUTHORS_FILE) ? JSON.parse(fs.readFileSync(AUTHORS_FILE, "utf8")) : [];

/** Authors with filled-in details. Articles by anyone else don't pass the publish gate. */
const authorIds = realAuthorIds(authorsData);

const authors: Author[] = (Array.isArray(authorsData) ? authorsData : []).flatMap((entry: unknown): Author[] => {
  // Template entries still holding REPLACE_ME are skipped; a filled-in one must be valid.
  if (JSON.stringify(entry).includes("REPLACE_ME")) return [];
  const parsed = authorSchema.safeParse(entry);
  if (!parsed.success) {
    throw new Error(`data/authors.json: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  }
  if (!authorIds.has(parsed.data.id)) return [];
  const { photo, ...rest } = parsed.data;
  return [{ ...rest, url: `/author/${rest.id}`, ...(photo ? { photo: getImageInfo(photo, "data/authors.json") } : {}) }];
});

/** Every filled-in author, in file order. */
export function getAuthors(): Author[] {
  return authors;
}

/** The author an article's `author` field points to, if that author is filled in. */
export function getAuthor(id: string): Author | undefined {
  return authors.find((a) => a.id === id);
}

/** The site's main author (the first filled-in entry), shown on the About page. */
export const mainAuthor: Author | undefined = authors[0];

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`);
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  ✖ ${issue.path.length > 0 ? `${issue.path.join(".")}: ` : ""}${issue.message}`)
    .join("\n");
}

/** Tool slugs used by components in the body: tool="x" and tools={["x","y"]}. */
function toolsUsedInBody(body: string): string[] {
  const found = new Set<string>();
  for (const match of body.matchAll(/\btool="([^"]*)"/g)) found.add(match[1] ?? "");
  for (const match of body.matchAll(/\btools=\{\[([^\]]*)\]\}/g)) {
    for (const item of (match[1] ?? "").matchAll(/"([^"]*)"/g)) found.add(item[1] ?? "");
  }
  return [...found];
}

function readingMinutes(body: string): number {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`[\]()|-]/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function loadFile(type: ArticleType, fileName: string): Article {
  const file = `content/${typeConfig[type].folder}/${fileName}`;
  const { data, content } = matter(fs.readFileSync(path.join(process.cwd(), file), "utf8"));

  const parsed = frontmatterSchema.safeParse(data);
  if (!parsed.success) fail(file, `frontmatter is invalid:\n${describeIssues(parsed.error)}`);
  const fm = parsed.data;

  const expectedSlug = fileName.replace(/\.mdx$/, "");
  if (fm.slug !== expectedSlug) fail(file, `slug "${fm.slug}" must match the file name "${expectedSlug}"`);
  if (fm.type !== type) fail(file, `type is "${fm.type}" but the file is in content/${typeConfig[type].folder}`);
  if (fm.updatedAt < fm.publishedAt) fail(file, "updatedAt can't be earlier than publishedAt");
  if (fm.type === "blog" && reservedBlogSlugs.includes(fm.slug)) {
    fail(file, `the slug "${fm.slug}" is reserved for the blog listing pages. Choose another slug`);
  }
  if (fm.type === "tutorial" && fm.videoId && !fm.videoUploadDate) {
    fail(file, "videoUploadDate is required when videoId is set: the date the video went live on YouTube (YYYY-MM-DD)");
  }

  const extraTools =
    fm.type === "review"
      ? [fm.toolSlug]
      : fm.type === "comparison"
        ? [fm.toolA, fm.toolB, ...(fm.winner === "depends" ? [] : [fm.winner])]
        : [];
  const toolSlugs = [...new Set([...fm.tools, ...extraTools, ...toolsUsedInBody(content)])];
  const known = tools.map((t) => t.slug).join(", ");
  for (const toolSlug of toolSlugs) {
    if (!getTool(toolSlug)) fail(file, `unknown tool "${toolSlug}". Known tools: ${known}`);
  }
  if (fm.type === "comparison" && fm.winner !== "depends" && fm.winner !== fm.toolA && fm.winner !== fm.toolB) {
    fail(file, `winner must be "${fm.toolA}", "${fm.toolB}" or "depends"`);
  }

  const hasAffiliateLinks =
    content.includes("<AffiliateButton") || toolSlugs.some((s) => getTool(s)?.affiliateUrl !== "");

  return {
    ...fm,
    file,
    body: content,
    url: `${typeConfig[type].base}/${fm.slug}`,
    readingMinutes: readingMinutes(content),
    cover: getImageInfo(fm.coverImage, `${file} (coverImage)`),
    toolSlugs,
    hasAffiliateLinks,
    publishIssues: publishIssues(
      {
        type: fm.type,
        language: fm.language,
        draft: fm.draft,
        body: content,
        author: fm.author,
        ...(fm.type === "review" ? { tested: fm.tested, rating: fm.verdict.rating } : {}),
      },
      authorIds,
    ),
  };
}

function loadAll(): Article[] {
  const all: Article[] = [];
  for (const type of articleTypes) {
    const dir = path.join(CONTENT_DIR, typeConfig[type].folder);
    if (!fs.existsSync(dir)) continue;
    for (const fileName of fs.readdirSync(dir).filter((f) => f.endsWith(".mdx")).sort()) {
      const article = loadFile(type, fileName);
      if (article.draft && !showDrafts) continue;
      all.push(article);
    }
  }
  checkLinks(all);
  return all.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title));
}

/** Cross-file checks: translations and review links in data/tools must point at real articles. */
function checkLinks(all: Article[]): void {
  for (const article of all) {
    if (article.type !== "tutorial" || !article.translationOf) continue;
    const other = all.find((a) => a.type === "tutorial" && a.slug === article.translationOf);
    if (!other) fail(article.file, `translationOf "${article.translationOf}" is not a published tutorial`);
    if (other.language === article.language) fail(article.file, "translationOf must point at a tutorial in the other language");
  }
  for (const tool of tools) {
    if (!tool.reviewSlug) continue;
    const review = all.find((a) => a.type === "review" && a.slug === tool.reviewSlug);
    if (!review || review.type !== "review") {
      throw new Error(`data/tools: "${tool.slug}" has reviewSlug "${tool.reviewSlug}", but there is no published review with that slug`);
    }
    if (review.toolSlug !== tool.slug) {
      throw new Error(`data/tools: "${tool.slug}" links to review "${review.slug}", which reviews "${review.toolSlug}"`);
    }
    const rating = review.verdict.rating;
    if (tool.rating !== undefined && rating !== null && tool.rating !== rating) {
      throw new Error(`Rating mismatch for "${tool.slug}": data/tools says ${tool.rating}, ${review.file} says ${rating}`);
    }
  }
}

const allArticles: Article[] = loadAll();

/** Article types whose whole section can be switched off in data/site.ts (features). */
const sectionFeatures: Partial<Record<ArticleType, keyof typeof site.features>> = {
  review: "reviews",
  comparison: "comparisons",
};

/** Whether a section (its listing page, menu link and article pages) is switched on in data/site.ts. */
export function sectionEnabled(type: ArticleType): boolean {
  const feature = sectionFeatures[type];
  return feature ? site.features[feature] : true;
}

export const reviewsEnabled: boolean = sectionEnabled("review");

/** Whether an article is published: its section is on and it passes the publish gate. */
function isLive(article: Article): boolean {
  if (!sectionEnabled(article.type)) return false;
  if (article.type === "review" && !article.tested) return false;
  // In development, unfinished articles stay visible with a red banner listing what is missing.
  // In the live build they are left out everywhere. `npm run check:content` lists them.
  return showDrafts || article.publishIssues.length === 0;
}

/**
 * Slugs of every article file, published or not. Data files (tasks.json, prompts.json) are checked
 * against these, so a link to an unfinished article is not an error; it is simply not shown.
 */
export function allArticleSlugs(): Set<string> {
  return new Set(allArticles.map((a) => a.slug));
}

/** Published articles. Every listing, route, sitemap, feed and search index reads from this. */
const articles: Article[] = allArticles.filter(isLive);

/**
 * Static params for app/<type>/[slug] routes. A static export can't build a dynamic route with no
 * pages, so a switched-off section gets one placeholder slug. Its page is a 404, and
 * scripts/remove-hidden-sections.mjs deletes the whole folder from out/ after the build.
 */
/**
 * A static export fails when generateStaticParams returns nothing, so an empty route gets this one
 * placeholder value. Its page calls notFound(), and scripts/remove-hidden-sections.mjs deletes it from out/.
 */
export const EMPTY_ROUTE_PARAM = "section-off";

export function articleSlugParams(type: ArticleType): { slug: string }[] {
  const params = getArticles(type).map((article) => ({ slug: article.slug }));
  return params.length > 0 ? params : [{ slug: EMPTY_ROUTE_PARAM }];
}

/** The URL of a tool's review if that review is published, otherwise undefined. */
export function liveReviewUrl(reviewSlug: string | undefined): string | undefined {
  if (!reviewSlug) return undefined;
  return articles.find((a) => a.type === "review" && a.slug === reviewSlug)?.url;
}

/**
 * Where a link in an article body should point when its target is not published:
 * a hidden review goes to its tool's page, a hidden listing page (/reviews, /compare) goes to /tools,
 * and any other hidden article returns null, so the link is shown as plain text.
 * Returns undefined when the link can stay as it is. The MDX files are not changed.
 */
export function hiddenArticleLink(href: string): string | null | undefined {
  const target = href.replace(/[?#].*$/, "").replace(/\/$/, "");
  for (const type of articleTypes) {
    const base = typeConfig[type].base;
    if (target !== base && !target.startsWith(`${base}/`)) continue;
    const articleSlug = target.slice(base.length + 1);
    if (!articleSlug) return sectionEnabled(type) ? undefined : "/tools";
    if (articleSlug.includes("/") || articles.some((a) => a.type === type && a.slug === articleSlug)) return undefined;
    const hidden = allArticles.find((a) => a.type === type && a.slug === articleSlug);
    if (!hidden) return undefined;
    return hidden.type === "review" ? `/tools/${hidden.toolSlug}` : null;
  }
  return undefined;
}

// ---------- Queries ----------

export function getArticles(type?: ArticleType): Article[] {
  return type ? articles.filter((a) => a.type === type) : articles;
}

export function getArticle(type: ArticleType, articleSlug: string): Article | undefined {
  return articles.find((a) => a.type === type && a.slug === articleSlug);
}

/** Live articles by one author, newest first. */
export function getArticlesByAuthor(id: string): Article[] {
  return articles.filter((a) => a.author === id);
}

export function getArticlesForTool(toolSlug: string): Article[] {
  return articles.filter((a) => a.toolSlugs.includes(toolSlug));
}

/** The other-language version of a tutorial, linked in either direction. */
export function getTranslation(article: Article): Article | undefined {
  if (article.type !== "tutorial") return undefined;
  return articles.find(
    (a) =>
      a.type === "tutorial" &&
      a.slug !== article.slug &&
      (a.slug === article.translationOf || (a.translationOf !== undefined && a.translationOf === article.slug)),
  );
}

export function getArticlesByLanguage(language: Article["language"]): Article[] {
  return articles.filter((a) => a.language === language);
}

/**
 * Up to `limit` related articles: 2 points per shared tool, 1 per shared tag.
 * Ties go to the newer article. Articles with nothing in common are not shown.
 */
export function getRelatedArticles(article: Article, limit = 3): Article[] {
  const tags = new Set(article.tags.map((t) => t.toLowerCase()));
  return articles
    .filter((a) => a !== article)
    .map((a) => ({
      a,
      score:
        a.toolSlugs.filter((s) => article.toolSlugs.includes(s)).length * 2 +
        a.tags.filter((t) => tags.has(t.toLowerCase())).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((x, y) => y.score - x.score || y.a.publishedAt.localeCompare(x.a.publishedAt))
    .slice(0, limit)
    .map(({ a }) => a);
}

/** The serialisable view used by cards, client-side filters and the search index. */
export function toSummary(article: Article): ArticleSummary {
  return {
    type: article.type,
    slug: article.slug,
    url: article.url,
    title: article.title,
    description: article.description,
    language: article.language,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    readingMinutes: article.readingMinutes,
    cover: { ...article.cover, alt: article.coverAlt },
    tags: article.tags,
    toolSlugs: article.toolSlugs,
    category:
      article.type === "review"
        ? getTool(article.toolSlug)?.category
        : article.type === "comparison"
          ? getTool(article.toolA)?.category
          : undefined,
    difficulty: article.type === "tutorial" ? article.difficulty : undefined,
    blogCategory: article.type === "blog" ? article.category : undefined,
    draft: article.draft,
  };
}
