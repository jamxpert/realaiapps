import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPrompt,
  checkTemplate,
  initialValues,
  missingRequired,
  previewValues,
  renderTemplate,
} from "./prompt-template.ts";

describe("form helpers", () => {
  const fields = [
    { id: "service", label: "What service do you offer?", required: true },
    { id: "years", label: "Years", required: false },
    { id: "tone", label: "Tone", required: true, options: ["Professional", "Friendly"], default: "Friendly" },
    { id: "style", label: "Style", required: true, options: ["Bold", "Clean"] },
  ];

  it("starts selects on their default or first option", () => {
    assert.deepEqual(initialValues(fields), { service: "", years: "", tone: "Friendly", style: "Bold" });
  });

  it("lists empty required fields, ignoring spaces", () => {
    assert.deepEqual(
      missingRequired(fields, { service: "  ", tone: "Friendly", style: "Bold" }).map((f) => f.id),
      ["service"],
    );
    assert.deepEqual(missingRequired(fields, { service: "SEO", tone: "Friendly", style: "Bold" }), []);
  });

  it("shows an empty required field as [label] in the preview, and leaves optional ones empty", () => {
    assert.deepEqual(previewValues(fields, { tone: "Friendly", style: "Bold" }), {
      service: "[What service do you offer]",
      years: "",
      tone: "Friendly",
      style: "Bold",
    });
  });
});

describe("checkTemplate", () => {
  it("lists every field id once", () => {
    const { ids, errors } = checkTemplate("I offer {{service}}.{{#years}} {{years}} years.{{/years}} {{service}}");
    assert.deepEqual(ids.sort(), ["service", "years"]);
    assert.deepEqual(errors, []);
  });

  it("finds unclosed, mismatched and broken tags", () => {
    assert.match(checkTemplate("{{#a}} text").errors.join(), /never closed/);
    assert.match(checkTemplate("text {{/a}}").errors.join(), /never opened/);
    assert.match(checkTemplate("{{#a}}{{#b}}{{/a}}{{/b}}").errors.join(), /Close \{\{#b\}\} first/);
    assert.match(checkTemplate("Hi {{name}").errors.join(), /Broken tag/);
    assert.match(checkTemplate("Hi {{ }}").errors.join(), /not a valid tag/);
    assert.match(checkTemplate("Hi {{first-name}}").errors.join(), /not a valid tag/);
  });
});

describe("renderTemplate", () => {
  const template = "I offer {{service}}.{{#years}} I have {{years}} years of experience.{{/years}} Tone: {{tone}}.";

  it("inserts trimmed values", () => {
    assert.equal(
      renderTemplate(template, { service: "  logo design ", years: "3", tone: "Friendly" }),
      "I offer logo design. I have 3 years of experience. Tone: Friendly.",
    );
  });

  it("drops a section when its field is empty or only spaces, without double spaces", () => {
    const expected = "I offer logo design. Tone: Friendly.";
    assert.equal(renderTemplate(template, { service: "logo design", tone: "Friendly" }), expected);
    assert.equal(renderTemplate(template, { service: "logo design", years: "   ", tone: "Friendly" }), expected);
  });

  it("removes a line that only held an empty section, and keeps the lines around it together", () => {
    const list = "Details:\n- Service: {{service}}\n{{#years}}- Experience: {{years}} years{{/years}}\n- Tone: {{tone}}";
    assert.equal(
      renderTemplate(list, { service: "SEO", tone: "Professional" }),
      "Details:\n- Service: SEO\n- Tone: Professional",
    );
  });

  it("removes a multi-line section completely", () => {
    const block = "Intro.\n\n{{#extra}}\nSpecial point:\n{{extra}}\n{{/extra}}\n\nEnd.";
    assert.equal(renderTemplate(block, {}), "Intro.\n\nEnd.");
    assert.equal(renderTemplate(block, { extra: "Fast delivery" }), "Intro.\n\nSpecial point:\nFast delivery\n\nEnd.");
  });

  it("handles nested sections", () => {
    const nested = "A{{#x}} X={{x}}{{#y}} Y={{y}}{{/y}}{{/x}}.";
    assert.equal(renderTemplate(nested, { x: "1", y: "2" }), "A X=1 Y=2.");
    assert.equal(renderTemplate(nested, { x: "1" }), "A X=1.");
    assert.equal(renderTemplate(nested, { y: "2" }), "A.");
  });

  it("never leaves {{ }} tags, double spaces or repeated blank lines", () => {
    const messy = "Line one  {{#a}}{{a}}{{/a}}\n\n\n\n{{#b}}{{b}}{{/b}}\nLine two {{c}}  done. [Note: ...]";
    const out = renderTemplate(messy, {});
    assert.doesNotMatch(out, /\{\{|\}\}/);
    assert.doesNotMatch(out, /\S {2,}/);
    assert.doesNotMatch(out, /\n\n\n/);
    assert.equal(out, "Line one\n\nLine two done. [Note: ...]");
  });

  it("shows a {{^field}} section only when the field is empty", () => {
    const t = "Email {{#name}}my client {{name}}{{/name}}{{^name}}a client{{/name}} about {{topic}}.";
    assert.equal(renderTemplate(t, { name: "Sara", topic: "the update" }), "Email my client Sara about the update.");
    assert.equal(renderTemplate(t, { topic: "the update" }), "Email a client about the update.");
    assert.deepEqual(checkTemplate(t).errors, []);
  });

  it("keeps new lines inside a typed value", () => {
    assert.equal(renderTemplate("Notes:\n{{notes}}", { notes: "one\ntwo" }), "Notes:\none\ntwo");
  });
});

describe("buildPrompt", () => {
  it("adds the answer-language line", () => {
    assert.equal(
      buildPrompt("Write about {{topic}}.", { topic: "AI" }, "roman-urdu"),
      "Write about AI.\n\nWrite the answer in Roman Urdu (Urdu language in English letters).",
    );
    assert.match(buildPrompt("Hi", {}, "urdu"), /Urdu script\.$/);
  });
});
