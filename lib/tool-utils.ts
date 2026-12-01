// Plain helpers for tools. No zod or JSON imports here, so client components
// can use this file without shipping the validator or the data file.
import type { Tool } from "./tools";

/** Each category has its own file: data/tools/<category>.json. */
export const categories = [
  "chatbot",
  "agents",
  "writing",
  "coding",
  "prompting",
  "image",
  "design",
  "video",
  "video-generation",
  "voice",
  "music",
  "transcription",
  "presentation",
  "research",
  "automation",
  "productivity",
] as const;

export type Category = (typeof categories)[number];

interface CategoryInfo {
  /** Short label for chips and cards. */
  label: string;
  /** Plural name people search for, used as the category page heading. */
  plural: string;
  /** The job, the way a reader would say it. */
  job: string;
  /** Our first pick for this job. Must be a tool in this category (checked at build time). */
  topPick: string;
}

/** One entry per category, in the order they are shown. */
export const categoryInfo: Record<Category, CategoryInfo> = {
  chatbot: { label: "Chatbot", plural: "AI Chatbots", job: "Ask questions and get help with anything", topPick: "chatgpt" },
  agents: { label: "AI agents", plural: "AI Agents", job: "Hand off whole tasks to an agent", topPick: "manus" },
  writing: { label: "Writing", plural: "AI Writing Tools", job: "Write, rewrite and fix grammar", topPick: "claude" },
  coding: { label: "Coding", plural: "AI Coding Tools", job: "Write code or build an app", topPick: "cursor" },
  prompting: { label: "Prompting", plural: "AI Prompt Tools", job: "Write, test and improve prompts", topPick: "google-ai-studio" },
  image: { label: "Image", plural: "AI Image Generators", job: "Make images from text", topPick: "midjourney" },
  design: { label: "Design", plural: "AI Design Tools", job: "Design posts, thumbnails and graphics", topPick: "canva" },
  video: { label: "Video editing", plural: "AI Video Editors", job: "Edit videos, add captions and cut clips", topPick: "capcut" },
  "video-generation": { label: "Video generation", plural: "AI Video Generators", job: "Make videos from text or a photo", topPick: "kling-ai" },
  voice: { label: "Voice", plural: "AI Voice Generators", job: "Make voice-overs and text to speech", topPick: "elevenlabs" },
  music: { label: "Music", plural: "AI Music Generators", job: "Make songs and background music", topPick: "suno" },
  transcription: { label: "Transcription", plural: "AI Transcription Tools", job: "Turn audio into text and take meeting notes", topPick: "turboscribe" },
  presentation: { label: "Presentation", plural: "AI Presentation Makers", job: "Make slides and presentations", topPick: "gamma" },
  research: { label: "Research", plural: "AI Research Tools", job: "Research with real sources", topPick: "perplexity" },
  automation: { label: "Automation", plural: "AI Automation Tools", job: "Connect apps and automate work", topPick: "zapier" },
  productivity: { label: "Productivity", plural: "AI Productivity Tools", job: "Organise notes, tasks and documents", topPick: "notion" },
};

/** The page that lists every tool in a category. */
export function categoryPath(category: Category): string {
  return `/tools/category/${category}`;
}

export const categoryLabels = Object.fromEntries(
  categories.map((c) => [c, categoryInfo[c].label]),
) as Record<Category, string>;

export const modelKinds = ["auto", "text", "coding", "image", "video", "voice", "music", "avatar"] as const;

export const modelKindLabels: Record<(typeof modelKinds)[number], string> = {
  auto: "Picks a model for you",
  text: "Chat, writing and reasoning",
  coding: "Coding",
  image: "Images",
  video: "Video",
  voice: "Voice and speech",
  music: "Music and sound",
  avatar: "AI avatars",
};

export const urduSupportLabels: Record<Tool["urduSupport"], string> = {
  yes: "Yes",
  partial: "Partly",
  no: "No",
  unknown: "Not tested yet",
};

export function internationalCardLabel(value: Tool["needsInternationalCard"]): string {
  if (value === "unknown") return "Not tested yet";
  return value ? "Yes" : "No";
}

export interface ToolLink {
  href: string;
  rel: string;
  isAffiliate: boolean;
}

/** The outbound link for a tool: its affiliate URL when set, otherwise its website. */
export function toolLink(tool: Pick<Tool, "affiliateUrl" | "website">): ToolLink {
  const isAffiliate = tool.affiliateUrl !== "";
  return {
    href: isAffiliate ? tool.affiliateUrl : tool.website,
    rel: isAffiliate ? "sponsored nofollow noopener" : "noopener",
    isAffiliate,
  };
}

export type ToolSort = "name" | "rating";

/** Featured tools first, then by name or by rating (unrated tools last). */
export function sortTools<T extends Pick<Tool, "name" | "rating" | "featured">>(
  list: readonly T[],
  by: ToolSort,
): T[] {
  return [...list].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (by === "rating") {
      const diff = (b.rating ?? -1) - (a.rating ?? -1);
      if (diff !== 0) return diff;
    }
    return a.name.localeCompare(b.name);
  });
}

/** The small part of a tool that cards and the client-side directory need. */
export type ToolSummary = Pick<
  Tool,
  | "slug"
  | "name"
  | "category"
  | "shortDescription"
  | "bestFor"
  | "freePlan"
  | "cheapestPaidPlan"
  | "rating"
  | "featured"
  | "sponsoredActive"
  | "affiliateUrl"
  | "website"
>;

export function toToolSummary(tool: Tool): ToolSummary {
  return {
    slug: tool.slug,
    name: tool.name,
    category: tool.category,
    shortDescription: tool.shortDescription,
    bestFor: tool.bestFor,
    freePlan: tool.freePlan,
    cheapestPaidPlan: tool.cheapestPaidPlan,
    rating: tool.rating,
    featured: tool.featured,
    sponsoredActive: tool.sponsoredActive,
    affiliateUrl: tool.affiliateUrl,
    website: tool.website,
  };
}
