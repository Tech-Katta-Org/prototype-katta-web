// Dashboard: your prep, on this device. The centre is one 3D system whose parts are the 21 concepts: a part turns
// amber when you have started its concepts and green when all are done, so the system you can explain grows
// as you learn. Tap a part (or its row) to open its next concept. No streaks, no badges.
import { solveState } from '../solving.js';
import { createWorld } from '../world-lazy.js';
import { posterHtml, followTheme } from '../story.js';
import { listArticles, listNow, splitTitle, SECTIONS } from '../articles.js';
import { store } from '../store.js';
import { KIND_PASTEL } from '../palette.js';
import { footer } from './landing.js';
import { PLACES, tally } from '../shell.js';
import { gateNow, watchGate } from '../gating.js';
import { signInCard, wireSignInCard } from '../signin.js';
import { summary, chosenPath } from '../paths.js';
import { weeklyIncident } from '../weekly.js';

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const P = (kind, x, z, name, concepts, extra = {}) => ({ kind, x, z, name, concepts, ...extra });
/** the system you learn to explain: each part carries the concepts that teach it */
const MAP = {
  users: P('laptop', -2.6, 0.4, 'Users', ['networking-essentials']),
  cdn: P('globe', 0.6, -2.8, 'CDN', ['big-files']),
  gw: P('lb', 1.8, 0.4, 'API gateway', ['api-design']),
  a1: P('server', 5.2, -0.8, 'App servers', ['numbers-to-know', 'contention']),
  a2: P('server', 5.2, 1.6, 'App servers', []),
  cache: P('cache', 8.6, -2.8, 'Cache', ['caching', 'scaling-reads']),
  db: P('db', 9.4, 0.4, 'Database', ['data-modelling', 'database-indexing']),
  shards: P('db', 12.8, -1.6, 'Shards', ['sharding', 'consistent-hashing'], { layers: 2 }),
  rep: P('db', 12.8, 1.8, 'Replica', ['cap-theorem'], { layers: 2 }),
  kafka: P('kafka', 8.8, 4.6, 'Kafka', ['real-time-updates', 'change-capture', 'scaling-writes'], { partitions: 3 }),
  workers: P('consumer', 12.8, 5.2, 'Workers', ['long-jobs', 'workflows']),
  special: P('db', 16, 3.6, 'Special stores', ['nearby-search', 'vector-search', 'time-series', 'sketches'], { layers: 1 }),
};
const SYSTEM = {
  parts: Object.fromEntries(Object.entries(MAP).map(([id, p]) => [id, { kind: p.kind, x: p.x, z: p.z, name: p.name, layers: p.layers, partitions: p.partitions }])),
  paths: { u1: ['users', 'cdn'], u2: ['users', 'gw'], g1: ['gw', 'a1'], g2: ['gw', 'a2'], c1: ['a1', 'cache'], d1: ['a1', 'db'], d2: ['a2', 'db'],
    s: ['db', 'shards'], r: ['db', 'rep'], k: ['a2', 'kafka'], w: ['kafka', 'workers'], x: ['workers', 'special'] },
};
const pd = (kind) => `<i class="pdot" style="--c:var(--${KIND_PASTEL[kind]})" aria-hidden="true"></i>`;
let islandsPrefetched = false;
const prefetchIslands = () => {
  if (islandsPrefetched || navigator.connection?.saveData) return;
  islandsPrefetched = true;
  const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = '/3d/islands/islands.js';
  document.head.appendChild(l);
};

export function mount(view, _p, { reduced, go }) {
  const phoneQ = matchMedia('(max-width: 760px)'); let partsOpen = false;
  let world = null, alive = true, offWire = null, offGate = null; let offTheme = null;
  // signed out (or not known yet): no progress, no recent work, no counts; the sign-in card stands in their place
  const draw = (list) => {
    const gate = gateNow('personal'), locked = gate !== 'open', asking = gate === 'locked'; // 'wait': the account is not known yet, so no sign-in card (it would flash for a signed-in reader)
    offWire?.(); offWire = null;
    const { read, best } = locked ? { read: {}, best: {} } : store.get();
    const isRead = (a) => !!read[`${a.section}/${a.slug}`];
    const bySlug = Object.fromEntries(list.filter((a) => a.section === 'concepts').map((a) => [a.slug, a]));
    const concepts = list.filter((a) => a.section === 'concepts');
    const conceptsRead = concepts.filter(isRead).length;
    const nextConcept = concepts.find((a) => !isRead(a));
    const partInfo = (id) => { const cs = MAP[id].concepts.map((s) => bySlug[s]).filter(Boolean); const r = cs.filter(isRead).length; return { cs, r, tone: !cs.length ? '' : r === cs.length ? 'ok' : r ? 'warn' : '' }; };
    const recent = store.recent().map((id) => { const [section, slug] = id.split('/'); return list.find((a) => a.section === section && a.slug === slug); }).filter(Boolean).slice(0, 5);
    const rowsIds = Object.keys(MAP).filter((id) => MAP[id].concepts.length);
    // the canvas is the heart of the site: Home always points at the problem to open next (signed out: the first one, no progress shown)
    const sv = locked ? solveState(list, {}, {}, {}) : solveState(list); // signed out: no record at all, not even a canvas design
    const resume = !!(sv.next && sv.rec[sv.next.slug]?.started); // the next problem is one already begun: say Continue
    // one Continue block: what to read next and what to solve next, then this week's incident as one line
    const pg = locked ? null : summary(list, { read, chosen: chosenPath() });
    // the chosen path's next step takes the slot it belongs to (an article: the reading slot; a problem: the canvas slot), so nothing shows twice
    const pathNext = pg?.path && pg.next ? pg.next : null;
    const pathIsProblem = !!pathNext && pathNext.a.section === 'interview-questions' && pathNext.a.group !== 'start';
    const conceptItem = pathNext && !pathIsProblem
      ? `<a class="cb-item" href="/learn/${esc(pathNext.a.section)}/${esc(pathNext.a.slug)}"><span class="mono">${esc(pathNext.why)}</span><b>${esc(splitTitle(pathNext.a.title)[0])}</b><span class="go">Read →</span></a>`
      : nextConcept
        ? `<a class="cb-item" href="/learn/concepts/${esc(nextConcept.slug)}"><span class="mono">${conceptsRead ? 'Continue' : 'Start here'} · Concept ${(nextConcept.no.match(/\d+/) || [''])[0]}</span><b>${esc(splitTitle(nextConcept.title)[0])}</b><span class="go">Read →</span></a>`
        : `<a class="cb-item" href="/learn/components"><span class="mono">All concepts done</span><b>Components next</b><span class="go">Open →</span></a>`;
    const problemItem = pathIsProblem
      ? `<a class="cb-item cb-solve" href="/problems/${esc(pathNext.a.slug)}"><span class="mono">${esc(pathNext.why)}</span><b>${esc(splitTitle(pathNext.a.title)[0])}</b><span class="go">Open the canvas →</span></a>`
      : sv.total ? `<a class="cb-item cb-solve" href="${sv.next ? `/problems/${esc(sv.next.slug)}` : '/problems'}"><span class="mono">${sv.next ? (resume ? 'Continue solving' : sv.started ? 'Next problem' : 'Solve your first problem') : 'Every problem solved'}</span><b>${esc(sv.next ? splitTitle(sv.next.title)[0] : 'See all problems')}</b><span class="go">${sv.next ? 'Open the canvas' : 'Open'} →</span></a>` : '';
    // this week's incident: one of the Warm-ups, a new one every ISO week, the same for everyone (weekly.js)
    const wk = weeklyIncident(), inc = wk.incident, incBest = best[inc.id];
    const incidentLine = `<a class="cb-inc" href="/simulator/${esc(inc.id)}"><span class="mono">This week's incident${incBest?.passed ? ' · survived' : ''}</span><b>${esc(inc.title)}</b><span class="go">${incBest?.passed ? 'Try again' : 'Fix it'} →</span></a>`;
    const continueBox = `<section class="continue-box" aria-label="${locked ? 'Where you would start' : 'Continue'}"><div class="cb-pair">${conceptItem}${problemItem}</div>${incidentLine}</section>`;
    // your progress in one row, with the same totals the sidebar shows (shell.js tally); the concepts count only while the headline does not say it
    const tc = tally('concepts', list), tp = tally('problems', list), tw = tally('practice', list);
    const progRow = locked ? '' : `<p class="prog-line" aria-label="Your progress">${conceptsRead ? '' : `<span><b>${tc.done}</b> of ${tc.total} concepts</span>`}<span><b>${tp.done}</b> of ${tp.total} problems</span><span><b>${tw.done}</b> of ${tw.total} warm-ups</span>${pg?.weakest ? `<span class="prog-weak">Weakest: <a href="/problems/${esc(pg.weakest.slug)}">${esc(pg.weakest.name)}</a></span>` : ''}${!pg?.path && !Object.keys(read).length && !tp.done && !tw.done ? '<span><a href="/start">New here? Pick a path</a></span>' : ''}</p>`;
    const fold = phoneQ.matches && !partsOpen; // phones: the 11 chips fold behind one line, so the page stays short (the 3D figure above does the same job); a fold the reader opened stays open across redraws
    view.innerHTML = `
    <section class="dash${locked ? ' locked' : ''}">
      <div class="dash-stage">${posterHtml('home')}<canvas></canvas><div class="overlay" aria-hidden="true"></div></div>
      <div class="dash-copy">
        <div class="dash-head">
        <h1 class="headline"><span class="thin">The system you can explain</span><span class="heavy accent">${conceptsRead ? `${conceptsRead} of ${concepts.length} concepts done` : 'Grows as you learn'}</span></h1>${progRow}</div>
        ${asking ? `<div class="dash-signin">${signInCard('dashboard')}</div>` : ''}
        ${continueBox}
        ${locked ? `<div class="dash-body"><p class="lead">Each part of this system is taught by a concept. Signed in, it lights up as you learn.</p></div>` : `<div class="dash-body"><p class="lead">Tap a part to open its next concept. Amber: started. Green: done.</p>
        <details class="dash-fold"${fold ? '' : ' open'}><summary>All parts <span class="mono">${rowsIds.filter((id) => partInfo(id).r).length} of ${rowsIds.length} started</span></summary><ul class="dash-parts" aria-label="System parts and concepts">${rowsIds.map((id) => { const m = MAP[id], { cs, r, tone } = partInfo(id), target = cs.find((x) => !isRead(x)) || cs[0]; return target ? `<li><a class="part-chip ${tone}" href="/learn/concepts/${esc(target.slug)}">${pd(m.kind)}<span>${esc(m.name)}</span><span class="mono">${r}/${cs.length}</span></a></li>` : ''; }).join('')}</ul></details></div>`}
      </div>
    </section>
    ${locked ? '' : `<section class="page dash-more">
      <div class="dash-cols">
      <div>
      <h2 class="sub-h">Everything here</h2>
      <ul class="place-list">
        ${PLACES.filter((p) => p.section || p.id === 'practice').map((p) => { const t = tally(p.id, list);
          return `<li style="--c:var(--${p.colour})"><a href="${p.href}"><i class="pdot" aria-hidden="true"></i><b>${esc(p.name)}</b><span class="mono">${t.done} of ${t.total}</span></a></li>`; }).join('')}
      </ul>
      <p class="muted dash-links">Revising? <a href="/drills">One-minute drills</a> · <a href="/guides">Decision guides</a></p>
      </div>
      <div class="dash-recent">
        <h2 class="sub-h">Recently completed</h2>
        ${recent.length ? `<ol class="recent">${recent.map((a) => `<li><a href="/learn/${esc(a.section)}/${esc(a.slug)}"><span class="mono">${esc(SECTIONS.find((s) => s.id === a.section)?.name || '')}</span><b>${esc(splitTitle(a.title)[0])}</b></a></li>`).join('')}</ol>` : '<p class="muted empty">Nothing yet. An article counts once you mark it complete at the end.</p>'}
      </div>
      </div>
    </section>`}
    ${footer()}`;
    if (asking) offWire = wireSignInCard(view);
    view.querySelector('.dash-fold')?.addEventListener('toggle', (e) => { if (phoneQ.matches) partsOpen = e.currentTarget.open; });
    view.querySelector('.cb-solve')?.addEventListener('pointerenter', prefetchIslands, { once: true });
    view.querySelector('.cb-solve')?.addEventListener('focus', prefetchIslands, { once: true });

    const stage = view.querySelector('.dash-stage');
    offTheme?.(); offTheme = followTheme(stage);
    world?.destroy(); world = null;
    try { world = createWorld(stage.querySelector('canvas'), stage.querySelector('.overlay'), { reduced, label: 'Your system, part by part. Tap a part to open its next concept; the list under it does the same.', onFail: () => stage.classList.add('flat') }); } catch { world = null; }
    stage.classList.toggle('flat', !world);
    if (!world) return;
    world.setSystem(SYSTEM);
    const f = world.frame(), phone = innerWidth < 1000; // tablets stack the figure under the words, like phones
    world.setCamera({ t: f.t, dist: f.dist * (phone ? (innerWidth < 380 ? 0.86 : 0.78) : 0.9), az: 40, el: 34, sx: phone ? 0.5 : (innerWidth >= 1700 ? 0.74 : 0.7), sy: phone ? 0.4 : 0.54, phoneSy: 0.47 }, { instant: true });
    world.setLabelBand(phone ? 0.98 : 0.94); world.setLabelTop(10); world.setLabelMode(phone ? 'edge' : 'free');
    const parts = {}, labels = {};
    for (const id of rowsIds) { const { cs, r, tone } = partInfo(id); parts[id] = tone; labels[id] = [innerWidth < 380 ? '' : `${r}/${cs.length}`, tone]; /* 320 px phones: counts live in the list below, so the pills stay short */ }
    parts.a2 = parts.a1;
    // wide screens: every label stays, but none may sit left of the intro text's right edge (the laptop's "Users" pill shifts right instead of over the words)
    world.setLabelMinX(phone ? 0 : (view.querySelector('.dash-body')?.getBoundingClientRect().right || 0) + 8 - stage.getBoundingClientRect().left); // overlay coordinates start at the stage's left edge
    world.setState({ parts, labels, speed: 0.6 + (conceptsRead / Math.max(1, concepts.length)) * 1.4 });
    world.onPick((id) => {
      const key = id === 'a2' ? 'a1' : id;
      if (!key || !MAP[key]?.concepts.length) return;
      const { cs } = partInfo(key);
      const a = cs.find((x) => !isRead(x)) || cs[0];
      if (a) go(`/learn/concepts/${a.slug}`);
    });
  };
  const first = listNow();
  draw(first);
  listArticles().then((l) => { if (alive && JSON.stringify(l) !== JSON.stringify(first)) draw(l); });
  const onProgress = () => { if (alive) draw(listNow()); };
  addEventListener('tk-progress', onProgress);
  // wider than a phone the fold has no summary to tap, so it must be open; another tab's canvas save or progress redraws Home
  const onWide = () => { if (!phoneQ.matches) { const d = view.querySelector('.dash-fold'); if (d) d.open = true; } };
  phoneQ.addEventListener('change', onWide);
  const onStorage = (e) => { if (alive && ['tk-lab-v1', 'tk-progress-v1', 'tk-subs-v1', 'tk-r3d-progress'].includes(e.key)) draw(listNow()); };
  addEventListener('storage', onStorage);
  offGate = watchGate('personal', () => { if (alive) window.tkRefresh?.(); });
  return () => { alive = false; removeEventListener('tk-progress', onProgress); phoneQ.removeEventListener('change', onWide); removeEventListener('storage', onStorage); offGate?.(); offWire?.(); offTheme?.(); world?.destroy(); };
}
