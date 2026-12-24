import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canonicalRedirect, movedReviews, siteRedirect } from "./canonical-host.ts";

const go = (u: string) => canonicalRedirect(new URL(u));

describe("canonicalRedirect", () => {
  it("leaves the canonical address alone", () => {
    assert.equal(go("https://realaiapps.com/"), null);
    assert.equal(go("https://realaiapps.com/tools/canva?x=1"), null);
  });
  it("sends www to the bare domain, keeping path and query", () => {
    assert.equal(go("https://www.realaiapps.com/tools/canva"), "https://realaiapps.com/tools/canva");
    assert.equal(go("https://www.realaiapps.com/tools?category=design"), "https://realaiapps.com/tools?category=design");
  });
  it("sends http to https in one step, with or without www", () => {
    assert.equal(go("http://realaiapps.com/"), "https://realaiapps.com/");
    assert.equal(go("http://www.realaiapps.com/about"), "https://realaiapps.com/about");
  });
  it("matches the host without caring about case", () => {
    assert.equal(go("https://WWW.RealAIApps.com/blog"), "https://realaiapps.com/blog");
  });
  it("ignores other hosts such as local previews", () => {
    assert.equal(go("http://localhost:8787/"), null);
    assert.equal(go("https://example.com/"), null);
  });
});

describe("siteRedirect", () => {
  const go = (u: string) => siteRedirect(new URL(u));

  it("sends an approved removed review to its article in one hop, from any host form", () => {
    for (const u of [
      "https://realaiapps.com/reviews/chatgpt-review",
      "https://realaiapps.com/reviews/chatgpt-review/",
      "http://www.realaiapps.com/reviews/chatgpt-review",
    ]) {
      assert.deepEqual(go(u), { location: "https://realaiapps.com/blog/is-chatgpt-paid-plan-worth-it", status: 308 });
    }
  });
  it("leaves other removed reviews alone, so they stay 404", () => {
    assert.equal(go("https://realaiapps.com/reviews/canva-review"), null);
    assert.equal(go("https://realaiapps.com/reviews"), null);
  });
  it("uses a permanent 301 for www and http", () => {
    assert.deepEqual(go("https://www.realaiapps.com/tools/canva"), { location: "https://realaiapps.com/tools/canva", status: 301 });
  });
  it("never redirects to the home page", () => {
    for (const target of Object.values(movedReviews)) assert.notEqual(target, "/");
  });
  it("ignores other hosts", () => {
    assert.equal(go("http://localhost:8787/reviews/chatgpt-review"), null);
  });
});
