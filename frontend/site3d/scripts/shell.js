// The app's frame for everything past the landing: a left sidebar on wide screens (after tech.katta.cc's own: the Dashboard,
// then Learn by section with how much is read, then Solve, then one account row: "Sign in" while signed out, your name once signed in,
// both opening /me, where signing in and out happen; since 2026-12-06 an article opens its group's lessons under its section's row, as fanout.sh does; the active row's
// fill slides between rows; "[" folds it to a rail of icons) and the glass bottom bar on phones. The landing keeps
// its own top bar; this frame is for working in the app. Since 2026-12-06 that top bar also runs over app pages on wide
// screens, beside the sidebar: the breadcrumb, search, theme and the account (SITE-REVIEW.md "One frame"); the sidebar's
// Search, Account and Theme (.side-x) are hidden there, and stay for the workspace and the simulator.
import { listNow, listArticles, SECTIONS, splitTitle } from './articles.js';
import { INCIDENTS } from './sim.js';
import { store } from './store.js';
import { accountState, onAccount, signInUnavailable } from './account.js';
import { openSignIn } from './signin.js';

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** each place in the app has one colour, shared by its sidebar row, its home card and its icon */
export const PLACES = [
  { id: 'me', href: '/home', name: 'Home', colour: 'sky', icon: 'grid', blurb: 'Where you are, what is next, and everything here' },
  { id: 'concepts', href: '/learn/concepts', name: 'Concepts', colour: 'lilac', section: true, blurb: 'The ideas every design is built from' },
  { id: 'components', href: '/learn/components', name: 'Components', colour: 'peach', section: true, blurb: 'The tools interviewers name, and when to pick them' },
  { id: 'interview-questions', href: '/learn/interview-questions', name: 'Interview guides', colour: 'mint', section: true, blurb: 'How to answer, and the written answer to every problem' },
  { id: 'real-systems', href: '/learn/real-systems', name: 'Real systems', colour: 'rose', section: true, blurb: 'How apps you use are built, part by part' },
  { id: 'practice', href: '/problems#warm-ups', name: 'Warm-ups', colour: 'lemon', icon: 'play', blurb: 'Pick the parts and watch them survive an evening' },
  // Solve: the canvas problems and the warm-ups are one list (/problems; Warm-ups is its second tab, kept in the #fragment). The challenges left
  // the lists on 2026-12-05 (SITE-REVIEW.md); /problems/challenge/<id> still opens.
  { id: 'problems', href: '/problems', name: 'Problems', colour: 'sky', icon: 'canvas', blurb: 'Draw the design on the canvas; the judge runs every test' },
  { id: 'quick-notes', href: '/learn/quick-notes', name: 'Quick Notes', colour: 'mist', icon: 'note', blurb: 'Short notes on one system each' },
  { id: 'you', href: '/me', name: 'You', colour: 'mist', icon: 'you', blurb: 'Sign in, your account and settings' },
  { id: 'sandbox', href: '/problems/sandbox', name: 'Sandbox', colour: 'mist', icon: 'canvas', blurb: 'A free canvas: any parts, any traffic' },
];
const ICONS = {
  home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="4" y="4" width="7" height="8" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/><rect x="4" y="14" width="7" height="6" rx="2"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  canvas: '<rect x="3.5" y="4.5" width="6" height="5" rx="1.5"/><rect x="14.5" y="14.5" width="6" height="5" rx="1.5"/><path d="M9.5 7h3a2 2 0 0 1 2 2v5.5"/>',
  note: '<path d="M6 3.5h9l3.5 3.5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15.5a1 1 0 0 1 1-1z"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  you: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  star: '<path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 18.9l1-5.4-4-3.8 5.4-.7z"/>',
  rail: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>',
};
export const icon = (p) => (p.icon ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[p.icon]}</svg>` : `<i class="sq" style="--c:var(--${p.colour})" aria-hidden="true"></i>`);
/** read and total for a place */
export function tally(id, list = listNow()) {
  const read = store.get().read;
  if (id === 'problems') { // the canvas's own record (pages/problems.js reads the same)
    let steps = {}; try { steps = JSON.parse(localStorage.getItem('tk-progress-v1') || '{}')?.steps || {}; } catch { /* blocked */ }
    const probs = list.filter((a) => a.section === 'interview-questions' && a.group !== 'start');
    return { done: probs.filter((a) => steps[`solved:${a.slug}`] === true).length, total: probs.length };
  }
  if (id === 'practice') { const best = store.get().best; return { done: INCIDENTS.filter((i) => best[i.id]?.passed).length, total: INCIDENTS.length }; }
  const mine = list.filter((a) => a.section === id);
  return { done: mine.filter((a) => read[`${a.section}/${a.slug}`]).length, total: mine.length };
}

const RAIL_KEY = 'tk-r3d-side';
let side = null, railSaved = false, here = { nav: '', path: '' }, openHere = false;
let routeTitle = ''; // the tab title when this address opened: until a page sets its own, it still names the last page
try { railSaved = localStorage.getItem(RAIL_KEY) === 'rail'; } catch { /* storage blocked */ }

/** the one account row's label: your name once signed in; "Sign in" while signed out (or not yet known); "You" where sign-in is off or down, so the row
 *  never promises a sign-in /me cannot offer (/me then says sign-in is unavailable) */
function accountLabel() {
  const a = accountState();
  return a.user?.name || a.user?.email || (a.ready && !a.enabled ? 'You' : 'Sign in');
}

function draw() {
  const list = listNow(), { nav, path } = here;
  // only a section's own pages light its row: drills and decision guides are Learn pages of no section, so no row is lit there
  const sec = (path.match(/^\/learn\/([\w-]+)/) || [])[1] || '';
  const onList = nav === 'problems' && path === '/problems';
  // Solve is two rows since 2026-12-05 (SITE-REVIEW.md): Problems (its page has the Problems | Warm-ups filter) and the Sandbox
  const active = nav === 'learn' ? sec : nav === 'sim' || onList ? 'problems' : nav === 'problems' ? (path === '/problems/sandbox' ? 'sandbox' : 'problems') : nav;
  const row = (p, label = p.name, cls = '') => { const t = p.section || p.id === 'problems' ? tally(p.id, list) : null;
    return `<a class="side-row${cls}${p.id === active ? ' on' : ''}" href="${p.href}" title="${esc(label)}" ${label !== p.name && label !== 'Sign in' ? 'data-private ' : ''}${p.id === active ? 'aria-current="page"' : ''}>${icon(p)}<span class="lbl">${esc(label)}</span>${t ? `<small class="lbl">${t.done}/${t.total}</small>` : ''}</a>`; };
  // on an article: every lesson of its section under the section's row, in its groups, in a box that scrolls with a scrollbar you can see;
  // it opens at the lesson you are reading (2026-12-06, after fanout.sh's course outline; SITE-REVIEW.md "The article as a lesson")
  const slug = (path.match(/^\/learn\/[\w-]+\/([\w-]+)/) || [])[1], cur = slug && list.find((a) => a.section === sec && a.slug === slug), read = store.get().read;
  const lessons = (id) => { if (!cur || id !== sec) return ''; const s = SECTIONS.find((x) => x.id === sec), mine = list.filter((a) => a.section === sec);
    const groups = (s?.groups || []).map(([g, name]) => [name, mine.filter((a) => a.group === g)]).filter(([, l]) => l.length);
    const item = (a) => `<li><a href="/learn/${a.section}/${a.slug}"${a === cur ? ' aria-current="page"' : ''}><span>${esc(splitTitle(a.title)[0])}</span>${read[`${a.section}/${a.slug}`] ? '<i class="tk" role="img" aria-label="Done"></i>' : ''}</a></li>`;
    return `<div class="side-sub lbl" role="group" tabindex="0" aria-label="${esc(s?.name || 'Lessons')}: every lesson">${groups.map(([name, l]) => `${groups.length > 1 ? `<p class="side-sub-h mono">${esc(name)}</p>` : ''}<ol>${l.map(item).join('')}</ol>`).join('')}</div>`; };
  const was = side.querySelector('.side-sub'), keep = was && side.dataset.sub === `${sec}/${cur?.slug}` ? was.scrollTop : null;
  side.dataset.sub = cur ? `${sec}/${cur.slug}` : '';
  side.innerHTML = `
    <div class="side-top"><a class="logo" href="/" aria-label="tech katta, the landing page"><span class="logo-mark" aria-hidden="true"><i></i><i></i></span><span class="lbl">tech katta</span></a>
      <button type="button" class="side-btn icon-btn" data-rail aria-label="Fold the sidebar" title="Fold the sidebar  [">${`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.rail}</svg>`}</button></div>
    <nav class="side-nav" aria-label="App"><i class="side-mark" aria-hidden="true"></i>
      <button type="button" class="side-row side-x" data-search title="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg><span class="lbl">Search</span><small class="lbl">⌘K</small></button>
      ${row(PLACES[0])}
      <p class="side-head lbl">Learn</p>
      ${PLACES.filter((p) => p.section).map((p) => row(p) + (p.id === active ? lessons(p.id) : '')).join('')}
      ${row(PLACES.find((p) => p.id === 'quick-notes'))}
      <p class="side-head lbl">Solve</p>
      ${['problems', 'sandbox'].map((id) => row(PLACES.find((p) => p.id === id))).join('')}
      <p class="side-head lbl side-x">Account</p>
      ${row(PLACES.find((p) => p.id === 'you'), accountLabel(), ' side-x')}
    </nav>
    <div class="side-foot side-x"><button class="theme" type="button" data-theme-btn></button></div>`;
  side.querySelector('[data-rail]').addEventListener('click', toggleRail);
  document.dispatchEvent(new CustomEvent('tk-theme-buttons'));
  requestAnimationFrame(placeMark);
  // the lesson list: opens with your lesson in its middle (a redraw of the same lesson keeps where you scrolled); its edges fade where there is more
  const sub = side.querySelector('.side-sub');
  if (sub) {
    const edges = () => { sub.classList.toggle('more-up', sub.scrollTop > 2); sub.classList.toggle('more-down', sub.scrollTop + sub.clientHeight < sub.scrollHeight - 2); };
    const on = sub.querySelector('[aria-current]');
    if (keep !== null) sub.scrollTop = keep; else if (on) sub.scrollTop = on.offsetTop - (sub.clientHeight - on.offsetHeight) / 2;
    sub.addEventListener('scroll', edges, { passive: true }); edges();
  }
}
/** the active row's fill: one shape that slides to the row you are on */
function placeMark() {
  const nav = side?.querySelector('.side-nav'), mark = nav?.querySelector('.side-mark'), on = nav?.querySelector('.side-row.on');
  if (!mark) return;
  if (!on) { mark.style.opacity = '0'; return; }
  mark.style.opacity = '1';
  mark.style.transform = `translateY(${on.offsetTop}px)`; mark.style.height = `${on.offsetHeight}px`;
  if (side.dataset.prev !== on.getAttribute('href')) { side.dataset.prev = on.getAttribute('href'); on.scrollIntoView({ block: 'nearest' }); }
}
// the simulator folds the sidebar to a rail for width (without touching your saved choice); touch screens never fold it,
// because a rail shows names only as tooltips
/** the workspace pages (the canvas island): a problem, challenge, sandbox, shared design or practice */
export const WS = /^\/(?:problems\/[\w-]+(?:\/[\w-]+)?|practice(?:\/[\w-]+)?)\/?$/;
// (a workspace address that shows the lock card, or is still waiting for the account, is an ordinary page: the sidebar stays open; pages/workspace.js sets body.ws-locked)
const focusPage = () => (here.nav === 'sim' && /^\/simulator\/[\w-]+/.test(here.path)) || (WS.test(here.path) && !document.body.classList.contains('ws-locked'));
const touchOnly = () => matchMedia('(hover: none)').matches;
function applyRail() { const rail = !touchOnly() && (focusPage() ? !openHere : railSaved); document.documentElement.toggleAttribute('data-rail', rail); setTimeout(placeMark, 260); }
/** fold or open the sidebar again after the page changed what kind of page it is */
export function syncRail() { applyRail(); }
function toggleRail() { if (touchOnly()) return; document.documentElement.classList.add('rail-anim'); setTimeout(() => document.documentElement.classList.remove('rail-anim'), 400); if (focusPage()) openHere = !openHere; else { railSaved = !railSaved; try { localStorage.setItem(RAIL_KEY, railSaved ? 'rail' : 'full'); } catch { /* blocked */ } } applyRail(); }

/** the top header's breadcrumb on wide screens (2026-12-06, after fanout.sh, internals.build and Hello Interview: one slim bar over the
 *  page says where you are, with search, theme and the account on its right; the sidebar is for moving around). The page's
 *  own breadcrumb is hidden there (app.css), so it is never said twice. The current page's name is the tab title's first part. */
function crumbTrail() {
  const { path } = here, title = document.title.split(' · ')[0] || '';
  const fresh = document.title !== routeTitle; // a page that sets its title once loaded (an article, a guide) has done so
  const sec = (id) => SECTIONS.find((x) => x.id === id);
  let m;
  if ((m = path.match(/^\/learn\/([\w-]+)\/([\w-]+)/))) {
    const s = sec(m[1]), parent = [s?.name || 'Learn', `/learn/${m[1]}`];
    const a = listNow().find((x) => x.section === m[1] && x.slug === m[2]);
    if (a) return [parent, [splitTitle(a.title)[0]]];
    // not in the list (yet, or at all): the article's own title once it has set one; never the section's name twice
    return fresh && title && title !== s?.name ? [parent, [splitTitle(title)[0]]] : [[parent[0]]];
  }
  if ((m = path.match(/^\/learn\/([\w-]+)$/))) return [[sec(m[1])?.name || title]];
  // a guide sets its title when it has loaded; until then (or if it fails) only the parent shows
  if (/^\/guides\/[\w-]+/.test(path)) return fresh && title !== 'Decision guides' ? [['Decision guides', '/guides'], [title]] : [['Decision guides']];
  return [[title]];
}
function drawCrumbs() {
  const el = document.querySelector('.top-crumbs');
  if (!el || !document.body.classList.contains('top-on')) return;
  const trail = crumbTrail();
  el.innerHTML = trail.map(([name, href], i) => (i === trail.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${href}">${esc(name)}</a><span class="sep" aria-hidden="true">/</span>`)).join('');
}

/** called by the router on every page: shows the frame on app pages, marks where you are */
export function updateShell(nav, path) {
  if (path !== here.path) { openHere = false; routeTitle = here.path ? document.title : ''; } // the first page's title is the server's own, for this address
  here = { nav, path };
  const app = nav && nav !== 'home';
  document.body.classList.toggle('in-app', !!app);
  document.body.classList.toggle('focus-page', /^\/simulator\/[\w-]+/.test(path)); // the full-screen simulator
  document.body.classList.toggle('ws-page', WS.test(path)); // the workspace pages: no page scroll, the island fills the area
  // the top header over app pages on wide screens; not over the full-screen simulator or the workspace, which have their own bars
  document.body.classList.toggle('top-on', !!app && !WS.test(path) && !/^\/simulator\/[\w-]+/.test(path));
  if (!side) {
    side = document.createElement('aside'); side.className = 'side'; side.setAttribute('aria-label', 'Sidebar');
    document.body.prepend(side);
    addEventListener('keydown', (e) => { const el = document.activeElement; if (e.key === '[' && !e.metaKey && !e.ctrlKey && !/^(input|textarea|select)$/i.test(el?.tagName || '')) toggleRail(); });
    addEventListener('resize', placeMark);
    addEventListener('tk-progress', () => side && document.body.classList.contains('in-app') && draw());
    listArticles().then(() => side && draw());
    onAccount(() => side && document.body.classList.contains('in-app') && draw());
    // "Free" marks the sample that opens without signing in. Where everything is open to this reader (sign-in is optional, or they
    // are signed in) it tells them nothing, so it is hidden (SITE-REVIEW.md round 4)
    const allOpen = () => { const a = accountState(); document.documentElement.classList.toggle('all-open', !a.ready || a.required === false || !!a.user); }; /* not shown until the account is known: no flash of it on tech.katta.cc */ allOpen(); onAccount(allOpen);
    // the phone bar's You: the account's initial once signed in
    const you = document.querySelector('.tabbar [data-you]');
    if (you) { const mark = () => { const u = accountState().user, t = (u?.name || u?.email || '').trim().charAt(0).toUpperCase(); you.classList.toggle('has-i', !!t); you.querySelector('i').dataset.i = t; }; mark(); onAccount(mark); }
    // the top bar's "Sign in" (phones, and the landing on wide screens): always there while signed out
    const topIn = document.querySelector('.top-signin');
    if (topIn) { topIn.addEventListener('click', () => openSignIn()); const sync = () => { topIn.hidden = !!accountState().user || signInUnavailable(); }; /* not offered when sign-in is down (the sidebar row then says You) */ sync(); onAccount(sync); }
    // the top header's breadcrumb and account (wide screens): the breadcrumb follows the tab title, which pages set once their content loads
    const top = document.querySelector('.top');
    if (top) {
      top.querySelector('.logo')?.insertAdjacentHTML('afterend', '<nav class="top-crumbs mono" aria-label="Breadcrumb"></nav>');
      top.insertAdjacentHTML('beforeend', `<a class="top-you" href="/me" hidden><i aria-hidden="true"></i><span data-private></span></a>`);
      const you = top.querySelector('.top-you');
      // signed in: your initial and name, opening /me; where sign-in is off or down: "You", as the sidebar row said
      const sync = () => { const u = accountState().user, name = (u?.name || u?.email || '').trim(); you.hidden = !u && !signInUnavailable(); you.querySelector('span').textContent = name || 'You'; you.querySelector('i').textContent = name.charAt(0).toUpperCase(); you.title = name ? `${name}: your account` : 'You'; };
      sync(); onAccount(sync);
      const t = document.querySelector('title');
      if (t) new MutationObserver(drawCrumbs).observe(t, { childList: true, characterData: true, subtree: true });
      listArticles().then(drawCrumbs, () => {});
    }
  }
  if (app) { draw(); applyRail(); }
  drawCrumbs();
}
