// Runs the publish gate (lib/publish-gate.ts) over every article in content/.
//
//   npm run check:content   Lists articles that fail. Exits with code 1 if any article with
//                           draft: false fails, so you notice before you push.
//   --report                (used by prebuild) Prints one line per article the live build will
//                           skip, with the reasons, and always exits with code 0.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { site } from "../data/site.ts";
import { publishIssues, realAuthorIds } from "../lib/publish-gate.ts";

const root = process.cwd();
const reportOnly = process.argv.includes("--report");

// Must match typeConfig folders and the switchable sections in lib/content.ts.
const folders: Record<string, string> = {
  blog: "blog",
  reviews: "review",
  lists: "list",
  comparisons: "comparison",
  tutorials: "tutorial",
};
const sectionOn: Record<string, boolean> = {
  review: site.features.reviews,
  comparison: site.features.comparisons,
};

const authorsFile = path.join(root, "data/authors.json");
const authorIds = realAuthorIds(fs.existsSync(authorsFile) ? JSON.parse(fs.readFileSync(authorsFile, "utf8")) : []);

let live = 0;
const skipped: { file: string; issues: string[]; draft: boolean }[] = [];
const sectionOff: string[] = [];

for (const [folder, type] of Object.entries(folders)) {
  const dir = path.join(root, "content", folder);
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith(".mdx")).sort()) {
    const file = `content/${folder}/${name}`;
    const { data, content } = matter(fs.readFileSync(path.join(root, file), "utf8"));
    if (sectionOn[type] === false) {
      sectionOff.push(file);
      continue;
    }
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
    if (issues.length === 0) live++;
    else skipped.push({ file, issues, draft: data.draft === true });
  }
}

const label = reportOnly ? "[publish gate] skipped" : "NOT PUBLISHABLE";
for (const { file, issues } of skipped) console.log(`${label} ${file}: ${issues.join("; ")}`);
console.log(
  `[publish gate] ${live} live, ${skipped.length} held back, ${sectionOff.length} in switched-off sections (${Object.entries(sectionOn)
    .filter(([, on]) => !on)
    .map(([type]) => type)
    .join(", ") || "none"}).`,
);

const notDraftFailures = skipped.filter((s) => !s.draft).length;
if (!reportOnly && notDraftFailures > 0) {
  console.error(`${notDraftFailures} article(s) with draft: false fail the publish gate.`);
  process.exit(1);
}
