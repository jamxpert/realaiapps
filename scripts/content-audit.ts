// Content audit: checks every MDX article against the publish rules and lists thin generated pages.
// Prints a summary and writes content-audit.md at the repo root. Changes nothing else.
// Run: npm run audit:content
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();

// The publish rules from the brief. Phase 2 moves these into data/site.ts (contentRules).
const rules = {
  minWords: { review: 1200, list: 900, comparison: 900, tutorial: 800, "tutorial:roman-urdu": 700, blog: 800 } as Record<string, number>,
  minImages: { review: 2, tutorial: 2, other: 1 } as Record<string, number>,
  minEditorialWords: 150,
  minTrustPageWords: 150,
};

const placeholderChecks: { label: string; test: (body: string) => boolean }[] = [
  ...["[ADD YOUR EXPERIENCE", "[SCREENSHOT", "[VERIFY", "[AFFILIATE LINK", "[INTERNAL LINK", "coming soon", "haven't finished", "will be added", "lorem"].map(
    (p) => ({ label: p, test: (b: string) => b.toLowerCase().includes(p.toLowerCase()) }),
  ),
  { label: "TODO", test: (b: string) => /\bTODO\b/.test(b) },
];

interface Row {
  file: string;
  type: string;
  language: string;
  publishedAt: string;
  draft: boolean;
  words: number;
  images: number;
  placeholders: string[];
  reasons: string[];
  authorOnly: boolean;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "_templates") walk(p, out);
    } else if (e.name.endsWith(".mdx")) out.push(p);
  }
  return out;
}

/** Words in the body, without code blocks, comments, MDX component tags or Markdown syntax. */
function countWords(body: string): number {
  const text = body
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|~-]/g, " ");
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,]*/gu) ?? []).length;
}

const countImages = (body: string) => (body.match(/<Screenshot\b/g) ?? []).length + (body.match(/!\[/g) ?? []).length;

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
}

const authorsFile = "data/authors.json";
const authorIds = new Set<string>();
if (fs.existsSync(path.join(ROOT, authorsFile))) {
  const list = readJson(authorsFile) as { id?: string; name?: string }[];
  for (const a of list) if (a.id && a.name && !JSON.stringify(a).includes("REPLACE_ME")) authorIds.add(a.id);
}

// ---------- Articles ----------
const rows: Row[] = [];
for (const abs of walk(path.join(ROOT, "content")).sort()) {
  const file = path.relative(ROOT, abs).split(path.sep).join("/");
  const { data, content } = matter(fs.readFileSync(abs, "utf8"));
  const type = String(data.type ?? "?");
  const language = String(data.language ?? "?");
  const published = data.publishedAt instanceof Date ? data.publishedAt.toISOString().slice(0, 10) : String(data.publishedAt ?? "");
  const draft = data.draft === true;
  const words = countWords(content);
  const images = countImages(content);
  const placeholders = placeholderChecks.filter((c) => c.test(content)).map((c) => c.label);

  const reasons: string[] = [];
  if (draft) reasons.push("draft: true");
  if (placeholders.length) reasons.push(`placeholders: ${placeholders.join(", ")}`);
  const minWords = rules.minWords[`${type}:${language}`] ?? rules.minWords[type] ?? 0;
  if (words < minWords) reasons.push(`${words} words (needs ${minWords})`);
  const minImages = rules.minImages[type] ?? rules.minImages.other ?? 1;
  if (images < minImages) reasons.push(`${images} body images (needs ${minImages})`);
  if (type === "review") {
    if (data.tested !== true) reasons.push("tested is not true");
    if (typeof data.verdict?.rating !== "number") reasons.push('no rating (page shows "Rating coming soon")');
  }
  const contentReasons = reasons.length;
  if (!authorIds.has(String(data.author ?? ""))) reasons.push(`author "${String(data.author ?? "")}" is not a real author in ${authorsFile}`);

  rows.push({ file, type, language, publishedAt: published, draft, words, images, placeholders, reasons, authorOnly: contentReasons === 0 && reasons.length > 0 });
}

// ---------- Generated pages ----------
function listOf(json: unknown, key: string): Record<string, unknown>[] {
  if (Array.isArray(json)) return json as Record<string, unknown>[];
  const inner = (json as Record<string, unknown>)[key];
  return Array.isArray(inner) ? (inner as Record<string, unknown>[]) : [];
}
function editorialWords(entry: Record<string, unknown>): number {
  const ed = entry.editorial as { intro?: unknown } | undefined;
  return typeof ed?.intro === "string" ? countWords(ed.intro) : 0;
}
const tools = fs
  .readdirSync(path.join(ROOT, "data/tools"))
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => listOf(readJson(`data/tools/${f}`), "tools"));
const tasks = listOf(readJson("data/tasks.json"), "tasks");
const prompts = listOf(readJson("data/prompts.json"), "prompts");
const generated = [
  { route: "/tools/[slug]", items: tools },
  { route: "/tool-finder/[task]", items: tasks },
  { route: "/prompt-generator/[slug]", items: prompts },
].map(({ route, items }) => {
  const withEditorial = items.filter((i) => editorialWords(i) >= rules.minEditorialWords);
  return { route, total: items.length, editorial: withEditorial.map((i) => String(i.slug)), generatedOnly: items.length - withEditorial.length };
});

// ---------- Places in the code that link to or list reviews ----------
const codeFiles: string[] = [];
(function scan(dir: string) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) scan(rel);
    else if (/\.(ts|tsx)$/.test(e.name) && !e.name.includes(".test.")) codeFiles.push(rel);
  }
})("app");
for (const d of ["components", "lib"]) {
  (function scan(dir: string) {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) scan(rel);
      else if (/\.(ts|tsx)$/.test(e.name) && !e.name.includes(".test.")) codeFiles.push(rel);
    }
  })(d);
}
codeFiles.push("data/site.ts");
const reviewPattern = /\/reviews|reviewSlug|"review"|getArticles\(\)|Read reviews?/;
const reviewRefs: string[] = [];
for (const f of codeFiles.sort()) {
  fs.readFileSync(path.join(ROOT, f), "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (reviewPattern.test(line)) reviewRefs.push(`${f}:${i + 1}  ${line.trim().slice(0, 110)}`);
    });
}
const reviewToolLinks = tools.filter((t) => typeof t.reviewSlug === "string").map((t) => `${String(t.slug)} → /reviews/${String(t.reviewSlug)}`);

// ---------- Trust pages and visible "coming soon" text (from the last build in out/) ----------
const OUT = path.join(ROOT, "out");
const hasBuild = fs.existsSync(OUT);
function visibleText(html: string): string {
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html;
  return main
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ");
}
const trustPages = ["about", "contact", "privacy-policy", "terms"].map((p) => {
  const f = path.join(OUT, `${p}.html`);
  if (!fs.existsSync(f)) return { page: `/${p}`, words: -1, placeholders: [] as string[] };
  const text = visibleText(fs.readFileSync(f, "utf8"));
  return { page: `/${p}`, words: countWords(text), placeholders: placeholderChecks.filter((c) => c.test(text)).map((c) => c.label) };
});
const comingSoonPages: string[] = [];
if (hasBuild) {
  (function scan(dir: string) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) scan(p);
      else if (e.name.endsWith(".html")) {
        const text = visibleText(fs.readFileSync(p, "utf8")).toLowerCase();
        if (/coming soon|haven't finished|haven’t finished|will be added/.test(text)) {
          comingSoonPages.push("/" + path.relative(OUT, p).split(path.sep).join("/").replace(/(index)?\.html$/, "").replace(/\/$/, ""));
        }
      }
    }
  })(OUT);
}

// ---------- Report ----------
const ready = rows.filter((r) => r.reasons.length === 0);
const notReady = rows.filter((r) => r.reasons.length > 0);
const authorOnly = rows.filter((r) => r.authorOnly);
const byType = new Map<string, { total: number; ready: number; readyExceptAuthor: number }>();
for (const r of rows) {
  const t = byType.get(r.type) ?? { total: 0, ready: 0, readyExceptAuthor: 0 };
  t.total++;
  if (r.reasons.length === 0) t.ready++;
  if (r.reasons.length === 0 || r.authorOnly) t.readyExceptAuthor++;
  byType.set(r.type, t);
}

const md: string[] = [];
md.push(`# Content audit`, ``, `Generated ${new Date().toISOString().slice(0, 10)} by \`npm run audit:content\`.`, ``);
md.push(`## Summary`, ``, `| Type | Articles | PUBLISH-READY | Ready except author |`, `|---|---|---|---|`);
for (const [type, t] of [...byType].sort()) md.push(`| ${type} | ${t.total} | ${t.ready} | ${t.readyExceptAuthor} |`);
md.push(`| **All** | ${rows.length} | ${ready.length} | ${ready.length + authorOnly.length} |`, ``);
md.push(`Rules: min words ${JSON.stringify(rules.minWords)}, min body images ${JSON.stringify(rules.minImages)}, reviews need \`tested: true\` and a numeric rating, author must exist in \`${authorsFile}\`${authorIds.size ? "" : " (file does not exist yet, so every article fails this rule)"}.`, ``);

md.push(`## Articles`, ``, `| Path | Type | Lang | Published | Draft | Words | Images | Placeholders | Verdict |`, `|---|---|---|---|---|---|---|---|---|`);
for (const r of rows) {
  md.push(
    `| ${r.file.replace(/^content\//, "")} | ${r.type} | ${r.language} | ${r.publishedAt} | ${r.draft ? "yes" : "no"} | ${r.words} | ${r.images} | ${r.placeholders.join(", ") || "-"} | ${r.reasons.length ? "NOT READY: " + r.reasons.join("; ") : "PUBLISH-READY"} |`,
  );
}

md.push(``, `## Generated pages`, ``, `| Route | Pages | With 150+ word editorial intro | Generated data only |`, `|---|---|---|---|`);
for (const g of generated) md.push(`| ${g.route} | ${g.total} | ${g.editorial.length} | ${g.generatedOnly} |`);

md.push(``, `## Code that links to or lists reviews`, ``, "```", ...reviewRefs, "```", ``);
md.push(`Tools with a reviewSlug (linked from tool pages and Tool Finder cards): ${reviewToolLinks.length}`, ``, ...reviewToolLinks.map((l) => `- ${l}`), ``);

md.push(`## Trust pages (from the last build in out/)`, ``, `| Page | Words | Placeholders |`, `|---|---|---|`);
for (const t of trustPages) md.push(`| ${t.page} | ${t.words < 0 ? "not built" : t.words}${t.words >= 0 && t.words < rules.minTrustPageWords ? " (under 150)" : ""} | ${t.placeholders.join(", ") || "-"} |`);
md.push(``, `## Built pages with "coming soon" style text`, ``, hasBuild ? `${comingSoonPages.length} pages` : "No build in out/. Run npm run build first.", ``, ...comingSoonPages.map((p) => `- ${p}`), ``);

fs.writeFileSync(path.join(ROOT, "content-audit.md"), md.join("\n"));

// Console: summary first, then the per-article table.
console.log(md.slice(0, md.indexOf(`## Articles`)).join("\n"));
console.log(`Not ready: ${notReady.length} of ${rows.length}`);
for (const r of rows) {
  console.log(`${r.reasons.length ? "NOT READY " : "READY     "} ${r.file.padEnd(62)} ${String(r.words).padStart(5)}w ${r.images}img  ${r.reasons.join("; ")}`);
}
for (const g of generated) console.log(`${g.route}: ${g.total} pages, ${g.editorial.length} with editorial, ${g.generatedOnly} generated only`);
console.log(`Review references in code: ${reviewRefs.length}. Pages with "coming soon" text: ${comingSoonPages.length}.`);
console.log(`Full report: content-audit.md`);
