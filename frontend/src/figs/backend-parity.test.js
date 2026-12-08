// Intent of this file: article figures are the same in the browser and on the server.
// The frontend's figure modules and the backend's figure lists hold the same ids. Moved here from
// tech-katta-api's backend/test/content.test.js when the site and the API became two repos: this repo's CI has
// both sides, as it puts tech-katta-api's backend/ and content/ beside frontend/ (scripts/shared.sh).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../../../', import.meta.url);
const { loadContent } = await import(new URL('backend/src/services/content/store.js', root));
const { FIGS } = await import(new URL('backend/src/services/content/validate.js', root));
const { articles: allArticles } = await loadContent(new URL('content', root).pathname);

// Intent: each figure module belongs to a page, with the same ids in frontend and backend.
test('each figure module belongs to a sub-tab or an article, with the same ids in the frontend and the backend', async () => {
  // frontend/src/figs/<tab>/<name>.jsx exports FIGS, one "id":{C:…} per line; backend/src/services/content/figs/<tab>/<name>.js
  // lists the same ids. <name> is a real sub-tab (site.json dashboard.groups) or, for a long article with its own
  // figures (each Concepts topic), that article's slug. Both folders hold the same files, and both sides gather them all.
  const fe = new URL('frontend/src/figs/', root), be = new URL('backend/src/services/content/figs/', root);
  const site = JSON.parse(await readFile(new URL('content/site.json', root), 'utf8'));
  const subTabs = new Set(Object.entries(site.dashboard.groups).flatMap(([tab, gs]) => gs.map(([g]) => `${tab}/${g}`)));
  const articles = new Set(allArticles.map((a) => `${a.section}/${a.slug}`));
  const modules = async (dir, ext) => (await Promise.all((await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory())
    .map(async (d) => (await readdir(new URL(`${d.name}/`, dir))).filter((f) => f.endsWith(ext)).map((f) => `${d.name}/${f.slice(0, -ext.length)}`)))).flat().sort();
  const feMods = await modules(fe, '.jsx'), beMods = await modules(be, '.js');
  assert.deepEqual(feMods, beMods, 'the frontend and backend figure folders must hold the same sub-tabs');
  const feIndex = await readFile(new URL('index.js', fe), 'utf8'), beIndex = await readFile(new URL('index.js', be), 'utf8');
  // the frontend loads every module on demand (figs/index.js), found by this pattern, and learns which module
  // draws which figure from the modules themselves (frontend/figs-manifest.js, by the same rule as below)
  assert.ok(feIndex.includes('import.meta.glob("./*/*.jsx")'), 'frontend/src/figs/index.js must load every <tab>/<sub-tab>.jsx');
  const all = [];
  for (const m of feMods) {
    assert.ok(subTabs.has(m) || articles.has(m), `${m} is neither a sub-tab in content/site.json nor an article`);
    assert.ok(beIndex.includes(`from './${m}.js'`), `backend/src/services/content/figs/index.js must import ${m}.js`);
    const reg = (await readFile(new URL(`${m}.jsx`, fe), 'utf8')).match(/export const FIGS=\{([\s\S]*?)\n\};/);
    assert.ok(reg, `${m}.jsx must export FIGS`);
    const ids = [...reg[1].matchAll(/^"([a-z0-9-]+)":\{C:/gm)].map((x) => x[1]);
    const { FIGS: listed } = await import(new URL(`${m}.js`, be));
    assert.deepEqual([...listed].sort(), [...ids].sort(), `${m}: backend ids must match the frontend module`);
    all.push(...ids);
  }
  assert.equal(new Set(all).size, all.length, 'a figure id is defined in two sub-tabs');
  assert.deepEqual(all.sort(), [...FIGS].sort());
});
