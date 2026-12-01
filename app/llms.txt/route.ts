// /llms.txt: a plain-text map of the site for AI search engines and assistants
// (ChatGPT search, Perplexity, Claude, Gemini). See https://llmstxt.org
import { site } from "@/data/site";
import { getArticles, typeConfig } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";
import { allAlternatives, alternativesPath, toolsInCategory } from "@/lib/tool-seo";
import { categories, categoryInfo, categoryPath } from "@/lib/tool-utils";
import { tools } from "@/lib/tools";

// Written to a static file at build time.
export const dynamic = "force-static";

export function GET() {
  const articles = getArticles().filter((a) => !a.draft);
  const lines: string[] = [
    `# ${site.name}`,
    "",
    `> ${site.description} Guides to ${tools.length} AI tools with dated prices, free plans, the AI models each tool uses, and step-by-step instructions.`,
    "",
    "Prices on every tool page show the date they were checked. Ratings appear only after we have tested a tool.",
    "",
    "## Tool categories",
    ...categories.map(
      (c) => `- [Best ${categoryInfo[c].plural}](${absoluteUrl(categoryPath(c))}): ${categoryInfo[c].job}. Our pick: ${toolsInCategory(c)[0]?.name ?? "none"}.`,
    ),
    `- [Free AI tools](${absoluteUrl("/tools/free")}): every tool with a free plan and what it includes.`,
    "",
    "## Tool guides",
    ...tools.map(
      (t) =>
        `- [${t.name}](${absoluteUrl(`/tools/${t.slug}`)}): ${t.shortDescription} Free plan: ${t.freePlan ? "yes" : "no"}. Paid from ${t.cheapestPaidPlan}.`,
    ),
    "",
    "## Alternatives",
    ...tools.filter((t) => allAlternatives(t).length > 0).map((t) => `- [${t.name} alternatives](${absoluteUrl(alternativesPath(t))})`),
    "",
    "## Articles",
    ...articles.map((a) => `- [${a.title}](${absoluteUrl(a.url)}) (${typeConfig[a.type].label}): ${a.description}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
