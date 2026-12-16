import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { ToolCard } from "@/components/ToolCard";
import { ComparisonTable } from "@/components/mdx/ComparisonTable";
import { FAQ } from "@/components/mdx/FAQ";
import { getArticles } from "@/lib/content";
import { toolLandingIndexable } from "@/lib/indexing";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { alternativesPath, checkedYear, faqSchema, itemListSchema, metaDescription, toolsInCategory } from "@/lib/tool-seo";
import { type Category, categories, categoryInfo, categoryPath } from "@/lib/tool-utils";

interface Props {
  params: Promise<{ category: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return categories.map((category) => ({ category }));
}

function isCategory(value: string): value is Category {
  return (categories as readonly string[]).includes(value);
}

function pageData(raw: string) {
  if (!isCategory(raw)) return undefined;
  const info = categoryInfo[raw];
  const list = toolsInCategory(raw);
  const pick = list[0];
  if (!pick) return undefined;
  const free = list.filter((t) => t.freePlan);
  return { category: raw, info, list, pick, free, year: checkedYear(list) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = pageData((await params).category);
  if (!data) return {};
  const { info, list, pick, free, year, category } = data;
  return pageMetadata({
    title: `Best ${info.plural} (${year}): ${list.length} Tools Compared`,
    description: metaDescription(
      `The best ${info.plural.toLowerCase().replace(/^ai/, "AI")} to ${info.job.toLowerCase()}: ${list.map((t) => t.name).join(", ")}. Our pick is ${pick.name}. ${free.length} have a free plan. Prices, pros and guides.`,
    ),
    path: categoryPath(category),
    noindex: !toolLandingIndexable,
  });
}

export default async function CategoryPage({ params }: Props) {
  const data = pageData((await params).category);
  if (!data) notFound();
  const { category, info, list, pick, free, year } = data;
  const path = categoryPath(category);
  const lower = info.plural.toLowerCase().replace(/^ai/, "AI");
  const crumbs = [{ label: "Home", href: "/" }, { label: "Tools", href: "/tools" }, { label: info.plural }];
  const slugs = new Set(list.map((t) => t.slug));
  const guides = getArticles().filter((a) => !a.draft && a.toolSlugs.filter((s) => slugs.has(s)).length >= 2).slice(0, 6);

  const faq = [
    {
      question: `What is the best ${lower.replace(/s$/, "")}?`,
      answer: `Our pick is ${pick.name}: best for ${pick.bestFor.charAt(0).toLowerCase()}${pick.bestFor.slice(1)}. ${list
        .slice(1, 4)
        .map((t) => t.name)
        .join(", ")} are strong alternatives, depending on what you need.`,
    },
    {
      question: `Which ${lower} are free?`,
      answer:
        free.length > 0
          ? `${free.map((t) => t.name).join(", ")} ${free.length === 1 ? "has" : "have"} a free plan. Free plans have limits, which are listed on each tool's page.`
          : `None of the ${lower} we cover has a free plan, but some offer free trials.`,
    },
    {
      question: `How do I choose between ${lower}?`,
      answer: `Start with what you need most. ${list
        .slice(0, 4)
        .map((t) => `${t.name} is best for ${t.bestFor.charAt(0).toLowerCase()}${t.bestFor.slice(1)}`)
        .join(". ")}. Then compare free plans and prices in the table above.`,
    },
  ];

  return (
    <Container className="py-10">
      <JsonLd
        data={[
          breadcrumbSchema(crumbs, path),
          itemListSchema(`Best ${info.plural}`, list),
          faqSchema(faq, absoluteUrl(path)),
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Best {info.plural} ({year})
      </h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">
        {list.length} {lower} to {info.job.toLowerCase()}, compared on what they do best, free plans and prices.{" "}
        {free.length > 0 && `${free.length} of them have a free plan. `}Prices were checked in {year}.
      </p>

      <div className="mt-6 max-w-3xl rounded-2xl border border-line bg-surface p-5 card-hover">
        <p className="text-sm font-semibold text-muted">Our pick</p>
        <p className="mt-1 text-xl font-bold">
          <Link href={`/tools/${pick.slug}`} className="hover:text-accent hover:underline">
            {pick.name}
          </Link>
        </p>
        <p className="mt-1">{pick.shortDescription}</p>
        <p className="mt-2 text-sm text-muted">
          Best for: {pick.bestFor} · Free plan: {pick.freePlan ? "yes" : "no"} · Paid from: {pick.cheapestPaidPlan}
        </p>
      </div>

      <section aria-labelledby="list" className="mt-10">
        <h2 id="list" className="text-2xl font-bold">
          All {list.length} {lower}
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((tool) => (
            <li key={tool.slug}>
              <ToolCard tool={tool} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="compare" className="mt-12">
        <h2 id="compare" className="text-2xl font-bold">
          {info.plural} compared
        </h2>
        <ComparisonTable tools={list} />
      </section>

      <section aria-labelledby="alternatives" className="mt-12">
        <h2 id="alternatives" className="text-2xl font-bold">
          Looking for an alternative?
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {list.map((tool) => (
            <li key={tool.slug}>
              <Link
                href={alternativesPath(tool)}
                className="block rounded-full border border-line px-3.5 py-1.5 text-sm hover:bg-surface hover:text-accent"
              >
                {tool.name} alternatives
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {guides.length > 0 && (
        <section aria-labelledby="guides" className="mt-12">
          <h2 id="guides" className="text-2xl font-bold">
            Guides and comparisons
          </h2>
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {guides.map((a) => (
              <li key={a.url} className="px-4 py-3">
                <Link href={a.url} className="font-semibold hover:text-accent hover:underline">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="faq" className="mt-12 max-w-3xl">
        <h2 id="faq" className="text-2xl font-bold">
          {info.plural} FAQ
        </h2>
        <FAQ items={faq} />
      </section>

      <p className="mt-8 text-sm">
        <Link href="/tools" className="font-semibold text-accent hover:underline">
          ← All AI tools
        </Link>
        {" · "}
        <Link href="/tools/free" className="font-semibold text-accent hover:underline">
          Free AI tools
        </Link>
      </p>
    </Container>
  );
}
