// Intent of this file: Problems and Continue point the learner at the right problem.
// Where an article's lab box goes, and the canvas record the problems pages read (site3d/scripts/solving.js).
import test from "node:test";
import assert from "node:assert/strict";
import { drawn, labHref, record, solveState } from "../scripts/solving.js";

// Intent: a lab box links to its own address, never a fixed page.
test("a lab box goes to its own address, never to a fixed simulator page", () => {
  assert.equal(labHref({ to: "problems/challenge/first-rush" }), "/problems/challenge/first-rush");
  assert.equal(labHref({ to: "/problems/menu-search" }), "/problems/menu-search");
  assert.equal(labHref({ to: "problems/ind-vs-pak" }), "/problems/ind-vs-pak");
  assert.equal(labHref({}), "/problems");
  assert.equal(labHref({ to: "https://evil.example/x" }), "/problems");
  assert.equal(labHref({ to: "//evil.example" }), "/problems");
  assert.equal(labHref({ to: "problems/<script>" }), "/problems");
});
// Intent: the record shows solved, started and best score.
test("the record: solved, started, best own score", () => {
  const prog = { steps: { "solved:a": true, "practice:b": true } }, subs = { c: [{ score: 40 }, { score: 90, copied: true }] };
  assert.deepEqual(record("a", prog, subs), { solved: true, started: false, best: null, touched: 0 });
  assert.deepEqual(record("b", prog, subs), { solved: false, started: true, best: null, touched: 0 });
  assert.deepEqual(record("c", prog, subs), { solved: false, started: true, best: 40, touched: 0 });
});
// Intent: next problem: a started one first, else the first unsolved; guides aren't problems.
test("next problem: a started one first, else the first not solved; guides are not problems", () => {
  const list = [{ section: "interview-questions", group: "start", slug: "g" }, ...["p1", "p2", "p3"].map((slug) => ({ section: "interview-questions", group: "easy", slug }))];
  assert.equal(solveState(list, {}, {}, {}).next.slug, "p1");
  assert.equal(solveState(list, {}, {}, {}).total, 3);
  assert.equal(solveState(list, { steps: { "practice:p3": true } }, {}, {}).next.slug, "p3");
  const all = solveState(list, { steps: { "solved:p1": true, "solved:p2": true, "solved:p3": true } }, {}, {});
  assert.equal(all.next, null); assert.equal(all.solved, 3);
});

// Intent: drawing on the canvas counts as started; Continue opens the most recent problem.
test("a design drawn on the canvas counts as started; Continue opens the problem worked on most recently", () => {
  const list = ["p1", "p2", "p3"].map((slug) => ({ section: "interview-questions", group: "easy", slug }));
  const store = { designs: { a: { problem: "p2", updated: 100, nodes: [{}, {}] }, b: { problem: "p3", updated: 300, nodes: [{}, {}, {}] }, c: { problem: "p1", updated: 1, nodes: [{}, {}, {}] } } };
  const d = drawn(store);
  assert.deepEqual(d, { p2: 100, p3: 300 }); // p1 was only opened: its untouched starting design keeps updated 1
  assert.equal(solveState(list, {}, {}, d).next.slug, "p3");
  // a newer submission on p2 makes it the latest
  assert.equal(solveState(list, {}, { p2: [{ score: 30, at: 500 }] }, d).next.slug, "p2");
  // solved problems are skipped
  assert.equal(solveState(list, { steps: { "solved:p3": true } }, {}, d).next.slug, "p2");
  assert.deepEqual(drawn(null), {}); assert.deepEqual(drawn({ designs: "x" }), {});
});
