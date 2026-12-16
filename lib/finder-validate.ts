// Schemas and checks for data/tasks.json (AI Tool Finder) and data/prompts.json (Prompt Generator).
// Pure: the caller passes in the raw JSON and the known tool and article slugs, so this also runs
// in `node --test`. lib/finder-data.ts calls it at build time, and any problem fails the build.

import { z } from "zod";
import { checkTemplate } from "./prompt-template.ts";
// The category list lives with the matcher, so the browser gets it without zod.
import { type TaskCategory, taskCategories } from "./tool-finder.ts";

import { type PromptCategory, promptCategories } from "./prompt-template.ts";

export { type PromptCategory, type TaskCategory, promptCategories, taskCategories };

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only");
const text = z.string().trim().min(1, "Must not be empty");

/** Hand-written notes. The page is indexed only when intro has enough words (lib/indexing.ts). */
const editorialSchema = z
  .strictObject({
    intro: z.string().trim().default(""),
    tips: z.array(text).max(8, "Use at most 8 tips").default([]),
  })
  .optional();

const pickSchema = z.strictObject({
  tool: slug,
  rank: z.int().min(1).max(4),
  reason: text.max(120, "Keep the reason under 120 characters"),
});

const taskSchema = z.strictObject({
  slug,
  title: text.max(70),
  titleRomanUrdu: text.max(70),
  category: z.enum(taskCategories),
  synonyms: z.array(text.max(40)).min(1, "Add at least 1 synonym").max(20),
  picks: z.array(pickSchema).min(2, "A task needs at least 2 picks").max(4, "A task can have at most 4 picks"),
  promptTemplate: slug.optional(),
  relatedArticles: z.array(slug).max(6).default([]),
  editorial: editorialSchema,
});

const fieldSchema = z.strictObject({
  id: z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/, "Field ids start with a letter and use only letters and numbers"),
  label: text.max(80),
  type: z.enum(["text", "textarea", "number", "select"]),
  placeholder: text.max(120).optional(),
  options: z.array(text.max(60)).min(2).max(8).optional(),
  default: text.optional(),
  required: z.boolean(),
});

const promptSchema = z.strictObject({
  slug,
  title: text.max(60),
  titleRomanUrdu: text.max(70),
  category: z.enum(promptCategories),
  description: text.max(160),
  fields: z.array(fieldSchema).min(1).max(5, "A template can have at most 5 fields"),
  template: text,
  /** Sample values for the example prompt shown to search engines. */
  example: z.record(z.string(), text),
  recommendedTools: z.array(slug).min(1).max(4),
  tips: z.array(text).max(5).default([]),
  relatedArticles: z.array(slug).max(6).default([]),
  editorial: editorialSchema,
});

export type Task = z.output<typeof taskSchema>;
export type PromptTemplate = z.output<typeof promptSchema>;
export type PromptField = z.output<typeof fieldSchema>;

export interface KnownSlugs {
  /** Tool slug → whether it has a free plan. */
  tools: ReadonlyMap<string, { freePlan: boolean }>;
  articles: ReadonlySet<string>;
}

function parseList<T>(schema: z.ZodType<T>, raw: unknown, file: string, problems: string[]): T[] {
  const result = z.array(schema).safeParse(raw);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    const [index, ...rest] = issue.path;
    const entry: unknown = Array.isArray(raw) && typeof index === "number" ? raw[index] : undefined;
    const name =
      typeof entry === "object" && entry !== null && "slug" in entry ? ` "${String(entry.slug)}"` : "";
    const where = typeof index === "number" ? `entry #${index + 1}${name}` : "the file";
    const field = rest.length > 0 ? ` → ${rest.join(".")}` : "";
    problems.push(`${file}: ${where}${field}: ${issue.message}`);
  }
  return [];
}

function checkDuplicates(slugs: string[], file: string, problems: string[]) {
  const seen = new Set<string>();
  for (const s of slugs) {
    if (seen.has(s)) problems.push(`${file}: the slug "${s}" is used twice`);
    seen.add(s);
  }
}

function checkTask(task: Task, known: KnownSlugs, templates: ReadonlySet<string>, problems: string[]) {
  const where = `data/tasks.json: task "${task.slug}"`;
  const ranks = new Set<number>();
  const tools = new Set<string>();
  for (const pick of task.picks) {
    if (ranks.has(pick.rank)) problems.push(`${where}: rank ${pick.rank} is used twice`);
    ranks.add(pick.rank);
    if (tools.has(pick.tool)) problems.push(`${where}: "${pick.tool}" is picked twice`);
    tools.add(pick.tool);
    const tool = known.tools.get(pick.tool);
    if (!tool) {
      problems.push(`${where}: there is no tool "${pick.tool}" in data/tools`);
    } else if (!tool.freePlan && !/no free plan/i.test(pick.reason)) {
      problems.push(`${where}: "${pick.tool}" has no free plan, so its reason must say "no free plan"`);
    }
  }
  if (task.promptTemplate && !templates.has(task.promptTemplate)) {
    problems.push(`${where}: promptTemplate "${task.promptTemplate}" is not in data/prompts.json`);
  }
  for (const article of task.relatedArticles) {
    if (!known.articles.has(article)) problems.push(`${where}: there is no article "${article}" in /content`);
  }
}

function checkPrompt(prompt: PromptTemplate, known: KnownSlugs, problems: string[]) {
  const where = `data/prompts.json: template "${prompt.slug}"`;
  const ids = new Set<string>();
  for (const field of prompt.fields) {
    if (ids.has(field.id)) problems.push(`${where}: field id "${field.id}" is used twice`);
    ids.add(field.id);
    if (field.type === "select") {
      if (!field.options) problems.push(`${where}: select field "${field.id}" needs "options"`);
      else if (field.default !== undefined && !field.options.includes(field.default)) {
        problems.push(`${where}: the default of "${field.id}" must be one of its options`);
      }
    } else if (field.options || field.default !== undefined) {
      problems.push(`${where}: only select fields can have "options" or "default" ("${field.id}")`);
    }
  }

  const check = checkTemplate(prompt.template);
  for (const error of check.errors) problems.push(`${where}: ${error}`);
  for (const id of check.ids) {
    if (!ids.has(id)) {
      problems.push(`${where}: the template uses {{${id}}}, but there is no field with id "${id}". Fields: ${[...ids].join(", ")}`);
    }
  }
  for (const id of ids) {
    if (!check.ids.includes(id)) problems.push(`${where}: field "${id}" is never used in the template`);
  }

  for (const [id, value] of Object.entries(prompt.example)) {
    const field = prompt.fields.find((f) => f.id === id);
    if (!field) problems.push(`${where}: example has "${id}", which is not a field`);
    else if (field.options && !field.options.includes(value)) {
      problems.push(`${where}: example value for "${id}" must be one of its options`);
    }
  }
  for (const field of prompt.fields) {
    if (field.required && !(field.id in prompt.example)) {
      problems.push(`${where}: example needs a value for the required field "${field.id}"`);
    }
  }

  for (const tool of prompt.recommendedTools) {
    if (!known.tools.has(tool)) problems.push(`${where}: there is no tool "${tool}" in data/tools`);
  }
  for (const article of prompt.relatedArticles) {
    if (!known.articles.has(article)) problems.push(`${where}: there is no article "${article}" in /content`);
  }
}

/** Parses and checks both files. Throws one error that lists every problem found. */
export function parseFinderData(
  rawTasks: unknown,
  rawPrompts: unknown,
  known: KnownSlugs,
): { tasks: Task[]; prompts: PromptTemplate[] } {
  const problems: string[] = [];
  const tasks = parseList(taskSchema, rawTasks, "data/tasks.json", problems);
  const prompts = parseList(promptSchema, rawPrompts, "data/prompts.json", problems);

  checkDuplicates(tasks.map((t) => t.slug), "data/tasks.json", problems);
  checkDuplicates(prompts.map((p) => p.slug), "data/prompts.json", problems);

  const templates = new Set(prompts.map((p) => p.slug));
  for (const task of tasks) checkTask(task, known, templates, problems);
  for (const prompt of prompts) checkPrompt(prompt, known, problems);

  if (problems.length > 0) {
    throw new Error(`Tool Finder / Prompt Generator data has ${problems.length} problem(s):\n  ✖ ${problems.join("\n  ✖ ")}`);
  }

  for (const task of tasks) task.picks.sort((a, b) => a.rank - b.rank);
  return { tasks, prompts };
}
