// Intent of this file: the 'Used in' lists beside articles point at real pages.
// The "Used in" table (scripts/used-in.js) names real articles: every problem is an interview question with a written answer,
// and everything it uses is a concept or a component, so a renamed or mistyped slug fails here instead of vanishing from the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { USES, usedIn } from "../scripts/used-in.js";

const at = (section, slug) => existsSync(new URL(`../../../content/articles/${section}/${slug}.json`, import.meta.url));

// Intent: every problem in the table has a written answer and uses real concepts or components.
test("every problem in the table has a written answer, and everything it uses is a concept or a component", () => {
  for (const [problem, uses] of Object.entries(USES)) {
    assert.ok(at("interview-questions", problem), `no answer for ${problem}`);
    assert.ok(uses.length > 0, `${problem} uses nothing`);
    assert.equal(new Set(uses).size, uses.length, `${problem} lists a slug twice`);
    for (const s of uses) assert.ok(at("concepts", s) || at("components", s), `${problem} uses ${s}, which is neither a concept nor a component`);
  }
});

// Intent: the table reads both ways: concept to problems and problem to concepts.
test("read both ways: a concept lists the problems that use it; a problem lists what it uses", () => {
  assert.ok(usedIn("caching").includes("url-shortener"));
  assert.ok(usedIn("redis").includes("leaderboard"));
  assert.deepEqual(usedIn("url-shortener"), USES["url-shortener"]);
  assert.deepEqual(usedIn("discord-messages"), []); // a real system: neither
  usedIn("url-shortener").push("x"); assert.ok(!USES["url-shortener"].includes("x")); // a copy, never the table itself
});
