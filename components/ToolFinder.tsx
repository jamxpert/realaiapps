"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import type { FinderExtras } from "@/lib/finder-data";
import type { Task } from "@/lib/finder-validate";
import {
  type FinderFilters,
  type FinderMatch,
  type FinderTool,
  type TaskCategory,
  createFinder,
  handoffKey,
  noFilters,
  passesFilters,
  taskCategories,
  taskCategoryLabels,
} from "@/lib/tool-finder";
import { trackEvent } from "@/lib/analytics";
import { FinderResultCard } from "./FinderResultCard";


const placeholders = [
  "make a YouTube thumbnail",
  "write my CV",
  "edit a video for Reels",
  "voiceover for my video",
  "write a Fiverr gig",
  "make a presentation",
];

const filterLabels: Record<keyof FinderFilters, string> = {
  free: "Free plan only",
  beginner: "Good for beginners",
  mobile: "Works on mobile",
};
const filterKeys = Object.keys(filterLabels) as (keyof FinderFilters)[];
const filterParams: Record<keyof FinderFilters, string> = { free: "free", beginner: "beginner", mobile: "mobile" };

interface ToolFinderProps {
  tasks: Task[];
  tools: FinderTool[];
  extras: FinderExtras;
  popular: readonly string[];
  /** On /tool-finder/[task]: the task shown before the visitor does anything. */
  initialTask?: string;
}

/** Reads ?task= and the filters from the address bar. Only runs in the browser. */
function UrlState({ onLoad }: { onLoad: (task: string | null, filters: FinderFilters) => void }) {
  const params = useSearchParams();
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    onLoad(params.get("task"), {
      free: params.get("free") === "1",
      beginner: params.get("beginner") === "1",
      mobile: params.get("mobile") === "1",
    });
  }, [params, onLoad]);
  return null;
}

export function ToolFinder({ tasks, tools, extras, popular, initialTask }: ToolFinderProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | undefined>(initialTask);
  const [category, setCategory] = useState<TaskCategory | undefined>(undefined);
  const [filters, setFilters] = useState<FinderFilters>(noFilters);
  const [urlLoaded, setUrlLoaded] = useState(false);
  const [placeholder, setPlaceholder] = useState(0);
  const inputId = useId();
  const resultsRef = useRef<HTMLDivElement>(null);

  const finder = useMemo(() => createFinder(tasks, tools), [tasks, tools]);
  const taskBySlug = useMemo(() => new Map(tasks.map((t) => [t.slug, t])), [tasks]);
  const toolBySlug = useMemo(() => new Map(tools.map((t) => [t.slug, t])), [tools]);

  const deferredQuery = useDeferredValue(query);
  const match = useMemo(() => (deferredQuery.trim() ? finder(deferredQuery) : null), [finder, deferredQuery]);

  // The task on screen: from the search when there is one, otherwise the chosen task.
  const shownTask = match ? (match.kind === "task" ? taskBySlug.get(match.task) : undefined) : selected ? taskBySlug.get(selected) : undefined;

  // A search typed on the home page arrives through sessionStorage, so it never goes in the URL.
  useEffect(() => {
    try {
      const handoff = window.sessionStorage.getItem(handoffKey);
      if (handoff) {
        window.sessionStorage.removeItem(handoffKey);
        setQuery(handoff);
      }
    } catch {
      // Storage blocked: the visitor just types the search again.
    }
  }, []);

  // Count searches in analytics (when it is on): only what kind of result and the task slug, never the text.
  const matchKey = match ? (match.kind === "task" ? `task:${match.task}` : match.kind) : "";
  useEffect(() => {
    if (!matchKey) return;
    // Wait until the visitor stops typing, so one search is one event.
    const timer = setTimeout(() => {
      const [result, task] = matchKey.split(":");
      if (result === "task" || result === "tools" || result === "none") trackEvent({ name: "tool_finder_search", params: { result, task } });
    }, 1500);
    return () => clearTimeout(timer);
  }, [matchKey]);

  // Rotate example searches in the empty box.
  useEffect(() => {
    if (query) return;
    const timer = setInterval(() => setPlaceholder((i) => (i + 1) % placeholders.length), 2500);
    return () => clearInterval(timer);
  }, [query]);

  // Keep the task and filters in the address bar so results can be shared. The typed text never goes there.
  useEffect(() => {
    if (!urlLoaded) return;
    const params = new URLSearchParams();
    if (shownTask && shownTask.slug !== initialTask) params.set("task", shownTask.slug);
    for (const key of filterKeys) if (filters[key]) params.set(filterParams[key], "1");
    const search = params.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, [urlLoaded, shownTask, filters, initialTask]);

  const loadFromUrl = useMemo(
    () => (task: string | null, urlFilters: FinderFilters) => {
      if (task && taskBySlug.has(task)) setSelected(task);
      setFilters(urlFilters);
      setUrlLoaded(true);
    },
    [taskBySlug],
  );

  function pickTask(slug: string) {
    setSelected(slug);
    setQuery("");
    // On phones the results are below the fold; bring them into view.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const categoryTasks = category ? tasks.filter((t) => t.category === category) : [];

  return (
    <div>
      <Suspense fallback={null}>
        <UrlState onLoad={loadFromUrl} />
      </Suspense>

      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor={inputId} className="block font-semibold">
          What do you want to do?
          <span className="block text-sm font-normal text-muted">Describe your task in a few words</span>
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`e.g. ${placeholders[placeholder] ?? placeholders[0]}`}
          autoComplete="off"
          enterKeyHint="search"
          className="mt-2 h-14 w-full rounded-xl border border-line bg-surface px-4 text-lg placeholder:text-muted focus:border-accent"
        />
      </form>

      <div className="mt-5">
        <p className="text-sm font-semibold text-muted" id={`${inputId}-cats`}>
          Or choose a category
        </p>
        <ul aria-labelledby={`${inputId}-cats`} className="mt-2 flex flex-wrap gap-2">
          {taskCategories.map((c) => (
            <li key={c}>
              <button
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(category === c ? undefined : c)}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${
                  category === c ? "border-button bg-button text-white" : "border-line bg-surface hover:border-accent"
                }`}
              >
                {taskCategoryLabels[c]}
              </button>
            </li>
          ))}
        </ul>
        {category && (
          <ul aria-label={`${taskCategoryLabels[category]} tasks`} className="mt-3 flex flex-wrap gap-2">
            {categoryTasks.map((t) => (
              <li key={t.slug}>
                <TaskButton task={t} onPick={pickTask} active={shownTask?.slug === t.slug} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-muted">Filters</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {filterKeys.map((key) => (
            <label
              key={key}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold has-checked:border-accent has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
            >
              <input
                type="checkbox"
                checked={filters[key]}
                onChange={(e) => setFilters({ ...filters, [key]: e.target.checked })}
                className="size-4 accent-button"
              />
              {filterLabels[key]}
            </label>
          ))}
        </div>
      </fieldset>

      <div ref={resultsRef} className="mt-8 scroll-mt-24">
        <Results
          query={deferredQuery.trim()}
          match={match}
          task={shownTask}
          filters={filters}
          onClearFilters={() => setFilters(noFilters)}
          onPick={pickTask}
          taskBySlug={taskBySlug}
          toolBySlug={toolBySlug}
          extras={extras}
          popular={popular}
          pageTask={initialTask}
        />
      </div>
    </div>
  );
}

function TaskButton({ task, onPick, active = false }: { task: Task; onPick: (slug: string) => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onPick(task.slug)}
      aria-pressed={active}
      className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm ${
        active ? "border-accent text-accent" : "border-line bg-surface hover:border-accent"
      }`}
    >
      <span className="block font-semibold">{task.title}</span>
    </button>
  );
}

interface ResultsProps {
  query: string;
  match: FinderMatch | null;
  task: Task | undefined;
  filters: FinderFilters;
  onClearFilters: () => void;
  onPick: (slug: string) => void;
  taskBySlug: Map<string, Task>;
  toolBySlug: Map<string, FinderTool>;
  extras: FinderExtras;
  popular: readonly string[];
  /** The task in the page's own heading, if any, so it isn't repeated. */
  pageTask?: string;
}

function Results(props: ResultsProps) {
  const { query, match, task, filters, onClearFilters, onPick, taskBySlug, toolBySlug, extras, popular, pageTask } = props;
  const popularTasks = popular.flatMap((slug) => {
    const t = taskBySlug.get(slug);
    return t ? [t] : [];
  });

  let announcement = "";
  let body: ReactNode;

  if (task) {
    const picks = task.picks.flatMap((p) => {
      const tool = toolBySlug.get(p.tool);
      return tool ? [{ ...p, tool }] : [];
    });
    const shown = picks.filter((p) => passesFilters(p.tool, filters));
    const alsoMatches = match?.kind === "task" ? match.alsoMatches.flatMap((s) => taskBySlug.get(s) ?? []) : [];
    const related = extras.related[task.slug] ?? [];
    announcement =
      shown.length > 0
        ? `${shown.length} ${shown.length === 1 ? "tool" : "tools"} for ${task.title}`
        : `No tools for ${task.title} match your filters`;

    body = (
      <>
        {task.slug === pageTask ? (
          <h2 className="text-2xl font-extrabold tracking-tight">Our ranked picks</h2>
        ) : (
          <h2 className="text-2xl font-extrabold tracking-tight">Best AI tools to {lowerFirst(task.title)}</h2>
        )}

        {alsoMatches.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">Did you mean:</span>
            {alsoMatches.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => onPick(t.slug)}
                className="min-h-11 rounded-full border border-line bg-surface px-4 font-semibold hover:border-accent"
              >
                {t.title}?
              </button>
            ))}
          </div>
        )}

        {shown.length > 0 ? (
          <ol className="mt-5 grid gap-4 lg:grid-cols-2">
            {shown.map((p) => (
              <li key={p.tool.slug}>
                <FinderResultCard tool={p.tool} rank={p.rank} reason={p.reason} />
              </li>
            ))}
          </ol>
        ) : (
          <FiltersRemovedAll onClearFilters={onClearFilters} />
        )}

        {task.promptTemplate && (
          <p className="mt-6 rounded-2xl border border-line bg-surface p-4">
            <span className="font-semibold">Ready-made prompt for this task: </span>
            <Link href={`/prompt-generator/${task.promptTemplate}`} className="font-semibold text-accent hover:underline">
              {extras.promptTitles[task.promptTemplate] ?? "Open the prompt generator"} prompt generator
            </Link>
          </p>
        )}

        {related.length > 0 && (
          <div className="mt-6">
            <h3 className="font-bold">Related guides</h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {related.map((a) => (
                <li key={a.url}>
                  <Link
                    href={a.url}
                    className="flex min-h-11 flex-col justify-center rounded-xl border border-line bg-surface px-4 py-2 hover:border-accent"
                  >
                    <span className="text-xs font-semibold text-muted">{a.label}</span>
                    <span className="font-semibold">{a.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  } else if (match?.kind === "tools") {
    const all = match.tools.flatMap((s) => toolBySlug.get(s) ?? []);
    const shown = all.filter((t) => passesFilters(t, filters));
    announcement = shown.length > 0 ? `${shown.length} closest matches` : "No closest matches with your filters";
    body = (
      <>
        <h2 className="text-2xl font-extrabold tracking-tight">Closest matches</h2>
        <p className="text-muted">We don&apos;t have a ready answer for this task yet, but these tools come closest.</p>
        {shown.length > 0 ? (
          <ul className="mt-5 grid gap-4 lg:grid-cols-2">
            {shown.map((t) => (
              <li key={t.slug}>
                <FinderResultCard tool={t} />
              </li>
            ))}
          </ul>
        ) : (
          <FiltersRemovedAll onClearFilters={onClearFilters} />
        )}
      </>
    );
  } else if (match?.kind === "none") {
    announcement = `No match for ${query}`;
    body = (
      <div className="rounded-2xl border border-dashed border-line p-6 text-center">
        <h2 className="text-xl font-bold">We couldn&apos;t find a match</h2>
        <p className="mt-2 text-muted">
          Try other words, like &quot;logo&quot; or &quot;video edit&quot;, or pick a popular task.
        </p>
        <TaskList tasks={popularTasks} onPick={onPick} className="mt-4 justify-center" />
        <p className="mt-4 text-sm">
          <Link href="/tools" className="font-semibold text-accent hover:underline">
            Browse all AI tools
          </Link>
        </p>
      </div>
    );
  } else {
    body = (
      <div>
        <h2 className="text-lg font-bold">Popular tasks</h2>
        <TaskList tasks={popularTasks} onPick={onPick} className="mt-3" />
      </div>
    );
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {body}
    </>
  );
}

function TaskList({ tasks, onPick, className = "" }: { tasks: Task[]; onPick: (slug: string) => void; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {tasks.map((t) => (
        <li key={t.slug}>
          <TaskButton task={t} onPick={onPick} />
        </li>
      ))}
    </ul>
  );
}

function FiltersRemovedAll({ onClearFilters }: { onClearFilters: () => void }) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-line p-5">
      <p>None of the picks match all your filters.</p>
      <button
        type="button"
        onClick={onClearFilters}
        className="mt-3 min-h-11 rounded-lg bg-button px-4 font-semibold text-white hover:bg-button-hover"
      >
        Turn off filters
      </button>
    </div>
  );
}

function lowerFirst(text: string): string {
  // Keep words like "CV", "YouTube" and "AI" as they are.
  return /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}
