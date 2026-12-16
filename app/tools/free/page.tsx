import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { FAQ } from "@/components/mdx/FAQ";
import { toolLandingIndexable } from "@/lib/indexing";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { checkedYear, faqSchema, itemListSchema, toolsInCategory } from "@/lib/tool-seo";
import { categories, categoryInfo, categoryPath } from "@/lib/tool-utils";
import { tools } from "@/lib/tools";

const path = "/tools/free";
const freeTools = tools.filter((t) => t.freePlan);
const year = checkedYear(freeTools);
const groups = categories
  .map((category) => ({ category, list: toolsInCategory(category).filter((t) => t.freePlan) }))
  .filter((g) => g.list.length > 0);

export const metadata: Metadata = pageMetadata({
  title: `Free AI Tools (${year}): ${freeTools.length} AI Tools With a Free Plan`,
  description: `${freeTools.length} AI tools you can use for free: chatbots, image and video generators, voice, music, coding and more. What each free plan includes and its limits.`,
  path,
  noindex: !toolLandingIndexable,
});

const crumbs = [{ label: "Home", href: "/" }, { label: "Tools", href: "/tools" }, { label: "Free AI tools" }];

const faq = [
  {
    question: "What is the best free AI tool?",
    answer: `It depends on the job. For chat and questions, ChatGPT, Gemini and Claude all have free plans. For images, ${groups
      .find((g) => g.category === "image")
      ?.list.map((t) => t.name)
      .join(", ")} have free plans. See each section above for the best free tool for each job.`,
  },
  {
    question: "Are free AI tools really free?",
    answer:
      "Most free plans have limits: a number of messages, credits, minutes or downloads, and sometimes a watermark. Each tool above lists exactly what its free plan includes. Paid plans remove most limits.",
  },
  {
    question: "Do I need a credit card for free AI tools?",
    answer: "Usually not. Most free plans only need an email or a Google account. Some free trials of paid plans do ask for a card.",
  },
];

export default function FreeToolsPage() {
  return (
    <Container className="py-10">
      <JsonLd data={[breadcrumbSchema(crumbs, path), itemListSchema("Free AI tools", freeTools), faqSchema(faq, absoluteUrl(path))]} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Free AI Tools ({year})</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">
        {freeTools.length} of the {tools.length} AI tools we cover have a free plan. Here is what each free plan
        includes, grouped by job.
      </p>

      <nav aria-label="Jump to a category" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {groups.map(({ category }) => (
            <li key={category}>
              <a
                href={`#${category}`}
                className="block rounded-full border border-line px-3.5 py-1.5 text-sm text-muted hover:bg-surface hover:text-fg"
              >
                {categoryInfo[category].label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {groups.map(({ category, list }) => (
        <section key={category} aria-labelledby={category} className="mt-10 max-w-3xl">
          <h2 id={category} className="scroll-mt-24 text-2xl font-bold">
            Free {categoryInfo[category].plural.replace(/^AI /, "AI ")}
          </h2>
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {list.map((tool) => (
              <li key={tool.slug} className="px-4 py-4">
                <h3 className="font-bold">
                  <Link href={`/tools/${tool.slug}`} className="hover:text-accent hover:underline">
                    {tool.name}
                  </Link>
                </h3>
                <p className="mt-1 text-sm">{tool.bestFor}</p>
                <p className="mt-1 text-sm text-muted">
                  <span className="font-semibold text-fg">Free plan: </span>
                  {tool.freePlanDetails} Paid from {tool.cheapestPaidPlan}.
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm">
            <Link href={categoryPath(category)} className="text-accent hover:underline">
              Compare all {categoryInfo[category].plural.toLowerCase().replace(/^ai/, "AI")}
            </Link>
          </p>
        </section>
      ))}

      <section aria-labelledby="faq" className="mt-12 max-w-3xl">
        <h2 id="faq" className="text-2xl font-bold">
          Free AI tools FAQ
        </h2>
        <FAQ items={faq} />
      </section>
    </Container>
  );
}
