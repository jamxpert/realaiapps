// Makes fast WebP copies of every cover image in public/images, next to the original:
//   cover.png  ->  cover.webp      (same size, for the top of the article page)
//              ->  cover-768.webp  (768px wide, for article cards in lists)
// The original PNG stays: it is still used for search results and social sharing.
// Run after adding or changing a cover:  node scripts/optimize-images.mjs
// Only files that are missing or older than their PNG are rebuilt.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.join(process.cwd(), "public", "images");
const CARD_WIDTH = 768;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const isStale = (out, src) => !fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs;

let made = 0;
for (const file of walk(root)) {
  if (!/(^|[\\/])cover\.(png|jpe?g)$/i.test(file)) continue;
  const base = file.replace(/\.(png|jpe?g)$/i, "");
  const full = `${base}.webp`;
  const card = `${base}-${CARD_WIDTH}.webp`;
  if (isStale(full, file)) {
    await sharp(file).webp({ quality: 80 }).toFile(full);
    made++;
  }
  if (isStale(card, file)) {
    await sharp(file).resize({ width: CARD_WIDTH, withoutEnlargement: true }).webp({ quality: 78 }).toFile(card);
    made++;
  }
}
console.log(`optimize-images: ${made} file(s) written`);
