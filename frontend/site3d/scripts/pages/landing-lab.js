// The sections of the landing under the 3D story: a glimpse of the design canvas, then one closing block (free while in beta,
// sign in, and a line to the paths on /start). Since 2026-12-05 (round 2, SITE-REVIEW.md) the three path cards are that one
// line: /start has the paths in full.
// The glimpse is the canvas every problem opens in (the React island, /3d/islands): its parts rail (Edge, Compute, Data), the
// URL shortener's starting design and its "1 thing to fix" bar. Since 2026-12-07 the design is drawn in 3D (owner: "a 2d
// canvas is not attractive, have a 3d canvas there"): the same engine and pastels as the story above, started when the
// glimpse scrolls into view (world-lazy.js, so the first view keeps its budget). The flat HTML row stays underneath: it is
// what shows until the 3D is live, and the whole look where 3D can't run (no WebGL, less motion asked for, 2D chosen).
// Every part, arrow and button is a button: tapping one asks for the sign-in (landing.js wires the taps; owner,
// 2026-12-05). It replaced the "Fix the failing system" chart demo.
import { esc } from '../ui.js';
import { KIND_PASTEL } from '../palette.js';

/** the canvas's parts rail, in its order and groups (frontend/src/lab: paletteV2); each with the 3D kind whose pastel it wears */
export const RAIL = [
  ['Edge', [['Clients', 'laptop'], ['CDN', 'globe'], ['API Gateway', 'lb'], ['Load Balancer', 'lb']]],
  ['Compute', [['Server', 'server'], ['Real-time gateway', 'server'], ['Scheduler', 'consumer'], ['Stream processor', 'consumer']]],
  ['Data', [['Database', 'db'], ['Cache', 'cache'], ['Coordination service', 'db'], ['Queue', 'queue'], ['Event stream', 'kafka'], ['Pub/sub channel', 'kafka']]],
];
/** the URL shortener's starting design on the canvas: three parts joined by two arrows, and the check it fails */
export const STARTER = {
  problem: 'url-shortener', title: 'Design a URL shortener',
  nodes: [['Clients', 'Edge', 'laptop', ''], ['Load Balancer', 'Edge', 'lb', 'spreads load evenly'], ['Server', 'Compute', 'server', '2 × m5.large']],
  arrows: ['HTTPS', 'REST'],
  fix: 'Server reaches no database: draw an arrow from it to the store that keeps links.',
};
/** the same starting design as 3D parts: clients → load balancer → server, and the database it lacks (pulsing, its path
 *  failing). Ids are the names landing.js answers a tap with. Wide screens lay it out as a row; phones (a tall, narrow
 *  board) stand it up as a column that comes toward you, the missing database nearest. */
export function starter3d(phone = false) {
  const names = ['Clients', 'Load Balancer', 'Server', 'Database'], kinds = ['laptop', 'lb', 'server', 'db'];
  const parts = Object.fromEntries(names.map((n, i) => [n, { kind: kinds[i], name: n, x: phone ? 0 : i * 4.2, z: phone ? (i - 1.5) * 4.6 : 0 }]));
  return {
    system: { parts, paths: { https: ['Clients', 'Load Balancer'], rest: ['Load Balancer', 'Server'], missing: ['Server', 'Database'] } },
    state: {
      parts: { Clients: 'ok', 'Load Balancer': 'ok', Server: 'warn', Database: 'alert' }, paths: { missing: 'alert' },
      labels: { Clients: ['users'], 'Load Balancer': ['HTTPS in, REST out'], Server: ['2 × m5.large', 'warn'], Database: ['Add a database', 'alert'] }, speed: 0.8,
    },
    cam: phone ? { t: [-0.6, 2.6], dist: 31, az: 16, el: 44 } : { t: [6.3, 0], dist: 25, az: 28, el: 30 },
  };
}
const dot = (kind) => `<i class="cv-ico" style="--c:var(--${KIND_PASTEL[kind] || 'lilac'});--e:var(--${KIND_PASTEL[kind] || 'lilac'}-edge)" aria-hidden="true"></i>`;

/** how many articles each chapter of the story talks about, from the article list (the "start here" guides are not questions) */
export const chapterCounts = (list) => {
  const n = (f) => list.filter(f).length;
  return { concepts: n((a) => a.section === 'concepts'), components: n((a) => a.section === 'components'),
    questions: n((a) => a.section === 'interview-questions' && a.group !== 'start'), systems: n((a) => a.section === 'real-systems') };
};

/** the glimpse of the canvas: every control is a button with data-cv (what was tapped), wired in landing.js */
export function canvasHtml() {
  const node = ([name, group, kind, note]) => `<button type="button" class="cv-node" data-cv="${esc(name)}" data-group="${group.toLowerCase()}">${dot(kind)}<span class="cv-nm"><b>${esc(name)}</b><span>${esc(group)}</span></span>${note ? `<span class="cv-note mono">${esc(note)}</span>` : ''}</button>`;
  const arrow = (label) => `<span class="cv-arrow" aria-hidden="true"><i></i><span class="mono">${esc(label)}</span><i></i></span>`;
  const [a, b, c] = STARTER.nodes;
  return `<div class="cv-glimpse" role="group" aria-label="The design canvas, with the URL shortener's starting design">
      <div class="cv-bar"><span class="cv-title">${esc(STARTER.title)}</span><span class="cv-tools"><button type="button" class="cv-btn" data-cv="Run">▶ Run</button><button type="button" class="cv-btn primary" data-cv="Submit">Submit</button></span></div>
      <p class="cv-fix"><span class="cv-badge mono">1 thing to fix</span><span>${esc(STARTER.fix)}</span></p>
      <div class="cv-body">
        <div class="cv-rail" aria-label="Parts to add">${RAIL.map(([g, items]) => `<p class="cv-group mono">${g}</p>${items.map(([n, k]) => `<button type="button" class="cv-part" data-cv="${esc(n)}">${dot(k)}<span>${esc(n)}</span></button>`).join('')}`).join('')}</div>
        <div class="cv-board">
          <div class="cv-stage"><canvas></canvas><div class="overlay" aria-hidden="true"></div></div>
          <div class="cv-flow">${node(a)}${arrow(STARTER.arrows[0])}${node(b)}${arrow(STARTER.arrows[1])}${node(c)}<span class="cv-arrow cv-missing" aria-hidden="true"><i></i><span class="mono">?</span><i></i></span><button type="button" class="cv-node cv-ghost" data-cv="Database"><span class="cv-nm"><b>Add a database</b><span>Data</span></span></button></div>
        </div>
      </div>
    </div>`;
}

export function sectionsHtml() {
  return `
  <div class="lab-sections">
  <section class="page lab-canvas" id="demo" aria-labelledby="demo-h">
    <p class="kicker"><span>Try it</span><i></i>The real canvas</p>
    <h2 class="headline" id="demo-h"><span class="thin">Design it on the canvas</span><span class="heavy accent">A judge runs the traffic</span></h2>
    <p class="lead">This is the canvas every problem opens in, with the URL shortener's first design. It fails one check: the server has nowhere to keep the links. Pick a part to fix it.</p>
    ${canvasHtml()}
  </section>
  <section class="page lab-free" aria-labelledby="free-h">
    <h2 class="sub-h" id="free-h">Free while in beta</h2>
    <p class="lead">Everything is free while Tech Katta is in beta. Sign in with Google and every article, problem and judge opens, and your progress follows you to every device.</p>
    <div class="actions"><button type="button" class="btn dark" data-landing-signin>Sign in with Google<span class="chip">→</span></button><a class="btn light" href="/problems/url-shortener" data-final>Solve your first problem</a></div>
    <p class="muted lab-new">New here? <a href="/start">Pick a path for your experience</a>: three short reading lists that each end in a problem.</p>
  </section>
  </div>`;
}
