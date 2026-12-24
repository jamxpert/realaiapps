// One address for every page: https://realaiapps.com (no www, no http), plus a few removed pages
// that now live at a new address. Used by the Worker (worker/index.ts) before it serves a file.
// Pure, so it can be tested.
import { site } from "../data/site.ts";

const canonical = new URL(site.url);

/**
 * Removed reviews that have a live article about the same tool. Only while the reviews section is
 * switched off: when it comes back, the reviews are served again. Reviews not listed here stay 404.
 * Approved by the site owner, December 2026.
 */
export const movedReviews: Readonly<Record<string, string>> = {
  "/reviews/chatgpt-review": "/blog/is-chatgpt-paid-plan-worth-it",
  "/reviews/lovable-review": "/blog/build-website-with-ai-vibe-coding",
};

const moved: Readonly<Record<string, string>> = site.features.reviews ? {} : movedReviews;

function isOurHost(host: string): boolean {
  return host === canonical.hostname || host === `www.${canonical.hostname}`;
}

/**
 * The address to send a visitor to, or null when the request is already on the canonical
 * address. Path and query are kept, so every old link lands on the same page in one redirect.
 * Hosts other than the site's own (localhost, wrangler dev) are left alone.
 */
export function canonicalRedirect(requestUrl: URL): string | null {
  const host = requestUrl.hostname.toLowerCase();
  if (!isOurHost(host)) return null;
  if (host === canonical.hostname && requestUrl.protocol === canonical.protocol) return null;
  return `${canonical.origin}${requestUrl.pathname}${requestUrl.search}`;
}

/**
 * Everything the Worker redirects, in a single hop: a moved page goes straight to its new
 * address on the canonical host (308), and any other www or http request to the canonical
 * host (301).
 */
export function siteRedirect(requestUrl: URL): { location: string; status: 301 | 308 } | null {
  if (!isOurHost(requestUrl.hostname.toLowerCase())) return null;
  const path = requestUrl.pathname.replace(/\/+$/, "") || "/";
  const newPath = moved[path];
  if (newPath) return { location: `${canonical.origin}${newPath}${requestUrl.search}`, status: 308 };
  const location = canonicalRedirect(requestUrl);
  return location ? { location, status: 301 } : null;
}
