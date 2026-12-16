import assert from "node:assert/strict";
import { test } from "node:test";
import { contentRules, countImages, countWords, editorialIndexable, findPlaceholders, publishIssues, realAuthorIds } from "./publish-gate.ts";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const screenshots = (n: number) => Array.from({ length: n }, () => '<Screenshot src="/images/x.png" alt="x" />').join("\n");
const authors = new Set(["ali"]);
const minBlog = contentRules.minWords.blog ?? 0;

test("countWords skips code blocks, comments, component tags and Markdown syntax", () => {
  const body = "## Title here\n\nOne two [three](/x).\n\n```\nnot counted at all\n```\n\n<Callout type=\"tip\">\nfour\n</Callout>\n\n{/* hidden note */}\n<!-- also hidden -->";
  assert.equal(countWords(body), 6);
});

test("countImages counts Screenshot components", () => {
  assert.equal(countImages(`${screenshots(2)}\ntext`), 2);
});

test("findPlaceholders matches without case, except TODO", () => {
  assert.deepEqual(findPlaceholders("[add your experience: x] and Coming Soon"), ["[ADD YOUR EXPERIENCE", "coming soon"]);
  assert.deepEqual(findPlaceholders("I have a todo list"), []);
  assert.deepEqual(findPlaceholders("TODO: finish"), ["TODO"]);
});

test("realAuthorIds ignores authors with REPLACE_ME values", () => {
  const ids = realAuthorIds([
    { id: "ali", name: "Ali", bio: "Writes guides" },
    { id: "temp", name: "REPLACE_ME" },
    { id: "", name: "No id" },
  ]);
  assert.deepEqual([...ids], ["ali"]);
});

test("a complete blog post passes", () => {
  const issues = publishIssues(
    { type: "blog", language: "en", draft: false, body: `${words(minBlog)}\n${screenshots(1)}`, author: "ali" },
    authors,
  );
  assert.deepEqual(issues, []);
});

test("each failing rule is reported", () => {
  const issues = publishIssues(
    { type: "blog", language: "en", draft: true, body: "Short [SCREENSHOT: x]", author: "nobody" },
    authors,
  );
  assert.equal(issues.length, 5);
  assert.ok(issues[0]?.startsWith("draft"));
  assert.ok(issues.some((i) => i.startsWith("placeholders")));
  assert.ok(issues.some((i) => i.includes("words (needs")));
  assert.ok(issues.some((i) => i.includes("images in the body")));
  assert.ok(issues.some((i) => i.startsWith('author "nobody"')));
});

test("Roman Urdu tutorials use their own word minimum", () => {
  const min = contentRules.minWords["tutorial:roman-urdu"] ?? 0;
  const body = `${words(min)}\n${screenshots(2)}`;
  assert.deepEqual(publishIssues({ type: "tutorial", language: "roman-urdu", draft: false, body, author: "ali" }, authors), []);
  assert.equal(publishIssues({ type: "tutorial", language: "en", draft: false, body, author: "ali" }, authors).length, 1);
});

test("reviews also need tested: true and a rating", () => {
  const body = `${words(contentRules.minWords.review ?? 0)}\n${screenshots(2)}`;
  const base = { type: "review", language: "en", draft: false, body, author: "ali" };
  assert.deepEqual(publishIssues({ ...base, tested: false, rating: null }, authors), ["tested is not true", "no rating"]);
  assert.deepEqual(publishIssues({ ...base, tested: true, rating: 8 }, authors), []);
});

test("editorialIndexable needs the minimum number of editorial words", () => {
  const min = contentRules.minEditorialWords;
  assert.equal(editorialIndexable(words(min)), true);
  assert.equal(editorialIndexable(words(min - 1)), false);
  assert.equal(editorialIndexable(undefined), false);
  assert.equal(editorialIndexable(""), false);
});
