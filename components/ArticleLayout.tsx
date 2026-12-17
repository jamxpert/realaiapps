import Image from "next/image";
import Link from "next/link";
import type { ReactElement } from "react";
import { type ArticleSummary, blogCategoryLabels } from "@/lib/article-summary";
import { type Article, getAuthor, typeConfig } from "@/lib/content";
import { formatDate } from "@/lib/format";
import type { Heading } from "@/lib/mdx";
import { ArticleGrid } from "./ArticleCard";
import { features } from "@/lib/site-config";
import { Badge } from "./Badge";
import { Comments } from "./Comments";
import { NewsletterForm } from "./NewsletterForm";
import { Breadcrumbs } from "./Breadcrumbs";
import { Container } from "./Container";
import { TableOfContents } from "./TableOfContents";
import { AffiliateDisclosure } from "./mdx/AffiliateDisclosure";
import { AuthorCard } from "./AuthorCard";
import { YouTube } from "./mdx/YouTube";

interface Props {
  article: Article;
  content: ReactElement;
  headings: Heading[];
  translation?: Article;
  related: ArticleSummary[];
}

export function ArticleLayout({ article, content, headings, translation, related }: Props) {
  const config = typeConfig[article.type];
  const isUrdu = article.language === "roman-urdu";
  const author = getAuthor(article.author);
  const showDisclosure = article.hasAffiliateLinks && !article.body.includes("<AffiliateDisclosure");

  return (
    <Container className="py-8 sm:py-10">
      {/* Only reachable in development: the live build leaves out articles that fail the publish gate. */}
      {article.publishIssues.length > 0 && (
        <div role="alert" className="mb-8 rounded-2xl border-4 border-red-600 bg-red-50 p-5 text-red-900 dark:bg-red-950 dark:text-red-100">
          <p className="text-lg font-extrabold">Not publishable: this article will not go live</p>
          <p className="mt-1 text-sm">Fix these, or change the rules in data/site.ts (contentRules):</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm font-semibold">
            {article.publishIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      {/* One table of contents: below the cover on mobile, in the right-hand column on desktop. */}
      <article className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-x-12">
        <div className="min-w-0 lg:col-start-1">
          <header className="max-w-3xl">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: config.plural, href: config.base },
                { label: article.title },
              ]}
            />
            {article.type === "blog" && !article.evergreen && (
              <p role="note" className="mt-5 rounded-xl border border-accent bg-surface px-4 py-3 text-sm font-medium">
                This post is about news from{" "}
                <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>. Things may have
                changed.
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Badge>{config.label}</Badge>
              {article.type === "blog" && <Badge>{blogCategoryLabels[article.category]}</Badge>}
              {isUrdu && <Badge tone="accent">Roman Urdu</Badge>}
              {article.type === "tutorial" && (
                <>
                  <Badge>{article.difficulty === "beginner" ? "Beginner" : "Intermediate"}</Badge>
                  <Badge>{article.timeNeeded}</Badge>
                </>
              )}
            </div>
            <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">{article.title}</h1>
            <p className="mt-4 text-lg text-muted sm:text-xl">{article.description}</p>
            <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
              <AuthorByline id={article.author} />
              <span aria-hidden="true">·</span>
              <span>
                Published <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
              </span>
              {article.updatedAt !== article.publishedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{article.readingMinutes} min read</span>
            </p>
            {translation && (
              <p className="mt-4 rounded-xl border border-line px-4 py-3 text-sm">
                {translation.language === "en" ? "Yeh guide English mein bhi hai: " : "This guide is also in Roman Urdu: "}
                <Link href={translation.url} className="font-semibold text-accent underline">
                  {translation.title}
                </Link>
              </p>
            )}
          </header>

          <div className="mt-8 max-w-3xl">
            {article.type === "tutorial" && article.videoId ? (
              <YouTube id={article.videoId} title={article.title} />
            ) : (
              <Image
                src={article.cover.webp ?? article.cover.src}
                alt={article.coverAlt}
                width={article.cover.width}
                height={article.cover.height}
                sizes="(min-width: 1024px) 768px, 100vw"
                loading="eager"
                fetchPriority="high"
                className="h-auto w-full rounded-2xl border border-line"
              />
            )}
          </div>
        </div>

        {headings.length >= 2 && (
          <div className="mt-8 max-w-3xl lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
            <TableOfContents headings={headings} />
          </div>
        )}

        <div className="prose mt-8 max-w-3xl min-w-0 sm:prose-lg lg:col-start-1">
          {content}
          {showDisclosure && <AffiliateDisclosure />}
          {author && <AuthorCard author={author} heading={isUrdu ? "Likhne wale" : "About the author"} />}
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-16 border-t border-line pt-10">
          <h2 id="related-heading" className="text-2xl font-bold tracking-tight">
            {isUrdu ? "Yeh bhi parhein" : "Related articles"}
          </h2>
          <div className="mt-6">
            <ArticleGrid articles={related} />
          </div>
        </section>
      )}

      {features.newsletter && (
        <div className="mt-16">
          <NewsletterForm language={article.language} />
        </div>
      )}

      {features.giscus && <Comments {...features.giscus} />}
    </Container>
  );
}

/** "By <name>" with the author's photo, linking to the author page. Falls back to the raw id. */
function AuthorByline({ id }: { id: string }) {
  const author = getAuthor(id);
  if (!author) return <span>By {id}</span>;
  return (
    <span className="inline-flex items-center gap-2">
      {author.photo && (
        <Image
          src={author.photo.src}
          alt=""
          width={24}
          height={24}
          className="size-6 rounded-full object-cover"
        />
      )}
      <span>
        By{" "}
        <Link href={author.url} className="font-medium underline-offset-2 hover:underline">
          {author.name}
        </Link>
      </span>
    </span>
  );
}
