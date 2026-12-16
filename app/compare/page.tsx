import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FilteredArticles } from "@/components/FilteredArticles";
import { EmptyListing, ListingPage } from "@/components/ListingPage";
import { getArticles, sectionEnabled, toSummary } from "@/lib/content";
import { categories, categoryLabels } from "@/lib/tool-utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "AI Tool Comparisons",
  description:
    "Two AI tools side by side: free plans, prices, features, AI models and which one to pick. Every AI tool compared with the tools like it.",
  path: "/compare",
});

export default function ComparePage() {
  // Switched off in data/site.ts: scripts/remove-hidden-sections.mjs deletes this page from out/ after the build.
  if (!sectionEnabled("comparison")) notFound();
  const comparisons = getArticles("comparison").map(toSummary);
  return (
    <ListingPage
      crumb="Compare"
      path="/compare"
      title="AI Tool Comparisons"
      intro="Every AI tool compared side by side with the tools like it: free plans, prices, features, AI models and which one to pick."
    >
      {comparisons.length > 0 ? (
        <FilteredArticles
          articles={comparisons}
          noun={["comparison", "comparisons"]}
          filters={[
            { key: "category", label: "Category", options: categories.map((c) => ({ value: c, label: categoryLabels[c] })) },
          ]}
        />
      ) : (
        <EmptyListing>No comparisons yet. Check back soon.</EmptyListing>
      )}
    </ListingPage>
  );
}
