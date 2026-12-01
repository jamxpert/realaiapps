// SEO helpers for tool, category and alternatives pages. Server-only: it reads the tool data.
import { absoluteUrl, type JsonLdObject } from "./seo";
import { type Category, categoryInfo, categoryPath } from "./tool-utils";
import { type Tool, tools } from "./tools";

/** Cuts text to fit a meta description (about 160 characters) at a word boundary. */
export function metaDescription(text: string, max = 152): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}

/** The year the tool's facts were last checked, shown in titles so searchers see the page is current. */
export function checkedYear(list: Tool[]): number {
  const latest = list.reduce((max, t) => (t.priceCheckedOn > max ? t.priceCheckedOn : max), "");
  return Number(latest.slice(0, 4));
}

/** Every tool in a category, our pick first, then by name. */
export function toolsInCategory(category: Category): Tool[] {
  const pick = categoryInfo[category].topPick;
  return tools
    .filter((t) => t.category === category)
    .sort((a, b) => Number(b.slug === pick) - Number(a.slug === pick) || a.name.localeCompare(b.name));
}

/** Every other tool that does the same job, our pick first. */
export function allAlternatives(tool: Tool): Tool[] {
  return toolsInCategory(tool.category).filter((t) => t.slug !== tool.slug);
}

export function alternativesPath(tool: Pick<Tool, "slug">): string {
  return `/tools/${tool.slug}/alternatives`;
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * Questions people search for about a tool ("Is X free?", "How much does X cost?",
 * "Which AI models does X use?"), answered from the tool data. Only added when the
 * tool's own FAQ doesn't already cover them.
 */
export function toolFaq(tool: Tool): { question: string; answer: string }[] {
  const asked = tool.faq.map((f) => f.question.toLowerCase()).join(" ");
  const extra: { question: string; answer: string }[] = [];
  if (!asked.includes("free")) {
    extra.push({
      question: `Is ${tool.name} free?`,
      answer: tool.freePlan
        ? `Yes, ${tool.name} has a free plan: ${tool.freePlanDetails} Paid plans start at ${tool.cheapestPaidPlan}.`
        : `No. ${tool.freePlanDetails} The cheapest paid plan is ${tool.cheapestPaidPlan}.`,
    });
  }
  if (!/cost|price|pricing|how much/.test(asked)) {
    const others = tool.otherPlans.length > 0 ? ` Other plans: ${tool.otherPlans.join("; ")}.` : "";
    extra.push({
      question: `How much does ${tool.name} cost?`,
      answer: `The cheapest paid plan is ${tool.cheapestPaidPlan}.${others} Prices were checked on ${tool.priceCheckedOn}.`,
    });
  }
  if (tool.models.length > 0 && !asked.includes("model")) {
    extra.push({
      question: `Which AI models does ${tool.name} use?`,
      answer: `${tool.name} uses ${joinNames(tool.models.map((m) => m.name))}.`,
    });
  }
  const alternatives = allAlternatives(tool);
  if (alternatives.length > 0 && !asked.includes("alternative")) {
    extra.push({
      question: `What are the best alternatives to ${tool.name}?`,
      answer: `${joinNames(alternatives.slice(0, 4).map((t) => t.name))} do a similar job. See all ${alternatives.length} ${tool.name} alternatives compared on our alternatives page.`,
    });
  }
  return [...tool.faq, ...extra];
}

export function faqSchema(faq: { question: string; answer: string }[], pageUrl: string): JsonLdObject {
  return {
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/** A ranked list of tools, so search engines understand list pages. */
export function itemListSchema(name: string, list: Tool[]): JsonLdObject {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: list.length,
    itemListElement: list.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      url: absoluteUrl(`/tools/${t.slug}`),
    })),
  };
}

export { categoryPath };
