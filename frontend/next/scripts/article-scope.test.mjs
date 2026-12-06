// Intent of this file: the workspace's styles can't leak into the rest of the site.
// The scoped article styles for the workspace island (scripts/article-scope.mjs): every rule is scoped, animations stay
// global, and the generated file matches its sources (run `node next/scripts/article-scope.mjs` when this fails).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, keyframeNames, OUT, scope } from "./article-scope.mjs";

// Intent: rules are scoped to the workspace and its overlays; keyframes and media stay valid.
test("rules are scoped to the island and its overlays; keyframes and media stay valid", () => {
  const css = scope(".a-code pre{color:red}\n.crumbs a, .x:is(.y, .z){top:0}\n@keyframes k{from{opacity:0}}\n@media (max-width:9px){.ts{left:0}}");
  assert.match(css, /\.tk-legacy \.a-code pre,body > :is\(\.ts, \.ts-scrim, \.fs, \.zoom\) \.a-code pre\{color:red\}/);
  assert.match(css, /\.tk-legacy \.crumbs a,/);
  assert.match(css, /\.tk-legacy \.x:is\(\.y, \.z\)/); // a comma inside :is() is not a list separator
  assert.match(css, /^@keyframes k\{from\{opacity:0\}\}$/m);
  assert.match(css, /@media \(max-width:9px\)\{\n\.tk-legacy \.ts,.*,body > \.ts\{left:0\}/); // the overlay itself, in <body>
  assert.doesNotMatch(css, /(^|\})\s*\.crumbs/); // nothing unscoped
});

// Intent: dark-theme rules and at-rules survive scoping; only overlay roots match in <body>.
test("dark-theme rules keep :root first; strings, statements and @layer survive; only overlay roots match in <body>", () => {
  const css = scope(':root[data-theme=dark] .a-lab b{color:#fff}\n.q::after{content:"}{/*"}\n@import url(x.css);\n@layer a{.b{top:0}}\n.ts-x{left:0}');
  assert.match(css, /^:root\[data-theme=dark\] \.tk-legacy \.a-lab b,:root\[data-theme=dark\] body > :is\(\.ts, \.ts-scrim, \.fs, \.zoom\) \.a-lab b\{color:#fff\}$/m);
  assert.match(css, /\.tk-legacy \.q::after,[^{]*\{content:"\}\{\/\*"\}/);
  assert.match(css, /^@import url\(x\.css\);$/m);
  assert.match(css, /@layer a\{\n\.tk-legacy \.b,/);
  assert.doesNotMatch(css, /body > \.ts-x/); // .ts-x is not an overlay root
});

// Intent: animation names don't collide with the 3D site's.
test("the article's animations do not share a name with the 3D site's or the island's", () => {
  const own = keyframeNames(readFileSync(OUT, "utf8"));
  const others = ["../../site3d/styles/app.css", "../src/islands/island.css"].flatMap((f) => keyframeNames(readFileSync(new URL(f, import.meta.url), "utf8")));
  assert.deepEqual(own.filter((n) => others.includes(n)), []);
});

// Intent: the generated stylesheet is up to date.
test("the generated file is current", () => {
  assert.equal(readFileSync(OUT, "utf8"), build(), "run: node next/scripts/article-scope.mjs");
});
