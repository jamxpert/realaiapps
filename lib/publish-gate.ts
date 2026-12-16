// The publish gate: the one place that decides whether an article is complete enough to go live.
// Used by lib/content.ts (the site), scripts/check-content.ts and scripts/content-audit.ts.
// Pure code with no Next.js imports, so the scripts can run it with plain Node.
import { site } from "../data/site.ts";

export const contentRules = site.contentRules;

/** What the gate needs to know about an article. */
export interface GateInput {
  type: string;
  language: string;
  draft: boolean;
  /** The MDX body, without frontmatter. */
  body: string;
  author: string;
  /** Reviews only. */
  tested?: boolean;
  /** Reviews only: verdict.rating. */
  rating?: number | null;
}

/** Words in an MDX body, without comments, code blocks, component tags or Markdown syntax. */
/** True when a data page's editorial intro is long enough to be indexed (contentRules.minEditorialWords). */
export function editorialIndexable(intro: string | undefined): boolean {
  return countWords(intro ?? "") >= contentRules.minEditorialWords;
}

export function countWords(body: string): number {
  const text = body
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|~-]/g, " ");
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,]*/gu) ?? []).length;
}

/** Images in the body: <Screenshot> components (Markdown images are not allowed in articles). */
export function countImages(body: string): number {
  return (body.match(/<Screenshot\b/g) ?? []).length;
}

/** Placeholder text from contentRules.placeholders found in the body. */
export function findPlaceholders(body: string): string[] {
  const lower = body.toLowerCase();
  return contentRules.placeholders.filter((p) =>
    p === "TODO" ? /\bTODO\b/.test(body) : lower.includes(p.toLowerCase()),
  );
}

/** Ids of authors in data/authors.json whose details are filled in (nothing left as "REPLACE_ME"). */
export function realAuthorIds(authors: unknown): Set<string> {
  const ids = new Set<string>();
  if (!Array.isArray(authors)) return ids;
  for (const author of authors) {
    if (typeof author !== "object" || author === null) continue;
    const { id, name } = author as { id?: unknown; name?: unknown };
    if (typeof id !== "string" || typeof name !== "string" || !id || !name) continue;
    if (JSON.stringify(author).includes("REPLACE_ME")) continue;
    ids.add(id);
  }
  return ids;
}

/** Why an article can't be published. An empty list means it passes the gate. */
export function publishIssues(article: GateInput, authorIds: ReadonlySet<string>): string[] {
  const issues: string[] = [];
  if (article.draft) issues.push("draft: true");

  const placeholders = findPlaceholders(article.body);
  if (placeholders.length > 0) issues.push(`placeholders: ${placeholders.join(", ")}`);

  const minWords =
    contentRules.minWords[`${article.type}:${article.language}`] ?? contentRules.minWords[article.type] ?? 0;
  const words = countWords(article.body);
  if (words < minWords) issues.push(`${words} words (needs ${minWords})`);

  const minImages = contentRules.minImages[article.type] ?? contentRules.minImages.other ?? 0;
  const images = countImages(article.body);
  if (images < minImages) issues.push(`${images} images in the body (needs ${minImages})`);

  if (!authorIds.has(article.author)) {
    issues.push(`author "${article.author}" is not a filled-in author in data/authors.json`);
  }

  if (article.type === "review") {
    if (article.tested !== true) issues.push("tested is not true");
    if (typeof article.rating !== "number") issues.push("no rating");
  }
  return issues;
}
