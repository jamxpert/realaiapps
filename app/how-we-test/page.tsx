import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { pageMetadata } from "@/lib/seo";
import { staticPages } from "@/lib/static-pages";

const page = staticPages.howWeTest;

export const metadata = pageMetadata({
  title: page.title,
  description:
    "How we write our AI tool guides: dated prices and screenshots, real limits, no scores before hands-on testing and no paid placements.",
  path: page.path,
});

export default function HowWeTestPage() {
  return (
    <TextPage page={page} intro="The rules we follow for every tutorial, guide and list on this site.">
      <h2>1. No scores before hands-on testing</h2>
      <p>
        We don&apos;t give tools a score or a rating yet. We will only add one after we have used a tool
        ourselves on real tasks (the kind of work our readers do, like writing a CV, making a presentation or
        editing a video), and we will say what we made, which plan we were on and how long we used it.
      </p>

      <h2>2. Every price has a date</h2>
      <p>
        AI tools change their prices often. Every price on this site shows the day we checked it on the
        tool&apos;s own website. Prices are in US dollars unless we say otherwise. App store prices in
        your country can be different.
      </p>
      <p>
        If you see a price that has changed, please <Link href="/contact">tell us</Link> and we will update it.
      </p>

      <h2>3. Screenshots have dates</h2>
      <p>
        Screenshots in our guides show the tool as it looked on the date in the caption. AI tools change
        their design often, so what you see may look a little different.
      </p>

      <h2>4. We mention real limits</h2>
      <p>
        No tool is perfect. Our guides and lists say what a free plan blocks, which features cost extra and
        where a tool falls short, not only what it does well.
      </p>

      <h2>5. We check what matters where you live</h2>
      <p>
        For each tool we note whether it works with Urdu and Roman Urdu, and whether you need an
        international card to pay. Until we have tested this ourselves, we show &quot;Not tested yet&quot;
        instead of guessing.
      </p>

      <h2>6. Money never buys a place</h2>
      <p>
        Some links are affiliate links, and some tools pay for a sponsored listing. Sponsored listings are
        always labelled &quot;Sponsored&quot;. Neither affiliate deals nor sponsorship change what we write
        or the order of a &quot;best tools&quot; list. See our{" "}
        <Link href="/affiliate-disclosure">affiliate disclosure</Link>.
      </p>

      <h2>7. We keep articles up to date</h2>
      <p>
        When a tool changes, we update the article and its &quot;Updated&quot; date. Old prices and
        features are removed, not left to mislead you.
      </p>
    </TextPage>
  );
}
