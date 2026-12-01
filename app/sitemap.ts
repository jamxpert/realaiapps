import type { MetadataRoute } from "next";
import { type Article, getArticles, getArticlesByLanguage, typeConfig } from "@/lib/content";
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

// Built once into a file at build time (the site is a static export).
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getArticles().filter((a) => !a.draft);
  const newestTool = tools.reduce((max, t) => (t.priceCheckedOn > max ? t.priceCheckedOn : max), "");

  const listings: { path: string; lastModified?: string }[] = [
    { path: "/", lastModified: newest(articles) },
    // The blog hub lists every article, so it changes whenever any article does.
    { path: "/blog", lastModified: newest(articles) },
    ...(["review", "list", "comparison", "tutorial"] as const).map((type) => ({
      path: typeConfig[type].base,
      lastModified: newest(articles.filter((a) => a.type === type)),
    })),
    { path: "/urdu", lastModified: newest(getArticlesByLanguage("roman-urdu").filter((a) => !a.draft)) },
    { path: "/tools", lastModified: newestTool },
  ];

  return [
    ...listings.map(({ path, lastModified }) => ({ url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}) })),
    ...articles.map((a) => ({ url: absoluteUrl(a.url), lastModified: a.updatedAt })),
    ...tools.map((t) => ({ url: absoluteUrl(`/tools/${t.slug}`), lastModified: t.priceCheckedOn })),
    // Landing pages built from the tool data: categories, alternatives and free tools.
    ...categories.map((c) => ({ url: absoluteUrl(categoryPath(c)), lastModified: newestCheck(toolsInCategory(c)) })),
    ...tools
      .filter((t) => allAlternatives(t).length > 0)
      .map((t) => ({ url: absoluteUrl(alternativesPath(t)), lastModified: newestCheck([t, ...allAlternatives(t)]) })),
    { url: absoluteUrl("/tools/free"), lastModified: newestCheck(tools.filter((t) => t.freePlan)) },
    ...Object.values(staticPages).map((p) => ({ url: absoluteUrl(p.path), lastModified: p.updated })),
  ];
}
