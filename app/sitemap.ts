import type { MetadataRoute } from "next";
import { type Article, getArticles, getArticlesByAuthor, getArticlesByLanguage, getAuthors, typeConfig } from "@/lib/content";
import { hubArticles, hubPath, hubTabSectionPage, visibleHubTabs } from "@/lib/blog-hub";
import { prompts, tasks } from "@/lib/finder-data";
import { listingIndexable, promptIndexable, taskIndexable, toolIndexable, toolLandingIndexable } from "@/lib/indexing";
import { absoluteUrl } from "@/lib/seo";
import { staticPages } from "@/lib/static-pages";
import { allAlternatives, alternativesPath, toolsInCategory } from "@/lib/tool-seo";
import { categories, categoryPath } from "@/lib/tool-utils";
import { type Tool, tools } from "@/lib/tools";

function newestCheck(list: Tool[]): string {
  return list.reduce((max, t) => (t.priceCheckedOn > max ? t.priceCheckedOn : max), "");
}

/** Newest updatedAt in a list, or undefined if the list is empty. */
function newest(list: Article[]): string | undefined {
  return list.reduce<string | undefined>((max, a) => (max === undefined || a.updatedAt > max ? a.updatedAt : max), undefined);
}

/** Landing pages built from the tool data: categories, alternatives and free tools. */
function toolLandingPages(): MetadataRoute.Sitemap {
  return [
    ...categories.map((c) => ({ url: absoluteUrl(categoryPath(c)), lastModified: newestCheck(toolsInCategory(c)) })),
    ...tools
      .filter((t) => allAlternatives(t).length > 0)
      .map((t) => ({ url: absoluteUrl(alternativesPath(t)), lastModified: newestCheck([t, ...allAlternatives(t)]) })),
    { url: absoluteUrl("/tools/free"), lastModified: newestCheck(tools.filter((t) => t.freePlan)) },
  ];
}

// Built once into a file at build time (the site is a static export).
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getArticles().filter((a) => !a.draft);
  const newestTool = tools.reduce((max, t) => (t.priceCheckedOn > max ? t.priceCheckedOn : max), "");

  // A listing page is in the sitemap only when it lists enough articles to be indexed.
  const listing = (path: string, list: Article[]) =>
    listingIndexable(list.length) ? [{ path, lastModified: newest(list) }] : [];

  const listings: { path: string; lastModified?: string }[] = [
    { path: "/", lastModified: newest(articles) },
    // The blog hub lists every article, so it changes whenever any article does.
    ...listing("/blog", articles),
    ...(["review", "list", "comparison", "tutorial"] as const).flatMap((type) =>
      listing(typeConfig[type].base, articles.filter((a) => a.type === type)),
    ),
    ...listing("/urdu", getArticlesByLanguage("roman-urdu").filter((a) => !a.draft)),
    // Blog tabs with no section page of their own (the others point their canonical at it).
    ...visibleHubTabs
      .filter((t) => t.key !== "all" && !hubTabSectionPage[t.key])
      .flatMap((t) => listing(hubPath(t.key), hubArticles(t))),
    { path: "/tools", lastModified: newestTool },
  ];

  return [
    ...listings.map(({ path, lastModified }) => ({ url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}) })),
    ...articles.map((a) => ({ url: absoluteUrl(a.url), lastModified: a.updatedAt })),
    ...getAuthors().map((a) => {
      const updated = newest(getArticlesByAuthor(a.id));
      return { url: absoluteUrl(a.url), ...(updated ? { lastModified: updated } : {}) };
    }),
    // Tool, task and prompt pages are in the sitemap only once they have an editorial intro.
    ...tools.filter(toolIndexable).map((t) => ({ url: absoluteUrl(`/tools/${t.slug}`), lastModified: t.priceCheckedOn })),
    ...(toolLandingIndexable ? toolLandingPages() : []),
    // AI Tool Finder: the main page and one page per task. A task page changes when its picks' prices do.
    { url: absoluteUrl("/tool-finder"), lastModified: newestTool },
    ...tasks.filter(taskIndexable).map((task) => ({
      url: absoluteUrl(`/tool-finder/${task.slug}`),
      lastModified: newestCheck(tools.filter((t) => task.picks.some((p) => p.tool === t.slug))),
    })),
    // Prompt Generator: the template list and one page per template.
    { url: absoluteUrl("/prompt-generator") },
    ...prompts.filter(promptIndexable).map((p) => ({ url: absoluteUrl(`/prompt-generator/${p.slug}`) })),
    ...Object.values(staticPages).map((p) => ({ url: absoluteUrl(p.path), lastModified: p.updated })),
  ];
}
