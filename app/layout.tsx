import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ThirdPartyScripts } from "@/components/ThirdPartyScripts";
import { site } from "@/data/site";
import { features } from "@/lib/site-config";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Sora is only used for headings, the logo and step numbers, all at weight 600 to 800.
// next/font/google can't load a part of its weight range, so this is the Latin, 600 to 800 cut
// from Google Fonts, saved locally: 25 KB instead of 34 KB. Licence: app/fonts/Sora-OFL.txt.
const sora = localFont({
  src: "./fonts/sora-latin-600-800.woff2",
  weight: "600 800",
  variable: "--font-sora",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  // Pages set their own Open Graph and Twitter data with pageMetadata() in lib/seo.tsx.
  openGraph: { siteName: site.name, locale: "en_US", type: "website" },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: `${site.name} RSS feed` }] } },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    ...(site.searchConsole.google ? { google: site.searchConsole.google } : {}),
    ...(site.searchConsole.bing ? { other: { "msvalidate.01": site.searchConsole.bing } } : {}),
  },
};

export const viewport: Viewport = { themeColor: "#0a0506" };

// Runs before first paint so the page never flashes the wrong theme.
// Order: saved choice, then system preference, then dark.
const themeScript = `(function(){var t=null;try{t=localStorage.getItem("theme")}catch(e){}
if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}
document.documentElement.dataset.theme=t})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head>
        {/* AdSense asks for this exact tag in the <head> of every page. Off unless adsense.clientId is set. */}
        {features.adsenseClientId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${features.adsenseClientId}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="flex min-h-dvh flex-col">
        {/* First in <body>, not in <head>: AdSense inserts its own scripts into <head> before React
            loads, which made React match the wrong element there (a hydration error). It still runs
            before anything is drawn. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Soft drifting glows behind every page (desktop only, see globals.css). */}
        <div aria-hidden="true" className="page-glows">
          <span />
          <span />
          <span />
        </div>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-button focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer />
        <ThirdPartyScripts />
      </body>
    </html>
  );
}
