// Draws the figures this video uses into render/src/figs.json (same shape as frontend/site3d-figs/*.json).
// API design is a paid article, so its figures are never built for the public 3D site (site3d/build-figs.mjs refuses
// paid modules, as it should). This script draws them only for the video, into this folder's git-ignored render/src/,
// with the same palette mapping as the site build (MAP is read from site3d/build-figs.mjs, not copied).
//   node render/build_figs.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const frontend = resolve(here, "../../../../frontend");
const figsDir = join(frontend, "src", "figs");
// esbuild comes from the frontend's own install (this folder has no node_modules)
const { build } = createRequire(join(frontend, "package.json"))("esbuild");
// the figure modules the article uses (its own, and three figures it borrows by id)
const MODULES = ["concepts/api-design", "concepts/networking-essentials", "components/tools"];
const WANT = new Set(["ad-choose", "ad-retry-methods", "ad-parts", "ad-nplus-one", "ad-rpc", "ad-evolve", "ad-errors", "ad-jwt",
  "ad-authz", "api-pages", "nw-idem", "nw-overfetch", "rate-limit"]);
// the palette map, read from the site build so the two never drift apart
const src = readFileSync(join(frontend, "site3d/build-figs.mjs"), "utf8");
const MAP = Function(`return (${src.match(/export const MAP = (\{[\s\S]*?\n\});/)[1]})`)();

const tmp = join(here, "..", "out", ".figs-build");
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const setup = join(tmp, "setup.js");
writeFileSync(setup, `import { readTokens } from ${JSON.stringify(join(frontend, "src/theme/palette.js"))};
const MAP = ${JSON.stringify(MAP)};
globalThis.getComputedStyle = () => ({ getPropertyValue: (k) => { const v = MAP[k.slice(2)]; if (!v) throw new Error("no colour for " + k); return "var(--" + v + ")"; } });
readTokens({});
`);
const entry = join(tmp, "entry.jsx");
writeFileSync(entry, `import ${JSON.stringify(setup)};
import React from "react"; import { renderToStaticMarkup } from "react-dom/server";
${MODULES.map((m, i) => `import { FIGS as M${i} } from ${JSON.stringify(join(figsDir, m + ".jsx"))};`).join("\n")}
const ALL = Object.assign({}, ${MODULES.map((_, i) => `M${i}`).join(", ")});
const draw = (C, still, uid) => renderToStaticMarkup(React.createElement(C, { still, uid }));
export function run(want) {
  const out = {};
  for (const id of want) { const f = ALL[id]; if (!f) throw new Error("no figure " + id);
    out[id] = { t: f.title("Uber Eats"), ar: f.ar, svg: draw(f.C, false, "-" + id), still: draw(f.C, true, "-" + id) }; }
  return out;
}
`);
const bundle = join(tmp, "bundle.cjs");
await build({ entryPoints: [entry], bundle: true, platform: "node", format: "cjs", outfile: bundle, jsx: "automatic",
  loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
  nodePaths: [join(frontend, "node_modules")] });
const figs = createRequire(import.meta.url)(bundle).run([...WANT]);
mkdirSync(join(here, "src"), { recursive: true });
writeFileSync(join(here, "src", "figs.json"), JSON.stringify(figs));
rmSync(tmp, { recursive: true, force: true });
console.log(`figures: ${Object.keys(figs).length} → render/src/figs.json`);
