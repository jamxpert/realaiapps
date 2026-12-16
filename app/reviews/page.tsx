import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FilteredArticles } from "@/components/FilteredArticles";
import { EmptyListing, ListingPage } from "@/components/ListingPage";
import { getArticles, reviewsEnabled, toSummary } from "@/lib/content";
import { categories, categoryLabels } from "@/lib/tool-utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "AI Tool Reviews",
  description:
    "Honest AI tool reviews with real pros and cons, dated prices and who each tool is for.",
  path: "/reviews",
});

export default function ReviewsPage() {
  // Switched off in data/site.ts: scripts/remove-hidden-sections.mjs deletes this page from out/ after the build.
  if (!reviewsEnabled) notFound();
  const reviews = getArticles("review").map(toSummary);
  return (
    <ListingPage
      crumb="Reviews"
      path="/reviews"
      title="AI Tool Reviews"
      intro="Every review lists real cons and the date we checked the price. We add hands-on results and a rating once we've tested a tool."
    >
      {reviews.length > 0 ? (
        <FilteredArticles
          articles={reviews}
          noun={["review", "reviews"]}
          filters={[
            { key: "category", label: "Category", options: categories.map((c) => ({ value: c, label: categoryLabels[c] })) },
          ]}
        />
      ) : (
        <EmptyListing>No reviews yet. Check back soon.</EmptyListing>
      )}
    </ListingPage>
  );
}
