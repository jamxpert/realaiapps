import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { Editorial } from "@/components/Editorial";
import { PromptGenerator } from "@/components/PromptGenerator";
import { ToolLinkButton } from "@/components/ToolLinkButton";
import { getPromptTemplate, getTaskForPrompt, prompts } from "@/lib/finder-data";
import { getArticles, typeConfig } from "@/lib/content";
import { promptIndexable } from "@/lib/indexing";
import { buildPrompt, promptCategoryLabels } from "@/lib/prompt-template";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { metaDescription } from "@/lib/tool-seo";
import { requireTool } from "@/lib/tools";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return prompts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const template = getPromptTemplate((await params).slug);
  if (!template) return {};
  return pageMetadata({
    title: `${template.title} Prompt Generator (Free)`,
    description: metaDescription(`${template.description} Free, in English, Roman Urdu or Urdu.`),
    path: `/prompt-generator/${template.slug}`,
    noindex: !promptIndexable(template),
  });
}

export default async function PromptTemplatePage({ params }: Props) {
  const template = getPromptTemplate((await params).slug);
  if (!template) notFound();

  const path = `/prompt-generator/${template.slug}`;
  const where = `data/prompts.json (template "${template.slug}")`;
  const tools = template.recommendedTools.map((slug) => requireTool(slug, where));
  const task = getTaskForPrompt(template.slug);
  const articles = getArticles();
  const related = template.relatedArticles.flatMap((slug) => articles.filter((a) => a.slug === slug));
  const example = buildPrompt(template.template, template.example, "en");
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Prompt Generator", href: "/prompt-generator" },
    { label: template.title },
  ];
  // Other templates in the same category, then the rest, for "More prompt generators".
  const more = [
    ...prompts.filter((p) => p.category === template.category && p.slug !== template.slug),
    ...prompts.filter((p) => p.category !== template.category),
  ].slice(0, 6);

  return (
    <Container className="py-10">
      <JsonLd
        data={[
          breadcrumbSchema(crumbs, path),
          {
            "@type": "WebApplication",
            name: `${template.title} Prompt Generator`,
            description: template.description,
            url: absoluteUrl(path),
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            inLanguage: ["en", "ur"],
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <p className="mt-4 text-sm font-semibold text-muted">{promptCategoryLabels[template.category]}</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{template.title} prompt generator</h1>
      <p className="mt-2 text-lg text-muted">Fill in the details, then copy your ready prompt.</p>
      <p className="mt-4 max-w-3xl">{template.description}</p>

      <Editorial editorial={template.editorial} />

      <div className="mt-8">
        <PromptGenerator template={template} />
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="use-it">
          <h2 id="use-it" className="text-xl font-bold">
            Use it in
          </h2>
          <p className="mt-1 text-sm text-muted">Copy the prompt, open one of these, and paste it in.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <ToolLinkButton tool={tool} className="min-h-11" />
              </li>
            ))}
          </ul>
          {task && (
            <p className="mt-4">
              <Link href={`/tool-finder/${task.slug}`} className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">
                Find the best tool for this: {task.title}
              </Link>
            </p>
          )}
        </section>

        {template.tips.length > 0 && (
          <section aria-labelledby="tips">
            <h2 id="tips" className="text-xl font-bold">
              Tips
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {template.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <section aria-labelledby="example" className="mt-12">
        <h2 id="example" className="text-xl font-bold">
          Example prompt
        </h2>
        <p className="mt-1 text-sm text-muted">What the generator makes with sample details filled in.</p>
        <pre className="mt-3 max-h-96 overflow-auto rounded-2xl border border-line bg-surface p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words">
          {example}
        </pre>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-12">
          <h2 id="related" className="text-xl font-bold">
            Related guides
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {related.map((a) => (
              <li key={a.url}>
                <Link
                  href={a.url}
                  className="flex min-h-11 flex-col justify-center rounded-xl border border-line bg-surface px-4 py-2 hover:border-accent"
                >
                  <span className="text-xs font-semibold text-muted">{typeConfig[a.type].label}</span>
                  <span className="font-semibold">{a.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="more" className="mt-12 border-t border-line pt-10">
        <h2 id="more" className="text-xl font-bold">
          More prompt generators
        </h2>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          {more.map((p) => (
            <li key={p.slug}>
              <Link href={`/prompt-generator/${p.slug}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-sm text-muted">
        Nothing you type here is sent or saved on our servers. Your last answers are remembered only in this browser, so
        you can come back to them. Use &quot;Clear the form&quot; to remove them.
      </p>
    </Container>
  );
}
