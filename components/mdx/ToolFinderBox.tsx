import Link from "next/link";
import type { Task } from "@/lib/finder-validate";
import { formatDate } from "@/lib/format";
import type { FinderTool } from "@/lib/tool-finder";
import { Badge } from "../Badge";

interface ToolFinderBoxProps {
  task: Task;
  /** The task's picks, best first, with their tool data. */
  picks: { rank: number; reason: string; tool: FinderTool }[];
  promptTitle?: string;
}

/** <ToolFinderBox task="..." /> in articles: a task's ranked picks, short, with a link to the full finder. */
export function ToolFinderBox({ task, picks, promptTitle }: ToolFinderBoxProps) {
  const lower = /^[A-Z][a-z]/.test(task.title) ? task.title.charAt(0).toLowerCase() + task.title.slice(1) : task.title;
  return (
    <aside aria-label={`Best AI tools to ${lower}`} className="not-prose my-8 rounded-2xl border border-line bg-surface p-5 card-hover">
      <p className="text-xs font-semibold tracking-wide text-accent uppercase">AI Tool Finder</p>
      <p className="mt-1 text-lg font-bold">Best AI tools to {lower}</p>
      <ol className="mt-4 space-y-4">
        {picks.map(({ rank, reason, tool }) => (
          <li key={tool.slug} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-button text-sm font-bold text-white">
              <span className="sr-only">Pick number </span>
              {rank}
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <Link href={`/tools/${tool.slug}`} className="font-bold hover:text-accent hover:underline">
                  {tool.name}
                </Link>
                <Badge tone={tool.freePlan ? "accent" : "neutral"}>{tool.freePlan ? "Free plan" : "No free plan"}</Badge>
              </p>
              <p className="mt-0.5 text-sm">{reason}</p>
              <p className="mt-0.5 text-xs text-muted">
                Paid from {tool.cheapestPaidPlan} · checked {formatDate(tool.priceCheckedOn)}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
        <Link href={`/tool-finder/${task.slug}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
          See all picks and filters
        </Link>
        {task.promptTemplate && promptTitle && (
          <Link href={`/prompt-generator/${task.promptTemplate}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
            {promptTitle} prompt generator
          </Link>
        )}
      </p>
    </aside>
  );
}
