/* The reel "One number, wrong counts", one scene. Every time is a word cue from audio/reel.words.json, so the picture
   follows the voice. "three oh one" / "three oh two" are the words "301" / "302" (prep_data.js joins them). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const MINT = '#3DDC97', SKY = '#3DB5FF', OK = '#75D079', ALERT = '#FF8A8A';
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .32}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const mixRGB = (a, b, k) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
  const fade = (el, v) => { el.style.opacity = v.toFixed(3); el.style.visibility = v < .004 ? 'hidden' : 'visible'; };

  // ================================================================ 1. hook (frame 1 already shows it)
  const cPriya = cue('Priya');
  const tHookOut = cPriya - .55;                                   // the hook is gone (0.25 s) before the phone arrives
  window.COVER_AT = Math.max(0, tHookOut - .15);                   // render.js --cover: the hook, settled, before it leaves
  const hookG = S.mk('', 'inset:0');
  const glow = S.mk('', 'left:90px;top:400px;width:900px;height:820px;background:radial-gradient(closest-side, rgba(61,220,151,.32), transparent 100%)', hookG);
  S.mk(mark(60, 50), 'left:0;width:1080px;top:330px;display:flex;justify-content:center;align-items:center;gap:20px', hookG);
  const hookT = S.mk(`<div style="font:600 102px/1.1 ${sans};letter-spacing:-.04em">One number<br>is making your<br><span style="color:var(--mint)">click counts</span> wrong.</div>`, 'left:0;width:1080px;top:530px;text-align:center', hookG);
  const ctr = S.mk(`<span style="display:inline-flex;align-items:center;gap:26px;padding:14px 16px 14px 38px;border-radius:999px;background:rgba(28,27,36,.92);border:1px solid rgba(237,234,245,.14);box-shadow:var(--shadow)">
      <span style="font:500 40px/1 ${mono};color:var(--ink-3);letter-spacing:.06em">CLICKS COUNTED</span>
      <span style="position:relative;width:96px;height:108px;border-radius:26px;background:var(--sunken);overflow:hidden;display:inline-block">
        <span id="dg" style="position:absolute;left:0;right:0;top:0;line-height:108px;text-align:center;font:600 76px ${mono}">2</span></span></span>`,
    'left:0;width:1080px;top:960px;text-align:center', hookG);
  S.mk('DESIGN A URL SHORTENER', `left:0;width:1080px;top:1150px;text-align:center;font:500 40px/1 ${mono};color:var(--ink-3);letter-spacing:.05em`, hookG);
  const dg = ctr.querySelector('#dg');
  const swaps = ['number', 'is', 'making', 'your', 'click', 'counts', 'wrong'].map(w => cue(w) - .04); // 2 -> 1 -> 2 ... lands on 1
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .25, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    glow.style.opacity = (.62 + .26 * Math.sin(t * 2.3)).toFixed(3);
    glow.style.transform = `scale(${1 + .03 * Math.sin(t * 1.7)})`;
    let n = 0, last = -9; swaps.forEach(s => { if (t >= s) { n++; last = s; } });
    if (COVER) { n = swaps.length; last = -9; }                    // the cover shows the settled "1"
    dg.textContent = n % 2 ? '1' : '2';
    const d = P(t, last, .2, ease.o3); dg.style.transform = `translateY(${((1 - d) * -46).toFixed(1)}px)`; dg.style.opacity = (.25 + .75 * d).toFixed(3);
    fade(hookG, 1 - ex);
    hookG.style.transform = `translateY(${(COVER ? 120 : 0) - ex * 40}px) scale(${1 - ex * .04})`;
  });
  if (COVER) S.each(() => { S.stage.querySelector('#cap').style.display = 'none'; });

  // ================================================================ 2. Priya taps an Uber Eats promo link, then taps it again
  const cTap1 = cue('taps'), cTap2 = cue('taps', 1), c301 = cue('301'), cRem = cue('remembers'), cAnswer = cue('answer');
  const PX = 240, PY = 372, PW = 600, PH = 720, PDROP = 218;      // the phone drops 218 px to make room for the big 301
  const ny = S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:10px 30px 12px;border-radius:999px;background:rgba(61,181,255,.14);border:2px solid rgba(61,181,255,.5);color:var(--sky-edge);font:500 44px/1.2 ${mono}">${K.icon('pin', 44, 'var(--sky-edge)')}New York</span>`, 'left:0;width:1080px;top:268px;text-align:center');
  S.vis(ny, cPriya - .1, { out: c301 - .45, od: .3, dy: 24 });
  const phoneWrap = S.mk('', `left:${PX}px;top:${PY}px;width:${PW}px;height:${PH}px`);
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:76px;background:#0B0B11;border:2px solid rgba(255,255,255,.14);box-shadow:var(--shadow-lg), 0 0 90px -20px rgba(61,181,255,.42)"></div>
    <div style="position:absolute;inset:16px;border-radius:62px;background:#17161F;overflow:hidden">
      <div id="app" style="position:absolute;inset:0;padding:40px 34px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:30px">
          <div style="display:flex;align-items:center;gap:16px"><div style="width:58px;height:58px;border-radius:18px;background:var(--sky);color:#0B1A26;display:flex;align-items:center;justify-content:center;font:700 40px/1 ${sans}">Z</div><div style="font:600 48px/1 ${sans};letter-spacing:-.03em">Uber Eats</div></div>
          <div style="font:500 40px/1 ${mono};color:var(--ink-3)">now</div>
        </div>
        <div id="subj" style="font:600 76px/1.04 ${sans};letter-spacing:-.04em;margin-bottom:30px">$5 off<br>pizza Friday</div>
        <div id="btn" style="height:104px;border-radius:30px;background:var(--sky);color:#0B1A26;display:flex;align-items:center;justify-content:center;font:600 40px/1 ${mono};letter-spacing:-.03em;position:relative;overflow:hidden">zot.to/pizza-friday<div id="rip" style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.65);left:50%;top:50%;margin:-20px;opacity:0"></div></div>
        <div style="position:relative;margin-top:30px;height:190px">
          <div id="badge" style="position:absolute;left:0;right:0;top:14px;text-align:center"><span style="display:inline-flex;align-items:center;gap:14px;padding:12px 30px 14px;border-radius:999px;background:rgba(61,181,255,.14);border:2px solid rgba(61,181,255,.55);color:var(--sky-edge);font:600 44px/1 ${mono}">tap <span id="tn">1</span></span></div>
          <div id="mem" style="position:absolute;left:0;right:0;top:0;padding:16px 22px 18px;border-radius:26px;background:rgba(61,220,151,.10);border:2px solid var(--mint);box-shadow:0 0 50px -10px rgba(61,220,151,.5)">
            <div style="font:600 40px/1.2 ${mono};letter-spacing:.08em;color:var(--mint-edge)">REMEMBERED</div>
            <div style="font:500 40px/1.25 ${mono};letter-spacing:-.03em">zot.to/pizza-friday</div>
            <div style="font:500 40px/1.25 ${mono};letter-spacing:-.03em;color:var(--ink-2)">→ ubereats.example</div>
          </div>
        </div>
        <div id="touch" style="position:absolute;width:84px;height:84px;border-radius:50%;border:4px solid rgba(255,255,255,.85);background:rgba(255,255,255,.2);opacity:0"></div>
      </div>
    </div>`, 'inset:0', phoneWrap);
  S.vis(phone, cPriya - .3, { dy: 90, d: .45, out: cAnswer + .05, od: .25, oy: -40, so: .96 });
  {
    const $ = id => phone.querySelector('#' + id);
    const btn = $('btn'), rip = $('rip'), touch = $('touch'), badge = $('badge'), tn = $('tn'), mem = $('mem'), subj = $('subj');
    const bx = btn.offsetLeft + btn.offsetWidth / 2 - 42, by = btn.offsetTop + btn.offsetHeight / 2 - 30;
    const taps = [cTap1, cTap2];
    S.each(t => {
      phoneWrap.style.transform = `translateY(${(PDROP * P(t, c301 - .35, .45, ease.io3)).toFixed(1)}px)`;
      const i = t < cTap2 - .6 ? 0 : 1, T = taps[i];
      const tk = P(t, T - .4, .38, ease.io2), pr = P(t, T - .02, .12, ease.lin) * (1 - P(t, T + .12, .3, ease.o2));
      touch.style.opacity = (tk * (1 - P(t, T + .5, .3))).toFixed(3);
      touch.style.left = (bx + lerp(80 - 40 * i, 0, tk)) + 'px'; touch.style.top = (by + lerp(110, 0, tk)) + 'px';
      touch.style.transform = `scale(${1 - .2 * pr})`;
      btn.style.transform = `scale(${1 - .04 * pr})`;
      const rk = P(t, T, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? ((1 - rk) * .9).toFixed(3) : 0; rip.style.transform = `scale(${1 + rk * 16})`;
      // "tap 1" / "tap 2" badge, replaced by the browser's memory on "remembers"
      const b = P(t, cTap1 + .05, .3, ease.o4) * (1 - P(t, cRem - .35, .25, ease.io2));
      badge.style.opacity = b.toFixed(3); tn.textContent = t >= cTap2 + .05 ? '2' : '1';
      const bump = P(t, cTap2 + .05, .3, ease.o2); badge.style.transform = `translateY(${((1 - P(t, cTap1 + .05, .3)) * 16).toFixed(1)}px) scale(${1 + .08 * Math.sin(bump * Math.PI)})`;
      const m = P(t, cRem - .15, .4, ease.o4);
      mem.style.opacity = m.toFixed(3); mem.style.transform = `translateY(${((1 - m) * 26).toFixed(1)}px) scale(${lerp(.96, 1, m)})`;
      subj.style.opacity = (1 - .55 * m).toFixed(3);                 // dim to focus on the memory chip
    });
  }

  // ================================================================ 3. With a 301, her browser remembers the answer
  const cSecond = cue('The second'), cOneClick = cue('One click'), cNot = cue('not two'), cTheFix = cue('The fix');
  const big301 = S.mk(`<div id="i" style="font:600 190px/1 ${mono};letter-spacing:-.04em;transform-origin:50% 50%">301</div>`, 'left:0;width:1080px;top:290px;height:190px;text-align:center;white-space:nowrap');
  S.vis(big301, c301 - .12, { s: .9, dy: 20, d: .35, out: cOneClick - .35, od: .25, oy: -20 });
  const moved = S.mk(`<span style="font:600 52px/1.1 ${sans};color:var(--ink-2);letter-spacing:-.02em">Moved Permanently</span>`, 'left:0;width:1080px;top:500px;text-align:center;white-space:nowrap');
  S.vis(moved, c301 + .25, { dy: 12, d: .3, out: cSecond - .35, od: .25, oy: -10 });
  { const i = big301.querySelector('#i'); S.each(t => { const k = P(t, cSecond - .3, .45, ease.io3); i.style.transform = `scale(${lerp(1, .72, k)})`; i.style.opacity = lerp(1, .5, k).toFixed(3); }); }

  // ================================================================ the path Phone -> zot.to -> ubereats.example (beats 4 and 6)
  const CW = 340, CL = 540 - CW / 2, CR = CL + CW;                  // cards x 370-710
  const YP = 610, HP = 120, YZ = 850, HZ = 180, YS = 1160, HS = 120;
  const tile = (ic, c) => `<div class="ic" style="width:64px;height:64px;border-radius:20px;background:${c[0]};border:2px solid ${c[1]};display:flex;align-items:center;justify-content:center;color:${c[2]};flex:none">${K.icon(ic, 38)}</div>`;
  const C_SKY = ['rgba(61,181,255,.14)', 'var(--sky)', 'var(--sky-edge)'], C_MINT = ['rgba(61,220,151,.14)', 'var(--mint)', 'var(--mint-edge)'], C_MIST = ['rgba(255,255,255,.06)', 'rgba(255,255,255,.3)', 'var(--ink-2)'];
  const diagram = () => {
    const g = S.mk('', 'inset:0');
    const ln = (y1, y2) => `<line x1="540" y1="${y1}" x2="540" y2="${y2 - 4}" stroke="rgba(237,234,245,.28)" stroke-width="5" stroke-linecap="round"/><polyline points="526,${y2 - 18} 540,${y2 - 4} 554,${y2 - 18}" fill="none" stroke="rgba(237,234,245,.28)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const BY = [[CR + 12, YP + HP / 2], [1090, YZ + HZ / 2], [CR + 12, YS + HS / 2]];
    const svg = S.mk(`<svg width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible">${ln(YP + HP + 8, YZ - 6)}${ln(YZ + HZ + 8, YS - 6)}
      <path class="by" d="M ${BY[0][0]} ${BY[0][1]} Q ${BY[1][0]} ${BY[1][1]} ${BY[2][0]} ${BY[2][1]}" fill="none" stroke="${SKY}" stroke-width="6" stroke-dasharray="16 14" stroke-linecap="round" opacity="0"/>
      <polyline class="byh" points="${BY[2][0] + 22},${BY[2][1] - 20} ${BY[2][0]},${BY[2][1]} ${BY[2][0] + 26},${BY[2][1] + 10}" fill="none" stroke="${SKY}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0"/></svg>`, 'inset:0', g);
    const dot = n => S.mk(`${n}`, `left:0;top:0;width:64px;height:64px;border-radius:50%;background:var(--sky-edge);color:#0B1A26;font:600 40px/64px ${mono};text-align:center;box-shadow:0 0 0 8px rgba(61,181,255,.25), 0 0 34px 8px rgba(61,181,255,.45);opacity:0`, g);
    const dots = [dot(1), dot(2)];
    const card = (top, h, inner) => S.mk(inner, `left:${CL}px;top:${top}px;width:${CW}px;height:${h}px;display:flex;flex-direction:column;justify-content:center;align-items:center;border-radius:30px;background:var(--card);border:2px solid rgba(237,234,245,.1);box-shadow:var(--shadow)`, g);
    const row = (ic, c, label, f = sans, fs = 52) => `<div class="row" style="display:flex;align-items:center;justify-content:center;gap:18px">${tile(ic, c)}<span style="font:600 ${fs}px/1 ${f};letter-spacing:-.03em;white-space:nowrap">${label}</span></div>`;
    const cPh = card(YP, HP, row('phone', C_SKY, 'Phone'));
    const cZ = card(YZ, HZ, row('link', C_MINT, 'zot.to', mono, 50) + `<div style="position:relative;width:100%;height:54px;margin-top:16px">
        <div class="s0" style="position:absolute;left:0;right:0;text-align:center;font:500 40px/54px ${sans};color:var(--ink-3);white-space:nowrap">counts clicks</div>
        <div class="s1" style="position:absolute;left:0;right:0;text-align:center;font:600 44px/54px ${sans};color:${ALERT};white-space:nowrap;opacity:0">never sees it</div></div>`);
    const cS = card(YS, HS, row('store', C_MIST, 'ubereats.example', sans, 48));
    const cnt = S.mk(`<div style="font:500 40px/1 ${mono};color:var(--ink-3);letter-spacing:.04em">clicks</div>
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:16px"><span class="n" style="font:600 120px/1 ${mono};letter-spacing:-.04em">0</span><span class="ck" style="opacity:0;display:flex">${K.icon('check', 64, OK, 2.6)}</span></div>`,
      `left:60px;width:280px;top:${YZ + 2}px;text-align:center`, g);
    const plus = S.mk(`+1`, `left:60px;width:280px;top:${YZ - 76}px;text-align:center;font:600 56px/1 ${mono};color:var(--ink);opacity:0`, g);
    const q = (el, s) => el.querySelector(s);
    return { g, dots, by: q(svg, '.by'), byh: q(svg, '.byh'), BY, cPh, cZ, cS, zRow: q(cZ, '.row'), s0: q(cZ, '.s0'), s1: q(cZ, '.s1'), sRow: q(cS, '.row'), n: q(cnt, '.n'), ck: q(cnt, '.ck'), plus };
  };
  const STRAIGHT = [540, YP + HP - 30], STRAIGHT_END = [540, YS + 30], ZMID = YZ + HZ / 2;
  // a dot that goes straight down through zot.to (hidden under its card), leaving at time s; returns the time it passes zot.to
  const straight = (d, s, t, dur = .95) => {
    const u = (t - s) / dur, on = u > 0 && u < 1;
    d.style.opacity = on ? Math.min(1, u * 8, (1 - u) * 8).toFixed(3) : 0;
    if (on) { const y = lerp(STRAIGHT[1], STRAIGHT_END[1], ease.io2(u)); d.style.transform = `translate(${STRAIGHT[0] - 32}px,${(y - 32).toFixed(1)}px)`; }
  };
  const passAt = (s, dur = .95) => { // when the straight dot reaches the middle of zot.to
    let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (lerp(STRAIGHT[1], STRAIGHT_END[1], ease.io2(m)) < ZMID) lo = m; else hi = m; }
    return s + lo * dur;
  };
  const showG = (D, tin, tout) => S.each(t => {
    const a = P(t, tin, .4, ease.o4), b = P(t, tout, .3, ease.io2), v = a * (1 - b);
    fade(D.g, v); D.g.style.transform = `translateY(${((1 - a) * 40 - b * 30).toFixed(1)}px)`;
  });
  const counter = (D, t, passes, green) => {
    let n = 0, last = -9; passes.forEach(p => { if (t >= p) { n++; last = p; } });
    D.n.textContent = n;
    const k = P(t, last, .25, ease.o3);
    D.n.style.transform = `scale(${1 + .18 * Math.sin(k * Math.PI)})`;
    D.plus.style.opacity = (last > 0 ? Math.sin(clamp((t - last) / .7) * Math.PI) : 0).toFixed(3);
    D.plus.style.transform = `translateY(${(-30 * clamp((t - last) / .7)).toFixed(1)}px)`;
    const gk = green ? P(t, green, .3, ease.o3) : 0;
    D.n.style.color = mixRGB([255, 255, 255], [117, 208, 121], gk); D.ck.style.opacity = gk.toFixed(3);
    D.ck.style.transform = `scale(${lerp(.6, 1, gk)})`;
  };

  // ================================================================ 4. The second tap goes straight to the page, and Uber Eats never sees it
  {
    const cGoes = cue('goes'), cUberEats2 = cue('Uber', 1), cNever = cue('never');
    const D = diagram(), tIn = cAnswer + .38, tOut = cOneClick - .35;
    showG(D, tIn, tOut);
    const s1 = cSecond + .02, p1 = passAt(s1), s2 = cGoes - .08, dur2 = 1.0;
    S.each(t => {
      if (t < tIn - .1 || t > tOut + .4) return;
      straight(D.dots[0], s1, t);
      counter(D, t, [p1]);
      // tap 2: around zot.to, straight to ubereats.example (the browser remembered the answer)
      const u = (t - s2) / dur2, on = u > 0 && u < 1, d = D.dots[1];
      d.style.opacity = on ? Math.min(1, u * 8, (1 - u) * 8).toFixed(3) : 0;
      if (on) { const [x, y] = K.bez(D.BY[0], D.BY[1], D.BY[2], ease.io2(u)); d.style.transform = `translate(${(x - 32).toFixed(1)}px,${(y - 32).toFixed(1)}px)`; }
      const pv = P(t, s2 - .1, .3);
      D.by.setAttribute('opacity', pv.toFixed(3)); D.byh.setAttribute('opacity', P(t, s2 + dur2 - .1, .2).toFixed(3));
      D.by.setAttribute('stroke-dashoffset', (-t * 60).toFixed(1));
      const arr = P(t, s2 + dur2 - .1, .25) * (1 - P(t, s2 + dur2 + .3, .5));
      D.cS.style.borderColor = `rgba(61,181,255,${(.1 + .8 * arr).toFixed(3)})`;
      // Uber Eats dims; "never sees it" in red
      const dim = P(t, cUberEats2 - .05, .35, ease.io2), nv = P(t, cNever - .1, .3, ease.o3);
      D.zRow.style.opacity = lerp(1, .32, dim).toFixed(3);
      D.s0.style.opacity = (lerp(1, .32, dim) * (1 - nv)).toFixed(3);
      D.s1.style.opacity = nv.toFixed(3); D.s1.style.transform = `translateY(${((1 - nv) * 10).toFixed(1)}px)`;
      D.cZ.style.borderColor = nv > 0 ? `rgba(255,138,138,${(.1 + .5 * nv).toFixed(3)})` : 'rgba(237,234,245,.1)';
    });
  }

  // ================================================================ 5. One click counted, not two
  {
    const b5 = S.mk(`
      <div style="font:500 44px/1 ${mono};color:var(--ink-3);text-align:center;margin-bottom:64px">with a 301</div>
      <div style="display:flex;justify-content:center;align-items:flex-start">
        <div style="width:380px;text-align:center"><div class="n1" style="font:600 190px/1 ${mono};color:${ALERT};letter-spacing:-.04em">1</div><div style="font:600 52px/1.1 ${sans};margin-top:22px;white-space:nowrap">click counted</div></div>
        <div class="ne" style="width:140px;text-align:center;font:500 120px/190px ${mono};color:var(--ink-3)">≠</div>
        <div class="r" style="width:380px;text-align:center"><div style="font:600 190px/1 ${mono};letter-spacing:-.04em">2</div><div style="font:600 52px/1.1 ${sans};margin-top:22px;color:var(--ink-2)">taps</div></div>
      </div>`, 'left:60px;width:960px;top:570px');
    S.vis(b5, cOneClick - .02, { s: .94, dy: 30, d: .4, out: cTheFix - .3, od: .25, oy: -20 });
    const n1 = b5.querySelector('.n1'), ne = b5.querySelector('.ne'), r = b5.querySelector('.r'), l = n1.parentElement;
    S.each(t => {
      if (t < cOneClick - .3 || t > cTheFix + .1) return;
      n1.style.textShadow = `0 0 ${(50 + 20 * Math.sin(t * 4)).toFixed(1)}px rgba(255,138,138,.5)`;
      const k = P(t, cNot - .1, .3, ease.o4);
      const m = P(t, cNot - .15, .35, ease.io3);                    // "1 click counted" alone in the middle, then it moves left for "2 taps"
      l.style.transform = `translateX(${(260 * (1 - m)).toFixed(1)}px)`;
      ne.style.opacity = k.toFixed(3); r.style.opacity = k.toFixed(3); r.style.transform = `translateX(${((1 - k) * 30).toFixed(1)}px)`;
    });
  }

  // ================================================================ 6. The fix? Send a 302, so every tap comes back, and let a cache carry the load
  const c302 = cue('302'), cEvery = cue('every'), cComes = cue('comes'), cCache = cue('cache'), cCarry = cue('carry');
  const tEnd = cue('In a system') - .35;                            // everything leaves for the tip card
  const fixT = S.mk(`<span style="font:600 124px/1 ${sans};letter-spacing:-.045em">The fix?</span>`, 'left:0;width:1080px;top:300px;text-align:center;white-space:nowrap');
  S.vis(fixT, cTheFix - .02, { dy: 24, d: .4, out: c302 - .3, od: .22, oy: -20 });
  const big302 = S.mk(`<span id="i" style="font:600 190px/1 ${mono};letter-spacing:-.04em;color:${MINT};text-shadow:0 0 60px rgba(61,220,151,.4)">302</span>`, 'left:0;width:1080px;top:290px;height:190px;text-align:center;white-space:nowrap');
  S.vis(big302, c302 - .1, { s: .9, dy: 20, d: .35, out: tEnd, od: .3, oy: -20 });
  const found = S.mk(`<span style="font:600 52px/1.1 ${sans};color:var(--ink-2);letter-spacing:-.02em">Found</span>`, 'left:0;width:1080px;top:500px;text-align:center;white-space:nowrap');
  S.vis(found, c302 + .25, { dy: 12, d: .3, out: tEnd, od: .3, oy: -10 });
  {
    const i302 = big302.querySelector('#i');
    const D = diagram(), tIn = cTheFix + .1;
    showG(D, tIn, tEnd);
    D.s0.textContent = 'counts every tap';
    const s1 = cEvery - .1, s2 = cComes - .1, p1 = passAt(s1), p2 = passAt(s2);
    const cache = S.mk(`<div style="display:flex;align-items:center;gap:12px">${K.icon('db', 44, 'currentColor', 2)}<span style="font:600 48px/1 ${sans};letter-spacing:-.02em;color:var(--ink)">cache</span></div>
      <div style="font:500 40px/1 ${mono};letter-spacing:-.04em;color:var(--ink-2);margin-top:16px;white-space:nowrap">about 1 ms</div>`,
      `left:${CR + 28}px;width:${1012 - CR - 28}px;top:${YZ + 12}px;height:${HZ - 24}px;display:flex;flex-direction:column;justify-content:center;align-items:center;border-radius:28px;background:var(--card);border:2px solid var(--mint);color:var(--mint-edge)`, D.g);
    const link = S.mk('', `left:${CR + 2}px;top:${ZMID - 3}px;width:26px;height:6px;border-radius:3px;background:var(--mint)`, D.g);
    S.each(t => {
      if (t < tIn - .1 || t > tEnd + .4) return;
      straight(D.dots[0], s1, t); straight(D.dots[1], s2, t);
      counter(D, t, [p1, p2], p2 + .05);
      const ck = P(t, cCache - .15, .35, ease.o4);
      fade(cache, ck); fade(link, ck);
      cache.style.transform = `translateX(${((1 - ck) * 24).toFixed(1)}px)`;
      // "carry the load": the cache answers, pulse by pulse
      const pulse = t > cCarry - .1 ? .5 + .5 * Math.sin((t - cCarry) * 9) : 0;
      cache.style.boxShadow = `0 0 ${(30 + 30 * pulse).toFixed(1)}px -6px rgba(61,220,151,${(.25 + .35 * pulse * ck).toFixed(3)})`;
      i302.style.color = mixRGB([61, 220, 151], [255, 255, 255], ck);      // one accent per frame: the cache takes it
      i302.style.textShadow = `0 0 60px rgba(61,220,151,${(.4 * (1 - ck)).toFixed(3)})`;
      D.cZ.style.borderColor = `rgba(61,220,151,${(.1 + .4 * P(t, p1 - .1, .2) * (1 - ck)).toFixed(3)})`;
    });
  }

  // ================================================================ 7. In a system design interview, choose 302, and say why
  const cLearn = cue('Learn');
  {
    const wAt = [cue('choose'), cue('302', 1), cue('and say'), cue('say'), cue('why')];
    const tip = S.mk(`
      <div style="display:flex;align-items:center;gap:18px;font:600 44px/1 ${mono};letter-spacing:.12em;color:var(--mint-edge);margin-bottom:34px"><i id="dot" style="display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--mint)"></i>IN THE INTERVIEW</div>
      <div style="font:600 128px/1.06 ${sans};letter-spacing:-.045em"><span class="w">Choose</span> <span class="w">302,</span><br><span class="w">and</span> <span class="w">say</span> <span class="w">why.</span></div>
      <div id="chips" style="display:flex;gap:16px;margin-top:46px;flex-wrap:nowrap"></div>`,
      'left:60px;width:960px;top:0;padding:54px 56px 58px;border-radius:40px;background:#221E2E;border:3px solid var(--mint);box-shadow:0 0 0 1px rgba(61,220,151,.15), 0 30px 70px -20px rgba(0,0,0,.85), 0 0 80px -10px rgba(61,220,151,.35)');
    { const h = tip.getBoundingClientRect().height; tip.style.top = Math.round(790 - h / 2) + 'px'; }
    const chipsEl = tip.querySelector('#chips'), ws = [...tip.querySelectorAll('.w')], tdot = tip.querySelector('#dot');
    const chipAt = [wAt[2], wAt[3], wAt[4]];
    const chips = ['counts', 'expiry', 'control'].map(n => { const c = document.createElement('span'); c.textContent = n; c.style.cssText = `padding:10px 26px 12px;border-radius:999px;font:600 44px/1 ${mono};border:2px solid rgba(61,220,151,.35);color:var(--ink-3)`; chipsEl.appendChild(c); return c; });
    S.vis(tip, tEnd + .32, { dy: 70, s: .94, d: .45, out: cLearn - .3, od: .22, oy: -30 });
    S.each(t => {
      if (t < tEnd || t > cLearn + .2) return;
      ws.forEach((w, i) => { const k = P(t, wAt[i] - .06, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.28, 1, k).toFixed(3)})`; });
      chips.forEach((c, i) => { const k = P(t, chipAt[i] - .1, .2, ease.o3); c.style.background = `rgba(61,220,151,${(.2 * k).toFixed(3)})`; c.style.borderColor = `rgba(61,220,151,${lerp(.35, 1, k).toFixed(3)})`; c.style.color = k > .5 ? 'var(--mint-edge)' : 'var(--ink-3)'; });
      tdot.style.opacity = (.6 + .4 * Math.sin(t * 5)).toFixed(2);
    });
  }

  // ================================================================ 8. end card: Learn it free, at tech.katta.cc
  const cTech = cue('tech'), cKatta = cue('.katta'), cCC = cue('.cc');
  const endIn = cLearn - .04;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  const eglow = S.mk('', 'left:40px;top:440px;width:1000px;height:640px;background:radial-gradient(closest-side, rgba(61,220,151,.28), transparent 100%)', endG);
  const wm = S.mk(mark(72, 62), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:22px', endG);
  const url = S.mk(`<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>`, `left:0;width:1080px;top:560px;text-align:center;white-space:nowrap;font:600 150px/1 ${sans};letter-spacing:-.05em`, endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  const ul = S.mk('', 'left:270px;width:540px;top:752px;height:8px;border-radius:4px;background:linear-gradient(90deg,transparent,var(--mint),transparent);transform-origin:50% 50%', endG);
  const lesson = S.mk(`<span style="display:inline-block;padding:10px 30px 12px;border-radius:999px;background:rgba(255,255,255,.06);border:2px solid rgba(237,234,245,.3);color:var(--ink-2);font:600 44px/1.1 ${mono};letter-spacing:.08em">FREE LESSON</span><div style="font:600 64px/1.1 ${sans};letter-spacing:-.035em;margin-top:34px">Design a URL shortener</div>`, 'left:0;width:1080px;top:830px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;gap:18px;padding:18px 46px 20px;border-radius:999px;background:var(--mint);color:#0B2117;font:700 58px/1 ${mono}">${K.icon('link', 58, '#0B2117', 2.2)}link in bio</span>`, 'left:0;width:1080px;top:1120px;text-align:center', endG);
  // fit the URL to 940 px
  { const full = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (full > 940) url.style.fontSize = Math.floor(150 * 940 / full) + 'px'; }
  S.each(t => {
    const a = P(t, endIn, .45, ease.o4);
    fade(endG, a);
    if (a < .004) return;
    endG.style.transform = `translateY(${((1 - a) * 40).toFixed(1)}px) scale(${lerp(.97, 1, a)})`;
    eglow.style.opacity = (.7 + .25 * Math.sin(t * 2.2)).toFixed(3);
    uparts.forEach((p, i) => { const k = P(t, uat[i] - .08, .25, ease.o3); p.style.color = `rgba(255,255,255,${lerp(.28, 1, k).toFixed(3)})`; });
    const u = P(t, cCC - .05, .8, ease.o4); ul.style.transform = `scaleX(${u})`; ul.style.opacity = u;
    const sub1 = P(t, cLearn + .25, .4, ease.o4), sub2 = P(t, cCC + .3, .4, ease.o4);
    lesson.style.opacity = sub1; lesson.style.transform = `translateY(${((1 - sub1) * 24).toFixed(1)}px)`;
    bio.style.opacity = sub2; bio.style.transform = `translateY(${((1 - sub2) * 24).toFixed(1)}px) scale(${1 + .02 * Math.sin(t * 3) * sub2})`;
    wm.style.opacity = P(t, endIn + .1, .4);
  });
};
