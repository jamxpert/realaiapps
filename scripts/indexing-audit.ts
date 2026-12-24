// Indexing audit: which built pages Google may index, which carry noindex and why, and which
// articles are not built at all. Reads the last build in out/ (run "npm run build" first) and the
// article files, then writes indexing-audit.md at the repo root. Changes nothing else.
// Run: npm run audit:indexing
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { site } from "../data/site.ts";
import { movedReviews } from "../lib/canonical-host.ts";
import { contentRules, countWords, publishIssues, realAuthorIds } from "../lib/publish-gate.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const ORIGIN = site.url;

if (!fs.existsSync(path.join(OUT, "index.html"))) {
  console.error('No build found in out/. Run "npm run build" first.');
  process.exit(1);
}

// ---------- Built pages ----------

/** Every HTML page in out/ as its site path ("/", "/tools/canva"). */
function builtPages(dir = OUT, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "_next") builtPages(p, out);
    } else if (e.name.endsWith(".html")) {
      const rel = path.relative(OUT, p).split(path.sep).join("/").replace(/\.html$/, "");
      out.push(rel === "index" ? "/" : `/${rel.replace(/\/index$/, "")}`);
    }
  }
  return out;
}

function htmlFor(route: string): string {
  const file = route === "/" ? "index.html" : `${route.slice(1)}.html`;
  return fs.readFileSync(path.join(OUT, file), "utf8");
}

const sitemap = new Set(
  [...fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    (m[1] ?? "").replace(ORIGIN, "") || "/",
  ),
);

// ---------- Why a page is noindex ----------

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
}

interface WithEditorial {
  slug: string;
  editorial?: { intro?: string };
}

function editorialWords(list: WithEditorial[], slug: string): number {
  return countWords(list.find((x) => x.slug === slug)?.editorial?.intro ?? "");
}

const toolList: WithEditorial[] = fs
  .readdirSync(path.join(ROOT, "data/tools"))
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => {
    const data = readJson(`data/tools/${f}`);
    return (Array.isArray(data) ? data : (data as { tools: WithEditorial[] }).tools) as WithEditorial[];
  });

function asList(file: string, key: string): WithEditorial[] {
  const data = readJson(file);
  return (Array.isArray(data) ? data : (data as Record<string, WithEditorial[]>)[key] ?? []) as WithEditorial[];
}
const tasks = asList("data/tasks.json", "tasks");
const prompts = asList("data/prompts.json", "prompts");

const minIntro = contentRules.minEditorialWords;
const editorialReason = (what: string, words: number) =>
  `${what} has ${words} words of editorial intro (needs ${minIntro})`;

/** The rule behind a noindex tag, matching lib/indexing.ts and the page files. */
function noindexReason(route: string): string {
  if (route === "/search") return "Search results page: always noindex";
  if (route === "/404" || route === "/_not-found") return "Error page";
  if (/^\/blog(\/type\/[^/]+)?\/page\/\d+$/.test(route)) return "Blog page 2 or later: listing pages after the first are noindex";
  if (/^\/(blog(\/type\/[^/]+)?|best|tutorials|urdu)$/.test(route))
    return `Listing with fewer than ${contentRules.minListingArticles} live articles`;
  if (/^\/tools\/category\/[^/]+$/.test(route) || /^\/tools\/[^/]+\/alternatives$/.test(route) || route === "/tools/free")
    return "Tool landing page: contentRules.indexToolLandingPages is false in data/site.ts";
  const tool = route.match(/^\/tools\/([^/]+)$/);
  if (tool?.[1]) return editorialReason(`data/tools entry "${tool[1]}"`, editorialWords(toolList, tool[1]));
  const task = route.match(/^\/tool-finder\/([^/]+)$/);
  if (task?.[1]) return editorialReason(`data/tasks.json entry "${task[1]}"`, editorialWords(tasks, task[1]));
  const prompt = route.match(/^\/prompt-generator\/([^/]+)$/);
  if (prompt?.[1]) return editorialReason(`data/prompts.json entry "${prompt[1]}"`, editorialWords(prompts, prompt[1]));
  return "UNKNOWN RULE: check this page";
}

// ---------- Articles that are not built ----------

const folders: Record<string, { type: string; base: string }> = {
  blog: { type: "blog", base: "/blog" },
  reviews: { type: "review", base: "/reviews" },
  lists: { type: "list", base: "/best" },
  comparisons: { type: "comparison", base: "/compare" },
  tutorials: { type: "tutorial", base: "/tutorials" },
};
const sectionOn: Record<string, boolean> = { review: site.features.reviews, comparison: site.features.comparisons };
const authorIds = realAuthorIds(readJson("data/authors.json"));

interface ArticleRow {
  url: string;
  type: string;
  reason: string;
}
const articleUrls: { url: string; type: string }[] = [];
const notBuilt: ArticleRow[] = [];
const built = new Set(builtPages());

for (const [folder, { type, base }] of Object.entries(folders)) {
  const dir = path.join(ROOT, "content", folder);
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith(".mdx")).sort()) {
    const url = `${base}/${name.replace(/\.mdx$/, "")}`;
    articleUrls.push({ url, type });
    if (built.has(url)) continue;
    let reason: string;
    if (sectionOn[type] === false) reason = `Section "${type}" is switched off in data/site.ts`;
    else {
      const { data, content } = matter(fs.readFileSync(path.join(dir, name), "utf8"));
      const verdict = data.verdict as { rating?: unknown } | undefined;
      const issues = publishIssues(
        {
          type,
          language: String(data.language ?? ""),
          draft: data.draft === true,
          body: content,
          author: String(data.author ?? ""),
          tested: data.tested === true,
          rating: typeof verdict?.rating === "number" ? verdict.rating : null,
        },
        authorIds,
      );
      reason = issues.length > 0 ? `Publish gate: ${issues.join("; ")}` : "Passes the gate but is missing from out/: rebuild";
    }
    notBuilt.push({ url, type, reason });
  }
}

// ---------- Classify ----------

interface PageRow {
  route: string;
  inSitemap: boolean;
  canonical: string;
  reason?: string;
}
const indexable: PageRow[] = [];
const canonicalElsewhere: PageRow[] = [];
const noindex: PageRow[] = [];
const warnings: string[] = [];

for (const route of [...built].sort()) {
  if (route === "/404" || route === "/_not-found") continue;
  const html = htmlFor(route);
  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? "").replace(ORIGIN, "") || "/";
  const row: PageRow = { route, inSitemap: sitemap.has(route), canonical };
  if (/noindex/.test(robots)) {
    row.reason = noindexReason(route);
    noindex.push(row);
    if (row.inSitemap) warnings.push(`${route} is noindex but listed in the sitemap`);
    if (row.reason.startsWith("UNKNOWN")) warnings.push(`${route} is noindex for an unknown reason`);
  } else if (row.canonical !== route) {
    // Duplicates on purpose (blog tabs that repeat a section page): Google indexes the canonical.
    canonicalElsewhere.push(row);
    if (row.inSitemap) warnings.push(`${route} points its canonical at ${row.canonical} but is in the sitemap`);
  } else {
    indexable.push(row);
    if (!row.inSitemap) warnings.push(`${route} is indexable but missing from the sitemap`);
  }
}
for (const url of sitemap) if (!built.has(url)) warnings.push(`${url} is in the sitemap but was not built (404)`);

// Pages that must always be live and indexable.
const mustBeIndexed = ["/", "/tutorials", "/urdu", "/blog", "/best", "/about", "/contact", "/privacy-policy", "/terms", "/how-we-test"];
const indexableSet = new Set(indexable.map((r) => r.route));
for (const row of canonicalElsewhere) {
  if (!indexableSet.has(row.canonical)) warnings.push(`${row.route} points its canonical at ${row.canonical}, which is not indexable`);
}
// Redirected reviews must land on a live, indexable page.
const redirects = site.features.reviews ? [] : Object.entries(movedReviews);
for (const [from, to] of redirects) {
  if (!indexableSet.has(to)) warnings.push(`IMPORTANT: ${from} redirects to ${to}, which is not live and indexable`);
}
for (const route of mustBeIndexed) {
  if (!indexableSet.has(route)) warnings.push(`IMPORTANT: ${route} is not live and indexable`);
}
// Every built tutorial, blog post and best list must be indexable.
for (const { url, type } of articleUrls) {
  if (["tutorial", "blog", "list"].includes(type) && built.has(url) && !indexableSet.has(url)) {
    warnings.push(`IMPORTANT: published ${type} ${url} is noindex`);
  }
}

// ---------- Report ----------

const today = new Date().toISOString().slice(0, 10);
const yes = (b: boolean) => (b ? "yes" : "NO");
const lines: string[] = [
  "# Indexing audit",
  "",
  `Generated ${today} by \`npm run audit:indexing\` from the build in out/. Canonical origin: ${ORIGIN}.`,
  "",
  "## Summary",
  "",
  "| Group | Pages |",
  "|---|---|",
  `| Live and indexable | ${indexable.length} |`,
  `| Canonical points to another page | ${canonicalElsewhere.length} |`,
  `| Noindex | ${noindex.length} |`,
  `| Not built (404) | ${notBuilt.length} |`,
  `| Warnings | ${warnings.length} |`,
  "",
  "## Warnings",
  "",
  ...(warnings.length > 0 ? warnings.map((w) => `- ${w}`) : ["None. Every important page is live and indexable."]),
  "",
  "## Live and indexable",
  "",
  "| Page | In sitemap | Canonical |",
  "|---|---|---|",
  ...indexable.map((r) => `| ${r.route} | ${yes(r.inSitemap)} | ${r.canonical} |`),
  "",
  "## Canonical points to another page",
  "",
  "Built and crawlable, but Google is told to index the canonical page instead.",
  "",
  "| Page | Canonical |",
  "|---|---|",
  ...canonicalElsewhere.map((r) => `| ${r.route} | ${r.canonical} |`),
  "",
  "## Redirects",
  "",
  ...(redirects.length > 0
    ? ["| From | To (308) |", "|---|---|", ...redirects.map(([from, to]) => `| ${from} | ${to} |`)]
    : ["None."]),
  "",
  "Every www and http address also redirects (301) to the same path on the canonical origin.",
  "",
  "## Noindex",
  "",
];

// Group noindex pages by reason so the table stays readable.
const byReason = new Map<string, string[]>();
for (const r of noindex) {
  const key = r.reason?.replace(/"[^"]+"/, '"…"').replace(/has \d+ words/, "has too few words") ?? "";
  byReason.set(key, [...(byReason.get(key) ?? []), r.route]);
}
lines.push("| Rule | Pages | Examples |", "|---|---|---|");
for (const [reason, routes] of byReason) {
  lines.push(`| ${reason} | ${routes.length} | ${routes.slice(0, 4).join(", ")}${routes.length > 4 ? ", …" : ""} |`);
}
lines.push("", "<details><summary>Every noindex page</summary>", "", "| Page | Reason |", "|---|---|");
lines.push(...noindex.map((r) => `| ${r.route} | ${r.reason} |`), "", "</details>", "");

lines.push("## Not built (404)", "");
const offCounts = new Map<string, number>();
const gated = notBuilt.filter((r) => {
  if (!r.reason.startsWith("Section")) return true;
  offCounts.set(r.type, (offCounts.get(r.type) ?? 0) + 1);
  return false;
});
for (const [type, n] of offCounts) lines.push(`- ${n} ${type} articles: section switched off in data/site.ts`);
lines.push("", "| Page | Reason |", "|---|---|", ...gated.map((r) => `| ${r.url} | ${r.reason} |`), "");

lines.push(
  "<details><summary>Every article in a switched-off section</summary>",
  "",
  ...notBuilt.filter((r) => r.reason.startsWith("Section")).map((r) => `- ${r.url}`),
  "",
  "</details>",
  "",
);

fs.writeFileSync(path.join(ROOT, "indexing-audit.md"), lines.join("\n"));
console.log(
  `Indexing audit: ${indexable.length} indexable, ${noindex.length} noindex, ${notBuilt.length} not built, ${warnings.length} warning(s). Wrote indexing-audit.md`,
);
for (const w of warnings) console.log(`  ! ${w}`);
