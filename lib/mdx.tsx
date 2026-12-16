import type { Element, ElementContent, Root, RootContent } from "hast";
import Link from "next/link";
import { type MDXRemoteProps, compileMDX } from "next-mdx-remote/rsc";
import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from "react";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { PricingTable } from "@/components/PricingTable";
import { ToolCard } from "@/components/ToolCard";
import { ToolLinkButton } from "@/components/ToolLinkButton";
import { AffiliateDisclosure } from "@/components/mdx/AffiliateDisclosure";
import { Callout, type CalloutType } from "@/components/mdx/Callout";
import { ComparisonTable } from "@/components/mdx/ComparisonTable";
import { FAQ } from "@/components/mdx/FAQ";
import { PromptBox } from "@/components/mdx/PromptBox";
import { PromptTemplateBox } from "@/components/mdx/PromptTemplateBox";
import { ToolFinderBox } from "@/components/mdx/ToolFinderBox";
import { ProsCons } from "@/components/mdx/ProsCons";
import { Screenshot } from "@/components/mdx/Screenshot";
import { Step } from "@/components/mdx/Step";
import { VerdictBox } from "@/components/mdx/VerdictBox";
import { YouTube } from "@/components/mdx/YouTube";
import { PLACEHOLDER } from "./article-schema";
import { type Article, hiddenArticleLink } from "./content";
import { finderTools, getPromptTemplate, getTask, prompts, tasks } from "./finder-data";
import { getImageInfo } from "./images";
import { requireTool } from "./tools";

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

// ---------- Table of contents ----------

function textOf(node: RootContent | ElementContent): string {
  if (node.type === "text") return node.value;
  if ("children" in node) return node.children.map(textOf).join("");
  return "";
}

/** Collects h2/h3 headings after rehype-slug has given them ids. */
function rehypeCollectHeadings({ into }: { into: Heading[] }) {
  return (tree: Root) => {
    const visit = (node: Root | RootContent) => {
      if (node.type === "element" && (node.tagName === "h2" || node.tagName === "h3")) {
        const el: Element = node;
        const id = el.properties.id;
        if (typeof id === "string") into.push({ id, text: textOf(el).trim(), level: node.tagName === "h2" ? 2 : 3 });
      }
      if ("children" in node) node.children.forEach(visit);
    };
    visit(tree);
  };
}

// ---------- Repeated review sections ----------

/** Body sections that only repeat the Pros and Cons box, which reviews already show from the frontmatter. */
const repeatedReviewSections = new Set(["what we like", "what could be better"]);

/** In reviews, leaves out those sections: the h2 and everything up to the next h2. The MDX files are not changed. */
function rehypeDropRepeatedSections({ enabled }: { enabled: boolean }) {
  return (tree: Root) => {
    if (!enabled) return;
    let skipping = false;
    tree.children = tree.children.filter((node) => {
      if (node.type === "element" && node.tagName === "h2") {
        skipping = repeatedReviewSections.has(textOf(node).trim().toLowerCase());
      }
      return !skipping;
    });
  };
}

// ---------- Placeholders ----------

/** The parts of a hast or MDX JSX node this plugin needs. */
interface PlaceholderNode {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: PlaceholderNode[];
}

const hasPlaceholderText = (text: string) => new RegExp(PLACEHOLDER.source).test(text);

/** Whitespace text, or an element that holds only whitespace. Images, components and other nodes count as content. */
function isBlank(node: PlaceholderNode): boolean {
  if (node.type === "text") return (node.value ?? "").trim() === "";
  if (node.type === "element") return (node.children ?? []).length > 0 && (node.children ?? []).every(isBlank);
  return false;
}

/**
 * [ADD YOUR EXPERIENCE] and [SCREENSHOT] notes are for the author.
 * In development they are highlighted so they're easy to find. In the live build
 * they are removed, along with any paragraph or list item they leave empty.
 */
function rehypePlaceholders({ hide }: { hide: boolean }) {
  const walk = (node: PlaceholderNode) => {
    if (!node.children) return;
    const next: PlaceholderNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && hasPlaceholderText(child.value ?? "")) {
        const value = child.value ?? "";
        if (hide) {
          const rest = value.replace(PLACEHOLDER, "").replace(/ {2,}/g, " ");
          if (rest.trim() !== "") next.push({ ...child, value: rest });
        } else {
          let last = 0;
          for (const match of value.matchAll(PLACEHOLDER)) {
            const start = match.index ?? 0;
            if (start > last) next.push({ type: "text", value: value.slice(last, start) });
            next.push({
              type: "element",
              tagName: "mark",
              properties: { className: ["rounded", "bg-accent/15", "px-1", "font-semibold", "text-accent"] },
              children: [{ type: "text", value: match[0] }],
            });
            last = start + match[0].length;
          }
          if (last < value.length) next.push({ type: "text", value: value.slice(last) });
        }
        continue;
      }
      walk(child);
      const emptied =
        hide &&
        child.type === "element" &&
        (child.tagName === "p" || child.tagName === "li") &&
        (child.children ?? []).every(isBlank);
      if (emptied) continue;
      next.push(child);
    }
    node.children = next;
  };
  return (tree: Root) => walk(tree as unknown as PlaceholderNode);
}

// ---------- Components available inside MDX ----------

type MdxComponents = NonNullable<MDXRemoteProps["components"]>;

function makeComponents(article: Article): MdxComponents {
  const where = (component: string) => `${article.file}: <${component}>`;
  // The price disclaimer appears once per page: under the first price table, and not at all when
  // the article already says it in its own words.
  let priceDisclaimerShown = /prices?[^.\n]{0,80}(may|can) be different|may differ/i.test(article.body);
  const takePriceDisclaimer = () => {
    const show = !priceDisclaimerShown;
    priceDisclaimerShown = true;
    return show;
  };
  const reviewOnly = (component: string) => {
    if (article.type !== "review") throw new Error(`${where(component)} only works in reviews`);
    return article;
  };

  return {
    // Markdown elements
    a: ({ href = "", children, ...props }: ComponentPropsWithoutRef<"a">) => {
      if (!href.startsWith("/") && !href.startsWith("#")) {
        return (
          <a href={href} target="_blank" rel="noopener" {...props}>
            {children}
          </a>
        );
      }
      // A link to an article that isn't published: redirect it, or show its text without a link.
      const hidden = hiddenArticleLink(href);
      if (hidden === null) return <>{children}</>;
      return (
        <Link href={hidden ?? href} {...props}>
          {children}
        </Link>
      );
    },
    img: () => {
      throw new Error(`${article.file}: use <Screenshot src="..." alt="..." /> instead of a Markdown image`);
    },
    table: (props: ComponentPropsWithoutRef<"table">) => (
      <div className="relative overflow-x-auto">
        <table {...props} />
      </div>
    ),

    // Article components
    VerdictBox: () => {
      const review = reviewOnly("VerdictBox");
      if (review.type !== "review") return null;
      return <VerdictBox verdict={review.verdict} toolName={requireTool(review.toolSlug, review.file).name} />;
    },
    ProsCons: () => {
      const review = reviewOnly("ProsCons");
      return review.type === "review" ? <ProsCons pros={review.pros} cons={review.cons} /> : null;
    },
    FAQ: () => {
      if (!article.faq || article.faq.length === 0) {
        throw new Error(`${where("FAQ")} needs a faq list in the frontmatter`);
      }
      return <FAQ items={article.faq} />;
    },
    PricingTable: ({ tool }: { tool: string }) => (
      <PricingTable tool={requireTool(tool, where("PricingTable"))} showDisclaimer={takePriceDisclaimer()} />
    ),
    ToolCard: ({ tool }: { tool: string }) => (
      <div className="not-prose my-6">
        <ToolCard tool={requireTool(tool, where("ToolCard"))} />
      </div>
    ),
    ComparisonTable: ({ tools }: { tools: unknown }) => {
      if (!Array.isArray(tools) || tools.length < 2 || !tools.every((t) => typeof t === "string")) {
        throw new Error(`${where("ComparisonTable")} needs tools={["slug-a", "slug-b"]} with at least two tools`);
      }
      return (
        <ComparisonTable
          tools={tools.map((t: string) => requireTool(t, where("ComparisonTable")))}
          showDisclaimer={takePriceDisclaimer()}
        />
      );
    },
    AffiliateButton: ({ tool, children }: { tool: string; children?: ReactNode }) => (
      <span className="not-prose my-4 block">
        <ToolLinkButton tool={requireTool(tool, where("AffiliateButton"))}>{children}</ToolLinkButton>
      </span>
    ),
    Step: ({ number, title, children }: { number: unknown; title: unknown; children: ReactNode }) => {
      if (typeof number !== "number" || typeof title !== "string") {
        throw new Error(`${where("Step")} needs number={1} and title="..."`);
      }
      return (
        <Step number={number} title={title}>
          {children}
        </Step>
      );
    },
    PromptBox,
    ToolFinderBox: ({ task }: { task: unknown }) => {
      const found = typeof task === "string" ? getTask(task) : undefined;
      if (!found) {
        throw new Error(
          `${where("ToolFinderBox")}: task="${String(task)}" is not in data/tasks.json. Tasks: ${tasks.map((t) => t.slug).join(", ")}`,
        );
      }
      const picks = found.picks.flatMap((p) => {
        const tool = finderTools.find((t) => t.slug === p.tool);
        return tool ? [{ rank: p.rank, reason: p.reason, tool }] : [];
      });
      const promptTitle = found.promptTemplate ? getPromptTemplate(found.promptTemplate)?.title : undefined;
      return <ToolFinderBox task={found} picks={picks} promptTitle={promptTitle} />;
    },
    PromptTemplateBox: ({ slug }: { slug: unknown }) => {
      const found = typeof slug === "string" ? getPromptTemplate(slug) : undefined;
      if (!found) {
        throw new Error(
          `${where("PromptTemplateBox")}: slug="${String(slug)}" is not in data/prompts.json. Templates: ${prompts.map((p) => p.slug).join(", ")}`,
        );
      }
      return <PromptTemplateBox template={found} />;
    },
    Screenshot: ({ src, alt, caption }: { src: string; alt?: string; caption?: string }) => {
      if (!alt) throw new Error(`${where("Screenshot")} needs alt text describing the image`);
      return <Screenshot image={getImageInfo(src, where("Screenshot"))} alt={alt} caption={caption} />;
    },
    Callout: ({ type, children }: { type: string; children: ReactNode }) => {
      if (type !== "tip" && type !== "warning" && type !== "local") {
        throw new Error(`${where("Callout")} type must be "tip", "warning" or "local"`);
      }
      return <Callout type={type satisfies CalloutType}>{children}</Callout>;
    },
    YouTube: ({ id, title }: { id: string; title?: string }) => {
      if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !title) {
        throw new Error(`${where("YouTube")} needs id="<11-character video ID>" and title="..."`);
      }
      return <YouTube id={id} title={title} />;
    },
    AffiliateDisclosure,
  };
}

// ---------- Render ----------

export async function renderArticle(article: Article): Promise<{ content: ReactElement; headings: Heading[] }> {
  const headings: Heading[] = [];
  const { content } = await compileMDX({
    source: article.body,
    components: makeComponents(article),
    options: {
      // Articles are our own files in the repo, so {expressions} like
      // tools={["a","b"]} are allowed. Dangerous globals stay blocked.
      blockJS: false,
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          [rehypePlaceholders, { hide: process.env.NODE_ENV === "production" }],
          [rehypeDropRepeatedSections, { enabled: article.type === "review" }],
          rehypeSlug,
          [rehypeCollectHeadings, { into: headings }],
        ],
      },
    },
  });
  return { content, headings };
}
