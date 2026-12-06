// Home: a course overview, after fanout.sh's (owner, 2026-12-06: "I think we should follow this layout"). Calm on purpose:
// no 3D and no animation ("We don't want our dashboard to have over animations"). From the top:
//   the title, then one slim bar: signed out "Track your progress · Sign in", signed in your progress in one line;
//   box 1, what is next: a Concepts row, a Components row and a Practice row, three items each (the next ones you have not
//     done; signed out, the first ones), and this week's incident under Practice;
//   box 2, everything: every lesson as a card, one section at a time.
// Signed out nothing personal shows (no ticks, no counts): the owner's rule of 2026-11-24, Home is personal.
import { solveState } from '../solving.js';
import { listArticles, listNow, splitTitle, SECTIONS } from '../articles.js';
import { store } from '../store.js';
import { footer } from './landing.js';
import { PLACES, tally } from '../shell.js';
import { gateNow, watchGate, UNAVAILABLE } from '../gating.js';
import { openSignIn } from '../signin.js';
import { accountState, onAccount, signInUnavailable } from '../account.js';
import { summary, chosenPath } from '../paths.js';
import { weeklyIncident } from '../weekly.js';

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (a) => (a.no?.match(/\d+/) || [''])[0];
const colour = (id) => (PLACES.find((p) => p.id === id) || PLACES[1]).colour;
const isProblem = (a) => a.section === 'interview-questions' && a.group !== 'start';
const groupName = (a) => SECTIONS.find((s) => s.id === a.section)?.groups.find(([g]) => g === a.group)?.[1] || '';
const ARROW = '<span class="go" aria-hidden="true">→</span>';
const TICK = '<i class="tk" aria-hidden="true"></i>';
const TREND = '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="m5 15 4-4 3 3 7-7"/><path d="M15 7h4v4"/></svg>';

/** the next n items not yet done, in order; when all are done, the last n (ticked) */
const nextOf = (items, done, n = 3) => { const open = items.filter((a) => !done(a)); return (open.length ? open : items.slice(-n)).slice(0, n); };

let islandsPrefetched = false;
const prefetchIslands = () => {
  if (islandsPrefetched || navigator.connection?.saveData) return;
  islandsPrefetched = true;
  const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = '/3d/islands/islands.js';
  document.head.appendChild(l);
};
let tab = 'concepts'; // box 2's section, kept while you move around the site

export function mount(view) {
  let alive = true, offAcc = null;
  const draw = (list) => {
    const gate = gateNow('personal'), locked = gate !== 'open', asking = gate === 'locked'; // 'wait': the account is not known yet, so no sign-in bar (it would flash for a signed-in reader)
    const { read, best } = locked ? { read: {}, best: {} } : store.get();
    const isRead = (a) => !locked && !!read[`${a.section}/${a.slug}`];
    const of = (id) => list.filter((a) => a.section === id);
    const concepts = of('concepts'), conceptsRead = concepts.filter(isRead).length;
    const sv = locked ? solveState(list, {}, {}, {}) : solveState(list); // signed out: no record at all, not even a canvas design
    const solved = (a) => !locked && !!sv.rec[a.slug]?.solved;
    const pg = locked ? null : summary(list, { read, chosen: chosenPath() });

    // box 1's items, worked out first: the bar under the title names the path's next step only where no tile does
    const comps = of('components');
    // practice: the problem to open next first (one already begun says Continue), then the next ones not solved after it,
    // then from the start of the list, so the row is always full
    const probs = sv.probs || [];
    const after = sv.next ? probs.slice(probs.indexOf(sv.next)) : probs;
    const practice = [...new Set([sv.next, ...nextOf(after, solved, 3), ...nextOf(probs, solved, 3)].filter(Boolean))].slice(0, 3);
    const rows = { concepts: nextOf(concepts, isRead), components: nextOf(comps, isRead), practice };
    const pathNext = pg?.path && pg.next ? pg.next.a : null;
    const same = (a, b) => a.section === b.section && a.slug === b.slug;
    const shown = (a) => Object.values(rows).some((l) => l.some((x) => same(x, a)));
    const why = (a, label) => (pathNext && same(a, pathNext) ? pg.next.why : label);

    // the bar under the title
    const first = concepts[0];
    let track = '';
    if (asking) track = `<div class="ov-track" role="group" aria-label="Your progress">${TREND}<span>Track your progress.</span>${signInUnavailable()
      ? `<span class="muted">${esc(UNAVAILABLE)}</span>`
      : `<button type="button" class="btn light sm" data-ov-signin>Sign in</button>${first ? `<span class="muted">or start with <a href="/learn/concepts/${esc(first.slug)}">${esc(splitTitle(first.title)[0])}</a></span>` : ''}`}</div>`;
    else if (!locked) {
      const tc = tally('concepts', list), tp = tally('problems', list), tw = tally('practice', list);
      // the path's next step: named on its tile when one of the rows shows it, else here, so it shows once
      const path = pathNext && !shown(pathNext) ? `<a class="ov-path" href="${isProblem(pg.next.a) ? `/problems/${esc(pg.next.a.slug)}` : `/learn/${esc(pg.next.a.section)}/${esc(pg.next.a.slug)}`}">${esc(pg.next.why)}: <b>${esc(splitTitle(pg.next.a.title)[0])}</b> →</a>` : '';
      const fresh = !pg?.path && !Object.keys(read).length && !tp.done && !tw.done;
      track = `<div class="ov-track prog-line" role="group" aria-label="Your progress">${TREND}${conceptsRead ? '' : `<span><b>${tc.done}</b> of ${tc.total} concepts</span>`}<span><b>${tp.done}</b> of ${tp.total} problems</span><span><b>${tw.done}</b> of ${tw.total} warm-ups</span>${pg?.weakest ? `<span class="prog-weak">Weakest: <a href="/problems/${esc(pg.weakest.slug)}">${esc(pg.weakest.name)}</a></span>` : ''}${path}${fresh ? '<a class="ov-path" href="/start">New here? Pick a path →</a>' : ''}</div>`;
    }

    // box 1: one row per place, three items each
    const tile = (a, { href, label, sub, done, cls = '' }) => `<a class="ov-tile${done ? ' done' : ''}${cls}" href="${href}"><span class="mono">${esc(label)}</span><b>${esc(splitTitle(a.title)[0])}</b><span class="muted">${esc(sub)}</span>${done ? TICK : ARROW}</a>`;
    const learnTile = (a) => tile(a, { href: `/learn/${esc(a.section)}/${esc(a.slug)}`, label: why(a, `${a.section === 'concepts' ? 'Concept' : 'Component'} ${num(a)}`), sub: splitTitle(a.title)[1] || a.dek || '', done: isRead(a) });
    // no count per row: the bar under the title and the sidebar have them (progress is shown once, SITE-REVIEW.md round 1)
    const row = (id, name, all, tiles, extra = '') => `<div class="ov-row" style="--c: var(--${colour(id)})">
      <div class="ov-row-head"><h3><i class="sq" aria-hidden="true"></i>${esc(name)}</h3><a href="${all[0]}">${esc(all[1])} →</a></div>
      <div class="ov-tiles">${tiles}</div>${extra}</div>`;
    const resume = (a) => !!sv.rec[a.slug]?.started && !solved(a);
    const wk = weeklyIncident(), inc = wk.incident, incBest = best[inc.id];
    const incident = `<a class="ov-inc" href="/simulator/${esc(inc.id)}"><span class="mono">This week's incident${incBest?.passed ? ' · survived' : ''}</span><b>${esc(inc.title)}</b><span class="go">${incBest?.passed ? 'Try again' : 'Fix it'} →</span></a>`;
    const box1 = `<section class="ov-box" aria-labelledby="ov-next">
      <h2 class="ov-label mono" id="ov-next">${locked ? 'Where to start' : conceptsRead || sv.started ? 'Up next' : 'Start here'}</h2>
      ${row('concepts', 'Concepts', ['/learn/concepts', 'All concepts'], rows.concepts.map(learnTile).join(''))}
      ${row('components', 'Components', ['/learn/components', 'All components'], rows.components.map(learnTile).join(''))}
      ${row('problems', 'Practice', ['/problems', 'All problems'], practice.map((a, i) => tile(a, { href: `/problems/${esc(a.slug)}`, label: i === 0 && resume(a) ? 'Continue solving' : why(a, `Problem ${num(a)} · ${groupName(a)}`), sub: i === 0 && resume(a) && pathNext && same(a, pathNext) ? pg.next.why : 'Draw it on the canvas', done: solved(a), cls: i === 0 ? ' ov-solve' : '' })).join(''), incident)}
    </section>`;

    // box 2: every lesson, one section at a time
    const cards = (sec) => sec.groups.map(([g, gname]) => { const items = list.filter((a) => a.section === sec.id && a.group === g); return items.length ? `<h3 class="ov-group">${esc(gname)}<span class="mono">${items.length}</span></h3>
      <div class="ov-cards">${items.map((a) => `<a class="ov-card${isRead(a) ? ' done' : ''}" href="/learn/${esc(a.section)}/${esc(a.slug)}"><span class="mono">${esc(num(a))}</span><b>${esc(splitTitle(a.title)[0])}</b><span class="muted">${esc(splitTitle(a.title)[1] || a.dek || '')}</span>${isRead(a) ? TICK : ARROW}</a>`).join('')}</div>` : ''; }).join('');
    if (!SECTIONS.some((s) => s.id === tab)) tab = 'concepts';
    const box2 = `<section class="ov-all" aria-labelledby="ov-all-h">
      <div class="ov-all-head"><h2 class="ov-label mono" id="ov-all-h">Everything</h2>
        <div class="ov-tabs" role="group" aria-label="Section">${SECTIONS.map((s) => `<button type="button" data-ov-tab="${s.id}" aria-pressed="${s.id === tab}">${esc(s.name)}<span class="mono">${of(s.id).length}</span></button>`).join('')}</div></div>
      ${SECTIONS.map((s) => `<div class="ov-pane" data-ov-pane="${s.id}"${s.id === tab ? '' : ' hidden'}>${cards(s)}</div>`).join('')}
    </section>`;

    // a redraw (progress from another tab, the list arriving) keeps your place: the focused control and each strip's sideways scroll
    const focusables = () => [...view.querySelectorAll('a[href], button')]; // by position: the same address can be on a tile, a card and the footer
    const focusAt = focusables().indexOf(document.activeElement);
    const strips = [...view.querySelectorAll('.ov-tiles')].map((t) => t.scrollLeft);
    view.innerHTML = `
    <section class="page ov${locked ? ' locked' : ''}">
      <header class="ov-head">
        <h1 class="headline"><span class="thin">Your system design prep</span><span class="heavy accent">${conceptsRead ? `${conceptsRead} of ${concepts.length} concepts done` : 'Learn the ideas, then solve'}</span></h1>
        <p class="lead">Read the concepts and the components, then design real interview problems on the canvas and get them judged.</p>
      </header>
      ${track}
      ${box1}
      ${box2}
    </section>
    ${footer()}`;
    view.querySelectorAll('.ov-tiles').forEach((t, i) => { if (strips[i]) t.scrollLeft = strips[i]; });
    if (focusAt >= 0) focusables()[focusAt]?.focus({ preventScroll: true });
    view.querySelector('[data-ov-signin]')?.addEventListener('click', () => openSignIn('dashboard'));
    const solve = view.querySelector('.ov-solve');
    solve?.addEventListener('pointerenter', prefetchIslands, { once: true });
    solve?.addEventListener('focus', prefetchIslands, { once: true });
    view.querySelectorAll('[data-ov-tab]').forEach((b) => b.addEventListener('click', () => {
      tab = b.dataset.ovTab;
      view.querySelectorAll('[data-ov-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      view.querySelectorAll('[data-ov-pane]').forEach((p) => { p.hidden = p.dataset.ovPane !== tab; });
    }));
  };
  const first = listNow();
  draw(first);
  listArticles().then((l) => { if (alive && JSON.stringify(l) !== JSON.stringify(first)) draw(l); });
  const redraw = () => { if (alive) draw(listNow()); };
  addEventListener('tk-progress', redraw);
  // another tab's canvas save or progress redraws Home
  const onStorage = (e) => { if (['tk-lab-v1', 'tk-progress-v1', 'tk-subs-v1', 'tk-r3d-progress'].includes(e.key)) redraw(); };
  addEventListener('storage', onStorage);
  // sign-in turning out to be down (or back): the bar says so. Signing in or out is the gate's change, which redraws the page itself
  let down = signInUnavailable();
  offAcc = onAccount(() => { const d = signInUnavailable(); if (d !== down && !accountState().user) { down = d; redraw(); } });
  const offGate = watchGate('personal', () => { if (alive) window.tkRefresh?.(); });
  return () => { alive = false; removeEventListener('tk-progress', redraw); removeEventListener('storage', onStorage); offGate?.(); offAcc?.(); };
}
