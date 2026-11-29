import { BlogHub, hubMetadata } from "@/components/BlogHub";
import { hubTabs } from "@/lib/blog-hub";

const tab = hubTabs[0];

export const metadata = hubMetadata(tab, 1);

export default function BlogPage() {
  return <BlogHub tab={tab} page={1} />;
}
