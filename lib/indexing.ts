// Which pages search engines may index. Page metadata (noindex) and the sitemap both read from here,
// so the two always agree. The thresholds live in data/site.ts (contentRules).

import { contentRules, editorialIndexable } from "./publish-gate";
import type { PromptTemplate, Task } from "./finder-validate";
import type { Tool } from "./tools";

/** A tool page is indexed only with a hand-written editorial intro (data/tools/*.json). */
export const toolIndexable = (tool: Tool): boolean => editorialIndexable(tool.editorial?.intro);

/** A Tool Finder task page is indexed only with a hand-written editorial intro (data/tasks.json). */
export const taskIndexable = (task: Task): boolean => editorialIndexable(task.editorial?.intro);

/** A Prompt Generator page is indexed only with a hand-written editorial intro (data/prompts.json). */
export const promptIndexable = (prompt: PromptTemplate): boolean => editorialIndexable(prompt.editorial?.intro);

/** Category, alternatives and free-tools pages (see contentRules.indexToolLandingPages). */
export const toolLandingIndexable: boolean = contentRules.indexToolLandingPages;

/** A listing page (blog tab, /best, /tutorials, /urdu) is indexed only when it lists enough live articles. */
export const listingIndexable = (articleCount: number): boolean => articleCount >= contentRules.minListingArticles;
