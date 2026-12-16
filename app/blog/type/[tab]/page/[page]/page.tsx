import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogHub, hubMetadata, parsePage } from "@/components/BlogHub";
import { extraPages, getHubTab, visibleHubTabs } from "@/lib/blog-hub";

interface Props {
  params: Promise<{ tab: string; page: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return visibleHubTabs
    .filter((t) => t.key !== "all")
    .flatMap((t) => extraPages(t).map((page) => ({ tab: t.key, page: String(page) })));
}

async function resolve(params: Props["params"]) {
  const { tab: key, page } = await params;
  const tab = getHubTab(key);
  if (!tab || tab.key === "all") notFound();
  return { tab, page: parsePage(tab, page) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tab, page } = await resolve(params);
  return hubMetadata(tab, page);
}

export default async function BlogTabListPage({ params }: Props) {
  const { tab, page } = await resolve(params);
  return <BlogHub tab={tab} page={page} />;
}
