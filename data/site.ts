export interface NavLink {
  label: string;
  href: string;
}

/** A header menu item: a link, or a small menu of links (shown as a dropdown on desktop). */
export interface NavItem extends NavLink {
  children?: NavLink[];
}

const nav: NavItem[] = [
  { label: "Tools", href: "/tools" },
  { label: "Best Tools", href: "/best" },
  { label: "Reviews", href: "/reviews" },
  { label: "Compare", href: "/compare" },
  { label: "Tutorials", href: "/tutorials" },
  { label: "Urdu Guides", href: "/urdu" },
  { label: "Blog", href: "/blog" },
  {
    label: "Free Tools",
    href: "/tool-finder",
    children: [
      { label: "AI Tool Finder", href: "/tool-finder" },
      { label: "Prompt Generator", href: "/prompt-generator" },
    ],
  },
];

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
    "Honest AI tool reviews, comparisons and step-by-step tutorials in English and Roman Urdu.",
  email: "realaiappscheck@gmail.com",
  // Change this to the real author name before publishing articles.
  author: { name: "RealAIApps", bio: "" },
  nav,
  footerNav,
  social,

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
