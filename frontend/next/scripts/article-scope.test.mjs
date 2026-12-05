// The scoped article styles for the workspace island (scripts/article-scope.mjs): every rule is scoped, animations stay
// global, and the generated file matches its sources (run `node next/scripts/article-scope.mjs` when this fails).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, OUT, scope } from "./article-scope.mjs";

test("rules are scoped to the island and its overlays; keyframes and media stay valid", () => {
  const css = scope(".a-code pre{color:red}\n.crumbs a, .x:is(.y, .z){top:0}\n@keyframes k{from{opacity:0}}\n@media (max-width:9px){.ts{left:0}}");
  assert.match(css, /\.tk-legacy \.a-code pre,body > :is\(\.ts, \.ts-scrim, \.fs, \.zoom\) \.a-code pre\{color:red\}/);
  assert.match(css, /\.tk-legacy \.crumbs a,/);
  assert.match(css, /\.tk-legacy \.x:is\(\.y, \.z\)/); // a comma inside :is() is not a list separator
  assert.match(css, /^@keyframes k\{from\{opacity:0\}\}$/m);
  assert.match(css, /@media \(max-width:9px\)\{\n\.tk-legacy \.ts,.*,body > \.ts\{left:0\}/); // the overlay itself, in <body>
  assert.doesNotMatch(css, /(^|\})\s*\.crumbs/); // nothing unscoped
});

test("the generated file is current", () => {
  assert.equal(readFileSync(OUT, "utf8"), build(), "run: node next/scripts/article-scope.mjs");
});
