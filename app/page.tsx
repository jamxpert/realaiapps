import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArticleGrid } from "@/components/ArticleCard";
import { HomeFinderBox } from "@/components/HomeFinderBox";
import { Container } from "@/components/Container";
import { NewsletterForm } from "@/components/NewsletterForm";
import { ToolCard } from "@/components/ToolCard";
import { site } from "@/data/site";
import { getArticles, getArticlesByLanguage, toSummary } from "@/lib/content";
import { prompts } from "@/lib/finder-data";
import { features } from "@/lib/site-config";
import { listingIndexable } from "@/lib/indexing";
import { JsonLd, organization, pageMetadata, websiteSchema } from "@/lib/seo";
import { sortTools } from "@/lib/tool-utils";
import { tools } from "@/lib/tools";

export const metadata: Metadata = pageMetadata({
  // 50 to 60 characters, so Google shows it in full. The "Real AI Apps" spelling stays in the
  // WebSite schema (site.alternateNames), so brand searches still match.
  title: `${site.name}: Best AI Tools, Real Prices & Free Guides`,
  // Under 155 characters. Name only free tools that exist on the site.
  description:
    "Step-by-step AI tutorials, Roman Urdu guides and free tools like Tool Finder and Prompt Generator, with dated prices and honest free-plan limits.",
  path: "/",
  absoluteTitle: true,
});

const testingPoints = [
  { title: "Prices have dates", text: "Every price shows the day we checked it, so you know how fresh it is." },
  { title: "Screenshots have dates", text: "Each screenshot says when it was taken, so you know how current a guide is." },
  { title: "Real limits, always", text: "Our guides say what a free plan blocks, not only what it offers." },
  { title: "Sponsors don't buy a place", text: "Sponsored tools are labelled, and payment never changes what we write." },
];

function Section({
  id,
  title,
  link,
  children,
}: {
  id: string;
  title: string;
  link?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="py-10 sm:py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {link && (
          <Link href={link.href} className="font-semibold text-accent hover:underline">
            {link.label} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Up to 3 cards, or none: a section with fewer than 3 live articles is hidden, not shown half empty. */
function fullRow<T>(items: T[]): T[] {
  const row = items.slice(0, 3);
  return listingIndexable(row.length) ? row : [];
}

export default function HomePage() {
  // Empty while the reviews section is off in data/site.ts.
  const reviews = fullRow(getArticles("review")).map(toSummary);
  const tutorials = fullRow(getArticles("tutorial")).map(toSummary);
  const blogPosts = fullRow(getArticles("blog")).map(toSummary);
  // Skip Urdu guides already shown above, so no card appears twice.
  const shown = new Set([...reviews, ...tutorials, ...blogPosts].map((a) => a.url));
  const urdu = fullRow(getArticlesByLanguage("roman-urdu").filter((a) => !shown.has(a.url))).map(toSummary);
  const guides = fullRow(
    [...getArticles("list"), ...getArticles("comparison")].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
  ).map(toSummary);
  const popularTools = sortTools(tools, "rating").slice(0, 6);

  return (
    <>
      <JsonLd data={[websiteSchema(), organization]} />
      <div className="hero-glow border-b border-line">
        <span aria-hidden="true" className="hero-glow-tr" />
        <span aria-hidden="true" className="hero-glow-bl" />
        <Container className="py-16 sm:py-24">
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">{site.tagline}</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted sm:text-xl">
            Real AI Apps helps you learn AI apps for real work: step-by-step tutorials and guides in English
            and Roman Urdu, with dated prices so you know what is worth your time and money.
          </p>
          <form action="/search" role="search" className="mt-8 flex max-w-xl gap-2">
            <label htmlFor="home-search" className="sr-only">
              Search articles and tools
            </label>
            <input
              id="home-search"
              name="q"
              type="search"
              placeholder="Search tools and guides"
              className="h-12 min-w-0 flex-1 rounded-lg border border-line bg-surface px-4 placeholder:text-muted focus:border-accent"
            />
            <button
              type="submit"
              className="h-12 shrink-0 rounded-lg bg-button px-5 font-semibold text-white hover:bg-button-hover"
            >
              Search
            </button>
          </form>
          <p className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/tutorials"
              className="inline-flex min-h-11 items-center rounded-lg bg-button px-5 font-semibold text-white hover:bg-button-hover"
            >
              Start learning
            </Link>
            <Link
              href="/urdu"
              className="inline-flex min-h-11 items-center rounded-lg border border-line bg-surface px-5 font-semibold hover:border-accent"
            >
              Urdu guides
            </Link>
            <Link
              href="/tool-finder"
              className="inline-flex min-h-11 items-center rounded-lg border border-line bg-surface px-5 font-semibold hover:border-accent"
            >
              Free AI tools
            </Link>
          </p>
        </Container>
      </div>

      <Container>
        <Section id="free-ai-tools" title="Free AI tools by RealAIApps">
          <ul className="grid gap-4 md:grid-cols-2">
            <li className="flex flex-col rounded-2xl border border-line bg-surface p-5 card-hover">
              <h3 className="text-xl font-bold">
                <Link href="/tool-finder" className="hover:text-accent hover:underline">
                  AI Tool Finder
                </Link>
              </h3>
              <p className="mt-1 text-muted">
                Write your task in English or Roman Urdu and see the best AI tools for it, with free plans and prices.
              </p>
              <HomeFinderBox />
            </li>
            <li className="flex flex-col rounded-2xl border border-line bg-surface p-5 card-hover">
              <h3 className="text-xl font-bold">
                <Link href="/prompt-generator" className="hover:text-accent hover:underline">
                  Prompt Generator
                </Link>
              </h3>
              <p className="mt-1 text-muted">
                Fill in a few fields and copy a ready prompt for ChatGPT, Claude or Gemini, in English, Roman Urdu or Urdu.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {prompts.slice(0, 5).map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/prompt-generator/${p.slug}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:border-accent"
                    >
                      {p.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/prompt-generator" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-accent hover:underline">
                    All {prompts.length} templates
                  </Link>
                </li>
              </ul>
            </li>
          </ul>
        </Section>

        {reviews.length > 0 && (
          <Section id="latest-reviews" title="Latest reviews" link={{ href: "/reviews", label: "All reviews" }}>
            <ArticleGrid articles={reviews} priorityFirst />
          </Section>
        )}

        {tutorials.length > 0 && (
          <Section id="latest-tutorials" title="Latest tutorials" link={{ href: "/tutorials", label: "All tutorials" }}>
            <ArticleGrid articles={tutorials} />
          </Section>
        )}

        {blogPosts.length > 0 && (
          <Section id="latest-articles" title="Latest articles" link={{ href: "/blog/type/blog", label: "All articles" }}>
            <ArticleGrid articles={blogPosts} />
          </Section>
        )}

        {urdu.length > 0 && (
          <Section id="urdu-guides" title="Roman Urdu guides" link={{ href: "/urdu", label: "Sab Urdu guides" }}>
            <p className="-mt-2 max-w-2xl text-muted">
              AI tools ke asaan guides Roman Urdu mein: step by step tareeqay, copy karne wale prompts aur
              aap ke mulk ke liye tips.
            </p>
            <div className="mt-6">
              <ArticleGrid articles={urdu} />
            </div>
          </Section>
        )}

        {guides.length > 0 && (
          <Section
            id="best-and-compare"
            title={site.features.comparisons ? "Best tools and comparisons" : "Best tools lists"}
            link={{ href: "/best", label: "All lists" }}
          >
            <ArticleGrid articles={guides} />
          </Section>
        )}

        <Section id="popular-tools" title="Popular AI tools" link={{ href: "/tools", label: "All tools" }}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularTools.map((tool) => (
              <li key={tool.slug}>
                <ToolCard tool={tool} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="how-we-test" title="How we test">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {testingPoints.map((point) => (
              <li key={point.title} className="rounded-2xl border border-line bg-surface p-5 card-hover">
                <h3 className="font-bold">{point.title}</h3>
                <p className="mt-2 text-sm text-muted">{point.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            <Link href="/how-we-test" className="font-semibold text-accent hover:underline">
              Read how we work <span aria-hidden="true">→</span>
            </Link>
          </p>
        </Section>
        {features.newsletter && (
          <div className="pb-14">
            <NewsletterForm />
          </div>
        )}
      </Container>
    </>
  );
}
