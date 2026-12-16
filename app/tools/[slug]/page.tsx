import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ToolBadges } from "@/components/Badge";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { PricingTable } from "@/components/PricingTable";
import { ToolCard } from "@/components/ToolCard";
import { Editorial } from "@/components/Editorial";
import { FAQ } from "@/components/mdx/FAQ";
import { ToolLinkButton } from "@/components/ToolLinkButton";
import { getArticlesForTool, liveReviewUrl, reviewsEnabled, typeConfig } from "@/lib/content";
import { getTasksForTool } from "@/lib/finder-data";
import { formatDate } from "@/lib/format";
import { toolIndexable } from "@/lib/indexing";
import {
  allAlternatives,
  alternativesPath,
  checkedYear,
  faqSchema,
  metaDescription,
  toolFaq,
} from "@/lib/tool-seo";
import {
  type Category,
  categoryInfo,
  categoryLabels,
  categoryPath,
  internationalCardLabel,
  modelKindLabels,
  toolLink,
  urduSupportLabels,
} from "@/lib/tool-utils";
import { getAlternatives, getTool, tools } from "@/lib/tools";
import { type JsonLdObject, JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return tools.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = getTool((await params).slug);
  if (!tool) return {};
  const extras = [tool.models.length > 0 && "AI models", tool.agents.length > 0 && "agents"].filter(Boolean).join(", ");
  return pageMetadata({
    hasOwnImage: true,
    title: `${tool.name} (${checkedYear([tool])}): Pricing, Features & How to Use It`,
    description: metaDescription(
      `${tool.shortDescription} ${tool.freePlan ? "Free plan available" : "No free plan"}; paid from ${tool.cheapestPaidPlan}. Guide, ${extras ? `${extras}, ` : ""}tips and alternatives.`,
    ),
    path: `/tools/${tool.slug}`,
    noindex: !toolIndexable(tool),
  });
}

// Google's recognised software categories for SoftwareApplication data.
const schemaAppCategory: Record<Category, string> = {
  chatbot: "BusinessApplication",
  agents: "BusinessApplication",
  writing: "BusinessApplication",
  coding: "DeveloperApplication",
  prompting: "DeveloperApplication",
  image: "DesignApplication",
  design: "DesignApplication",
  video: "MultimediaApplication",
  "video-generation": "MultimediaApplication",
  voice: "MultimediaApplication",
  music: "MultimediaApplication",
  transcription: "BusinessApplication",
  presentation: "BusinessApplication",
  research: "EducationalApplication",
  automation: "BusinessApplication",
  productivity: "BusinessApplication",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="scroll-mt-24 text-2xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function ToolPage({ params }: Props) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const articles = getArticlesForTool(tool.slug);
  const alternatives = getAlternatives(tool);
  const bestForTasks = getTasksForTool(tool.slug).map((task) => ({
    task,
    rank: task.picks.find((p) => p.tool === tool.slug)?.rank ?? 0,
  }));
  const isTopPick = categoryInfo[tool.category].topPick === tool.slug;
  const path = `/tools/${tool.slug}`;
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Tools", href: "/tools" },
    { label: categoryInfo[tool.category].plural, href: categoryPath(tool.category) },
    { label: tool.name },
  ];
  const faq = toolFaq(tool);
  // Facts from data/tools only. No rating until we have reviewed the tool.
  const app: JsonLdObject = {
    "@type": "SoftwareApplication",
    name: tool.name,
    description: tool.shortDescription,
    url: absoluteUrl(path),
    sameAs: tool.website,
    applicationCategory: schemaAppCategory[tool.category],
    applicationSubCategory: categoryInfo[tool.category].plural,
    operatingSystem: tool.platforms ? tool.platforms.slice(0, 5).join(", ") : "Web",
    ...(tool.freePlan ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } } : {}),
  };
  const schemas: JsonLdObject[] = [breadcrumbSchema(crumbs, path), app];
  if (faq.length > 0) schemas.push(faqSchema(faq, absoluteUrl(path)));

  const facts: [string, string][] = [
    ["Category", categoryLabels[tool.category]],
    ["Works in Urdu", urduSupportLabels[tool.urduSupport]],
    ["Needs an international card", internationalCardLabel(tool.needsInternationalCard)],
    ...(reviewsEnabled
      ? [["Our rating", tool.rating !== undefined ? `${tool.rating}/10` : "Not reviewed yet"] as [string, string]]
      : []),
  ];
  const reviewUrl = liveReviewUrl(tool.reviewSlug);

  const contents: [string, string, boolean][] = [
    ["about", `What is ${tool.name}?`, true],
    ["how-it-works", "How it works", tool.howItWorks !== undefined],
    ["models", "AI models", tool.models.length > 0],
    ["uses", "What you can use it for", true],
    ["agents", "AI agents", tool.agents.length > 0],
    ["how-to", "How to use it", true],
    ["tips", "Tips", true],
    ["limits", "Limits", true],
    ["pricing", "Pricing", true],
    ["platforms", "Where it works", tool.platforms !== undefined || tool.integrations !== undefined],
    ["privacy", "Privacy", tool.privacy !== undefined],
    ["faq", "FAQ", faq.length > 0],
    ["alternatives", "Alternatives", alternatives.length > 0],
  ];

  return (
    <Container className="max-w-3xl py-10">
      <JsonLd data={schemas} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{tool.name}</h1>
      <p className="mt-3 text-lg text-muted">{tool.shortDescription}</p>
      <div className="mt-4">
        <ToolBadges tool={tool} />
      </div>
      {tool.sponsoredActive && (
        <p className="mt-3 text-sm text-muted">
          This is a sponsored listing. Sponsorship never changes our rating or review.
        </p>
      )}

      <div className="mt-6 rounded-2xl border border-line bg-surface p-4 card-hover">
        <p>
          <span className="font-semibold">Best for: </span>
          {tool.bestFor}
        </p>
        {isTopPick && (
          <p className="mt-1 text-sm text-muted">
            Our first pick to: {categoryInfo[tool.category].job.toLowerCase()}.
          </p>
        )}
        <p className="mt-1 text-sm text-muted">
          Free plan: {tool.freePlan ? "yes" : "no"} · Paid from: {tool.cheapestPaidPlan}
        </p>
      </div>

      <Editorial editorial={tool.editorial} />

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <ToolLinkButton tool={tool} />
        {reviewUrl && (
          <Link href={reviewUrl} className="font-semibold text-accent hover:underline">
            Read our {tool.name} review
          </Link>
        )}
      </div>
      {toolLink(tool).isAffiliate && (
        <p className="mt-2 text-xs text-muted">
          Affiliate link: we may earn a commission at no extra cost to you.
        </p>
      )}

      <nav aria-label="On this page" className="mt-8 border-y border-line py-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {contents.filter(([, , shown]) => shown).map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="text-muted hover:text-accent hover:underline">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="about" title={`What is ${tool.name}?`}>
        {tool.about.map((paragraph) => (
          <p key={paragraph} className="mt-4">
            {paragraph}
          </p>
        ))}
      </Section>

      {tool.howItWorks && (
        <Section id="how-it-works" title={`How ${tool.name} works`}>
          {tool.howItWorks.map((paragraph) => (
            <p key={paragraph} className="mt-4">
              {paragraph}
            </p>
          ))}
        </Section>
      )}

      {tool.models.length > 0 && (
        <Section id="models" title={`AI models in ${tool.name}`}>
          <p className="mt-4">
            A <strong>model</strong> is the AI &quot;brain&quot; behind a tool. It was trained on huge amounts of
            text, images, audio or video, and it is what actually writes, draws, speaks or codes when you send a
            request. {tool.name} uses {tool.models.length === 1 ? "this model" : `these ${tool.models.length} models`}:
          </p>
          <p className="mt-3 text-sm text-muted">
            Checked on <time dateTime={tool.modelsCheckedOn}>{formatDate(tool.modelsCheckedOn ?? "")}</time>. AI
            companies rename and replace models often, so the list in the app may be newer.
          </p>
          <div className="mt-6 space-y-5">
            {tool.models.map((model) => (
              <article key={model.name} className="rounded-2xl border border-line p-5 card-hover">
                <h3 className="text-xl font-bold">{model.name}</h3>
                <p className="mt-1 text-sm text-muted">
                  By {model.maker} · {modelKindLabels[model.kind]}
                </p>
                <p className="mt-3">{model.description}</p>
                {model.specs.length > 0 && (
                  <dl className="mt-4 grid gap-x-6 gap-y-2 rounded-xl bg-surface p-3 text-sm sm:grid-cols-2">
                    {model.specs.map((spec) => (
                      <div key={spec.label}>
                        <dt className="font-semibold">{spec.label}</dt>
                        <dd className="text-muted">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="mt-4 font-semibold">How it works</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-accent">
                  {model.howItWorks.map((step) => (
                    <li key={step} className="pl-1">
                      {step}
                    </li>
                  ))}
                </ol>
                <p className="mt-4 font-semibold">Good for</p>
                <BulletList items={model.goodFor} />
                {model.limits && (
                  <>
                    <p className="mt-4 font-semibold">Keep in mind</p>
                    <BulletList items={model.limits} />
                  </>
                )}
                <p className="mt-4 text-sm text-muted">
                  <span className="font-semibold text-fg">Available on: </span>
                  {model.plans}
                </p>
              </article>
            ))}
          </div>
        </Section>
      )}

      <Section id="uses" title="What you can use it for">
        <BulletList items={tool.useCases} />
      </Section>

      {bestForTasks.length > 0 && (
        <Section id="best-for-tasks" title="Best for these tasks">
          <p className="text-muted">
            In our AI Tool Finder, {tool.name} is one of the top picks for these jobs. Each page compares it with the other picks.
          </p>
          <ul className="not-prose mt-3 grid gap-2 sm:grid-cols-2">
            {bestForTasks.map(({ task, rank }) => (
              <li key={task.slug}>
                <Link
                  href={`/tool-finder/${task.slug}`}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2 hover:border-accent"
                >
                  <span className="font-semibold">{task.title}</span>
                  <span className="shrink-0 text-xs font-semibold text-muted">Pick #{rank}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="features" title="Main features">
        <BulletList items={tool.features} />
      </Section>

      {tool.agents.length > 0 && (
        <Section id="agents" title={`AI agents in ${tool.name}`}>
          <p className="mt-4">
            A normal chatbot answers one message at a time. An <strong>AI agent</strong> takes a goal, plans the
            steps, uses tools like a browser, files or your apps, and keeps working until the task is done. You
            check the result at the end, and sometimes approve important steps along the way.
          </p>
          <p className="mt-3 text-sm text-muted">
            Agent features change quickly. Check the tool&apos;s website for what your plan includes today.
          </p>
          <div className="mt-6 space-y-5">
            {tool.agents.map((agent) => (
              <article key={agent.name} className="rounded-2xl border border-line p-5 card-hover">
                <h3 className="text-xl font-bold">{agent.name}</h3>
                <p className="mt-2">{agent.description}</p>
                <p className="mt-4 font-semibold">How it works</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-accent">
                  {agent.howItWorks.map((step) => (
                    <li key={step} className="pl-1">
                      {step}
                    </li>
                  ))}
                </ol>
                <p className="mt-4 text-sm text-muted">
                  <span className="font-semibold text-fg">Available on: </span>
                  {agent.plans}
                </p>
                {agent.example && (
                  <p className="mt-3 rounded-xl bg-surface p-3 text-sm">
                    <span className="font-semibold">Try asking: </span>
                    <span className="font-mono break-words">{agent.example}</span>
                  </p>
                )}
              </article>
            ))}
          </div>
        </Section>
      )}

      <Section id="how-to" title={`How to use ${tool.name}, step by step`}>
        <ol className="mt-4 space-y-4">
          {tool.howToUse.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fg text-sm font-bold text-bg"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="font-bold">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-1">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {tool.examplePrompt && (
        <Section id="example" title="Example prompt to try">
          <p className="mt-2 text-sm text-muted">Copy this, then change the details to fit what you need.</p>
          <blockquote className="mt-3 rounded-2xl border border-line bg-surface p-4 font-mono text-sm leading-relaxed break-words">
            {tool.examplePrompt}
          </blockquote>
        </Section>
      )}

      <Section id="tips" title="Tips for better results">
        <BulletList items={tool.tips} />
      </Section>

      <Section id="limits" title="Limits to know before you start">
        <BulletList items={tool.limitations} />
      </Section>

      <Section id="pricing" title="Pricing">
        <PricingTable tool={tool} />
      </Section>

      {(tool.platforms || tool.integrations) && (
        <Section id="platforms" title={`Where ${tool.name} works`}>
          {tool.platforms && (
            <>
              <h3 className="mt-4 font-bold">Apps and devices</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {tool.platforms.map((platform) => (
                  <li key={platform} className="rounded-full border border-line bg-surface px-3 py-1 text-sm">
                    {platform}
                  </li>
                ))}
              </ul>
            </>
          )}
          {tool.integrations && (
            <>
              <h3 className="mt-6 font-bold">Works with</h3>
              <BulletList items={tool.integrations} />
            </>
          )}
        </Section>
      )}

      {tool.privacy && (
        <Section id="privacy" title="Your data and privacy">
          <BulletList items={tool.privacy} />
          <p className="mt-4 text-sm text-muted">
            Privacy settings change often. Check the tool&apos;s own privacy page before you share anything
            private.
          </p>
        </Section>
      )}

      <Section id="details" title="Details">
        <dl className="mt-4 divide-y divide-line rounded-2xl border border-line">
          {facts.map(([label, value]) => (
            <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[2fr_3fr]">
              <dt className="text-sm font-semibold text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {faq.length > 0 && (
        <Section id="faq" title={`${tool.name} FAQ`}>
          <FAQ items={faq} />
        </Section>
      )}

      {alternatives.length > 0 && (
        <Section id="alternatives" title={`Alternatives to ${tool.name}`}>
          <p className="mt-2 text-muted">
            Other tools to {categoryInfo[tool.category].job.toLowerCase()}.{" "}
            <Link href={alternativesPath(tool)} className="font-semibold text-accent hover:underline">
              Compare all {allAlternatives(tool).length} {tool.name} alternatives
            </Link>
            {" · "}
            <Link href={categoryPath(tool.category)} className="font-semibold text-accent hover:underline">
              See all {categoryInfo[tool.category].plural.toLowerCase().replace(/^ai /, "AI ")}
            </Link>
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {alternatives.map((alt) => (
              <li key={alt.slug}>
                <ToolCard tool={alt} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {articles.length > 0 && (
        <Section id="articles" title={`Articles that mention ${tool.name}`}>
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {articles.map((article) => (
              <li key={article.url} className="px-4 py-3">
                <Link href={article.url} className="font-semibold hover:text-accent hover:underline">
                  {article.title}
                </Link>
                <p className="mt-1 text-sm text-muted">
                  {typeConfig[article.type].label}
                  {article.language === "roman-urdu" && " · Roman Urdu"} · {formatDate(article.updatedAt)}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Container>
  );
}
