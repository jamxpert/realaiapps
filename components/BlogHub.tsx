import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PER_PAGE, type HubTab, hubArticles, hubPath, hubTabSectionPage, pageCount, visibleHubTabs } from "@/lib/blog-hub";
import { toSummary } from "@/lib/content";
import { listingIndexable } from "@/lib/indexing";
import { JsonLd, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { ArticleGrid } from "./ArticleCard";
import { type Crumb, Breadcrumbs } from "./Breadcrumbs";
import { Container } from "./Container";

const DESCRIPTION =
  "Every RealAIApps article in one place, newest first: blog posts, reviews, best tools lists, comparisons, tutorials and Roman Urdu guides.";

export function hubMetadata(tab: HubTab, page: number): Metadata {
  const name = tab.key === "all" ? "Blog: All Articles About AI Tools" : `Blog: ${tab.title}`;
  return pageMetadata({
    title: page > 1 ? `${name} (Page ${page})` : name,
    description: DESCRIPTION,
    // A tab that repeats a section page (for example /blog/type/best and /best) names that page as canonical.
    path: page === 1 ? (hubTabSectionPage[tab.key] ?? hubPath(tab.key)) : hubPath(tab.key, page),
    // Page 2 and later only repeat page 1's job; a tab with few articles is too thin to index.
    noindex: page > 1 || !listingIndexable(hubArticles(tab).length),
  });
}

/** Turns the [page] route param into a page number that exists, or shows the 404 page. */
export function parsePage(tab: HubTab, raw: string): number {
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 2 || page > pageCount(tab)) notFound();
  return page;
}

const tabClass =
  "block whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-surface hover:text-fg";

export function BlogHub({ tab, page }: { tab: HubTab; page: number }) {
  const all = hubArticles(tab);
  const pages = pageCount(tab);
  const shown = all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(toSummary);
  const path = hubPath(tab.key, page);
  const crumbs: Crumb[] =
    tab.key === "all"
      ? [{ label: "Home", href: "/" }, { label: "Blog" }]
      : [{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: tab.title }];

  return (
    <Container className="py-10">
      <JsonLd data={breadcrumbSchema(crumbs, path)} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
        {tab.key === "all" ? "Blog" : tab.title}
        {page > 1 && <span className="text-muted"> · Page {page}</span>}
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        {tab.key === "all"
          ? "Everything we publish, newest first: news and opinions, reviews, best tools lists, comparisons, tutorials and Roman Urdu guides."
          : `All our ${tab.title.toLowerCase()}, newest first.`}
      </p>

      <nav aria-label="Filter articles" className="mt-8 -mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          {visibleHubTabs.map((t) => {
            const active = t.key === tab.key;
            return (
              <li key={t.key}>
                <Link
                  href={hubPath(t.key)}
                  aria-current={active ? "page" : undefined}
                  className={`${tabClass} ${active ? "border-accent bg-surface text-accent" : "border-line text-muted"}`}
                >
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="mt-6 mb-3 text-sm text-muted">
        {all.length} {all.length === 1 ? "article" : "articles"}
        {pages > 1 && ` · page ${page} of ${pages}`}
      </p>

      {shown.length > 0 ? (
        <ArticleGrid articles={shown} headingLevel="h2" priorityFirst />
      ) : (
        <p className="rounded-2xl border border-line p-6 text-muted">Nothing here yet. Check back soon.</p>
      )}

      {pages > 1 && <Pagination tab={tab} page={page} pages={pages} />}
    </Container>
  );
}

function Pagination({ tab, page, pages }: { tab: HubTab; page: number; pages: number }) {
  const link = "grid min-w-11 place-items-center rounded-lg border border-line px-3 py-2 text-sm font-medium transition-colors hover:bg-surface";
  return (
    <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={hubPath(tab.key, page - 1)} rel="prev" className={link}>
          ← Newer
        </Link>
      )}
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Link
          key={n}
          href={hubPath(tab.key, n)}
          aria-current={n === page ? "page" : undefined}
          aria-label={`Page ${n}`}
          className={`${link} ${n === page ? "border-accent text-accent" : ""}`}
        >
          {n}
        </Link>
      ))}
      {page < pages && (
        <Link href={hubPath(tab.key, page + 1)} rel="next" className={link}>
          Older →
        </Link>
      )}
    </nav>
  );
}
