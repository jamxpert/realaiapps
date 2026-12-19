import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { site } from "@/data/site";
import { pageMetadata } from "@/lib/seo";
import { staticPages } from "@/lib/static-pages";

const page = staticPages.contact;

export const metadata = pageMetadata({
  title: page.title,
  description: `Contact ${site.name} about a mistake, a wrong price, a guide you would like or advertising.`,
  path: page.path,
});

export default function ContactPage() {
  return (
    <TextPage page={page} intro="The easiest way to reach us is by email.">
      <p>
        <a href={`mailto:${site.email}`} className="text-xl font-semibold">
          {site.email}
        </a>
      </p>

      <h2>Write to us about</h2>
      <ul>
        <li>A price or feature that has changed</li>
        <li>A mistake in one of our articles</li>
        <li>A tool you would like a guide on</li>
        <li>
          A sponsored listing for your tool (see <Link href="/advertise">Advertise</Link>)
        </li>
      </ul>
      <p>
        You can write in English or Roman Urdu. We read every email, but we may not be able to reply to all
        of them.
      </p>

      <h2>What to put in your email</h2>
      <ul>
        <li>The link to the page you are writing about</li>
        <li>What is wrong or out of date, and what it should say</li>
        <li>For a price: the plan name, the price you saw and your country</li>
        <li>A screenshot, if you have one</li>
      </ul>
      <p>
        Your email is read by the founder of RealAIApps. When we fix a mistake, we correct the article and
        change its &quot;Updated&quot; date, so you can see that it has been fixed.
      </p>

      <h2>Please note</h2>
      <p>
        We are not the makers of the tools we write about. For help with your account, billing or a refund,
        please contact the tool&apos;s own support team.
      </p>
    </TextPage>
  );
}
