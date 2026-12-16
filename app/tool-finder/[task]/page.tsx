import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Container } from "@/components/Container";
import { Editorial } from "@/components/Editorial";
import { ToolFinder } from "@/components/ToolFinder";
import { finderExtras, finderTools, getTask, popularTaskSlugs, tasks } from "@/lib/finder-data";
import type { Task } from "@/lib/finder-validate";
import { formatDate } from "@/lib/format";
import { taskIndexable } from "@/lib/indexing";
import { JsonLd, breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { taskCategoryLabels } from "@/lib/tool-finder";
import { itemListSchema, metaDescription } from "@/lib/tool-seo";
import { requireTool } from "@/lib/tools";

interface Props {
  params: Promise<{ task: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return tasks.map((task) => ({ task: task.slug }));
}

/** "Make a YouTube thumbnail" → "make a YouTube thumbnail". Leaves "CV", "AI" and brand names alone. */
function lowerFirst(text: string): string {
  return /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

const smallWords = new Set(["a", "an", "and", "or", "the", "to", "for", "of", "in", "on", "with", "into"]);

/** "Make a YouTube thumbnail" → "Make a YouTube Thumbnail", for page titles. */
function titleCase(text: string): string {
  return text
    .split(" ")
    .map((word, i) => (i > 0 && smallWords.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

function pickTools(task: Task) {
  return task.picks.map((p) => ({ ...p, tool: requireTool(p.tool, `data/tasks.json (task "${task.slug}")`) }));
}

function newestCheck(task: Task): string {
  return pickTools(task).reduce((max, p) => (p.tool.priceCheckedOn > max ? p.tool.priceCheckedOn : max), "");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const task = getTask((await params).task);
  if (!task) return {};
  const picks = pickTools(task);
  const [first, second] = picks;
  const names = second ? `${first?.tool.name} and ${second.tool.name}` : (first?.tool.name ?? "");
  const more = picks.length > 2 ? `, plus ${picks.length - 2} more` : "";
  return pageMetadata({
    title: `Best AI Tools to ${titleCase(task.title)} (Free & Paid)`,
    description: metaDescription(
      `The best AI tools to ${lowerFirst(task.title)}: ${names}${more}. Why each one fits, free plans and prices checked ${formatDate(newestCheck(task))}.`,
    ),
    path: `/tool-finder/${task.slug}`,
    noindex: !taskIndexable(task),
  });
}

export default async function TaskPage({ params }: Props) {
  const task = getTask((await params).task);
  if (!task) notFound();

  const path = `/tool-finder/${task.slug}`;
  const picks = pickTools(task);
  const top = picks[0];
  const freeCount = picks.filter((p) => p.tool.freePlan).length;
  const crumbs = [{ label: "Home", href: "/" }, { label: "AI Tool Finder", href: "/tool-finder" }, { label: task.title }];
  const others = tasks.filter((t) => t.category === task.category && t.slug !== task.slug);

  return (
    <Container className="py-10">
      <JsonLd
        data={[
          breadcrumbSchema(crumbs, path),
          itemListSchema(`Best AI tools to ${lowerFirst(task.title)}`, picks.map((p) => p.tool)),
        ]}
      />
      <Breadcrumbs items={crumbs} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Best AI tools to {lowerFirst(task.title)}</h1>
      <p className="mt-2 text-lg text-muted">Our ranked picks, with free plans and checked prices.</p>
      <p className="mt-4 max-w-3xl">
        We ranked {picks.length} AI tools for this job.{" "}
        {freeCount === picks.length ? "All of them have" : freeCount === 0 ? "None of them has" : `${freeCount} of them have`} a
        free plan.{top && ` Our top pick is ${top.tool.name}: ${top.reason}`} Prices were last checked on{" "}
        {formatDate(newestCheck(task))}.
      </p>

      <Editorial editorial={task.editorial} />

      <div className="mt-8 max-w-4xl">
        <ToolFinder
          tasks={tasks}
          tools={finderTools}
          extras={finderExtras}
          popular={popularTaskSlugs}
          initialTask={task.slug}
        />
      </div>

      {others.length > 0 && (
        <section aria-labelledby="other-tasks" className="mt-14 border-t border-line pt-10">
          <h2 id="other-tasks" className="text-xl font-bold">
            More {taskCategoryLabels[task.category].toLowerCase()} tasks
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
            {others.map((t) => (
              <li key={t.slug}>
                <Link href={`/tool-finder/${t.slug}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
                  {t.title}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2">
            <Link href="/tool-finder" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">
              See all tasks in the AI Tool Finder
            </Link>
          </p>
        </section>
      )}
    </Container>
  );
}
