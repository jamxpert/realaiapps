// The Prompt Generator's template language and categories. Pure functions with no imports, so they run
// in the browser, at build time and in `node --test`.
//
//   {{field}}              inserts the field's value (trimmed)
//   {{#field}} ... {{/field}}  keeps the text inside only when the field has a value
//   {{^field}} ... {{/field}}  keeps the text inside only when the field is empty
//
// Sections can be nested. Field ids start with a letter and use letters and numbers only.

export const promptCategories = [
  "freelancing",
  "career",
  "youtube",
  "social",
  "study",
  "business",
  "writing",
  "design",
] as const;
export type PromptCategory = (typeof promptCategories)[number];

export const promptCategoryLabels: Record<PromptCategory, string> = {
  freelancing: "Freelancing",
  career: "Career",
  youtube: "YouTube",
  social: "Social media",
  study: "Study",
  business: "Business",
  writing: "Writing",
  design: "Design",
};

export const answerLanguages = ["en", "roman-urdu", "urdu"] as const;
export type AnswerLanguage = (typeof answerLanguages)[number];

export const answerLanguageLabels: Record<AnswerLanguage, string> = {
  en: "English",
  "roman-urdu": "Roman Urdu",
  urdu: "Urdu",
};

/** The line added to the end of every prompt, so the AI answers in the chosen language. */
export const answerLanguageLines: Record<AnswerLanguage, string> = {
  en: "Write the answer in simple, clear English.",
  "roman-urdu": "Write the answer in Roman Urdu (Urdu language in English letters).",
  urdu: "Write the answer in Urdu, using Urdu script.",
};

type Token =
  | { kind: "text"; value: string }
  | { kind: "value"; id: string }
  | { kind: "open"; id: string; whenEmpty: boolean }
  | { kind: "close"; id: string };

const tagPattern = /\{\{\s*([#^/]?)\s*([^{}]*?)\s*\}\}/g;
const idPattern = /^[a-zA-Z][a-zA-Z0-9]*$/;

export interface TemplateCheck {
  /** Every field id the template uses. */
  ids: string[];
  /** Problems with the template itself: bad tag names, unclosed or mismatched sections. */
  errors: string[];
}

function tokenize(template: string): { tokens: Token[]; errors: string[] } {
  const tokens: Token[] = [];
  const errors: string[] = [];
  let last = 0;
  for (const match of template.matchAll(tagPattern)) {
    const index = match.index;
    if (index > last) tokens.push({ kind: "text", value: template.slice(last, index) });
    last = index + match[0].length;
    const marker = match[1] ?? "";
    const id = match[2] ?? "";
    if (!idPattern.test(id)) {
      errors.push(`"${match[0]}" is not a valid tag. Use {{fieldId}}, {{#fieldId}}, {{^fieldId}} or {{/fieldId}}`);
      continue;
    }
    if (marker === "#" || marker === "^") tokens.push({ kind: "open", id, whenEmpty: marker === "^" });
    else tokens.push({ kind: marker === "/" ? "close" : "value", id });
  }
  if (last < template.length) tokens.push({ kind: "text", value: template.slice(last) });

  // Any "{{" or "}}" left in plain text is a broken tag, like "{{name}" or "{{ }}".
  for (const token of tokens) {
    if (token.kind === "text" && /\{\{|\}\}/.test(token.value)) {
      errors.push(`Broken tag near "${token.value.trim().slice(0, 40)}"`);
    }
  }
  return { tokens, errors };
}

/** Lists the field ids a template uses and any problems with its tags. */
export function checkTemplate(template: string): TemplateCheck {
  const { tokens, errors } = tokenize(template);
  const ids = new Set<string>();
  const open: string[] = [];
  for (const token of tokens) {
    if (token.kind === "text") continue;
    ids.add(token.id);
    if (token.kind === "open") open.push(token.id);
    if (token.kind === "close") {
      const top = open.pop();
      if (top !== token.id) {
        errors.push(
          top === undefined
            ? `{{/${token.id}}} closes a section that was never opened`
            : `{{/${token.id}}} closes {{#${top}}}. Close {{#${top}}} first`,
        );
        if (top !== undefined) open.push(top);
      }
    }
  }
  for (const id of open) errors.push(`{{#${id}}} is never closed. Add {{/${id}}}`);
  return { ids: [...ids], errors };
}

// Marks text removed by a skipped section, so a line that held only that section is removed too.
const SKIPPED = "\u0000";

/**
 * Fills a template with values. Empty sections are dropped, along with lines that held
 * only an empty section. Double spaces, spaces at line ends and repeated blank lines are removed.
 */
export function renderTemplate(template: string, values: Readonly<Record<string, string | undefined>>): string {
  const { tokens } = tokenize(template);
  const has = (id: string) => (values[id] ?? "").trim() !== "";
  let out = "";
  let hiddenDepth = 0;
  const stack: boolean[] = [];

  for (const token of tokens) {
    if (token.kind === "open") {
      const show = hiddenDepth === 0 && has(token.id) !== token.whenEmpty;
      stack.push(show);
      if (!show) {
        if (hiddenDepth === 0) out += SKIPPED;
        hiddenDepth += 1;
      }
      continue;
    }
    if (token.kind === "close") {
      const shown = stack.pop();
      if (shown === false) hiddenDepth = Math.max(0, hiddenDepth - 1);
      continue;
    }
    if (hiddenDepth > 0) continue;
    out += token.kind === "text" ? token.value : (values[token.id] ?? "").trim();
  }

  const lines: string[] = [];
  for (const raw of out.replace(/\r\n?/g, "\n").split("\n")) {
    const hadSkip = raw.includes(SKIPPED);
    const line = raw
      .replaceAll(SKIPPED, "")
      .replace(/(\S)[ \t]{2,}/g, "$1 ")
      .trimEnd();
    // A line that only held a skipped section disappears completely.
    if (hadSkip && line.trim() === "") continue;
    // Never two blank lines in a row.
    if (line === "" && (lines.length === 0 || lines[lines.length - 1] === "")) continue;
    lines.push(line);
  }
  return lines.join("\n").trim();
}

// ---------- Form helpers ----------

/** The parts of a template field these helpers need. */
export interface FieldInfo {
  id: string;
  label: string;
  required: boolean;
  options?: string[];
  default?: string;
}

/** Starting values: a select starts on its default (or first option); everything else is empty. */
export function initialValues(fields: readonly FieldInfo[]): Record<string, string> {
  return Object.fromEntries(fields.map((f) => [f.id, f.options ? (f.default ?? f.options[0] ?? "") : ""]));
}

/** Required fields that are still empty. */
export function missingRequired(fields: readonly FieldInfo[], values: Readonly<Record<string, string | undefined>>): FieldInfo[] {
  return fields.filter((f) => f.required && (values[f.id] ?? "").trim() === "");
}

/** Values for the live preview: an empty required field shows as [its label], so the gap is easy to see. */
export function previewValues(
  fields: readonly FieldInfo[],
  values: Readonly<Record<string, string | undefined>>,
): Record<string, string> {
  return Object.fromEntries(
    fields.map((f) => {
      const value = (values[f.id] ?? "").trim();
      return [f.id, value === "" && f.required ? `[${f.label.replace(/[?:]$/, "")}]` : value];
    }),
  );
}

/** The full prompt: the filled template plus the answer-language line. */
export function buildPrompt(
  template: string,
  values: Readonly<Record<string, string | undefined>>,
  language: AnswerLanguage,
): string {
  return `${renderTemplate(template, values)}\n\n${answerLanguageLines[language]}`;
}
