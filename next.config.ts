import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is built ahead of time into plain files in out/, which Cloudflare serves
  // (see wrangler.jsonc). No server runs, so security headers live in public/_headers.
  output: "export",
  poweredByHeader: false,
  // inlineCss is off on purpose. It copied the whole stylesheet (about 57 KB) into every page three
  // times (a <style> tag plus twice in the React payload), which made the home page HTML about
  // 285 KB. As a normal file the CSS is downloaded once and then cached for every page.
  images: {
    // A static site has no image server, so images are served as they are.
    // Keep cover images small (WebP or compressed PNG, about 1200px wide).
    unoptimized: true,
  },
};

export default nextConfig;
