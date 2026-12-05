// Solving, shared by the pages that point at the canvas: where an article's "Try it" box goes, and how far this browser
// is with the problems (the canvas's own record: tk-progress-v1 marks, tk-subs-v1 scores; nothing here writes to them).
// Pure apart from localStorage reads; site3d/test/solving.test.js has its cases.

/** a JSON object from localStorage, or {} (missing, broken, or storage blocked) */
export const readJson = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };

/** the problems with a design changed on the canvas (not just opened), and when each was last saved:
 *  { slug: time }, from the canvas's own store (tk-lab-v1, {designs:{id:{problem, updated, nodes}}}) */
export function drawn(store = readJson('tk-lab-v1')) {
  const out = {};
  const ds = store && typeof store.designs === 'object' && store.designs ? Object.values(store.designs) : [];
  for (const d of ds) {
    // an untouched starting design is saved with updated 1 (the canvas's "oldest possible time"); any real edit re-stamps it
    if (!d || typeof d.problem !== 'string' || !Array.isArray(d.nodes) || !d.nodes.length || !(typeof d.updated === 'number' && d.updated > 1)) continue;
    const t = d.updated;
    out[d.problem] = Math.max(out[d.problem] || 0, t);
  }
  return out;
}

/** the canvas's record for one problem: solved, started, best score (copied solutions don't count), and when it was last
 *  worked on (a saved design or a submission; 0 when unknown) */
export function record(slug, prog, subs, designs = {}) {
  const list = Array.isArray(subs[slug]) ? subs[slug].filter((x) => x && typeof x.score === 'number') : [];
  const own = list.filter((x) => !x.copied);
  const steps = prog.steps && typeof prog.steps === 'object' ? prog.steps : {};
  const drew = Object.prototype.hasOwnProperty.call(designs, slug);
  const touched = Math.max(drew ? designs[slug] : 0, ...list.map((x) => (typeof x.at === 'number' ? x.at : 0)), 0);
  return { solved: steps[`solved:${slug}`] === true, started: steps[`practice:${slug}`] === true || list.length > 0 || drew, best: own.length ? Math.max(...own.map((x) => x.score)) : null, touched };
}

/** where an article's lab box ({t:'lab', to:'problems/challenge/first-rush'}) goes: its own address on this site, else the problems list */
export function labHref(b) {
  const to = String(b?.to || '').trim().replace(/^\/+/, '');
  return /^(?:problems|simulator|practice|learn)(?:\/[a-z0-9][a-z0-9-]*)*$/.test(to) ? `/${to}` : '/problems';
}

/** the problems (interview questions past "Start here") and this browser's place in them: the one to open next, and whether any is started */
export function solveState(list, prog = readJson('tk-progress-v1'), subs = readJson('tk-subs-v1'), designs = drawn()) {
  const probs = list.filter((a) => a.section === 'interview-questions' && a.group !== 'start');
  const rec = Object.fromEntries(probs.map((a) => [a.slug, record(a.slug, prog, subs, designs)]));
  const solved = probs.filter((a) => rec[a.slug].solved).length;
  // continue the started one worked on most recently (a saved design or a submission), not solved yet; else the first not solved
  const started = probs.filter((a) => rec[a.slug].started && !rec[a.slug].solved);
  const latest = started.reduce((best, a) => (!best || rec[a.slug].touched > rec[best.slug].touched ? a : best), null);
  const open = latest || probs.find((a) => !rec[a.slug].solved) || null;
  return { probs, rec, solved, total: probs.length, next: open, started: probs.some((a) => rec[a.slug].started) };
}
