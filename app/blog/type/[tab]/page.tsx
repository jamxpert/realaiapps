import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogHub, hubMetadata } from "@/components/BlogHub";
import { getHubTab, visibleHubTabs } from "@/lib/blog-hub";

interface Props {
  params: Promise<{ tab: string }>;
}

export const dynamicParams = false;

// "All" lives at /blog itself.
export function generateStaticParams() {
  return visibleHubTabs.filter((t) => t.key !== "all").map((t) => ({ tab: t.key }));
}

async function tabFrom(params: Props["params"]) {
  const tab = getHubTab((await params).tab);
  if (!tab || tab.key === "all") notFound();
  return tab;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return hubMetadata(await tabFrom(params), 1);
}

export default async function BlogTabPage({ params }: Props) {
  return <BlogHub tab={await tabFrom(params)} page={1} />;
}
