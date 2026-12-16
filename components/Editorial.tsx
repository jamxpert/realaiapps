import { formatDate } from "@/lib/format";

export interface EditorialContent {
  intro: string;
  tips: string[];
  updatedAt?: string;
}

/**
 * Hand-written notes for a page built from data (the optional "editorial" field in data/tools,
 * data/tasks.json and data/prompts.json). Shows nothing while the field is empty.
 * Paragraphs in the intro are separated by a blank line.
 */
export function Editorial({ editorial, id = "our-notes" }: { editorial: EditorialContent | undefined; id?: string }) {
  if (!editorial) return null;
  const paragraphs = editorial.intro
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length === 0 && editorial.tips.length === 0) return null;
  return (
    <section aria-labelledby={id} className="mt-8 max-w-3xl">
      <h2 id={id} className="text-2xl font-bold tracking-tight">
        Our notes
      </h2>
      {paragraphs.map((p, i) => (
        <p key={i} className="mt-3">
          {p}
        </p>
      ))}
      {editorial.tips.length > 0 && (
        <ul className="mt-4 list-disc space-y-1.5 pl-5">
          {editorial.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      )}
      {editorial.updatedAt && (
        <p className="mt-3 text-sm text-muted">
          Updated <time dateTime={editorial.updatedAt}>{formatDate(editorial.updatedAt)}</time>
        </p>
      )}
    </section>
  );
}
