import type { Metadata } from "next";
import { BlogHub, hubMetadata, parsePage } from "@/components/BlogHub";
import { extraPages, hubTabs } from "@/lib/blog-hub";

interface Props {
  params: Promise<{ page: string }>;
}

const tab = hubTabs[0];

export const dynamicParams = false;

export function generateStaticParams() {
  return extraPages(tab).map((page) => ({ page: String(page) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return hubMetadata(tab, parsePage(tab, (await params).page));
}

export default async function BlogListPage({ params }: Props) {
  return <BlogHub tab={tab} page={parsePage(tab, (await params).page)} />;
}
