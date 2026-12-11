import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { type KnownSlugs, parseFinderData } from "./finder-validate.ts";

const root = process.cwd();
const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

function realKnownSlugs(): KnownSlugs {
  const tools = new Map<string, { freePlan: boolean }>();
  const toolsDir = path.join(root, "data", "tools");
  for (const file of fs.readdirSync(toolsDir)) {
    const list = JSON.parse(fs.readFileSync(path.join(toolsDir, file), "utf8")) as { slug: string; freePlan: boolean }[];
    for (const tool of list) tools.set(tool.slug, { freePlan: tool.freePlan });
  }
  const articles = new Set<string>();
  const contentDir = path.join(root, "content");
  for (const folder of fs.readdirSync(contentDir).filter((f) => !f.startsWith("_"))) {
    for (const file of fs.readdirSync(path.join(contentDir, folder))) {
      const match = /^slug:\s*["']?([a-z0-9-]+)/m.exec(fs.readFileSync(path.join(contentDir, folder, file), "utf8"));
      if (match?.[1]) articles.add(match[1]);
    }
  }
  return { tools, articles };
}

const known = realKnownSlugs();
const realTasks = readJson("data/tasks.json");
const realPrompts = readJson("data/prompts.json");

/** A deep copy of the real data, so each test can break one thing. */
const copy = <T>(value: T): T => structuredClone(value);
type RawTask = { slug: string; picks: { tool: string; rank: number; reason: string }[]; promptTemplate?: string; relatedArticles: string[] };
type RawPrompt = { slug: string; template: string };

describe("the real data files", () => {
  it("pass every check", () => {
    const { tasks, prompts } = parseFinderData(realTasks, realPrompts, known);
    assert.ok(tasks.length >= 30, `expected about 30 tasks, got ${tasks.length}`);
    assert.equal(prompts.length, 12);
  });
});

describe("validation catches mistakes", () => {
  const fails = (tasks: unknown, prompts: unknown, pattern: RegExp) =>
    assert.throws(() => parseFinderData(tasks, prompts, known), pattern);

  it("an unknown tool in a pick", () => {
    const tasks = copy(realTasks) as RawTask[];
    tasks[0]!.picks[0]!.tool = "not-a-tool";
    fails(tasks, realPrompts, /no tool "not-a-tool"/);
  });

  it("an unknown recommended tool", () => {
    const prompts = copy(realPrompts) as (RawPrompt & { recommendedTools: string[] })[];
    prompts[0]!.recommendedTools = ["nope"];
    fails(realTasks, prompts, /no tool "nope"/);
  });

  it("a missing prompt template", () => {
    const tasks = copy(realTasks) as RawTask[];
    tasks[0]!.promptTemplate = "missing-template";
    fails(tasks, realPrompts, /promptTemplate "missing-template" is not in data\/prompts\.json/);
  });

  it("a missing article", () => {
    const tasks = copy(realTasks) as RawTask[];
    tasks[0]!.relatedArticles = ["no-such-article"];
    fails(tasks, realPrompts, /no article "no-such-article"/);
  });

  it("a placeholder that is not a field", () => {
    const prompts = copy(realPrompts) as RawPrompt[];
    prompts[0]!.template += " {{unknownField}}";
    fails(realTasks, prompts, /uses \{\{unknownField\}\}, but there is no field/);
  });

  it("too few or too many picks, and duplicate ranks", () => {
    const one = copy(realTasks) as RawTask[];
    one[0]!.picks = one[0]!.picks.slice(0, 1);
    fails(one, realPrompts, /at least 2 picks/);

    const five = copy(realTasks) as RawTask[];
    const picks = five[0]!.picks;
    five[0]!.picks = ["gemini", "grammarly", "quillbot", "wordtune", "notion"].map((tool, i) => ({ tool, rank: i + 1, reason: "x" }));
    fails(five, realPrompts, /at most 4 picks/);

    const dup = copy(realTasks) as RawTask[];
    dup[0]!.picks = picks.map((p) => ({ ...p, rank: 1 }));
    fails(dup, realPrompts, /rank 1 is used twice/);
  });

  it("duplicate task and template slugs", () => {
    const tasks = copy(realTasks) as RawTask[];
    tasks.push(copy(tasks[0]!));
    fails(tasks, realPrompts, /slug "cv-resume" is used twice/);

    const prompts = copy(realPrompts) as RawPrompt[];
    prompts.push(copy(prompts[0]!));
    fails(realTasks, prompts, /slug "cv-resume" is used twice/);
  });

  it("a paid-only tool whose reason doesn't say so", () => {
    const tasks = copy(realTasks) as RawTask[];
    const thumbnail = tasks.find((t) => t.slug === "youtube-thumbnail")!;
    const midjourney = thumbnail.picks.find((p) => p.tool === "midjourney")!;
    midjourney.reason = "Beautiful images.";
    fails(tasks, realPrompts, /"midjourney" has no free plan/);
  });
});
