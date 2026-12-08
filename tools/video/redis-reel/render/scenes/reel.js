/* The reel, one scene. Every time is a word cue from audio/reel.words.json, so the picture follows the voice. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const OK = '#75D079', ALERT = '#FF8A8A';
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .32}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;

  // ================================================================ 1. hook (frame 1 already shows it)
  const tHookOut = cue("That's") - .4;
  const hookG = S.mk('', 'inset:0');
  const glow = S.mk('', 'left:90px;top:420px;width:900px;height:800px;background:radial-gradient(closest-side, rgba(255,162,77,.30), transparent 100%)', hookG);
  S.mk(mark(60, 50), 'left:0;width:1080px;top:330px;display:flex;justify-content:center;align-items:center;gap:20px', hookG);
  const hookT = S.mk(`<div style="font:600 108px/1.08 var(--sans);letter-spacing:-.04em">Your <span style="color:var(--peach)">Redis</span> cache<br>fills up, and<br><span style="color:${ALERT}">new writes<br>start failing.</span></div>`, 'left:0;width:1080px;top:500px;text-align:center', hookG);
  const bar = S.mk('<div id="hf" style="height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,var(--peach),#FF8A8A)"></div>', 'left:240px;width:600px;top:1035px;height:18px;border-radius:9px;background:rgba(255,255,255,.09);overflow:hidden', hookG);
  S.mk('MEMORY', `left:240px;top:1080px;font:500 40px/1 ${mono};color:var(--ink-3);letter-spacing:.05em`, hookG);
  const full = S.mk('FULL', `left:0;width:840px;top:1080px;text-align:right;font:600 40px/1 ${mono};color:${ALERT};letter-spacing:.05em`, hookG);
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .34, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    glow.style.opacity = (.62 + .26 * Math.sin(t * 2.3)).toFixed(3);
    const f = COVER ? 1 : P(t, 0, 1.6, ease.o2); bar.firstChild.style.width = (f * 100) + '%';
    full.style.opacity = COVER ? 1 : (f >= 1 ? (.55 + .45 * Math.sin(t * 7)) : 0).toFixed(3);
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(COVER ? 120 : 0) - ex * 40}px) scale(${1 - ex * .04})`;
  });
  if (COVER) S.each(t => { S.stage.querySelector('#cap').style.display = 'none'; });

  // ================================================================ 2. "That's the default." : the policy chip, big
  const cDef = cue("That's"), cZot = cue('Zotato');
  const def = S.mk(`<div style="font:500 44px/1 ${mono};color:var(--ink-3);margin-bottom:30px">maxmemory-policy</div>
    <div style="display:inline-block;padding:24px 56px;border-radius:999px;background:rgba(255,138,138,.12);border:3px solid ${ALERT};font:600 92px/1 ${mono};color:#fff;letter-spacing:-.03em">noeviction</div>
    <div style="font:600 52px/1 ${sans};color:${ALERT};margin-top:34px;letter-spacing:.06em">THE DEFAULT</div>`, 'left:0;width:1080px;top:600px;text-align:center');
  S.vis(def, cDef - .1, { dy: 50, d: .4, out: cZot - .3, od: .28 });

  // ================================================================ 3–4. the memory: fills, refuses (noeviction), then evicts (allkeys-lru)
  const cMax = cue('max memory limit'), cRuns = cue('When memory runs out'), cNothing = cue('removes nothing');
  const cNew = cue('New writes get'), cOOM = cue('an out of memory'), cReads = cue('Reads still work');
  const cFix = cue('The fix'), cLru = cue('all keys LRU'), cSamp = cue('Redis samples'), cRm = cue('and removes the one'), cGo = cue('so the write goes through');
  const tipIn = cue('In a system') - .1;
  const KEYS = [['menu:42', '2 s'], ['menu:19', '3 min'], ['menu:12', '9 min'], ['menu:3', '25 min'], ['menu:55', '1 min'], ['menu:7', '40 min'],
    ['menu:8', '12 s'], ['menu:31', '6 min'], ['menu:90', '30 s'], ['menu:64', '18 min'], ['menu:17', '4 s'], ['menu:26', '7 min']];
  const GONE = 5, SAMPLE = [1, 3, 5, 8, 10]; // the sampled keys; menu:7 (read 40 min ago) is removed
  const BW = 270, BH = 130, GX = 50, GY = 180, GAPX = 25, GAPY = 18;
  let blocks = '';
  KEYS.forEach(([k, age], i) => {
    const x = GX + (i % 3) * (BW + GAPX), y = GY + Math.floor(i / 3) * (BH + GAPY);
    blocks += `<div class="bk" style="position:absolute;left:${x}px;top:${y}px;width:${BW}px;height:${BH}px;border-radius:22px;background:var(--sunken);border:3px solid rgba(255,162,77,.5);padding:20px 24px">
      <div style="font:600 46px/1 ${mono};letter-spacing:-.02em">${k}</div><div class="ag" style="font:500 40px/1 ${mono};color:var(--ink-3);margin-top:16px">${age}</div></div>`;
  });
  const FW = 3 * BW + 2 * GAPX + 40, FH = 4 * BH + 3 * GAPY + 40;
  const mem = S.mk(`
    <div style="position:absolute;left:50px;top:52px;display:flex;align-items:center;gap:20px"><span style="font:500 42px/1 ${mono};color:var(--ink-3)">policy</span><span id="pol" style="display:inline-block;padding:12px 30px;border-radius:999px;font:600 50px/1 ${mono}"></span></div>
    <div id="frame" style="position:absolute;left:${GX - 20}px;top:${GY - 20}px;width:${FW}px;height:${FH}px;border-radius:30px;border:3px dashed rgba(255,255,255,.25)"></div>
    ${blocks}
    <div id="lim" style="position:absolute;left:50px;top:${GY + FH - 4}px;font:600 44px/1.2 ${mono};color:var(--ink-2)">max memory</div>
    <div id="nw" style="position:absolute;left:${GX}px;top:0;width:${BW}px;height:${BH}px;border-radius:22px;background:color-mix(in srgb, var(--peach) 22%, var(--card));border:3px solid var(--peach);padding:20px 24px">
      <div style="font:600 46px/1 ${mono}">menu:88</div><div style="font:500 40px/1 ${mono};color:var(--ink-2);margin-top:16px">new write</div></div>
    <div id="err" style="position:absolute;left:${GX + BW + 40}px;top:${GY + FH + 70}px;width:560px;font:600 44px/1.15 ${mono};color:${ALERT}">✗ OOM error:<br>write refused</div>
    <div id="rd" style="position:absolute;left:${GX + BW + 40}px;top:${GY + FH + 180}px;font:600 44px/1 ${mono};color:${OK}">✓ GET still works</div>
    <div id="ok" style="position:absolute;left:${GX + BW + 40}px;top:${GY + FH + 70}px;width:560px;font:600 44px/1.15 ${mono};color:${OK}">✓ menu:7 removed,<br>the write goes in</div>`,
    `left:60px;top:270px;width:960px;height:1040px`, S.main, 'card');
  S.vis(mem, cZot - .15, { dy: 60, d: .4, out: tipIn - .3, od: .28 });
  {
    const $ = q => mem.querySelector(q), bk = [...mem.querySelectorAll('.bk')], ag = [...mem.querySelectorAll('.ag')];
    const pol = $('#pol'), frame = $('#frame'), nw = $('#nw'), lim = $('#lim');
    const slot = i => [GX + (i % 3) * (BW + GAPX), GY + Math.floor(i / 3) * (BH + GAPY)];
    const NWY0 = GY + FH + 70, [gx, gy] = slot(GONE);
    S.each(t => {
      // fill, one menu after another, until the limit
      bk.forEach((e, i) => { const a = P(t, cZot + .2 + i * .3, .3, ease.o4); e.style.opacity = a; e.style.transform = `scale(${lerp(.85, 1, a)})`; });
      const isFull = t >= cRuns, lru = t >= cLru;
      frame.style.borderColor = isFull && !lru ? ALERT : isFull ? 'var(--peach)' : 'rgba(255,255,255,.25)';
      lim.style.opacity = P(t, cMax, .3); lim.style.color = isFull && !lru ? ALERT : 'var(--ink-2)';
      lim.textContent = lru ? 'full · times = last read' : isFull ? 'max memory: full' : 'max memory';
      pol.textContent = lru ? 'allkeys-lru' : 'noeviction';
      pol.style.background = lru ? 'rgba(255,162,77,.18)' : 'rgba(255,138,138,.12)'; pol.style.color = lru ? 'var(--peach-edge)' : ALERT;
      pol.style.border = `3px solid ${lru ? 'var(--peach)' : ALERT}`;
      pol.style.transform = `scale(${1 + .08 * Math.sin(P(t, cLru, .4) * Math.PI)})`;
      // "removes nothing": the blocks pulse once, nothing leaves
      const pu = Math.sin(P(t, cNothing, .5) * Math.PI);
      // ages show from the fix on; the sampled ones get a ring
      ag.forEach((e, i) => e.style.opacity = P(t, cFix, .4));
      bk.forEach((e, i) => {
        const sam = SAMPLE.includes(i) && t >= cSamp + i * .04 && t < cGo + .3;
        e.style.boxShadow = sam ? '0 0 0 8px rgba(255,162,77,.45)' : pu > .01 ? `0 0 0 ${(pu * 8).toFixed(1)}px rgba(255,138,138,.35)` : '';
        if (i === GONE) { const g = P(t, cRm + .9, .45); e.style.opacity = (P(t, cZot + .2 + i * .3, .3) * (1 - g)).toFixed(3); e.style.borderColor = t > cRm + .5 ? ALERT : 'rgba(255,162,77,.5)'; }
      });
      // the new write: tries (bounces off), then goes into menu:7's place
      const a1 = P(t, cNew - .2, .35, ease.o4), shake = Math.sin(P(t, cNew + .25, .6, ease.lin) * Math.PI * 4) * 16 * (1 - P(t, cNew + .25, .6, ease.lin));
      const go = P(t, cGo, .6, ease.io2);
      nw.style.opacity = (a1 * (t > cFix - .2 && t < cRm ? .55 : 1)).toFixed(3);
      nw.style.left = (lerp(GX, gx, go) + shake) + 'px'; nw.style.top = lerp(NWY0, gy, go) + 'px';
      nw.style.borderColor = t > cNew + .3 && t < cFix ? ALERT : 'var(--peach)';
      $('#err').style.opacity = P(t, cOOM, .3) * (1 - P(t, cFix - .2, .3));
      $('#rd').style.opacity = P(t, cReads, .3) * (1 - P(t, cFix - .2, .3));
      $('#ok').style.opacity = P(t, cGo + .3, .35);
    });
  }

  // ================================================================ 5. the interview tip
  const cSay = cue('say what happens'), cWhat = cue('what happens'), cHap = cue('happens'), cLim = cue('limit');
  const tip = S.mk(`
    <div style="display:flex;align-items:center;gap:18px;font:600 44px/1 ${mono};letter-spacing:.12em;color:var(--peach-edge);margin-bottom:34px"><i id="dot" style="display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--peach)"></i>IN THE INTERVIEW</div>
    <div style="font:600 120px/1.06 ${sans};letter-spacing:-.045em"><span class="w">Say</span> <span class="w">what</span><br><span class="w">happens</span><br><span class="w">at the limit.</span></div>
    <div id="chips" style="display:flex;gap:16px;margin-top:46px;flex-wrap:nowrap"></div>`,
    'left:60px;width:960px;top:0;padding:54px 56px 58px;border-radius:40px;background:#221E2E;border:3px solid var(--peach);box-shadow:0 0 0 1px rgba(255,162,77,.15), 0 30px 70px -20px rgba(0,0,0,.85), 0 0 80px -10px rgba(255,162,77,.35)');
  { const h = tip.getBoundingClientRect().height; tip.style.top = (800 - h / 2) + 'px'; }
  const chipsEl = tip.querySelector('#chips'), ws = [...tip.querySelectorAll('.w')], tdot = tip.querySelector('#dot');
  const wAt = [cSay, cWhat, cHap, cLim - .3];
  const chips = ['maxmemory', 'allkeys-lru'].map(n => { const c = document.createElement('span'); c.textContent = n; c.style.cssText = `padding:10px 24px 12px;border-radius:999px;font:600 44px/1 ${mono};border:2px solid rgba(255,162,77,.35);color:var(--ink-3)`; chipsEl.appendChild(c); return c; });
  S.vis(tip, tipIn, { dy: 70, s: .94, d: .45, out: cue('Learn') - .25, od: .28, oy: -30 });
  S.each(t => {
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.26, 1, k).toFixed(3)})`; });
    chips.forEach((c, i) => { const k = P(t, cLim + .1 + i * .2, .2, ease.o3); c.style.background = `rgba(255,162,77,${(.2 * k).toFixed(3)})`; c.style.borderColor = `rgba(255,162,77,${lerp(.35, 1, k).toFixed(3)})`; c.style.color = k > .5 ? 'var(--peach-edge)' : 'var(--ink-3)'; });
    tdot.style.opacity = (.6 + .4 * Math.sin(t * 5)).toFixed(2);
  });

  // ================================================================ 6. end card
  const cLearn = cue('Learn'), cTech = cue('tech'), cKatta = cue('.katta'), cCC = cue('.cc');
  const endIn = cLearn - .15;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  const eglow = S.mk('', 'left:40px;top:440px;width:1000px;height:640px;background:radial-gradient(closest-side, rgba(255,162,77,.26), transparent 100%)', endG);
  const wm = S.mk(mark(72, 62), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:22px', endG);
  const url = S.mk(`<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>`, 'left:0;width:1080px;top:560px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  const ul = S.mk('', `left:270px;width:540px;top:752px;height:8px;border-radius:4px;background:linear-gradient(90deg,transparent,var(--peach),transparent);transform-origin:50% 50%`, endG);
  const lesson = S.mk(`<span style="display:inline-block;padding:10px 30px 12px;border-radius:999px;background:rgba(117,208,121,.14);border:2px solid rgba(117,208,121,.55);color:${OK};font:600 44px/1.1 ${mono};letter-spacing:.08em">FREE LESSON</span><div style="font:600 62px/1.1 ${sans};letter-spacing:-.035em;margin-top:34px">Redis</div>`, 'left:0;width:1080px;top:830px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;gap:18px;padding:18px 46px 20px;border-radius:999px;background:var(--peach);color:#2A1606;font:700 58px/1 ${mono}">${K.icon('link', 58, '#2A1606', 2.2)}link in bio</span>`, 'left:0;width:1080px;top:1100px;text-align:center', endG);
  { const fullW = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (fullW > 940) url.style.fontSize = Math.floor(150 * 940 / fullW) + 'px'; }
  S.each(t => {
    const a = P(t, endIn, .45, ease.o4);
    endG.style.opacity = a.toFixed(3); endG.style.visibility = a < .004 ? 'hidden' : 'visible';
    endG.style.transform = `translateY(${(1 - a) * 40}px) scale(${lerp(.97, 1, a)})`;
    eglow.style.opacity = (.7 + .25 * Math.sin(t * 2.2)).toFixed(3);
    uparts.forEach((p, i) => { const k = P(t, uat[i] - .08, .25, ease.o3); p.style.color = `rgba(255,255,255,${lerp(.28, 1, k).toFixed(3)})`; });
    const u = P(t, cCC - .05, .8, ease.o4); ul.style.transform = `scaleX(${u})`; ul.style.opacity = u;
    const sub1 = P(t, cLearn + .25, .4, ease.o4), sub2 = P(t, cCC + .3, .4, ease.o4);
    lesson.style.opacity = sub1; lesson.style.transform = `translateY(${(1 - sub1) * 24}px)`;
    bio.style.opacity = sub2; bio.style.transform = `translateY(${(1 - sub2) * 24}px) scale(${1 + .02 * Math.sin(t * 3) * sub2})`;
    wm.style.opacity = P(t, endIn + .1, .4);
  });
};
