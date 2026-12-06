// Learn: four tabs (concepts, components, interview questions, real systems), the real articles grouped as the site
// groups them, as a plain list. Since 2026-12-05 (SITE-REVIEW.md) there is no 3D preview beside the list, no progress box
// and no count per group: the sidebar has the counts and Home has what is next. Each row still shows whether it is read.
import { listArticles, listNow, splitTitle, SECTIONS, FREE } from '../articles.js';
import { store } from '../store.js';
import { footer } from './landing.js';
import { PLACES } from '../shell.js';
// a row's tag shows only when it adds something: not when the title already says it all (Caching, "caching"), and never on the answer rows
// (each would say the same thing), since 2026-12-05, SITE-REVIEW.md round 2
const words = (t = '') => new Set(t.toLowerCase().match(/[a-z]{4,}/g)?.map((w) => w.replace(/(?:ering|eing|ing|er|ed|es|s|e)$/, '')) || []); // caching, cache: cach; clustering, cluster: clust
const whole = (t, h) => new RegExp(`(^|[^a-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(h); // the tag as whole words of the title (AI is not in "availability")
const tagFor = (a, h) => { if (!a.tag) return ''; const hw = words(h); const tw = [...words(a.tag)]; const t = a.tag.toLowerCase(), hl = h.toLowerCase(); return whole(t, hl) || whole(t.replace(/s\b/g, ''), hl.replace(/s\b/g, '')) || (tw.length && tw.every((w) => hw.has(w))) ? '' : tagText(a.tag); };
const tagText = (t = '') => t.toLowerCase().replace(/^./, (c) => c.toUpperCase()).replace(/\b(cap|cdc|api|sql|ai|cdn)\b/gi, (w) => w.toUpperCase());

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const HEAD = {
  concepts: ['The ideas every design is built from', 'Each is a full article to read, with the problems that use it beside it.'],
  components: ['The tools interviewers name', 'What each is for, where it stops, and when to pick it.'],
  'interview-questions': ['How to answer, and the answers', 'Seven guides on how to answer, then the written answer to every problem. Solve it first, then read how it is done.'],
  'real-systems': ['How apps you use are built', 'Real products at Indian scale, part by part.'],
};

export function mount(view, [sectionId], { reduced }) {
  const sec = SECTIONS.find((s) => s.id === sectionId) || SECTIONS[0];
  let alive = true, cleanup = [];
  const draw = (list) => {
    cleanup.forEach((f) => f()); cleanup = [];
    const read = store.get().read;
    const mine = list.filter((a) => a.section === sec.id);
    const groups = sec.groups.map(([g, name]) => [name, mine.filter((a) => a.group === g)]).filter(([, l]) => l.length);
    const other = mine.filter((a) => !sec.groups.some(([g]) => g === a.group));
    if (other.length) groups.push(['More', other]);
    // interview guides: the 7 "Start here" guides, then the written answer to each problem (reading only: the problem itself is in Solve)
    const answers = sec.id === 'interview-questions';
    if (answers) { const probs = mine.filter((a) => a.group !== 'start'); groups.splice(1, groups.length, ...(probs.length ? [['Answers to the problems', probs]] : [])); }
    const levels = [];
    const colour = (PLACES.find((p) => p.id === sec.id) || PLACES[2]).colour;
    view.innerHTML = `
    <section class="page learn" style="--acc: var(--${colour})">
      <header class="sec-head">
        <div>
          <nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><span>${esc(sec.name)}</span></nav>
          <h1 class="headline"><span class="thin">${esc(sec.name)}</span><span class="heavy accent">${esc(HEAD[sec.id][0])}</span></h1>
          <p class="lead">${esc(HEAD[sec.id][1])}</p>
          ${sec.id === 'concepts' ? `<p class="muted learn-more">Revising? <a href="/drills">One-minute drills</a> and <a href="/guides">decision guides</a> (Redis or Kafka? SQL or NoSQL?).</p>` : ''}
          <nav class="tabs" aria-label="Sections">${SECTIONS.map((s) => `<a href="/learn/${s.id}" ${s.id === sec.id ? 'aria-current="page"' : ''}>${esc(s.name)}<span class="mono">${list.filter((a) => a.section === s.id).length}</span></a>`).join('')}</nav>
        </div>
      </header>
      ${levels.length ? `<div class="seg levels" role="group" aria-label="Filter by difficulty" style="--n:${levels.length + 1}">${['all', ...levels].map((l, i) => `<button type="button" data-level="${l}" data-i="${i}" aria-pressed="${l === 'all'}">${l === 'all' ? 'All' : l[0].toUpperCase() + l.slice(1)}</button>`).join('')}<i class="seg-pill" aria-hidden="true"></i></div>`
        : groups.length > 1 && !answers ? `<nav class="jump" aria-label="Groups">${groups.map(([name], gi) => `<a href="#g-${gi}" data-jumpg="${gi}">${esc(name)}</a>`).join('')}</nav>` : ''}
      <div class="learn-cols one">
        <div class="learn-list">
          ${groups.map(([name, items], gi) => { const gid = sec.groups.find(([, n]) => n === name)?.[0] || 'more';
            return `<section class="track-block" id="g-${gi}" data-group="${gid}">
              <div class="track-head"><h2>${esc(name)}</h2></div>
              <ol class="lessons">
                ${items.map((a, i) => { const [h, rest] = splitTitle(a.title), isRead = read[`${a.section}/${a.slug}`], ans = answers && a.group !== 'start', tag = ans ? '' : tagFor(a, h); return `<li${ans ? ' class="ans"' : ''}>
                  <a class="lesson${isRead ? ' done' : ''}" href="/learn/${a.section}/${a.slug}">
                    <span class="st" role="img" aria-label="${isRead ? 'Done' : 'Not started'}">${isRead ? '<i class="tk" aria-hidden="true"></i>' : ''}</span>
                    <span class="l-n mono">${String(i + 1).padStart(2, '0')}</span>
                    <span class="l-main"><b>${esc(h)}${a.access === 'free' ? FREE : ''}</b><span class="muted">${esc(rest || a.dek)}</span></span>
                    ${tag ? `<span class="l-tag mono">${esc(tag)}</span>` : ''}
                  </a></li>`; }).join('')}
              </ol>
            </section>`; }).join('')}
        </div>
      </div>
    </section>
    ${footer()}`;

    // difficulty filter (interview questions): the pill slides to the choice; the start guides always show
    view.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => {
      view.querySelectorAll('[data-level]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      view.querySelector('.levels').style.setProperty('--at', b.dataset.i);
      view.querySelectorAll('.track-block').forEach((g) => { g.hidden = !(b.dataset.level === 'all' || g.dataset.group === b.dataset.level || !levels.includes(g.dataset.group)); });
    }));
    const tabs = view.querySelector('.tabs'), cur = tabs?.querySelector('[aria-current]'); if (cur) tabs.scrollLeft = cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2; // phones: the open tab is in view
    view.querySelectorAll('[data-jumpg]').forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); view.querySelector(`#g-${l.dataset.jumpg}`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }));
    // phones: swipe sideways to move between the tabs; the list follows the finger, then goes or springs back
    const learnEl = view.querySelector('.learn'), at = SECTIONS.findIndex((x) => x.id === sec.id);
    let x0 = 0, y0 = 0, dx = 0, horiz = null;
    const start = (e) => { if (innerWidth > 900 || e.touches.length !== 1 || e.target.closest('.tabs')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; horiz = null; learnEl.style.transition = 'none'; };
    const move = (e) => {
      if (!x0) return;
      const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (horiz === null && Math.hypot(mx, my) > 10) horiz = Math.abs(mx) > Math.abs(my) * 1.4;
      if (!horiz) return;
      const edge = (mx > 0 && at === 0) || (mx < 0 && at === SECTIONS.length - 1);
      dx = edge ? mx * 0.25 : mx; // a rubber band at the first and last tab
      learnEl.style.transform = `translateX(${dx * 0.6}px)`; learnEl.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / 900));
    };
    const end = () => {
      if (!x0) return; x0 = 0;
      const to = horiz && Math.abs(dx) > 70 ? at + (dx < 0 ? 1 : -1) : at;
      learnEl.style.transition = 'transform .3s var(--out), opacity .3s'; learnEl.style.transform = ''; learnEl.style.opacity = '';
      if (to !== at && SECTIONS[to]) { document.documentElement.dataset.dirHint = dx < 0 ? 'fwd' : 'back'; window.tkFresh = true; window.tkGo(`/learn/${SECTIONS[to].id}`); }
    };
    learnEl.addEventListener('touchstart', start, { passive: true }); learnEl.addEventListener('touchmove', move, { passive: true }); learnEl.addEventListener('touchend', end);
    cleanup.push(() => { learnEl.removeEventListener('touchstart', start); learnEl.removeEventListener('touchmove', move); learnEl.removeEventListener('touchend', end); });
  };
  const first = listNow();
  draw(first);
  listArticles().then((l) => { if (alive && l !== first && JSON.stringify(l) !== JSON.stringify(first)) draw(l); });
  return () => { alive = false; cleanup.forEach((f) => f()); };
}
