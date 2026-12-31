import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is built ahead of time into plain files in out/, which Cloudflare serves
  // (see wrangler.jsonc). No server runs, so security headers live in public/_headers.
  output: "export",
  poweredByHeader: false,
  experimental: {
    // Put the CSS in the HTML, so the first paint doesn't wait for a separate stylesheet.
    // This makes the raw HTML large (home page about 286 KB, because the 57 KB stylesheet
    // appears three times), but Brotli compresses the copies away: the download is the same
    // as with a separate CSS file. In an A/B test on slow mobile (January 2027) the first
    // visit showed content about 0.2 s sooner with inlining on (median LCP 2.72 s vs 2.94 s).
    inlineCss: true,
  },
  images: {
    // A static site has no image server, so images are served as they are.
    // Keep cover images small (WebP or compressed PNG, about 1200px wide).
    unoptimized: true,
  },
};

export default nextConfig;
