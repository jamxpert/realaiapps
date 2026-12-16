import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { ToolLinkButton } from "@/components/ToolLinkButton";
import { ComparisonTable } from "@/components/mdx/ComparisonTable";
import { FAQ } from "@/components/mdx/FAQ";
import { toolLandingIndexable } from "@/lib/indexing";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { allAlternatives, alternativesPath, checkedYear, faqSchema, itemListSchema, metaDescription } from "@/lib/tool-seo";
import { categoryInfo, categoryPath } from "@/lib/tool-utils";
import { getTool, tools } from "@/lib/tools";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return tools.filter((t) => allAlternatives(t).length > 0).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = getTool((await params).slug);
  if (!tool) return {};
  const alts = allAlternatives(tool);
  const free = alts.filter((t) => t.freePlan);
  return pageMetadata({
    title: `Best ${tool.name} Alternatives (${checkedYear([tool, ...alts])}): ${alts.length} Free & Paid Options`,
    description: metaDescription(
      `Looking for a ${tool.name} alternative? Compare ${alts.map((t) => t.name).join(", ")}${free.length > 0 ? `. ${free.length} have a free plan` : ""}. Features, prices and who each is best for.`,
    ),
    path: alternativesPath(tool),
    noindex: !toolLandingIndexable,
  });
}

export default async function AlternativesPage({ params }: Props) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const alts = allAlternatives(tool);
  const free = alts.filter((t) => t.freePlan);
  const info = categoryInfo[tool.category];
  const path = alternativesPath(tool);
  const year = checkedYear([tool, ...alts]);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Tools", href: "/tools" },
    { label: tool.name, href: `/tools/${tool.slug}` },
    { label: "Alternatives" },
  ];
  const best = alts[0];
  if (!best) notFound();
  const firstFree = free[0];
  const faq = [
    {
      question: `What is the best alternative to ${tool.name}?`,
      answer: `${best.name} is our top alternative: best for ${best.bestFor.charAt(0).toLowerCase()}${best.bestFor.slice(1)}. ${alts
        .slice(1, 4)
        .map((t) => t.name)
        .join(", ")}${alts.length > 1 ? " are also worth a look." : ""}`,
    },
    {
      question: `Is there a free alternative to ${tool.name}?`,
      answer:
        firstFree
          ? `Yes. ${free.map((t) => t.name).join(", ")} ${free.length === 1 ? "has" : "have"} a free plan. ${firstFree.name}'s free plan: ${firstFree.freePlanDetails}`
          : `Not among the tools we cover. All of them need a paid plan, though some have free trials.`,
    },
    {
      question: `Why look for a ${tool.name} alternative?`,
      answer: `Common reasons are price, limits on the free plan, or needing a different strength. ${tool.name}'s main limits: ${tool.limitations
        .slice(0, 2)
        .join(" ")}`,
    },
  ];

  return (
    <Container className="py-10">
      <JsonLd
        data={[
          breadcrumbSchema(crumbs, path),
          itemListSchema(`Best ${tool.name} alternatives`, alts),
          faqSchema(faq, absoluteUrl(path)),
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Best {tool.name} Alternatives ({year})
      </h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">
        {alts.length} tools that can {info.job.toLowerCase()} instead of {tool.name}
        {free.length > 0 ? `, including ${free.length} with a free plan` : ""}. Each one below says what it&apos;s best
        for, so you can pick the right one quickly.
      </p>

      <section aria-labelledby="why" className="mt-8 max-w-3xl rounded-2xl border border-line bg-surface p-5 card-hover">
        <h2 id="why" className="text-lg font-bold">
          About {tool.name}
        </h2>
        <p className="mt-2">{tool.shortDescription}</p>
        <p className="mt-2 text-sm text-muted">
          Free plan: {tool.freePlan ? "yes" : "no"} · Paid from: {tool.cheapestPaidPlan} ·{" "}
          <Link href={`/tools/${tool.slug}`} className="font-semibold text-accent hover:underline">
            Full {tool.name} guide
          </Link>
        </p>
      </section>

      <section aria-labelledby="list" className="mt-10 max-w-3xl">
        <h2 id="list" className="text-2xl font-bold">
          {tool.name} alternatives
        </h2>
        <ol className="mt-4 space-y-5">
          {alts.map((alt, i) => (
            <li key={alt.slug} className="rounded-2xl border border-line p-5 card-hover">
              <h3 className="text-xl font-bold">
                {i + 1}.{" "}
                <Link href={`/tools/${alt.slug}`} className="hover:text-accent hover:underline">
                  {alt.name}
                </Link>
                {i === 0 && <span className="ml-2 align-middle text-sm font-semibold text-accent">Top alternative</span>}
              </h3>
              <p className="mt-2">{alt.shortDescription}</p>
              <p className="mt-2">
                <span className="font-semibold">Choose it if you want: </span>
                {alt.bestFor.charAt(0).toLowerCase()}
                {alt.bestFor.slice(1)}.
              </p>
              <p className="mt-2 text-sm text-muted">
                Free plan: {alt.freePlan ? `yes. ${alt.freePlanDetails}` : "no."} Paid from: {alt.cheapestPaidPlan}.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <ToolLinkButton tool={alt} />
                <Link href={`/tools/${alt.slug}`} className="text-sm font-semibold text-accent hover:underline">
                  Full guide<span className="sr-only"> to {alt.name}</span>
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="compare" className="mt-12">
        <h2 id="compare" className="text-2xl font-bold">
          {tool.name} vs alternatives
        </h2>
        <ComparisonTable tools={[tool, ...alts]} />
      </section>

      <section aria-labelledby="faq" className="mt-12 max-w-3xl">
        <h2 id="faq" className="text-2xl font-bold">
          {tool.name} alternatives FAQ
        </h2>
        <FAQ items={faq} />
      </section>

      <p className="mt-8 text-sm">
        <Link href={categoryPath(tool.category)} className="font-semibold text-accent hover:underline">
          All {info.plural.toLowerCase().replace(/^ai/, "AI")}
        </Link>
        {" · "}
        <Link href="/tools/free" className="font-semibold text-accent hover:underline">
          Free AI tools
        </Link>
      </p>
    </Container>
  );
}
