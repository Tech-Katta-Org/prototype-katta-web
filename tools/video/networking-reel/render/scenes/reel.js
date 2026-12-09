/* The reel, one scene. Every time is a word cue from audio/reel.words.json, so the picture follows the voice. */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const LIL = '#C98BFF', LILE = '#E8D2FF', OK = '#75D079', ALERT = '#FF8A8A';
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .32}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;

  // ================================================================ 1. hook (frame 1 already shows it)
  const tHookOut = cue('Priya') - .44;
  const hookG = S.mk('', 'inset:0');
  const glow = S.mk('', 'left:90px;top:420px;width:900px;height:800px;background:radial-gradient(closest-side, rgba(201,139,255,.34), transparent 100%)', hookG);
  S.mk(mark(60, 50), 'left:0;width:1080px;top:350px;display:flex;justify-content:center;align-items:center;gap:20px', hookG);
  const hookT = S.mk(`<div style="font:600 108px/1.08 var(--sans);letter-spacing:-.04em">Your app is slow<br><span style="color:var(--lilac)">before your server</span><br>even starts.</div>`, 'left:0;width:1080px;top:650px;text-align:center', hookG);
  const bar = S.mk('<div style="position:absolute;top:0;height:100%;width:210px;border-radius:9px;background:linear-gradient(90deg,transparent,var(--lilac),transparent)"></div>', 'left:240px;width:600px;top:1060px;height:18px;border-radius:9px;background:rgba(255,255,255,.09);overflow:hidden', hookG);
  S.mk('NETWORKING FOR SYSTEM DESIGN', `left:0;width:1080px;top:1135px;text-align:center;font:500 40px/1 ${mono};color:var(--ink-3);letter-spacing:.05em`, hookG);
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .34, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    glow.style.opacity = (.62 + .26 * Math.sin(t * 2.3)).toFixed(3);
    glow.style.transform = `scale(${1 + .03 * Math.sin(t * 1.7)})`;
    bar.firstChild.style.left = (-210 + ((t * 480) % 900)) + 'px';
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(COVER ? 120 : 0) - ex * 40}px) scale(${1 - ex * .04})`;
  });
  if (COVER) S.each(t => { S.stage.querySelector('#cap').style.display = 'none'; });

  // ================================================================ 2. Priya taps Track
  const cPriya = cue('Priya'), cTrack = cue('Track'), cBefore = cue('Before her request');
  const PX = 280, PY = 372, PW = 520, PH = 830;
  const ny = S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:10px 30px 12px;border-radius:999px;background:rgba(61,181,255,.14);border:2px solid rgba(61,181,255,.5);color:var(--sky-edge);font:500 44px/1.2 ${mono}">${K.icon('pin', 44, 'var(--sky-edge)')}New York</span>`, 'left:0;width:1080px;top:268px;text-align:center');
  S.vis(ny, cPriya - .1, { out: cBefore - .05, od: .3, dy: 24 });
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:76px;background:#0B0B11;border:2px solid rgba(255,255,255,.14);box-shadow:var(--shadow-lg), 0 0 90px -20px rgba(201,139,255,.35)"></div>
    <div style="position:absolute;inset:16px;border-radius:62px;background:#17161F;overflow:hidden">
      <div id="app" style="position:absolute;inset:0;padding:40px 30px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:34px">
          <div style="display:flex;align-items:center;gap:16px"><div style="width:56px;height:56px;border-radius:18px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 52px/1 ${sans};letter-spacing:-.03em">Uber Eats</div></div>
          <div style="width:64px;height:64px;border-radius:50%;background:rgba(201,139,255,.2);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;font:600 40px/1 ${sans};color:var(--lilac-edge)">P</div>
        </div>
        <div id="ocard" style="background:#221F2C;border-radius:32px;padding:30px 28px 32px;border:1px solid rgba(255,255,255,.06)">
          <div style="font:500 40px/1 ${mono};color:var(--ink-3);margin-bottom:16px">ORDER</div>
          <div style="font:600 116px/1 ${sans};letter-spacing:-.04em;margin-bottom:14px">#9101</div>
          <div style="font:500 44px/1.2 ${mono};color:var(--ink-2);margin-bottom:30px">$24.90</div>
          <div id="chip" style="display:inline-flex;align-items:center;gap:14px;padding:12px 24px;border-radius:999px;font:500 40px/1 ${mono}"><span id="chipdot" style="width:16px;height:16px;border-radius:50%"></span><span id="chiptxt"></span></div>
          <div style="height:12px;border-radius:6px;background:rgba(255,255,255,.08);margin-top:32px;overflow:hidden"><div id="pbar" style="height:100%;width:30%;border-radius:6px;background:var(--lilac)"></div></div>
        </div>
        <div id="btn" style="margin-top:40px;height:116px;border-radius:32px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 50px/1 ${sans};position:relative;overflow:hidden;letter-spacing:-.02em">Track order<div id="rip" style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.6);left:50%;top:50%;margin:-20px;opacity:0"></div></div>
        <div id="touch" style="position:absolute;width:84px;height:84px;border-radius:50%;border:4px solid rgba(255,255,255,.85);background:rgba(255,255,255,.2);opacity:0"></div>
      </div>
    </div>`, `left:${PX}px;top:${PY}px;width:${PW}px;height:${PH}px`);
  S.vis(phone, cPriya - .5, { dy: 90, d: .5, out: cBefore - .05, od: .3, oy: -50, so: .94 });
  {
    const $ = id => phone.querySelector('#' + id);
    const btn = $('btn'), rip = $('rip'), touch = $('touch'), chip = $('chip'), chiptxt = $('chiptxt'), chipdot = $('chipdot'), ocard = $('ocard'), pbar = $('pbar');
    const bx = btn.offsetLeft + btn.offsetWidth / 2 - 42, by = btn.offsetTop + btn.offsetHeight / 2 - 8;
    S.each(t => {
      const oc = P(t, cPriya - .3, .5); ocard.style.transform = `translateY(${(1 - oc) * 24}px)`;
      const tk = P(t, cTrack - .4, .4, ease.io2), pr = P(t, cTrack - .02, .12, ease.lin) * (1 - P(t, cTrack + .12, .3, ease.o2));
      touch.style.opacity = tk * (1 - P(t, cTrack + .55, .3));
      touch.style.left = (bx + lerp(70, 0, tk)) + 'px'; touch.style.top = (by + lerp(90, 0, tk)) + 'px';
      touch.style.transform = `scale(${1 - .2 * pr})`;
      btn.style.transform = `scale(${1 - .04 * pr})`;
      const rk = P(t, cTrack, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 14})`;
      if (t < cTrack) { chiptxt.textContent = 'Placed'; chip.style.background = 'rgba(61,181,255,.16)'; chip.style.color = 'var(--sky-edge)'; chipdot.style.background = 'var(--sky)'; chipdot.style.opacity = 1; }
      else { chiptxt.textContent = 'Checking…'; chip.style.background = 'rgba(255,255,255,.09)'; chip.style.color = 'var(--ink-2)'; chipdot.style.background = 'var(--ink-2)'; chipdot.style.opacity = (.55 + .45 * Math.sin(t * 11)).toFixed(2); }
      pbar.style.width = (30 + (t > cTrack ? P(t, cTrack, 1, ease.o3) * 8 : 0)) + '%';
    });
  }

  // ================================================================ 3. the swim lanes: phone <-> server
  const LX = 96, RX = 984, HEAD_Y = 548, ROW0 = 672, ROWH = 150;
  const rowY = i => ROW0 + ROWH * i;
  const tLanes = cBefore + .05, cFour = cue('four'), cDNS = cue('DNS'), cTCP = cue('TCP'), cTLS = cue('TLS'), cThen = cue('Then'), cReqW = cue('the request');
  const c4G = cue('4G'), cQuarter = cue('quarter'), cGone = cue('gone'), cFixW = cue('fix');
  const tFix = cFixW - .05;                                    // the rows collapse
  const tEnd = cue('In a system') - .35;                       // everything leaves for the tip card
  const hl = S.mk(`<div style="width:72px;height:72px;border-radius:22px;background:rgba(61,181,255,.16);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('phone', 40)}</div><div><div style="font:600 44px/1.05 ${sans}">Phone</div><div style="font:500 40px/1.2 ${mono};color:var(--ink-3)">New York</div></div>`, `left:60px;top:${HEAD_Y}px;display:flex;align-items:center;gap:20px`);
  const hr = S.mk(`<div style="text-align:right"><div style="font:600 44px/1.05 ${sans}">Server</div><div style="font:500 40px/1.2 ${mono};color:var(--ink-3)">Virginia</div></div><div style="width:72px;height:72px;border-radius:22px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;color:var(--lilac-edge)">${K.icon('server', 40)}</div>`, `left:600px;width:420px;top:${HEAD_Y}px;display:flex;align-items:center;justify-content:flex-end;gap:20px`);
  S.vis(hl, tLanes, { dx: -30, dy: 0, out: tEnd, od: .3 }); S.vis(hr, tLanes + .1, { dx: 30, dy: 0, out: tEnd, od: .3 });
  const lane = x => { const e = S.mk('', `left:${x - 2}px;top:650px;width:4px;height:640px;border-radius:2px;background:linear-gradient(rgba(237,234,245,.2),rgba(237,234,245,.08));transform-origin:50% 0`); S.each(t => { const a = P(t, tLanes + .1, .6, ease.o3) * (1 - P(t, tEnd, .3, ease.io2)); e.style.transform = `scaleY(${a})`; e.style.opacity = a > 0 ? 1 : 0; }); return e; };
  lane(LX); lane(RX);

  // waiting request, then the four slots
  const track = S.mk(`<svg width="1080" height="20" style="position:absolute;left:0;top:0"><line id="tl" x1="126" y1="10" x2="954" y2="10" stroke="rgba(233,214,255,.5)" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"/></svg>`, 'left:0;top:890px;width:1080px;height:20px');
  const tlLine = track.querySelector('#tl');
  S.vis(track, tLanes + .2, { dy: 0, out: cFour - .1, od: .25 });
  S.each(t => tlLine.setAttribute('stroke-dashoffset', -(t * 40) % 18));
  const chipHtml = `<span style="display:inline-flex;align-items:center;gap:14px;padding:10px 28px 12px;border-radius:999px;background:rgba(24,20,34,.95);border:2px solid rgba(201,139,255,.7);color:var(--lilac-edge);font:500 44px/1.2 ${mono};box-shadow:0 0 40px -6px rgba(201,139,255,.55)">${K.icon('clock', 44, 'var(--lilac-edge)')}request</span>`;
  const reqChip = S.mk(chipHtml, 'left:0;top:0;white-space:nowrap');
  const chipW = 270; const chipYslot = rowY(3) + 66;
  S.each(t => {
    const a = P(t, tLanes + .3, .4, ease.o4), drop = P(t, cFour - .1, .55, ease.io3), gone = P(t, cThen - .12, .3, ease.io2);
    const x = lerp(lerp(200, 470, P(t, tLanes + .3, 2.3, ease.io2)), 540 - chipW / 2, drop);
    const y = lerp(890 - 36 + Math.sin(t * 3) * 4, chipYslot - 36, drop);
    reqChip.style.opacity = (a * (1 - gone)).toFixed(3);
    reqChip.style.visibility = a * (1 - gone) < .004 ? 'hidden' : 'visible';
    reqChip.style.transform = `translate(${x}px,${y}px)`;
  });
  const names = ['DNS', 'TCP', 'TLS', 'Request'], purp = ['find the server', 'connect', 'agree on keys', 'Track order'];
  const rStart = [cDNS - .05, cTCP - .05, cTLS - .05, cThen - .05];
  const pAt = [cue('find') - .1, cue('connect') - .1, cue('agree') - .1, cReqW - .05];
  const ghosts = [0, 1, 2].map(i => {
    const g = S.mk(`<div style="position:absolute;inset:0;border-radius:26px;border:3px dashed rgba(237,234,245,.2)"></div><div style="position:absolute;left:30px;top:0;bottom:0;display:flex;align-items:center;font:600 56px/1 ${mono};color:rgba(237,234,245,.3)">${i + 1}</div>`, `left:126px;top:${rowY(i) + 6}px;width:828px;height:134px`);
    S.vis(g, cFour + .15 + i * .22, { dy: 18, d: .3, out: rStart[i] + .05, od: .25, oy: 0 }); return g;
  });
  const g4 = S.mk(`<div style="position:absolute;inset:0;border-radius:26px;border:3px dashed rgba(237,234,245,.2)"></div><div style="position:absolute;left:30px;top:0;bottom:0;display:flex;align-items:center;font:600 56px/1 ${mono};color:rgba(237,234,245,.3)">4</div>`, `left:126px;top:${rowY(3) + 6}px;width:828px;height:134px`);
  S.vis(g4, cFour + .1, { dy: 18, d: .3, out: rStart[3] + .05, od: .25, oy: 0 });

  const NS = 'http://www.w3.org/2000/svg';
  const rows = names.map((nm, i) => {
    const y0 = rowY(i);
    const el = S.mk(`
      <div style="position:absolute;left:150px;top:0;width:780px;height:64px;display:flex;align-items:baseline;justify-content:space-between">
        <div style="display:flex;align-items:baseline;gap:18px;white-space:nowrap"><span style="font:600 56px/1 ${sans};letter-spacing:-.03em">${nm}</span><span class="pu" style="font:500 40px/1 ${sans};color:var(--ink-3)">${purp[i]}</span></div>
        <span class="ms" style="font:600 44px/1 ${mono};color:var(--lilac-edge)">~60 ms</span></div>
      <svg width="1080" height="150" viewBox="0 0 1080 150" style="position:absolute;left:0;top:0;overflow:visible">
        <line class="o" x1="126" y1="88" x2="954" y2="88" pathLength="1" stroke="${LIL}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1"/>
        <polyline class="oh" points="926,70 954,88 926,106" fill="none" stroke="${LIL}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <line class="b" x1="954" y1="130" x2="126" y2="130" pathLength="1" stroke="${LILE}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1"/>
        <polyline class="bh" points="154,112 126,130 154,148" fill="none" stroke="${LILE}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <circle class="p1" r="13" fill="#fff"/><circle class="p2" r="13" fill="#fff"/></svg>`, `left:0;top:${y0}px;width:1080px;height:150px`);
    const q = s => el.querySelector(s);
    const o = q('.o'), oh = q('.oh'), b = q('.b'), bh = q('.bh'), p1 = q('.p1'), p2 = q('.p2'), ms = q('.ms'), pu = q('.pu');
    const r = rStart[i], done = r + .85;
    const dimK = i < 3 ? 1 : 0;
    S.each(t => {
      const a = P(t, r, .3, ease.o4), k1 = P(t, r + .1, .36, ease.io2), k2 = P(t, r + .52, .36, ease.io2);
      const exit = P(t, tFix + i * .04, .36, ease.io3), end = P(t, tEnd, .3, ease.io2);
      const dim = dimK * P(t, c4G - .1, .35, ease.io2);
      const v = a * (1 - Math.max(exit, end));
      el.style.opacity = (v * (1 - .62 * dim)).toFixed(3); el.style.visibility = v < .004 ? 'hidden' : 'visible';
      const shift = (1 - a) * 22;
      el.style.transform = `translateY(${shift + exit * (780 - (y0 + 60))}px) scale(${1 - exit * .4})`;
      o.setAttribute('stroke-dashoffset', 1 - k1); b.setAttribute('stroke-dashoffset', 1 - k2);
      oh.style.opacity = k1 > .93 ? 1 : 0; bh.style.opacity = k2 > .93 ? 1 : 0;
      const on1 = k1 > 0 && k1 < 1, on2 = k2 > 0 && k2 < 1;
      p1.style.opacity = on1 ? 1 : 0; p1.setAttribute('cx', lerp(126, 954, k1)); p1.setAttribute('cy', 88);
      p2.style.opacity = on2 ? 1 : 0; p2.setAttribute('cx', lerp(954, 126, k2)); p2.setAttribute('cy', 130);
      const m = P(t, done, .3, ease.o4); ms.style.opacity = m; ms.style.transform = `translateY(${(1 - m) * 10}px) scale(${1 + .1 * Math.sin(m * Math.PI)})`;
      const pp = P(t, pAt[i], .35, ease.o4); pu.style.opacity = pp; pu.style.transform = `translateX(${(1 - pp) * 18}px)`;
    });
    return { done };
  });

  // big "4 round trips", then the running total
  const slot = (html, style) => S.mk(html, 'left:0;width:1080px;display:flex;justify-content:center;align-items:baseline;white-space:nowrap;' + style);
  const big4 = slot(`<span style="font:600 190px/1 ${mono};color:var(--lilac);letter-spacing:-.04em">4</span><span style="font:600 80px/1 ${sans};letter-spacing:-.03em;margin-left:26px">round trips</span>`, 'top:284px;height:190px');
  S.vis(big4, cFour - .05, { s: .9, dy: 20, d: .35, out: cDNS - .06, od: .22, oy: -20 });
  const tot = slot(`<span id="n" style="display:inline-block;width:344px;text-align:right;font:600 190px/1 ${mono};letter-spacing:-.04em">0</span><span style="font:500 80px/1 ${mono};color:var(--ink-3);margin-left:14px;display:inline-block;width:130px">ms</span>`, 'top:284px;height:190px;padding-left:20px');
  S.vis(tot, cDNS - .06, { s: .94, dy: 16, d: .3, out: tFix, od: .3, oy: -30 });
  const nEl = tot.querySelector('#n'), unitEl = tot.querySelectorAll('span')[1];
  S.each(t => {
    let v = 0; rows.forEach(r => { v += 60 * P(t, r.done - .4, .4, ease.o3); });
    nEl.textContent = Math.round(v);
    const red = P(t, c4G + .75, .35, ease.io2);                  // "that's" -> the number turns alert red
    const mix = (a, b) => Math.round(lerp(a, b, red));
    nEl.style.color = `rgb(${mix(255, 255)},${mix(255, 138)},${mix(255, 138)})`;
    nEl.style.textShadow = `0 0 ${red * 60}px rgba(255,138,138,${(red * .55).toFixed(2)})`;
    unitEl.style.color = red > .5 ? ALERT : 'var(--ink-3)';
    const bump = Math.max(...rows.map(r => 1 - clamp(Math.abs(t - r.done) / .25)));
    tot.style.transform = tot.style.transform.replace(/ ?scale\([^)]*\)/, '') + ` scale(${1 + .035 * bump * (1 - red)})`;
  });
  // sub-lines under the number
  const sub = (html, a, b, col, fs = 44, f = mono, w = 500) => { const e = S.mk(`<span style="font:${w} ${fs}px/1.2 ${f};color:${col}">${html}</span>`, 'left:0;width:1080px;top:480px;text-align:center;white-space:nowrap'); S.vis(e, a, { dy: 10, d: .25, out: b, od: .2, oy: -10 }); return e; };
  sub('each one: ~60 ms on 4G', cFour + .45, c4G - .1, 'var(--ink-3)');
  sub('on 4G, that is about 0.25 s', c4G - .05, cGone - .1, 'var(--ink-2)');
  sub('before the server does any work', cGone - .05, tFix - .05, ALERT, 48, sans, 600);

  // ================================================================ 4. the fix: keep the connection open
  const cKeep = cue('Keep'), cConn = cue('connection'), cOpen = cue('open'), cEvery = cue('every'), cOne = cue('one'), cNext = cue('next');
  const PIPE_Y = 790;
  const fixT = S.mk(`<span style="font:600 124px/1 ${sans};letter-spacing:-.045em">The fix</span>`, 'left:0;width:1080px;top:300px;text-align:center;white-space:nowrap');
  S.vis(fixT, tFix + .3, { dy: 24, d: .4, out: cOne - .15, od: .22, oy: -20 });
  const fixS = S.mk(`<span style="font:500 44px/1.2 ${mono};color:${OK}">reuse one connection</span>`, 'left:0;width:1080px;top:480px;text-align:center;white-space:nowrap');
  S.vis(fixS, cKeep + .35, { dy: 10, d: .3, out: cOne - .15, od: .22, oy: -10 });
  const one = slot(`<span style="font:600 190px/1 ${mono};color:${OK};letter-spacing:-.04em">1</span><span style="font:600 80px/1 ${sans};letter-spacing:-.03em;margin-left:26px">round trip</span>`, 'top:284px;height:190px');
  S.vis(one, cOne - .08, { s: .92, dy: 18, d: .35, out: tEnd, od: .25, oy: -20 });
  const oneS = S.mk(`<span style="font:500 44px/1.2 ${mono};color:var(--ink-2)">every next request · ~60 ms</span>`, 'left:0;width:1080px;top:480px;text-align:center;white-space:nowrap');
  S.vis(oneS, cOne + .15, { dy: 10, d: .3, out: tEnd, od: .25, oy: -10 });
  const pipe = S.mk(`<div style="position:absolute;inset:0;border-radius:32px;background:${OK};box-shadow:0 0 70px -8px rgba(117,208,121,.6)"></div><div id="pt" style="position:absolute;left:0;right:0;bottom:92px;text-align:center;font:600 44px/1 ${mono};color:${OK};white-space:nowrap">connection open</div>`, `left:126px;top:${PIPE_Y - 32}px;width:828px;height:64px;transform-origin:0 50%`);
  const plugs = [LX, RX].map(x => S.mk('', `left:${x - 17}px;top:${PIPE_Y - 17}px;width:34px;height:34px;border-radius:50%;background:${OK};box-shadow:0 0 0 7px rgba(117,208,121,.25)`));
  const pt = pipe.querySelector('#pt');
  S.each(t => {
    const g = P(t, cKeep + .1, .6, ease.io2), out = P(t, tEnd, .3, ease.io2), tx = P(t, cOpen - .05, .3, ease.o3);
    pipe.style.opacity = g > 0 ? (1 - out).toFixed(3) : 0; pipe.style.transform = `scaleX(${g})`;
    pt.style.opacity = tx;
    plugs.forEach((p, i) => { p.style.opacity = (g > 0 ? (1 - out) : 0).toFixed(3); p.style.transform = `scale(${.6 + .4 * P(t, cKeep + .05 + i * .45, .3)})`; });
  });
  // three requests ride the open pipe; each one is one round trip
  const legT = .42, gap = .9;
  const req0 = cEvery - .02;
  const dots = [0, 1, 2].map(i => S.mk('', `left:0;top:0;width:44px;height:44px;border-radius:50%;background:#fff;box-shadow:0 0 0 6px rgba(255,255,255,.28), 0 0 30px 6px rgba(255,255,255,.4)`));
  S.each(t => dots.forEach((d, i) => {
    const s = req0 + i * gap, u = (t - s) / (2 * legT);
    const on = u > 0 && u < 1 && t < tEnd;
    d.style.opacity = on ? 1 : 0;
    if (on) { const k = u < .5 ? ease.io2(u * 2) : 1 - ease.io2(u * 2 - 1); d.style.transform = `translate(${lerp(126, 954, k) - 22}px,${PIPE_Y - 22}px)`; }
  }));
  [0, 1, 2].forEach(i => {
    const y = 905 + i * 112, tin = req0 + i * gap + 2 * legT - .05;
    const li = S.mk(`<div style="display:flex;align-items:center;gap:18px">${K.icon('check', 52, OK, 2.4)}<span style="font:600 52px/1 ${sans};letter-spacing:-.025em">request ${i + 1}</span></div><span style="font:600 48px/1 ${mono};color:${OK}">~60 ms</span>`,
      `left:126px;top:${y}px;width:828px;height:96px;padding:0 34px;border-radius:26px;background:var(--card);border:1px solid rgba(117,208,121,.4);display:flex;align-items:center;justify-content:space-between;box-shadow:var(--shadow)`);
    S.vis(li, tin, { dy: 26, d: .32, out: tEnd, od: .25, oy: -14 });
  });

  // ================================================================ 5. the interview tip
  const cInt = cue('In a system'), cCount = cue('count'), cRoundW = cue('round trips first'), cTripsW = cue('trips first'), cFirst = cue('first');
  const tipIn = tEnd + .2;
  const tip = S.mk(`
    <div style="display:flex;align-items:center;gap:18px;font:600 44px/1 ${mono};letter-spacing:.12em;color:var(--lilac-edge);margin-bottom:34px"><i id="dot" style="display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--lilac)"></i>IN THE INTERVIEW</div>
    <div style="font:600 128px/1.06 ${sans};letter-spacing:-.045em"><span class="w">Count</span> <span class="w">round</span><br><span class="w">trips</span> <span class="w">first.</span></div>
    <div id="chips" style="display:flex;gap:16px;margin-top:46px;flex-wrap:nowrap"></div>`,
    'left:60px;width:960px;top:0;padding:54px 56px 58px;border-radius:40px;background:#221E2E;border:3px solid var(--lilac);box-shadow:0 0 0 1px rgba(201,139,255,.15), 0 30px 70px -20px rgba(0,0,0,.85), 0 0 80px -10px rgba(201,139,255,.35)');
  { const h = tip.getBoundingClientRect().height; tip.style.top = (800 - h / 2) + 'px'; }
  const chipsEl = tip.querySelector('#chips'), ws = [...tip.querySelectorAll('.w')], tdot = tip.querySelector('#dot');
  const chipNames = ['DNS', 'TCP', 'TLS', 'Request'], chipAt = [cCount, cRoundW, cTripsW, cFirst];
  const chips = chipNames.map(n => { const c = document.createElement('span'); c.textContent = n; c.style.cssText = `padding:10px 24px 12px;border-radius:999px;font:600 44px/1 ${mono};border:2px solid rgba(201,139,255,.35);color:var(--ink-3)`; chipsEl.appendChild(c); return c; });
  const wAt = [cCount, cRoundW, cTripsW, cFirst];
  S.vis(tip, tipIn, { dy: 70, s: .94, d: .45, out: cue('Learn') - .25, od: .28, oy: -30 });
  S.each(t => {
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.26, 1, k).toFixed(3)})`; });
    chips.forEach((c, i) => { const k = P(t, chipAt[i] - .05, .2, ease.o3); c.style.background = `rgba(201,139,255,${(.2 * k).toFixed(3)})`; c.style.borderColor = `rgba(201,139,255,${lerp(.35, 1, k).toFixed(3)})`; c.style.color = k > .5 ? LILE : 'var(--ink-3)'; });
    tdot.style.opacity = (.6 + .4 * Math.sin(t * 5)).toFixed(2);
  });

  // ================================================================ 6. end card
  const cLearn = cue('Learn'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const endIn = cLearn - .15;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  const eglow = S.mk('', 'left:40px;top:440px;width:1000px;height:640px;background:radial-gradient(closest-side, rgba(201,139,255,.3), transparent 100%)', endG);
  const wm = S.mk(mark(72, 62), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:22px', endG);
  const url = S.mk(`<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>`, 'left:0;width:1080px;top:560px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  const ul = S.mk('', `left:270px;width:540px;top:752px;height:8px;border-radius:4px;background:linear-gradient(90deg,transparent,var(--lilac),transparent);transform-origin:50% 50%`, endG);
  const lesson = S.mk(`<span style="display:inline-block;padding:10px 30px 12px;border-radius:999px;background:rgba(117,208,121,.14);border:2px solid rgba(117,208,121,.55);color:${OK};font:600 44px/1.1 ${mono};letter-spacing:.08em">FREE LESSON</span><div style="font:600 62px/1.1 ${sans};letter-spacing:-.035em;margin-top:34px">Networking for<br>system design</div>`, 'left:0;width:1080px;top:830px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;gap:18px;padding:18px 46px 20px;border-radius:999px;background:var(--lilac);color:#1A1226;font:700 58px/1 ${mono}">${K.icon('link', 58, '#1A1226', 2.2)}link in bio</span>`, 'left:0;width:1080px;top:1170px;text-align:center', endG);
  // fit the URL to 940 px
  { let fs = 150; const w = url.firstChild.getBoundingClientRect(); const full = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (full > 940) { fs = Math.floor(150 * 940 / full); url.style.fontSize = fs + 'px'; } }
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
