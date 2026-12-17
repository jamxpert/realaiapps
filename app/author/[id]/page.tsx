import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArticleGrid } from "@/components/ArticleCard";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { personSchema } from "@/lib/article-schema";
import { EMPTY_ROUTE_PARAM, getArticlesByAuthor, getAuthor, getAuthors, toSummary } from "@/lib/content";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";

interface Props {
  params: Promise<{ id: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  const params = getAuthors().map((a) => ({ id: a.id }));
  return params.length > 0 ? params : [{ id: EMPTY_ROUTE_PARAM }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const author = getAuthor((await params).id);
  if (!author) return {};
  return pageMetadata({
    title: `${author.name}${author.role ? `, ${author.role}` : ""}`,
    description: author.bio ?? `Articles and guides by ${author.name} on RealAIApps.`,
    path: author.url,
  });
}

const linkLabels = { linkedin: "LinkedIn", youtube: "YouTube", x: "X", facebook: "Facebook" } as const;

export default async function AuthorPage({ params }: Props) {
  const author = getAuthor((await params).id);
  if (!author) notFound();
  const articles = getArticlesByAuthor(author.id).map(toSummary);
  const links = (Object.keys(linkLabels) as (keyof typeof linkLabels)[]).flatMap((key) => {
    const href = author.links[key];
    return href ? [{ href, label: linkLabels[key] }] : [];
  });
  const crumbs = [{ label: "Home", href: "/" }, { label: author.name }];

  return (
    <Container className="py-10">
      <JsonLd
        data={[
          { "@type": "ProfilePage", url: absoluteUrl(author.url), mainEntity: personSchema(author) },
          breadcrumbSchema(crumbs, author.url),
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
        {author.photo && (
          <Image
            src={author.photo.src}
            alt={`Photo of ${author.name}`}
            width={128}
            height={128}
            priority
            className="size-32 shrink-0 rounded-full object-cover"
          />
        )}
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{author.name}</h1>
          {author.role && <p className="mt-1 text-lg text-muted">{author.role}, RealAIApps</p>}
          {author.location && <p className="mt-1 text-muted">{author.location}</p>}
        </div>
      </div>

      {author.bio && <p className="mt-6 max-w-3xl text-lg">{author.bio}</p>}

      {author.expertise.length > 0 && (
        <section aria-labelledby="expertise" className="mt-8">
          <h2 id="expertise" className="text-xl font-bold">
            Writes about
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {author.expertise.map((topic) => (
              <li key={topic} className="rounded-full border border-line px-3 py-1 text-sm">
                {topic}
              </li>
            ))}
          </ul>
        </section>
      )}

      {links.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-4">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} rel="me noopener" target="_blank" className="font-semibold text-accent hover:underline">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="articles" className="mt-12 border-t border-line pt-10">
        <h2 id="articles" className="text-2xl font-bold tracking-tight">
          Articles by {author.name}
        </h2>
        <div className="mt-6">
          <ArticleGrid articles={articles} headingLevel="h3" />
        </div>
      </section>
    </Container>
  );
}
