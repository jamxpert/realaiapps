// Runs after `next build` (npm "postbuild").
//
// A static export always writes a file for every page, even one that calls notFound().
// Cloudflare would then serve that file with status 200. For a section switched off in
// data/site.ts (features), this deletes its files from out/, so its URLs return the real
// 404 page with a 404 status.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const outDir = path.join(root, "out");
const { site } = await import(pathToFileURL(path.join(root, "data/site.ts")).href);

/** Sections that can be switched off, and the top-level URL segment each one lives under. */
const sections = [
  { feature: "reviews", segment: "reviews" },
  { feature: "comparisons", segment: "compare" },
];

if (!fs.existsSync(outDir)) {
  throw new Error("scripts/remove-hidden-sections.mjs: out/ is missing. Run `npm run build` first.");
}

for (const { feature, segment } of sections) {
  if (site.features[feature]) continue;
  // out/reviews.html, out/reviews.txt, the out/reviews/ folder and the prefetch files for it.
  const targets = fs
    .readdirSync(outDir)
    .filter((name) => name === segment || name.startsWith(`${segment}.`) || name.startsWith(`__next.${segment}`));
  for (const name of targets) fs.rmSync(path.join(outDir, name), { recursive: true, force: true });
  console.log(`Section "${feature}" is off: removed ${targets.length} item(s) from out/ (${targets.join(", ") || "none"})`);
}

// A route with nothing to show gets one placeholder page, "section-off" (EMPTY_ROUTE_PARAM in
// lib/content.ts). Delete every copy, at any depth, so its URL is a real 404.
function removePlaceholders(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.name === "section-off" || entry.name.startsWith("section-off.")) {
      fs.rmSync(full, { recursive: true, force: true });
      console.log(`Removed the empty-route placeholder ${path.relative(outDir, full).replaceAll(path.sep, "/")}`);
    } else if (entry.isDirectory()) {
      removePlaceholders(full);
    }
  }
}
removePlaceholders(outDir);
