import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { FinderTool } from "@/lib/tool-finder";
import { toolLink } from "@/lib/tool-utils";
import { Badge } from "./Badge";
import { ToolLinkButton } from "./ToolLinkButton";

interface FinderResultCardProps {
  tool: FinderTool;
  /** The pick's rank in the task. Missing for "Closest matches". */
  rank?: number;
  /** Why this tool fits the task, from data/tasks.json. */
  reason?: string;
}

/** One tool in the AI Tool Finder's results. Every fact comes from the tool's data. */
export function FinderResultCard({ tool, rank, reason }: FinderResultCardProps) {
  const link = toolLink(tool);
  return (
    <article className="flex h-full gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5 card-hover">
      {rank !== undefined && (
        <p className="flex size-9 shrink-0 items-center justify-center rounded-full bg-button text-base font-extrabold text-white">
          <span className="sr-only">Pick number </span>
          {rank}
        </p>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="text-lg font-bold">
          <Link href={`/tools/${tool.slug}`} className="hover:text-accent hover:underline">
            {tool.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">{tool.shortDescription}</p>
        {reason && (
          <p className="mt-3">
            <span className="font-semibold">Why: </span>
            {reason}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge tone={tool.freePlan ? "accent" : "neutral"}>{tool.freePlan ? "Free plan" : "No free plan"}</Badge>
          {tool.bestForBeginners && <Badge>Beginner friendly</Badge>}
          {tool.worksOnMobile && <Badge>Works on mobile</Badge>}
        </div>
        <p className="mt-3 text-sm">
          <span className="text-muted">Paid from: </span>
          {tool.cheapestPaidPlan}
        </p>
        <p className="text-xs text-muted">Prices checked on {formatDate(tool.priceCheckedOn)}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <ToolLinkButton tool={tool} className="min-h-11">
            Visit {tool.name}
          </ToolLinkButton>
          {tool.reviewSlug && (
            <Link
              href={`/reviews/${tool.reviewSlug}`}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline"
            >
              Read review<span className="sr-only"> of {tool.name}</span>
            </Link>
          )}
        </div>
        {link.isAffiliate && <p className="mt-2 text-xs text-muted">Affiliate link</p>}
      </div>
    </article>
  );
}
