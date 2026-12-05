import Script from "next/script";
import { features } from "@/lib/site-config";

/** Google Analytics, loaded after the page is interactive. Off unless set in data/site.ts.
 * The AdSense script is in the <head> in app/layout.tsx, where AdSense looks for it. */
export function ThirdPartyScripts() {
  const gaId = features.googleAnalyticsId;
  if (!gaId) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${gaId}");`}
      </Script>
    </>
  );
}
