import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { ToolFinder } from "@/components/ToolFinder";
import { finderExtras, finderTools, popularTaskSlugs, tasks } from "@/lib/finder-data";
import { JsonLd, absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { taskCategories, taskCategoryLabels } from "@/lib/tool-finder";

const path = "/tool-finder";

export const metadata: Metadata = pageMetadata({
  title: "AI Tool Finder: Find the Right AI Tool for Any Task (Free)",
  description:
    "Describe your task in English or Roman Urdu and get the best AI tools for it, with honest reasons, free plans and checked prices. Free, no sign-up.",
  path,
});

const crumbs = [{ label: "Home", href: "/" }, { label: "AI Tool Finder" }];

export default function ToolFinderPage() {
  return (
    <Container className="py-10">
      <JsonLd
        data={[
          breadcrumbSchema(crumbs, path),
          {
            "@type": "WebApplication",
            name: "AI Tool Finder",
            url: absoluteUrl(path),
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Find the right AI tool for your work</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Describe what you want to do, and we will show you the best AI tools for it.
      </p>

      <div className="mt-8 max-w-4xl">
        <ToolFinder tasks={tasks} tools={finderTools} extras={finderExtras} popular={popularTaskSlugs} />
      </div>

      <section aria-labelledby="all-tasks" className="mt-14 border-t border-line pt-10">
        <h2 id="all-tasks" className="text-2xl font-extrabold tracking-tight">
          All tasks
        </h2>
        <p className="mt-2 text-muted">Every task the finder knows, with our ranked picks for each.</p>
        <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {taskCategories.map((category) => {
            const list = tasks.filter((t) => t.category === category);
            if (list.length === 0) return null;
            return (
              <div key={category}>
                <h3 className="font-bold">{taskCategoryLabels[category]}</h3>
                <ul className="mt-2 space-y-1">
                  {list.map((t) => (
                    <li key={t.slug}>
                      <Link href={`/tool-finder/${t.slug}`} className="inline-flex min-h-9 items-center text-accent hover:underline">
                        {t.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <p className="mt-10 text-sm text-muted">
        Nothing you type here is sent anywhere. The matching happens in your browser.
      </p>
    </Container>
  );
}
