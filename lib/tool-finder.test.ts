import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import type { Task } from "./finder-validate.ts";
import { type FinderTool, createFinder, hasMobileApp, normalize, passesFilters } from "./tool-finder.ts";

const root = process.cwd();
const tasks = JSON.parse(fs.readFileSync(path.join(root, "data", "tasks.json"), "utf8")) as Task[];

interface RawTool {
  slug: string;
  name: string;
  shortDescription: string;
  bestFor: string;
  keywords?: string[];
  useCases: string[];
  freePlan: boolean;
  cheapestPaidPlan: string;
  priceCheckedOn: string;
  platforms?: string[];
  bestForBeginners?: boolean;
  website: string;
  affiliateUrl: string;
}
const tools: FinderTool[] = fs.readdirSync(path.join(root, "data", "tools")).flatMap((file) =>
  (JSON.parse(fs.readFileSync(path.join(root, "data", "tools", file), "utf8")) as RawTool[]).map((t) => ({
    ...t,
    keywords: t.keywords ?? [],
    worksOnMobile: hasMobileApp(t.platforms),
    bestForBeginners: t.bestForBeginners ?? false,
  })),
);

const find = createFinder(tasks, tools);
const taskOf = (query: string) => {
  const match = find(query);
  return match.kind === "task" ? match.task : match.kind;
};

describe("normalize", () => {
  it("lowercases, removes punctuation and extra spaces", () => {
    assert.equal(normalize("  YouTube   THUMBNAIL!!  "), "youtube thumbnail");
    assert.equal(normalize("CV/resume, please?"), "cv resume");
  });

  it("removes Roman Urdu and English filler words", () => {
    assert.equal(normalize("mujhe thumbnail banana hai"), "thumbnail");
    assert.equal(normalize("Video ke liye awaaz chahiye"), "video awaaz");
    assert.equal(normalize("I want to make a logo"), "logo");
  });

  it("returns an empty string for filler only", () => {
    assert.equal(normalize("kya karna hai?"), "");
  });
});

describe("createFinder", () => {
  it("matches the spec's examples", () => {
    assert.equal(taskOf("thumbnail banana hai"), "youtube-thumbnail");
    assert.equal(taskOf("mujhe cv banani hai"), "cv-resume");
    assert.equal(taskOf("video ke liye awaaz"), "voiceover");
    assert.equal(taskOf("assignment"), "assignment-help");
    assert.equal(taskOf("fiverr"), "fiverr-gig");
    assert.equal(taskOf("xyzabc"), "none");
  });

  it("matches more everyday searches", () => {
    assert.equal(taskOf("logo banana hai"), "logo");
    assert.equal(taskOf("video edit karni hai"), "reels-shorts-editing");
    assert.equal(taskOf("resume"), "cv-resume");
    assert.equal(taskOf("ppt banani hai"), "presentation");
    assert.equal(taskOf("english to urdu translation"), "translate-english-urdu");
    assert.equal(taskOf("background hatana"), "remove-background");
    assert.equal(taskOf("upwork proposal"), "upwork-proposal");
  });

  it("forgives small typos", () => {
    assert.equal(taskOf("thumbnial"), "youtube-thumbnail");
    assert.equal(taskOf("presentaion"), "presentation");
  });

  it("returns nothing for filler words only", () => {
    assert.equal(taskOf("kya karna hai"), "none");
    assert.equal(taskOf("   "), "none");
  });

  it("offers close second tasks as 'Did you mean'", () => {
    const match = find("youtube");
    assert.equal(match.kind, "task");
    if (match.kind === "task") {
      const all = [match.task, ...match.alsoMatches];
      assert.ok(all.length >= 2, `expected more than one YouTube task, got ${all.join(", ")}`);
      assert.ok(all.every((slug) => slug.includes("youtube")), all.join(", "));
    }
  });

  it("falls back to tools when no task matches", () => {
    const match = find("midjourney");
    assert.equal(match.kind, "tools");
    if (match.kind === "tools") assert.equal(match.tools[0], "midjourney");
  });
});

describe("filters", () => {
  const tool = (over: Partial<FinderTool>): FinderTool => ({ ...tools[0]!, ...over });

  it("keeps only tools that pass every active filter", () => {
    const filters = { free: true, beginner: false, mobile: true };
    assert.equal(passesFilters(tool({ freePlan: true, worksOnMobile: true }), filters), true);
    assert.equal(passesFilters(tool({ freePlan: false, worksOnMobile: true }), filters), false);
    assert.equal(passesFilters(tool({ freePlan: true, worksOnMobile: false }), filters), false);
  });

  it("reads mobile apps from platforms, without guessing", () => {
    assert.equal(hasMobileApp(["Web", "iPhone and iPad", "Android"]), true);
    assert.equal(hasMobileApp(["Web (midjourney.com)", "Discord"]), false);
    assert.equal(hasMobileApp(["Web (higgsfield.ai)", "Mobile web"]), false);
    assert.equal(hasMobileApp(["iPhone and Android keyboard"]), false);
    assert.equal(hasMobileApp(undefined), false);
  });
});
