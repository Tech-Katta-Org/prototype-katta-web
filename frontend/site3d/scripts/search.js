// Search (⌘K or Ctrl K, the search button in the top bar and the sidebar): a glass command palette over everything the site has:
// lessons by title and summary, problems, challenges, guides, drills, Quick Notes, places and quick actions. Arrow keys and Enter; Esc closes.
import { API, listArticles, listNow, splitTitle, SECTIONS } from './articles.js';
import { INCIDENTS } from './sim.js';
import { lab, labNow } from './solve.js';

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const RECENT_KEY = 'tk-search-recent';
const PLACES = [
  ['Home', '/home', 'Where you are, what is next'],
  ['Solve', '/problems', 'Problems, challenges and warm-ups'],
  ['One-minute drills', '/drills', 'Test yourself in sixty seconds'],
  ['Decision guides', '/guides', 'Compare databases, caches, queues and more'],
  ['Warm-ups', '/problems#warm-ups', 'Watch parts survive an evening'],
  ['Practice', '/practice', 'Write-up and design practice'],
  ['Sandbox', '/problems/sandbox', 'A free canvas'],
  ['Start here', '/start', 'Pick a learning path by experience'],
  ['You', '/me', 'Account, theme, progress'],
  ['Quick Notes', '/learn/quick-notes', 'Short notes on one system each'],
  ['Changelog', '/changelog', 'What is new on Tech Katta'],
  ['Privacy', '/privacy', ''],
  ['Terms', '/terms', ''],
];

const GROUPS = [
  ['all', 'All'],
  ['solve', 'Solve'],
  ['learn', 'Learn'],
  ['guides', 'Guides'],
  ['actions', 'Actions'],
];

let guidesCache = null;
let guidesPromise = null;
async function loadGuides() {
  if (guidesCache) return guidesCache;
  try {
    const r = await (guidesPromise ||= fetch(`${API}/v1/guides`, { headers: { accept: 'application/json' } }));
    if (r.ok) { const j = await r.json(); guidesCache = j?.guides || []; }
  } catch { /* offline */ }
  return guidesCache || [];
}

function readRecent() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.href === 'string' && typeof x.title === 'string') : [];
  } catch { return []; }
}
function saveRecent(it) {
  if (!it?.href || it.kind === 'Action') return;
  try {
    const next = [{ title: it.title, sub: it.sub || '', kind: it.kind, href: it.href, group: it.group }, ...readRecent().filter((x) => x.href !== it.href)].slice(0, 4);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* storage blocked */ }
}

const ACTIONS = [
  {
    title: 'Toggle light / dark theme',
    sub: 'Switch appearance immediately',
    kind: 'Action',
    group: 'actions',
    href: '#action:theme',
    run: () => {
      const cur = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      if (typeof window.tkSetTheme === 'function') window.tkSetTheme(cur === 'light' ? 'dark' : 'light');
      else document.getElementById('theme')?.click();
    },
  },
];

/** every searchable thing: { title, sub, kind, href, group } */
export function index(list = listNow(), extra = {}) {
  const sec = (id) => SECTIONS.find((s) => s.id === id)?.name || id;
  const challenges = extra.challenges ?? labNow()?.challenges ?? [];
  const guides = extra.guides ?? guidesCache ?? [];
  return [
    ...ACTIONS,
    ...PLACES.map(([title, href, sub]) => ({ title, sub, kind: 'Place', group: href === '/drills' || href === '/guides' ? 'guides' : 'all', href })),
    ...list.map((a) => {
      const isProb = a.section === 'interview-questions' && a.group !== 'start';
      return { title: splitTitle(a.title)[0], sub: a.dek || '', kind: isProb ? 'Problem' : sec(a.section).replace(/s$/, ''), group: isProb ? 'solve' : 'learn', href: `/learn/${a.section}/${a.slug}`, alt: a.title };
    }),
    ...list.filter((a) => a.section === 'interview-questions' && a.group !== 'start').map((a) => ({ title: splitTitle(a.title)[0], sub: 'Open the canvas', kind: 'Canvas', group: 'solve', href: `/problems/${a.slug}`, alt: a.title })),
    ...challenges.map((c) => ({ title: c.title, sub: c.brief || 'Canvas challenge', kind: 'Challenge', group: 'solve', href: `/problems/challenge/${c.id}` })),
    ...guides.map((g) => ({ title: g.title, sub: g.dek || 'Decision guide', kind: 'Guide', group: 'guides', href: `/guides/${g.slug}` })),
    ...INCIDENTS.map((i) => ({ title: i.title, sub: 'Warm-up', kind: 'Warm-up', group: 'solve', href: `/simulator/${i.id}` })),
  ];
}

/** the best matches for a query: all words must appear; prefix & word-boundary title matches outrank summary matches */
export function find(items, q, n = 10, group = 'all') {
  const pool = group === 'all' ? items : items.filter((it) => it.group === group || (group === 'actions' && it.kind === 'Place'));
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) {
    if (group === 'all') {
      const rec = readRecent().map((r) => ({ ...r, kind: `Recent · ${r.kind}` }));
      const seen = new Set(rec.map((r) => r.href));
      return [...rec, ...pool.filter((it) => !seen.has(it.href))].slice(0, n);
    }
    return pool.slice(0, n);
  }
  return pool.map((it) => {
    const t = `${it.title} ${it.alt || ''}`.toLowerCase(), s = `${it.sub || ''} ${it.kind || ''}`.toLowerCase();
    if (!words.every((w) => t.includes(w) || s.includes(w))) return null;
    const titleHit = words.every((w) => t.includes(w));
    const score = titleHit ? (t.startsWith(words[0]) ? 0 : t.includes(` ${words[0]}`) ? 1 : 2) : 3;
    return [score, it];
  }).filter(Boolean).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}

function highlight(text, words) {
  const raw = String(text || '');
  if (!words.length) return esc(raw);
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'ig');
  return raw.split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
}

let openNow = null;
export function openSearch() {
  if (openNow) return;
  const back = document.createElement('div'); back.className = 'search-back';
  back.innerHTML = `<div class="search glass" role="dialog" aria-modal="true" aria-label="Search"><input type="search" placeholder="Search lessons, problems, guides, actions" aria-label="Search" autocomplete="off" spellcheck="false"/><div class="search-filters" role="tablist" aria-label="Filter results">${GROUPS.map(([id, label], i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-group="${id}">${label}</button>`).join('')}</div><ul role="listbox"></ul><div class="search-foot mono" aria-hidden="true"><span>↑↓ navigate</span><span>↵ open</span><span>esc close</span></div></div>`;
  document.body.appendChild(back); document.body.classList.add('modal-open');
  const input = back.querySelector('input'), ul = back.querySelector('ul'), filters = back.querySelector('.search-filters'), prev = document.activeElement;
  let at = 0, group = 'all', shown = [], items = index();
  const refresh = () => { items = index(); draw(); };
  listArticles().then(refresh).catch(() => {});
  lab().then(refresh).catch(() => {});
  loadGuides().then(refresh).catch(() => {});
  const close = () => { back.remove(); document.body.classList.remove('modal-open'); document.removeEventListener('keydown', key, true); openNow = null; try { prev?.focus?.({ preventScroll: true }); } catch { /* gone */ } };
  const go = (it) => {
    close();
    if (typeof it.run === 'function') { it.run(); return; }
    saveRecent(it);
    window.tkGo?.(it.href);
  };
  function draw() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    shown = find(items, input.value, 10, group);
    at = Math.min(at, Math.max(0, shown.length - 1));
    ul.innerHTML = shown.length
      ? shown.map((it, i) => `<li role="option" aria-selected="${i === at}" data-i="${i}"><b>${highlight(it.title, words)}</b><small class="muted">${highlight(it.sub, words)}</small><span class="mono">${esc(it.kind)}</span></li>`).join('')
      : '<li class="none">Nothing matches. Try a part, a system or a word from a problem.</li>';
    ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  function key(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); at = Math.min(shown.length - 1, at + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, at - 1); draw(); }
    else if (e.key === 'Enter' && shown[at]) { e.preventDefault(); go(shown[at]); }
  }
  document.addEventListener('keydown', key, true);
  input.addEventListener('input', () => { at = 0; draw(); });
  filters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-group]');
    if (!btn) return;
    group = btn.dataset.group;
    at = 0;
    for (const b of filters.querySelectorAll('[data-group]')) b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
    draw();
    input.focus();
  });
  ul.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) go(shown[+li.dataset.i]); });
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  draw(); input.focus();
  openNow = { close };
}
/** ⌘K or Ctrl K anywhere; "/" when no field has focus */
export function wireSearch() {
  addEventListener('keydown', (e) => {
    const field = /^(input|textarea|select)$/i.test(document.activeElement?.tagName || '');
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openSearch(); }
    else if (e.key === '/' && !field && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openSearch(); }
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-search]')) { e.preventDefault(); openSearch(); } });
}
