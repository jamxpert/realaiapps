export interface NavLink {
  label: string;
  href: string;
}

/** A header menu item: a link, or a small menu of links (shown as a dropdown on desktop). */
export interface NavItem extends NavLink {
  children?: NavLink[];
}

/**
 * Site sections that can be switched off. When a section is off, its pages are not built
 * (they return a real 404), and it disappears from menus, listings, search, RSS and the sitemap.
 */
const features = {
  // Reviews stay hidden until they have hands-on testing. Even when this is true, only reviews
  // with `tested: true` in their frontmatter are published.
  reviews: false,
  // Comparisons are hidden for now, to be rewritten later.
  comparisons: false,
};

/** Menu links of sections that are switched off. */
const hiddenHrefs = new Set([...(features.reviews ? [] : ["/reviews"]), ...(features.comparisons ? [] : ["/compare"])]);

// Tutorials and articles first: they are the site's main content.
const allNav: NavItem[] = [
  { label: "Tutorials", href: "/tutorials" },
  { label: "Urdu Guides", href: "/urdu" },
  { label: "Blog", href: "/blog" },
  { label: "Best Tools", href: "/best" },
  { label: "Reviews", href: "/reviews" },
  { label: "Compare", href: "/compare" },
  {
    label: "Free Tools",
    href: "/tool-finder",
    children: [
      { label: "AI Tool Finder", href: "/tool-finder" },
      { label: "Prompt Generator", href: "/prompt-generator" },
    ],
  },
  { label: "Tools", href: "/tools" },
];

const nav = allNav.filter((item) => !hiddenHrefs.has(item.href));

const footerNav: NavLink[] = [
  { label: "Free AI Tools", href: "/tools/free" },
  { label: "About", href: "/about" },
  { label: "How We Test", href: "/how-we-test" },
  { label: "Contact", href: "/contact" },
  { label: "Advertise", href: "/advertise" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms", href: "/terms" },
  { label: "Affiliate Disclosure", href: "/affiliate-disclosure" },
];

// Full profile URLs. Links with an empty href are not shown in the footer.
const social: NavLink[] = [
  { label: "YouTube", href: "" },
  { label: "TikTok", href: "" },
];

/** Site-wide settings. */
export const site = {
  name: "RealAIApps",
  // Other ways people type the name. Used as alternateName in the site schema so Google links them to this site.
  alternateNames: ["Real AI Apps", "RealAIApps.com", "Real AI App"],
  url: "https://realaiapps.com",
  tagline: "AI apps that do real work.",
  description:
    "Step-by-step AI tool tutorials, guides and best-tools lists in English and Roman Urdu.",
  email: "realaiappscheck@gmail.com",
  features,
  nav,
  footerNav,
  social,

  /**
   * The publish gate (lib/publish-gate.ts). An article is published only when it passes every rule.
   * In development, an article that fails shows a red banner listing what is missing.
   * Check everything with `npm run check:content`.
   */
  contentRules: {
    // Minimum words in the body (code blocks, component tags and Markdown syntax don't count).
    // "tutorial:roman-urdu" overrides "tutorial" for Roman Urdu tutorials.
    minWords: {
      review: 1200,
      list: 900,
      comparison: 900,
      tutorial: 800,
      "tutorial:roman-urdu": 700,
      blog: 800,
    } as Record<string, number>,
    // Minimum <Screenshot> images in the body, not counting the cover.
    minImages: { review: 2, tutorial: 2, other: 1 } as Record<string, number>,
    // Text that means the article is unfinished. Matched without case, except TODO.
    placeholders: [
      "[ADD YOUR EXPERIENCE",
      "[SCREENSHOT",
      "[VERIFY",
      "[AFFILIATE LINK",
      "[INTERNAL LINK",
      "coming soon",
      "haven't finished",
      "will be added",
      "lorem",
      "TODO",
    ],
    // Pages built from data (tools, Tool Finder tasks, prompt templates) are indexed only when their
    // "editorial" intro has at least this many hand-written words. Others get noindex, follow.
    minEditorialWords: 150,
    // Listing pages (blog tabs, /best, /tutorials, /urdu) with fewer live articles get noindex, follow.
    minListingArticles: 3,
    // Tool landing pages built only from tool data: /tools/category/*, /tools/*/alternatives and
    // /tools/free. They have no hand-written text, so they stay out of search results until this is true.
    indexToolLandingPages: false,
  },

  // ---------- Optional features. All are off while their value is empty. ----------

  newsletter: {
    // The form action URL from your Brevo or Mailchimp embed code. Empty = the signup box is hidden.
    formUrl: "",
    // The name of the email field in that embed code. Brevo and Mailchimp both use "EMAIL".
    emailFieldName: "EMAIL",
  },

  searchConsole: {
    // Paste only the content="..." value of each verification meta tag. Empty = no tag.
    // Google Search Console: search.google.com/search-console > Add property > URL prefix > HTML tag.
    google: "",
    // Bing Webmaster Tools: bing.com/webmasters > Add site > HTML Meta Tag (the msvalidate.01 value).
    bing: "",
  },

  analytics: {
    // Google Analytics 4 measurement ID, like "G-ABC123XYZ". Empty = no analytics script.
    googleAnalyticsId: "",
  },

  adsense: {
    // AdSense publisher ID, like "ca-pub-1234567890123456". Empty = no AdSense script and no ads.txt.
    clientId: "ca-pub-7485014012994037",
  },

  comments: {
    // Giscus comments under articles (GitHub Discussions). Copy the values from https://giscus.app
    giscus: {
      enabled: false,
      repo: "", // "owner/repo"
      repoId: "",
      category: "",
      categoryId: "",
    },
  },
};
