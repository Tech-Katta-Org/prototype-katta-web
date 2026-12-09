// The article figures for the 3D site (owner, 2026-12-06: "figures first"). The figures are drawn once, in
// src/figs/<tab>/<sub-tab>.jsx, as React components for the older app. The 3D site has no React on its article
// page, so this script draws every figure at build time, as plain SVG, and writes one JSON file per module:
//
//   site3d-figs/manifest.json          { figure id: module file } (the modules in READY_MODULES only)
//   site3d-figs/<tab>--<sub-tab>.json  { figure id: { t, ar, svg, still, phone? } }
//
// hosting/switch.mjs copies them to dist/3d/figs/, and site3d/scripts/figs.js puts them into the article page.
//
// Colours: the figures never write a colour of their own; they read the palette (src/theme/palette.js). Here the
// palette is set to the 3D site's own CSS variables (styles/app.css: --card, --ink-2, --alert …), so one SVG follows
// the 3D site's light and dark themes. No marigold (owner, 2026-12-06): the old app's brand and accent map to
// --fig-accent, the pastel of the article's section (lilac for Concepts, peach for Components …), set in app.css. `t` is the figure's heading with {{EX}} where the example system's name goes.
import { build } from "esbuild";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const figsDir = join(frontend, "src", "figs");
const out = join(frontend, "site3d-figs");
const tmp = join(frontend, "node_modules", ".site3d-figs");

// the old app's palette token → the 3D site's CSS variable. The figures tell some colours apart by value (parts.jsx: a
// line in BLUE gets a moving glint drawn in GLOW; text not in INK takes its line's colour; LB and FB boxes differ), so
// tokens with those roles keep variables of their own (--fig-ink, --fig-brand, --fig-glow, --fig-accent-mid in app.css).
export const MAP = {
  page: "page", bg: "card", surface: "sunken", "surface-2": "sunken", hover: "sunken", inverse: "ink", "on-inverse": "page",
  ink: "fig-ink", "ink-2": "ink-2", "ink-3": "ink-3", muted: "ink-3", "muted-2": "ink-3", faint: "ink-3", disabled: "fig-line",
  "line-strong": "fig-line", line: "line", "line-soft": "line", grid: "grid",
  brand: "fig-brand", "brand-strong": "fig-brand", "brand-edge": "fig-brand", "brand-ink": "fig-brand", "brand-line": "fig-brand",
  "brand-tint": "fig-accent-soft", "on-brand": "page", mark: "fig-accent-soft",
  accent: "fig-accent", "accent-strong": "fig-accent", "accent-mid": "fig-glow", "accent-line": "fig-accent", "accent-soft": "fig-accent-mid",
  "accent-tint-2": "fig-accent-soft", "accent-tint": "fig-accent-soft", "on-accent": "page",
  danger: "alert", red: "alert", "danger-line": "alert", "danger-soft": "alert-soft", "danger-tint": "alert-soft",
  success: "ok", "success-line": "ok", "success-tint": "ok-soft",
  warn: "warn", "warn-strong": "warn", "warn-mid": "warn-fill", "warn-line": "warn", "warn-tint": "warn-soft", star: "warn-fill",
  "cat-green": "mint", "cat-amber": "peach", "cat-violet": "lilac", "cat-teal": "sky", "cat-pink": "rose",
};

// One article at a time (owner, 2026-12-06): only the modules of articles that have been rewritten are drawn for the
// 3D site; every other article keeps its captions until its turn. Add a module here when its article is ready
// (and the article's slug to READY in scripts/figs.js).
export const READY_MODULES = ["concepts/networking-essentials", "components/redis", "real-systems/discord-messages", "interview-questions/how-to-answer", "interview-questions/url-shortener"];
const all = readdirSync(figsDir, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(figsDir, d.name)).filter((f) => f.endsWith(".jsx")).map((f) => `${d.name}/${f.slice(0, -4)}`));
for (const m of READY_MODULES) if (!all.includes(m)) throw new Error(`no figure module ${m}`);
// These files are public (dist/3d/figs/), and each figure's <title> describes it in words, so a module is drawn here only
// when its article is free to read (tech-katta-context 52: locked text is in no file a signed-out browser can fetch).
// Clear the last build's files first, so a failed check below can't leave them to be published.
rmSync(out, { recursive: true, force: true });
const contentDir = join(frontend, "..", "content", "articles");
for (const m of READY_MODULES) {
  const access = JSON.parse(readFileSync(join(contentDir, m + ".json"), "utf8")).access;
  if (access !== "free") throw new Error(`${m}: the article is not free to read (access ${access}), so its figures can't be public files`);
}
const modules = READY_MODULES.slice().sort();

// one entry: set the palette first (some modules read colours when they load), then load every module and draw
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const setup = join(tmp, "setup.js");
writeFileSync(setup, `import { readTokens } from ${JSON.stringify(join(frontend, "src/theme/palette.js"))};
const MAP = ${JSON.stringify(MAP)};
globalThis.getComputedStyle = () => ({ getPropertyValue: (k) => { const v = MAP[k.slice(2)]; if (!v) throw new Error("no 3D colour for " + k); return "var(--" + v + ")"; } });
readTokens({});
`);
const entry = join(tmp, "entry.jsx");
writeFileSync(entry, `import ${JSON.stringify(setup)};
import React from "react"; import { renderToStaticMarkup } from "react-dom/server";
import { PHONE_FIGS } from ${JSON.stringify(join(figsDir, "phone.jsx"))};
${modules.map((m, i) => `import { FIGS as M${i} } from ${JSON.stringify(join(figsDir, m + ".jsx"))};`).join("\n")}
const MODS = { ${modules.map((m, i) => `${JSON.stringify(m)}: M${i}`).join(", ")} };
const draw = (C, still, uid) => renderToStaticMarkup(React.createElement(C, { still, uid }));
export function run() {
  const files = {}, manifest = {};
  for (const [m, FIGS] of Object.entries(MODS)) {
    const file = m.replace("/", "--") + ".json", figs = {};
    for (const [id, f] of Object.entries(FIGS)) {
      const uid = "-" + id;
      figs[id] = { t: f.title("{{EX}}"), ar: f.ar, svg: draw(f.C, false, uid), still: draw(f.C, true, uid) };
      const P = PHONE_FIGS[id];
      if (P) figs[id].phone = { ar: P.ar, svg: draw(P.C, false, uid + "-p"), still: draw(P.C, true, uid + "-p") };
      if (manifest[id]) throw new Error("figure " + id + " is drawn by two modules: " + manifest[id] + " and " + file);
      manifest[id] = file;
    }
    files[file] = figs;
  }
  return { files, manifest };
}
`);
const bundle = join(tmp, "bundle.cjs");
await build({ entryPoints: [entry], bundle: true, platform: "node", format: "cjs", outfile: bundle, jsx: "automatic",
  loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
  nodePaths: [join(frontend, "node_modules")] });
const { run } = createRequire(import.meta.url)(bundle);
const { files, manifest } = run();
// A colour the 3D site doesn't know would leave a figure black or invisible. Every colour a figure paints with, in an
// attribute, a style declaration or an animation's from/to/by/values, may only be built from the site's variables:
// var(--…), url(#…) references, color-mix() of those, none, transparent, currentColor (and an animation's freeze/remove).
const PAINT = "fill|stroke|stop-color|flood-color|lighting-color|color";
const ATTR = new RegExp(`(?<![\\w-])(${PAINT})="([^"]*)"`, "g");
const STYLE = new RegExp(`(?:^|;)\\s*(${PAINT})\\s*:\\s*([^;]+)`, "g");
const known = (v) => !v.replace(/var\(--[\w-]+\)|url\(#[\w-]+\)|\bcolor-mix\b|\bin srgb\b|\d+(?:\.\d+)?%|\b(?:none|transparent|currentColor|freeze|remove|inherit)\b|[\s(),;]/g, "");
function badColour(svg) {
  for (const [tag] of svg.matchAll(/<[a-zA-Z][^>]*>/g)) {
    for (const [, name, v] of tag.matchAll(ATTR)) if (!known(v)) return `${name}="${v}"`;
    for (const [, style] of tag.matchAll(/\sstyle="([^"]*)"/g)) for (const [, name, v] of style.matchAll(STYLE)) if (!known(v)) return `${name}: ${v}`;
    const anim = tag.match(new RegExp(`^<(?:animate|set)\\b[^>]*\\battributeName="(?:${PAINT})"`));
    if (anim) for (const [, name, v] of tag.matchAll(/\s(to|from|by|values)="([^"]*)"/g)) if (!known(v)) return `${name}="${v}"`;
  }
  return null;
}
for (const [file, figs] of Object.entries(files)) for (const [id, f] of Object.entries(figs)) {
  for (const [kind, text] of [["svg", f.svg], ["still", f.still], ["phone", f.phone?.svg], ["phone still", f.phone?.still]]) {
    const bad = text && badColour(text);
    if (bad) throw new Error(`${file} ${id} (${kind}): a colour that isn't one of the 3D site's variables: ${bad}`);
  }
}
mkdirSync(out, { recursive: true });
for (const [file, figs] of Object.entries(files)) writeFileSync(join(out, file), JSON.stringify(figs));
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest));
rmSync(tmp, { recursive: true, force: true });
console.log(`site3d figures: ${Object.keys(manifest).length} figures in ${Object.keys(files).length} files → site3d-figs/`);
