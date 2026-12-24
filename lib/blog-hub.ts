import { type Article, getArticles, sectionEnabled } from "./content";

// The /blog hub lists every article of every type, newest first, 12 per page.
// Each tab and each page is its own static page:
//   /blog, /blog/page/2 ...                    → All
//   /blog/type/<tab>, /blog/type/<tab>/page/2  → one tab

export const PER_PAGE = 12;

export const hubTabs = [
  { key: "all", label: "All", title: "All articles", match: () => true },
  { key: "blog", label: "Blog", title: "Blog posts", match: (a: Article) => a.type === "blog" },
  { key: "reviews", label: "Reviews", title: "Reviews", match: (a: Article) => a.type === "review" },
  { key: "best", label: "Best Tools", title: "Best tools lists", match: (a: Article) => a.type === "list" },
  { key: "compare", label: "Comparisons", title: "Comparisons", match: (a: Article) => a.type === "comparison" },
  { key: "tutorials", label: "Tutorials", title: "Tutorials", match: (a: Article) => a.type === "tutorial" },
  { key: "urdu", label: "Urdu Guides", title: "Roman Urdu guides", match: (a: Article) => a.language === "roman-urdu" },
] as const;

export type HubTab = (typeof hubTabs)[number];
export type HubTabKey = HubTab["key"];

/**
 * Tabs that list the same articles as a section page. Their first page points its canonical
 * tag at that section page, so Google sees one address for the list instead of two.
 */
export const hubTabSectionPage: Partial<Record<HubTabKey, string>> = {
  reviews: "/reviews",
  best: "/best",
  compare: "/compare",
  tutorials: "/tutorials",
  urdu: "/urdu",
};

/** Tabs that are built and shown. Tabs of switched-off sections (reviews, comparisons) are left out. */
export const visibleHubTabs: readonly HubTab[] = hubTabs.filter(
  (t) => (t.key !== "reviews" || sectionEnabled("review")) && (t.key !== "compare" || sectionEnabled("comparison")),
);

export function getHubTab(key: string): HubTab | undefined {
  return visibleHubTabs.find((t) => t.key === key);
}

/** Published articles in a tab, newest first. */
export function hubArticles(tab: HubTab): Article[] {
  return getArticles().filter((a) => !a.draft && tab.match(a));
}

export function pageCount(tab: HubTab): number {
  return Math.max(1, Math.ceil(hubArticles(tab).length / PER_PAGE));
}

/** URL of a page in a tab. Page 1 has no /page/1 so each list has one address. */
export function hubPath(key: HubTabKey, page = 1): string {
  const base = key === "all" ? "/blog" : `/blog/type/${key}`;
  return page > 1 ? `${base}/page/${page}` : base;
}

/** Page numbers 2..N, for generateStaticParams. Page 1 is the tab's own page. */
export function extraPages(tab: HubTab): number[] {
  return Array.from({ length: pageCount(tab) - 1 }, (_, i) => i + 2);
}
