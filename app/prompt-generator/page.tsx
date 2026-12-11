import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { PromptTemplateGrid } from "@/components/PromptTemplateGrid";
import { prompts } from "@/lib/finder-data";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";

const path = "/prompt-generator";

export const metadata: Metadata = pageMetadata({
  title: "Free AI Prompt Generator: Ready Prompts for CV, Fiverr, YouTube and More",
  description: `${prompts.length} free prompt templates for ChatGPT, Claude and Gemini. Fill in a few fields, pick English, Roman Urdu or Urdu, and copy a ready prompt.`,
  path,
});

const crumbs = [{ label: "Home", href: "/" }, { label: "Prompt Generator" }];

export default function PromptGeneratorPage() {
  return (
    <Container className="py-10">
      <JsonLd
        data={[
          breadcrumbSchema(crumbs, path),
          {
            "@type": "WebApplication",
            name: "AI Prompt Generator",
            url: absoluteUrl(path),
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          {
            "@type": "ItemList",
            name: "Prompt templates",
            numberOfItems: prompts.length,
            itemListElement: prompts.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: `${p.title} prompt generator`,
              url: absoluteUrl(`${path}/${p.slug}`),
            })),
          },
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Free AI prompt generator</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Pick a template, fill in a few fields and copy a ready prompt for ChatGPT, Claude or Gemini.
      </p>
      <div className="mt-8">
        <PromptTemplateGrid
          templates={prompts.map((p) => ({
            slug: p.slug,
            title: p.title,
            titleRomanUrdu: p.titleRomanUrdu,
            description: p.description,
            category: p.category,
          }))}
        />
      </div>
      <p className="mt-10 text-sm text-muted">Nothing you type here is sent or saved on our servers.</p>
    </Container>
  );
}
