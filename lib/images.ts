import fs from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";

export interface ImageInfo {
  /** The original file. Used in search-result data (structured data). */
  src: string;
  width: number;
  height: number;
  /** A much smaller WebP copy at the same size, if scripts/optimize-images.mjs made one. */
  webp?: string;
  /** A 768px-wide WebP copy for article cards, if one was made. */
  card?: string;
}

const publicFile = (src: string) => path.join(process.cwd(), "public", src);
const ifExists = (src: string) => (fs.existsSync(publicFile(src)) ? src : undefined);

const cache = new Map<string, ImageInfo>();

/**
 * Reads the size of an image in /public, so next/image can reserve its space
 * (no layout shift). A missing file fails the build with the file that used it.
 */
export function getImageInfo(src: string, usedIn: string): ImageInfo {
  const cached = cache.get(src);
  if (cached) return cached;

  if (!src.startsWith("/")) {
    throw new Error(`${usedIn}: image path "${src}" must start with "/" (for example /images/my-article/shot.png)`);
  }
  const file = publicFile(src);
  if (!fs.existsSync(file)) {
    throw new Error(`${usedIn}: image "${src}" not found. Put the file at public${src}`);
  }
  const { width, height } = imageSize(fs.readFileSync(file));
  if (!width || !height) throw new Error(`${usedIn}: could not read the size of "${src}"`);

  const base = src.replace(/\.(png|jpe?g)$/i, "");
  const hasCopies = base !== src;
  const info: ImageInfo = {
    src,
    width,
    height,
    webp: hasCopies ? ifExists(`${base}.webp`) : undefined,
    card: hasCopies ? ifExists(`${base}-768.webp`) : undefined,
  };
  cache.set(src, info);
  return info;
}
