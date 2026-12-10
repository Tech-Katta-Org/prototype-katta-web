// An article's figures on the 3D site (owner, 2026-12-06: "figures first"). The figures are drawn at build time by
// site3d/build-figs.mjs into /3d/figs/<module>.json, as SVG coloured with this site's CSS variables, so they follow
// the light and dark themes. article.js writes a <figure data-fig="id"> for each figure block, with its caption; this
// module fetches the files those ids are in and puts each drawing in place, numbered as the older app numbered them
// ("FIG. 01 — ROUND TRIPS FROM VIRGINIA"). A figure that can't be loaded keeps its caption, as before.
const BASE = '/3d/figs/';
let manifest = null;
const files = {};
const getJSON = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });
const loadManifest = () => (manifest ||= getJSON(`${BASE}manifest.json`).catch((e) => { manifest = null; throw e; }));
const loadFile = (f) => (files[f] ||= getJSON(BASE + f).catch((e) => { delete files[f]; throw e; }));
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// phones get the portrait drawing where there is one (drawn for 680 px and narrower, as in the older app); other wide
// drawings scroll sideways inside their frame. Turning the phone redraws them.
const PHONE = '(max-width: 680px)';
// One article at a time (owner, 2026-12-06): figures are drawn only on the articles rewritten so far (with their modules in
// build-figs.mjs READY_MODULES). Elsewhere, even where a figure from a ready module appears (Caching uses cdn-edge), the
// caption stays on its own until that article's turn.
export const READY = new Set(['concepts/networking-essentials', 'components/redis', 'real-systems/discord-messages', 'interview-questions/how-to-answer', 'interview-questions/url-shortener']);

/** the figure blocks' markup: the caption now (`cap`, already made safe by the caller), the drawing when it arrives */
export function figureHtml(b, n, cap) {
  return `<figure class="fig2" data-fig="${esc(b.id)}" data-n="${n}"><p class="fig2-title mono" aria-hidden="true"></p><div class="fig2-art"></div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
}

/** draws every figure in `root`; `example` is the article's example system's name (Uber Eats unless it says otherwise) */
export async function drawFigures(root, { article = '', example = 'Uber Eats', reduced = false, signal } = {}) {
  if (!READY.has(article)) return;
  const els = [...root.querySelectorAll('figure.fig2[data-fig]')];
  if (!els.length) return;
  let m;
  try { m = await loadManifest(); } catch { return; }
  const mq = matchMedia(PHONE);
  const drawn = new Map(); // figure element → [its data, whether its portrait drawing is showing]
  const put = (el, f) => {
    const portrait = mq.matches && !!f.phone;
    if (drawn.get(el)?.[1] === portrait) return; // already the right drawing: keep its animation and scroll
    const v = portrait ? f.phone : f;
    const art = el.querySelector('.fig2-art');
    art.innerHTML = reduced ? v.still : v.svg;
    art.classList.toggle('fig2-wide', !portrait);
    drawn.set(el, [f, portrait]);
  };
  // Turning the phone swaps portrait and wide drawings. Listen from the start, so a figure drawn before the last file
  // arrives is swapped too, and only for a page that ends (the signal removes the listener with the page).
  if (signal) mq.addEventListener('change', () => { for (const [el, [f]] of drawn) if (el.isConnected) put(el, f); }, { signal });
  await Promise.all(els.map(async (el) => {
    const id = el.dataset.fig, file = m[id];
    if (!file) { el.classList.add('fig2-none'); return; }
    let figs;
    try { figs = await loadFile(file); } catch { el.classList.add('fig2-none'); return; }
    if (signal?.aborted || !el.isConnected) return;
    const f = figs[id];
    if (!f) { el.classList.add('fig2-none'); return; }
    put(el, f);
    const n = el.dataset.n, EX = example.toUpperCase(), t = f.t.replace("{{EX}}'S", /S$/.test(EX) ? EX + "'" : EX + "'S").replace('{{EX}}', EX);   // a name ending in S takes just '
    el.querySelector('.fig2-title').textContent = n ? `FIG. ${String(n).padStart(2, '0')} — ${t}` : t;
    el.classList.add('fig2-on');
  }));
}
