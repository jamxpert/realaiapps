import Link from "next/link";
import type { PromptTemplate } from "@/lib/finder-validate";
import { PromptGenerator } from "../PromptGenerator";

/** <PromptTemplateBox slug="..." /> in articles: the template's form and copy button, in one column. */
export function PromptTemplateBox({ template }: { template: PromptTemplate }) {
  return (
    <section
      aria-label={`${template.title} prompt generator`}
      className="not-prose my-8 rounded-2xl border border-line bg-surface p-5"
    >
      <p className="text-xs font-semibold tracking-wide text-accent uppercase">Prompt Generator</p>
      <p className="mt-1 text-lg font-bold">{template.title} prompt</p>
      <p className="mt-1 text-sm text-muted">{template.description}</p>
      <div className="mt-5">
        <PromptGenerator template={template} compact />
      </div>
      <p className="mt-3 text-sm">
        <Link href={`/prompt-generator/${template.slug}`} className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">
          Open the full {template.title} generator, with tips and an example
        </Link>
      </p>
    </section>
  );
}
