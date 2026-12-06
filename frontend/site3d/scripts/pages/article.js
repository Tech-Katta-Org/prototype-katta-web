// An article: the real article from the API, every block type rendered, with its 3D story (figures.js; the scroll plays
// it, as on the landing) one tap away in the Story | Text switch. Text is the default on every screen.
// Since 2026-12-06 it is laid out as fanout.sh lays out a lesson (SITE-REVIEW.md "The article as a lesson"): a title card
// (back to the section, the lesson's number, the title and the Story | Text switch), the text in a panel, "Used in" and
// "On this page" beside it, numbered Previous / Next cards, and a bar fixed to the bottom with the lesson's place in its group.
import { labHref } from '../solving.js';
import { mountStory, stageHtml } from '../story.js';
import { getArticle, listNow, listArticles, splitTitle, minutes, SECTIONS, SECOND, ensureStories } from '../articles.js';
import { recipeFor } from '../figures.js';
import { store } from '../store.js';
import { footer } from './landing.js';
import { PLACES } from '../shell.js';
import { watchGate } from '../gating.js';
import { readingNow, setReading, readingControl } from '../reading.js';
import { articlePublicHtml, problemPublicHtml, wirePublic } from './public.js';
import { readArticle as trackReading } from '../analytics.js';
import { usedIn } from '../used-in.js';
import { videoFor } from '../videos.js';

/** a small note that slides up from the bottom and goes */
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
  document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 1800); setTimeout(() => t.remove(), 2300);
}
const sentenceNo = (t = '') => sentence(t.replace(/\s*\/\/\s*/, ' '));

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** running text: escaped, with `code` spans */
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
// the contents list never numbers: the walkthrough's five steps are numbered in the text, the extra sections after them are not
const NUM = /^\d+\.\s*/;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const numOf = (no = '') => (no.match(/(\d+)/) || [])[1] || '';
// option labels arrive in capitals ("SQS, RABBITMQ"): sentence case, with names and acronyms restored
const PROPER = { sqs: 'SQS', sns: 'SNS', cdn: 'CDN', url: 'URL', sql: 'SQL', rabbitmq: 'RabbitMQ', kafka: 'Kafka', kinesis: 'Kinesis', pulsar: 'Pulsar', google: 'Google', 'pub/sub': 'Pub/Sub', api: 'API', cap: 'CAP', cdc: 'CDC', ai: 'AI', ind: 'IND', pak: 'PAK', vs: 'vs' };
const sentence = (t) => { const s = t.toLowerCase().replace(/[a-z/]+/g, (w) => PROPER[w] || w); return s.charAt(0).toUpperCase() + s.slice(1); };

function block(b, a) {
  switch (b.t) {
    case 'p': return `<p>${inline(b.x)}</p>`;
    case 'h2': return `<h2 id="${slugify(b.x)}" data-h2>${inline(b.x)}</h2>`;
    case 'h3': return `<h3>${inline(b.x)}</h3>`;
    case 'list': return `<ul>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;
    case 'table': return `<figure class="tbl">${b.label ? `<figcaption>${inline(b.label)}</figcaption>` : ''}<div class="tbl-scroll" tabindex="0"><table>
      ${b.head ? `<thead><tr>${b.head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead>` : ''}
      <tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${b.say ? `<p class="say"><span>Say it</span>${inline(b.say)}</p>` : ''}</figure>`;
    case 'code': return `<figure class="code">${b.label ? `<figcaption>${inline(b.label)}</figcaption>` : ''}<pre tabindex="0"><code>${esc(b.x)}</code></pre>${b.say ? `<p class="say"><span>Say it</span>${inline(b.say)}</p>` : ''}</figure>`;
    // a figure the 3D site cannot draw yet: its caption as a plain line, not an empty framed box (SITE-REVIEW.md, 2026-12-05)
    case 'fig': return `<p class="fig-line" data-fig>${inline(b.cap)}</p>`;
    case 'more': return `<details class="more"><summary>${inline(b.label)}</summary><div>${(b.body || []).map((x) => block(x, a)).join('')}</div></details>`;
    // the article's example system: a plain paragraph, its parts in a fold for whoever wants them (no card above the first section)
    case 'example': { const e = a.example; if (!e) return ''; return `<p class="example-line">${inline(e.text)}</p>
      ${e.parts?.length ? `<details class="more example-parts"><summary>${esc(e.name)}'s parts</summary><div><dl>${e.parts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl></div></details>` : ''}`; }
    // a "try it" box: never one that opens a challenge (challenges left the site on 2026-12-05), and none on a problem's guide, whose
    // first screen already has "Solve it on the canvas" (SITE-REVIEW.md round 2)
    case 'lab': if (/^\/problems\/challenge\//.test(labHref(b)) || (a.section === 'interview-questions' && a.group !== 'start')) return '';
      return `<aside class="try-lab"><p>${inline(b.x)}</p><a class="btn light sm" href="${esc(labHref(b))}">${esc(b.go || 'Try it')}<span class="chip violet">→</span></a></aside>`;
    case 'type': return `<article class="opt"><p class="opt-head">${b.name ? `<span class="mono">${esc(b.name)}</span>` : ''}<b>${esc(sentence(b.kind || ''))}</b></p>
      ${b.what ? `<p>${inline(b.what)}</p>` : ''}
      <dl>${[['Good for', b.use], ['Watch out', b.avoid], ['Example', b.ex], ['Like', b.like]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl>
      ${b.more?.length ? `<ul>${b.more.map((m) => `<li>${inline(m)}</li>`).join('')}</ul>` : ''}</article>`;
    case 'analogy': return `<aside class="analogy"><span class="mono">Think of it as</span><p>${inline(b.x)}</p></aside>`;
    default: return b.x ? `<p>${inline(b.x)}</p>` : '';
  }
}

/** the public part the server put in the page's HTML for search engines (frontend/seo.js): what is shown when the API cannot be reached on the first load */
function fromPrerender(slug) {
  try {
    const kept = window.__tkPre;
    if (!kept || kept.path !== location.pathname.replace(/(.)\/$/, '$1')) return null;
    const art = kept.node.querySelector('article');
    if (!art) return null;
    const h1 = art.querySelector('h1'), ps = [...art.querySelectorAll(':scope > p')].filter((p) => !p.querySelector('time'));
    if (!h1 || ps.length < 2) return null;
    return { section: '', slug, title: h1.textContent, dek: ps[1].textContent, body: ps.slice(2).map((p) => ({ t: 'p', x: p.textContent })), headings: [...art.querySelectorAll('.tk-locked ol li')].map((li) => li.textContent), kind: 'article', locked: true };
  } catch { return null; }
}

export function mount(view, [section, slug], { reduced }) {
  const pre = fromPrerender(slug);
  let alive = true, story = null, io = null, offGate = null, stopReading = null, offPublic = null; const ac = new AbortController();
  const head = listNow().find((x) => x.slug === slug && x.section === section);
  const sec = SECTIONS.find((s) => s.id === section) || SECTIONS[0];
  // the loading header is the finished header's own layout (the same hero step, label, title, dek, meta line and buttons), so nothing moves when the text arrives
  const hGroup = head ? ((sec.groups.find(([g]) => g === head.group) || [])[1] || '') : '', [h1a, h1b] = head ? splitTitle(head.title) : ['One moment', ''], h2b = h1b || (head ? SECOND[slug] : '') || '';
  view.innerHTML = `<section class="story landing-story article-story reader-wait"><div class="step hero" data-step="0" aria-busy="true">
    <nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><a href="/learn/${esc(sec.id)}">${esc(sec.name)}</a></nav>
    <p class="kicker"><span>${esc(sec.name.replace(/s$/, ''))} ${head ? numOf(head.no) : ''}</span><i></i>${esc(hGroup)}</p>
    <h1 class="headline"><span class="thin">${esc(h1a)}</span>${h2b ? `<span class="heavy accent">${esc(h2b)}</span>` : ''}</h1>
    <p class="lead">${esc(head?.dek || '\u00a0')}</p>
    <p class="meta mono skel-meta" role="status" aria-label="Loading">&nbsp;</p>
    <div class="actions"><button class="btn dark" type="button" disabled>Play the story<span class="chip">↓</span></button><button class="btn light" type="button" disabled>Skip to the article</button></div>
  </div></section>`;

  getArticle(slug).then(async (a) => {
    if (!alive) return;
    // the API cannot be reached: the public part from the page's own HTML (first load) or from the list's header; never the locked text
    if (!a && pre && pre.title) a = { ...pre, section, no: head?.no, group: head?.group, date: head?.date };
    if (!a && head) a = { section, slug, title: head.title, dek: head.dek, no: head.no, group: head.group, date: head.date, body: [], headings: [], kind: 'article', locked: true };
    if (!a && !head) { view.innerHTML = `<section class="page narrow missing"><nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><span>Not found</span></nav><h1 class="headline"><span class="thin">No article at this address</span><span class="heavy">It may have moved</span></h1><p><a class="btn dark" href="/learn/${esc(sec.id)}">See all ${esc(sec.name.toLowerCase())}<span class="chip">→</span></a></p></section>${footer()}`; return; }
    if (!a) { view.innerHTML = `<section class="page narrow missing"><nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><span>Offline</span></nav><h1 class="headline"><span class="thin">This article could not load</span><span class="heavy">Check your connection and try again</span></h1><p><a class="btn dark" href="/learn/${esc(section)}">Back to ${esc(sec.name.toLowerCase())}<span class="chip">→</span></a></p></section>${footer()}`; return; }
    const list = await listArticles();
    if (!alive) return;
    offGate = watchGate('article', () => window.tkRefresh?.());
    // signed out (or sign-in unavailable): the API sends only the public part (header, first 2 paragraphs, section names; for a
    // problem its title, difficulty and brief). That is all there is to draw: the page below never sees the rest.
    if (a.locked) {
      const crumbs = `<nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><a href="/learn/${esc(sec.id)}">${esc(sec.name)}</a></nav>`;
      const groupName = (sec.groups.find(([g]) => g === (head?.group || a.group)) || [])[1] || '';
      const [t1, t2a] = splitTitle(a.title), t2 = t2a || SECOND[a.slug] || '';
      view.innerHTML = (a.kind === 'problem'
        ? problemPublicHtml({ title: a.title, difficulty: groupName || a.difficulty, brief: a.brief }, { crumbs, kicker: `${sec.name.replace(/s$/, '')} ${numOf(head?.no || a.no)}` })
        : articlePublicHtml(a, { crumbs, kicker: [`${sec.name.replace(/s$/, '')} ${numOf(head?.no || a.no)}`, groupName], t1, t2 })) + footer();
      document.title = `${a.title} · Tech Katta`;
      offPublic = wirePublic(view);
      return;
    }
    // the content lock (gate.js): signed in, everything
    const cut = false;
    await ensureStories(true); // the 3D story's words and sentences come from the API, for signed-in readers
    if (!alive) return;
    const visible = a.body;
    if (!cut) stopReading = trackReading(a.section, a.slug);
    const mine = list.filter((x) => x.section === a.section), at = mine.findIndex((x) => x.slug === a.slug);
    if (at >= 0) { a.group = mine[at].group; a.no = mine[at].no; } // the list carries the real group and number
    const next = mine[at + 1], prev = mine[at - 1];
    const id = `${a.section}/${a.slug}`, groupName = (sec.groups.find(([g]) => g === a.group) || [])[1] || '';
    const [t1, t2a] = splitTitle(a.title), t2 = t2a || SECOND[a.slug] || '';
    const phone = innerWidth <= 760;
    // phones: every chapter keeps its system centred in the top part of the screen, above the glass panel of words
    const span = (sy) => { const ps = Object.values(sy.parts), xs = ps.map((q) => q.x), zs = ps.map((q) => q.z); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); };
    const heroZoom = (sy) => { const w = span(sy); return w < 7 ? 1.55 : w < 10 ? 1.32 : 1.18; }; // small systems sit further back, clear of the headline
    // a chapter may name a section of the article (step.h2): its words then come from that section's own opening
    const fromBody = (step) => {
      if (!step.h2) return step;
      const k = a.body.findIndex((b) => b.t === 'h2' && b.x.toLowerCase().startsWith(step.h2.toLowerCase()));
      if (k < 0) return step;
      let text = '';
      for (let j = k + 1; j < a.body.length && a.body[j].t !== 'h2' && text.length < 140; j++) { const b = a.body[j], x = b.t === 'p' ? b.x : b.t === 'list' ? b.items.slice(0, 2).join(' ') : ''; if (x) text += (text ? ' ' : '') + x.replace(/`/g, ''); }
      if (text.length > 260) { const cut = text.slice(0, 260), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? ')); text = end > 80 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`; }
      if (!text) { for (let j = k + 1; j < a.body.length && a.body[j].t !== 'h2'; j++) if (a.body[j].t === 'type' && a.body[j].what) text = a.body[j].what; }
      if (!text) { const tb = a.body.slice(k + 1).find((b, j, arr) => b.t === 'table' && !arr.slice(0, j).some((x) => x.t === 'h2')); if (tb) text = `${tb.rows.map((r) => r[0]).join(', ')}.`; }
      if (text.length > 260) { const cut = text.slice(0, 260), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? ')); text = end > 80 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`; }
      return { ...step, words: [step.words?.[0] || a.body[k].x, step.words?.[1] || ''], text: text || step.text };
    };
    const steps = recipeFor(a).map(fromBody).map((s, i) => (i === 0 ? { ...s, cam: { side: false, cx: innerWidth >= 1000 ? 0.7 : innerWidth > 760 ? 0.8 : 0.75, sy: 0.56, el: 30, zoom: heroZoom(s.system) * (innerWidth >= 1000 ? 1.14 : innerWidth > 760 ? 1.3 : 1), phoneSy: 0.74, phoneZoom: 1.06, ...(s.cam || {}) } }
      : phone ? { ...s, cam: { ...(s.cam || {}), side: false, phoneSy: 0.3, phoneZoom: 1.75 } } : s));
    const h2s = visible.filter((b) => b.t === 'h2');
    const colour = (PLACES.find((p) => p.id === a.section) || PLACES[2]).colour;
    const isDone = !!store.get().read[id], isProblem = a.section === 'interview-questions' && a.group !== 'start';
    const text = readingNow() === 'text'; // Text: straight to the words, still figures, no 3D
    // the lesson's place, after fanout.sh (2026-12-06): "01.04" is the 4th lesson of the section's 1st group; the group's own list
    const lessonNo = (x) => { const gi = sec.groups.findIndex(([g]) => g === x.group), grp = mine.filter((y) => y.group === x.group);
      const k = grp.findIndex((y) => y.slug === x.slug);
      return gi < 0 || k < 0 ? numOf(x.no) : `${String(gi + 1).padStart(2, '0')}.${String(k + 1).padStart(2, '0')}`; };
    const me = mine[at] || { ...a, group: a.group }, group = mine.filter((x) => x.group === a.group), pos = group.findIndex((x) => x.slug === a.slug) + 1;
    const hrefOf = (x) => `/learn/${x.section}/${x.slug}`, read = store.get().read;
    // "Used in": the problems that use this concept or component; beside a problem's answer, what it uses (used-in.js)
    const probs = list.filter((x) => x.section === 'interview-questions' && x.group !== 'start');
    const used = usedIn(a.slug).map((s) => (isProblem ? list.find((x) => x.slug === s && (x.section === 'concepts' || x.section === 'components')) : probs.find((x) => x.slug === s))).filter(Boolean).slice(0, 8);
    const usedHtml = (cls) => (used.length ? `<section class="used-in ${cls}" aria-label="${isProblem ? 'What this answer uses' : 'Problems that use this'}"><p class="mono">${isProblem ? 'Uses' : 'Used in'}</p><ul>${used.map((x) => {
      const c = (PLACES.find((p) => p.id === x.section) || PLACES[2]).colour, label = isProblem ? (SECTIONS.find((s) => s.id === x.section)?.name || '').replace(/s$/, '') : (SECTIONS[2].groups.find(([g]) => g === x.group) || [])[1] || '';
      return `<li><a href="${isProblem ? hrefOf(x) : `/problems/${esc(x.slug)}`}"><i class="sq" style="--c:var(--${c})" aria-hidden="true">${isProblem ? NOTE : CANVAS}</i><span>${esc(isProblem ? splitTitle(x.title)[0] : x.title)}</span><small class="mono">${esc(label)}</small></a></li>`; }).join('')}</ul></section>` : '');
    const CANVAS = '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="6" height="5" rx="1.5"/><rect x="14.5" y="14.5" width="6" height="5" rx="1.5"/><path d="M9.5 7h3a2 2 0 0 1 2 2v5.5"/></svg>', NOTE = '<svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z"/><path d="M13 4h5.5c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5H13z"/></svg>';
    // the lesson's video, under the title card as on fanout.sh: every article has the space; until its video is made, the frame says so (videos.js)
    const vid = videoFor(a.section, a.slug), PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
    const videoHtml = `<section class="lesson-video" id="video" aria-labelledby="video-h">
      <p class="lv-head mono" id="video-h">Video<span aria-hidden="true">·</span>${esc(lessonNo(me))}${vid?.length ? `<span aria-hidden="true">·</span>${esc(vid.length)}` : ''}</p>
      ${vid ? `<video class="lv-frame" controls preload="none" playsinline${vid.poster ? ` poster="${esc(vid.poster)}"` : ''} src="${esc(vid.src)}">${vid.captions ? `<track kind="captions" srclang="en" label="English" src="${esc(vid.captions)}" default>` : ''}</video>`
        : `<div class="lv-frame lv-soon"><span class="lv-play">${PLAY}</span><p><b>The video for this lesson is on its way.</b><span>Everything it will cover is in the text below.</span></p></div>`}
    </section>`;
    const solve = isProblem ? `<a class="btn dark" href="/problems/${esc(a.slug)}" data-solve>Solve it on the canvas<span class="chip">→</span></a>` : '';
    const ARROW = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    view.innerHTML = `
    ${text ? '' : `<section class="story landing-story article-story">
      ${stageHtml(`<div class="progress"><span class="mono n">00 / 0${steps.length - 1}</span><span class="segs">${steps.slice(1).map(() => '<i></i>').join('')}</span></div>`)}
      <div class="step hero" data-step="0">
        <nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><a href="/learn/${a.section}">${esc(sec.name)}</a></nav>
        <p class="kicker"><span>${esc(sec.name.replace(/s$/, ''))} ${numOf(a.no)}</span><i></i>${esc(groupName)}</p>
        <h1 class="headline"><span class="thin">${esc(t1)}</span>${t2 ? `<span class="heavy accent">${esc(t2)}</span>` : ''}</h1>
        <p class="lead">${inline(a.dek)}</p>
        <p class="meta mono">${minutes(a)} min read${a.date ? ` · Updated ${esc(a.date)}` : ''}${read[id] ? ' · <span class="ok">done</span>' : ''}</p>
        <div class="actions">${isProblem ? `${solve}<button class="btn light" type="button" data-next>Play the story<span class="chip violet">↓</span></button><button class="btn light skip-wide" type="button" data-skip>Skip to the article</button>` : `<button class="btn dark" type="button" data-next>Play the story<span class="chip">↓</span></button><button class="btn light" type="button" data-skip>Skip to the article</button>`}${readingControl('story')}</div>
      </div>
      ${steps.slice(1).map((s, i) => `<div class="step" data-step="${i + 1}">
        <p class="kicker"><span>0${i + 1}</span><i></i>${esc(t1)}</p>
        <h2 class="headline"><span class="thin">${esc(s.words?.[0] || '')}</span><span class="heavy accent">${esc(s.words?.[1] || '')}</span></h2>
        <p class="lead">${inline(s.text || '')}</p>
        ${i === steps.length - 2 ? '<div class="actions"><button class="btn light" type="button" data-skip>Read the article<span class="chip violet">↓</span></button></div>' : ''}
      </div>`).join('')}
    </section>`}
    <article class="reader lesson-page${text ? ' text-mode' : ''}" id="read" style="--acc: var(--${colour})">
      <i class="read-line" aria-hidden="true"></i>
      <div class="reader-grid">
        <div class="lesson-main">
          ${text ? `<header class="lesson-card">
            <nav class="lesson-crumb" aria-label="Breadcrumb"><a href="/learn/${a.section}">${ARROW('M15 6l-6 6 6 6')}${esc(sec.name)}</a>${groupName ? `<span aria-hidden="true">/</span><span>${esc(groupName)}</span>` : ''}</nav>
            <p class="lesson-no mono">${esc(lessonNo(me))}</p>
            <div class="lesson-title"><h1>${esc(t1)}${t2 ? `<span>${esc(t2)}</span>` : ''}</h1>${readingControl('text')}</div>
            <p class="lead">${inline(a.dek)}</p>
            <p class="meta mono">${minutes(a)} min read${a.date ? ` · Updated ${esc(a.date)}` : ''}${read[id] ? ' · <span class="ok">done</span>' : ''}</p>
            ${solve ? `<div class="actions">${solve}</div>` : ''}
          </header>` : ''}
          ${videoHtml}
          <div class="prose lesson-body">
            ${h2s.length > 2 ? `<header class="prose-head"><details class="phone-toc"><summary>On this page</summary><ol>${h2s.map((h) => `<li><a href="#${slugify(h.x)}" data-jump>${inline(h.x.replace(NUM, ''))}</a></li>`).join('')}</ol></details></header>` : ''}
            <div class="rd-full${cut ? ' preview-fade' : ''}">${visible.map((b) => block(b, a)).join('')}</div>
            ${!cut && Array.isArray(a.sources) && a.sources.length ? `<aside class="sources" aria-label="Sources"><h2 class="mono">Sources</h2><ul>${a.sources.filter((s) => s && /^https:\/\//.test(s.url)).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join('')}</ul></aside>` : ''}
          </div>
          ${usedHtml('used-inline')}
          <footer class="rd-foot">
            <div class="rd-end"><div class="complete-wrap" ${cut ? 'hidden' : ''}><button type="button" class="btn dark complete" data-complete>${isDone ? 'Next' : 'Mark complete'}${next ? ' & next' : ''}<span class="chip">→</span></button><span class="burst" aria-hidden="true"></span></div></div>
            <div class="pager">
              ${prev ? `<a class="page-link" href="${hrefOf(prev)}"><small>Previous</small><span><b class="mono">${esc(lessonNo(prev))}</b>${esc(prev.title)}</span></a>` : '<span></span>'}
              ${next ? `<a class="page-link next" href="${hrefOf(next)}"><small>Next</small><span><b class="mono">${esc(lessonNo(next))}</b>${esc(next.title)}</span></a>` : `<a class="page-link next" href="/learn/${a.section}"><small>Done</small><span>Back to ${esc(sec.name.toLowerCase())}</span></a>`}
            </div>
          </footer>
        </div>
        <aside class="reader-rail" aria-label="Lesson navigation">
          ${usedHtml('used-rail')}
          ${h2s.length > 1 ? `<nav class="rail-toc" aria-label="On this page"><p class="mono">On this page</p><ol>${h2s.map((h) => `<li><a href="#${slugify(h.x)}" data-jump>${inline(h.x.replace(NUM, ''))}</a></li>`).join('')}</ol></nav>` : ''}
        </aside>
      </div>
    </article>
    <nav class="lesson-bar" aria-label="Lesson">
      <a class="lb-sec" href="/learn/${a.section}"><i class="sq" style="--c:var(--${colour})" aria-hidden="true"></i>${esc(sec.name)}</a>
      <div class="lb-mid">
        ${prev ? `<a class="lb-arrow" href="${hrefOf(prev)}" aria-label="Previous: ${esc(prev.title)}" title="Previous">${ARROW('M15 6l-6 6 6 6')}</a>` : `<span class="lb-arrow" aria-hidden="true">${ARROW('M15 6l-6 6 6 6')}</span>`}
        <button type="button" class="lb-list" aria-expanded="false" aria-controls="lb-pop" aria-label="${esc(groupName || sec.name)}: lesson ${pos} of ${group.length}. Show the lessons"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="lb-g">${esc(groupName || sec.name)}</span><small class="mono">${pos}/${group.length}</small></button>
        ${next ? `<a class="lb-arrow" href="${hrefOf(next)}" aria-label="Next: ${esc(next.title)}" title="Next">${ARROW('M9 6l6 6-6 6')}</a>` : `<span class="lb-arrow" aria-hidden="true">${ARROW('M9 6l6 6-6 6')}</span>`}
      </div>
      <div class="lb-end">
        <a class="lb-video" href="#video" data-video>${PLAY}Video</a>
        <button type="button" class="lb-icon" data-share aria-label="Share this lesson" title="Share"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
        <button type="button" class="lb-icon lb-done${isDone ? ' on' : ''}" data-done aria-label="${isDone ? 'Done' : 'Mark done'}" title="${isDone ? 'Done' : 'Mark done'}" ${isDone ? 'aria-disabled="true"' : ''}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        ${next ? `<a class="btn dark sm lb-next" href="${hrefOf(next)}">Next<span class="chip">→</span></a>` : `<a class="btn dark sm lb-next" href="/learn/${a.section}">All ${esc(sec.name.toLowerCase())}</a>`}
      </div>
      <div class="lb-pop" id="lb-pop" hidden>
        <p class="mono">${esc(groupName || sec.name)} · ${group.length} lessons</p>
        <ol>${group.map((x) => `<li><a href="${hrefOf(x)}"${x.slug === a.slug ? ' aria-current="page"' : ''}><span class="mono">${esc(lessonNo(x))}</span><span>${esc(splitTitle(x.title)[0])}</span>${read[`${x.section}/${x.slug}`] ? '<i class="tk" role="img" aria-label="Done"></i>' : ''}</a></li>`).join('')}</ol>
        <a class="lb-all" href="/learn/${a.section}">All ${esc(sec.name.toLowerCase())}<span aria-hidden="true">→</span></a>
      </div>
    </nav>
    ${footer()}`;
    document.body.classList.add('has-lesson-bar');

    const root = view.querySelector('.story');
    if (root) {
      const n = root.querySelector('.progress .n'), segs = [...root.querySelectorAll('.segs i')];
      story = mountStory(root, steps, { reduced, intro: true, label: `${t1}, as a 3D system that changes as you scroll. The words beside it say the same.`, onStep: (i) => { n.textContent = `0${i} / 0${steps.length - 1}`; segs.forEach((s, k) => s.classList.toggle('on', k < i)); }, to2d: () => { setReading('text'); window.tkRefresh?.(); scrollTo(0, 0); } }); // "Try it in 2D": the article's flat version is Text reading
    }
    // Reading: Story | Text, remembered; the page is drawn again in the other mode
    view.querySelectorAll('[data-reading]').forEach((b) => b.addEventListener('click', () => { if ((b.dataset.reading === 'text') === text) return; setReading(b.dataset.reading); window.tkRefresh?.(); scrollTo(0, 0); }));
    const go = (top) => scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    root?.querySelector('[data-next]')?.addEventListener('click', () => { const el = root.querySelector('[data-step="1"]'); go(el.offsetTop + innerHeight * 0.28); });
    // the bar's lesson list: opens above the bar; Escape, a click outside or a chosen lesson closes it
    const bar = view.querySelector('.lesson-bar'), listBtn = bar.querySelector('.lb-list'), pop = bar.querySelector('.lb-pop');
    const setPop = (open) => { pop.hidden = !open; listBtn.setAttribute('aria-expanded', String(open)); if (open) pop.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); };
    listBtn.addEventListener('click', () => setPop(pop.hidden));
    document.addEventListener('click', (e) => { if (!pop.hidden && !bar.contains(e.target)) setPop(false); }, { signal: ac.signal });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { setPop(false); listBtn.focus(); } }, { signal: ac.signal });
    bar.querySelector('[data-video]').addEventListener('click', (e) => { e.preventDefault(); const v = view.querySelector('#video'); if (v) go(v.getBoundingClientRect().top + scrollY - 90); });
    // the bar's tick: marks the lesson done where you are, without leaving it
    const doneBtn = bar.querySelector('[data-done]');
    doneBtn.addEventListener('click', () => {
      if (store.get().read[id]) return;
      store.markRead(id); toast('Marked complete');
      doneBtn.classList.add('on'); doneBtn.setAttribute('aria-label', 'Done'); doneBtn.title = 'Done'; doneBtn.setAttribute('aria-disabled', 'true');
      const item = pop.querySelector('[aria-current]'); if (item && !item.querySelector('.tk')) item.insertAdjacentHTML('beforeend', '<i class="tk" role="img" aria-label="Done"></i>');
    });
    view.querySelectorAll('[data-skip]').forEach((b) => b.addEventListener('click', () => go(view.querySelector('#read').offsetTop - (document.body.classList.contains('top-on') && innerWidth >= 1000 ? 76 : 20)) /* clear of the wide screens' top header */));
    view.querySelectorAll('[data-jump]').forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); const el = view.querySelector(l.getAttribute('href')); if (el) go(el.getBoundingClientRect().top + scrollY - 90); }));

    const heads = [...view.querySelectorAll('[data-h2]')];
    // which section you are in: the contents list follows it; the line at the top shows how far
    // 68: tables and code that scroll sideways fade at the edge that has more
    const fades = [...view.querySelectorAll('.tbl-scroll, .code pre')];
    const setFades = () => fades.forEach((e) => { e.classList.toggle('fade-r', e.scrollLeft + e.clientWidth < e.scrollWidth - 2); e.classList.toggle('fade-l', e.scrollLeft > 2); });
    fades.forEach((e) => e.addEventListener('scroll', setFades, { passive: true })); addEventListener('resize', setFades, { signal: ac.signal }); requestAnimationFrame(setFades);
    const toc = [...view.querySelectorAll('.rail-toc a')], line = view.querySelector('.read-line'), readEl = view.querySelector('#read');
    const onScroll = () => {
      let k = 0; heads.forEach((h, i) => { if (h.offsetParent && h.getBoundingClientRect().top < innerHeight * 0.45) k = i; });
      toc.forEach((l, i) => l.classList.toggle('on', i === k));
      const r = readEl.getBoundingClientRect(), f = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
      line.style.transform = `scaleX(${f.toFixed(3)})`; line.style.opacity = r.top < 0 ? '1' : '0';
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // share: the phone's share sheet, or copy the link
    view.querySelector('[data-share]').addEventListener('click', async () => {
      const url = location.href;
      try { if (navigator.share) await navigator.share({ title: a.title, text: a.dek, url }); else { await navigator.clipboard.writeText(url); toast('Copied the link'); } } catch { /* closed */ }
    });
    // mark complete: a tick and a burst in the part colours, then on to the next lesson
    view.querySelector('[data-complete]').addEventListener('click', (e) => {
      const btn = e.currentTarget, wasDone = !!store.get().read[id];
      store.markRead(id);
      if (!wasDone) { toast('Marked complete'); if (!reduced) { const burst = view.querySelector('.burst'); burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go'); } }
      btn.disabled = true;
      setTimeout(() => { window.tkFresh = true; window.tkGo(next ? `/learn/${a.section}/${next.slug}` : `/learn/${a.section}`); }, wasDone || reduced ? 0 : 700);
    });
    io = { disconnect() {}, _off: () => removeEventListener('scroll', onScroll) };
  });
  return () => { alive = false; document.body.classList.remove('has-lesson-bar'); offGate?.(); offPublic?.(); stopReading?.(); ac.abort(); story?.destroy(); io?.disconnect(); io?._off?.(); };
}
