/* The reel, one scene. Every time is a word cue from audio/reel.words.json, so the picture follows the voice. */
SCENES.reel = S => {
  const { P, ease, lerp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const ALERT = '#FF8A8A';
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .32}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  const MINT_BG = a => `rgba(61,220,151,${a})`;

  // captions start after the hook (the hook is its own caption); the cover is the hook, fully drawn
  S.capFrom = cue('Priya');
  S.coverAt = cue('one sentence', 0, .3);

  // ================================================================ 1. hook (frame 1 already shows it)
  const tHookOut = cue('Priya') - .4;
  const hookG = S.mk('', 'inset:0');
  const glow = S.mk('', `left:90px;top:420px;width:900px;height:800px;background:radial-gradient(closest-side, ${MINT_BG(.26)}, transparent 100%)`, hookG);
  S.mk(mark(60, 50), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:20px', hookG);
  const hookT = S.mk(`<div style="font:600 104px/1.08 var(--sans);letter-spacing:-.04em">Don't draw<br>a single box<br>until you can say<br><span style="color:var(--mint)">one sentence.</span></div>`, 'left:0;width:1080px;top:480px;text-align:center', hookG);
  const box = S.mk(`<div style="width:100%;height:100%;border-radius:26px;border:4px dashed rgba(255,255,255,.35)"></div><i id="sk" style="position:absolute;left:-30px;right:-30px;top:50%;height:8px;margin-top:-4px;border-radius:4px;background:${ALERT};transform-origin:50% 50%;transform:rotate(-24deg) scaleX(0)"></i>`, 'left:360px;top:1050px;width:360px;height:200px', hookG);
  const sk = box.querySelector('#sk');
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .34, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    glow.style.opacity = (.62 + .26 * Math.sin(t * 2.3)).toFixed(3);
    const s = COVER ? 1 : P(t, .5, .6, ease.io2); sk.style.transform = `rotate(-24deg) scaleX(${s})`;
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(COVER ? 110 : 0) - ex * 40}px) scale(${1 - ex * .04})`; // the cover is cropped to 4:5 in the grid: centre the hook there
  });
  if (COVER) S.each(() => { S.stage.querySelector('#cap').style.display = 'none'; });

  // ================================================================ 2. the question
  const cPriya = cue('Priya'), cAsks = cue('She asks');
  const room = S.mk(`
    <div style="display:flex;align-items:center;gap:22px"><div style="width:90px;height:90px;border-radius:28px;background:${MINT_BG(.16)};border:3px solid var(--mint);display:flex;align-items:center;justify-content:center;color:var(--mint-edge)">${K.icon('user', 50)}</div>
      <div><div style="font:600 56px/1.1 ${sans}">Kenji</div><div style="font:500 42px/1.2 ${mono};color:var(--ink-3)">Zotato</div></div></div>
    <div id="bub" style="margin-top:34px;padding:40px 46px;border-radius:12px 44px 44px 44px;background:var(--sunken);border:3px solid var(--mint);font:600 80px/1.1 ${sans};letter-spacing:-.035em">"Design order<br>tracking."</div>
    <div id="pr" style="margin-top:60px;display:flex;align-items:center;justify-content:space-between">
      <span style="display:inline-flex;align-items:center;gap:16px;padding:16px 34px;border-radius:999px;background:rgba(61,181,255,.14);border:3px solid var(--sky);font:600 54px/1 ${sans}">${K.icon('user', 46, 'var(--sky-edge)')}Priya</span>
      <span style="display:inline-flex;align-items:center;gap:14px;font:600 84px/1 ${mono};letter-spacing:-.04em">${K.icon('clock', 60, 'var(--ink-3)')}<span id="tm">45:00</span></span></div>`,
    'left:90px;width:900px;top:430px');
  S.vis(room, cPriya - .1, { dy: 50, d: .4, out: cAsks - .3, od: .28 });
  { const bub = room.querySelector('#bub'), pr = room.querySelector('#pr'), tm = room.querySelector('#tm'), cDes = cue('to design');
    S.each(t => {
      const b = P(t, cDes - .1, .35, ease.o4); bub.style.opacity = b; bub.style.transform = `translateY(${(1 - b) * 24}px) scale(${lerp(.96, 1, b)})`;
      pr.style.opacity = P(t, cPriya + .2, .35);
      const left = 45 * 60 - Math.max(0, t - cDes); tm.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    }); }

  // ================================================================ 3. four questions
  const cThen = cue('Then she says');
  const QS = [['Who uses it?', cue('Who uses')], ['How fresh?', cue('How fresh')], ['How much?', cue('How much')], ['What must never happen?', cue('What must')]];
  const qs = S.mk(`<div style="font:600 46px/1 ${mono};letter-spacing:.1em;color:var(--mint-edge)">FOUR QUESTIONS</div>` +
    QS.map(([q], i) => `<div class="q" style="margin-top:${i ? 26 : 40}px;padding:34px 44px;border-radius:30px;background:var(--sunken);border:3px solid rgba(255,255,255,.12);font:600 68px/1.1 ${sans};letter-spacing:-.03em">${q}</div>`).join(''),
    'left:90px;width:900px;top:420px');
  S.vis(qs, cAsks - .1, { dy: 50, d: .4, out: cThen - .3, od: .28 });
  { const q = [...qs.querySelectorAll('.q')];
    S.each(t => q.forEach((e, i) => {
      const k = P(t, QS[i][1] - .08, .25, ease.o3), red = i === 3;
      e.style.opacity = lerp(.3, 1, k).toFixed(3);
      e.style.borderColor = k > .5 ? (red ? ALERT : 'var(--mint)') : 'rgba(255,255,255,.12)';
      e.style.background = k > .5 ? (red ? 'rgba(255,138,138,.10)' : MINT_BG(.10)) : '';
      e.style.color = k > .5 && red ? ALERT : '#fff';
    })); }

  // ================================================================ 4. the promise
  const cSplit = cue('That sentence');
  const L = [['status', 'within 2 s', cue('Each new status')], ['rider', 'within 5 s', cue('the rider')], ['a status', 'never goes backwards', cue('and a status')]];
  const prom = S.mk(`<div style="display:flex;align-items:center;gap:18px;font:600 46px/1 ${mono};letter-spacing:.12em;color:var(--mint-edge)"><i style="display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--mint)"></i>THE PROMISE</div>` +
    L.map(([a, b]) => `<div class="l" style="margin-top:44px"><div style="font:500 46px/1 ${mono};color:var(--ink-3)">${a}</div><div style="font:600 84px/1.05 ${sans};letter-spacing:-.04em;margin-top:12px">${b}</div></div>`).join(''),
    'left:60px;width:960px;top:400px;padding:56px 60px 62px;border-radius:40px;background:#1D2421;border:3px solid var(--mint)');
  S.vis(prom, cThen - .1, { dy: 60, d: .4, out: cSplit - .3, od: .28 });
  { const ls = [...prom.querySelectorAll('.l')];
    S.each(t => ls.forEach((e, i) => { const k = P(t, L[i][2] - .08, .3, ease.o3); e.style.opacity = lerp(.18, 1, k).toFixed(3); e.style.transform = `translateY(${(1 - k) * 16}px)`; })); }

  // ================================================================ 5. the split: two streams, two stores
  const tipIn = cue('In a system') - .1;
  const c25 = cue('Twenty-five'), c400 = cue('About four hundred'), cMem = cue('kept in memory'), cGood = cue('kept for good');
  const col = (id, big, what, where) => `<div id="${id}" style="flex:1;padding:44px 34px;border-radius:34px;background:var(--sunken);border:3px solid rgba(255,255,255,.12);text-align:center">
    <div class="n" style="font:600 92px/1 ${sans};letter-spacing:-.05em;white-space:nowrap">${big}</div><div style="font:500 44px/1.2 ${mono};color:var(--ink-2);margin-top:22px">${what}</div>
    <div class="w" style="margin-top:34px;display:inline-block;padding:12px 26px;border-radius:999px;background:${MINT_BG(.16)};color:var(--mint-edge);font:600 42px/1.1 ${mono}">${where}</div></div>`;
  const split = S.mk(`<div style="font:600 70px/1.1 ${sans};letter-spacing:-.04em;text-align:center">One sentence<br><span style="color:var(--mint)">splits the design.</span></div>
    <div style="display:flex;gap:30px;margin-top:60px">${col('pos', '0/s', 'positions', 'in memory')}${col('sta', '≈ 400/s', 'statuses', 'kept for good')}</div>`,
    'left:60px;width:960px;top:420px');
  S.vis(split, cSplit - .1, { dy: 50, d: .4, out: tipIn - .3, od: .28 });
  { const pos = split.querySelector('#pos'), sta = split.querySelector('#sta'), n = pos.querySelector('.n');
    S.each(t => {
      const a = P(t, c25 - .1, .3), b = P(t, c400 - .1, .3);
      pos.style.opacity = lerp(.2, 1, a); sta.style.opacity = lerp(.2, 1, b);
      pos.style.borderColor = a > .5 ? 'var(--mint)' : 'rgba(255,255,255,.12)'; sta.style.borderColor = b > .5 ? 'var(--mint)' : 'rgba(255,255,255,.12)';
      n.textContent = Math.round(25000 * P(t, c25, 1.1, ease.o3)).toLocaleString('en-US') + '/s';
      pos.querySelector('.w').style.opacity = P(t, cMem, .3); sta.querySelector('.w').style.opacity = P(t, cGood, .3);
    }); }

  // ================================================================ 6. the interview tip
  const cSay = cue('say the promise'), cProm = cue('promise first'), cFirst = cue('first');
  const tip = S.mk(`
    <div style="display:flex;align-items:center;gap:18px;font:600 44px/1 ${mono};letter-spacing:.12em;color:var(--mint-edge);margin-bottom:34px"><i id="dot" style="display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--mint)"></i>IN THE INTERVIEW</div>
    <div style="font:600 124px/1.06 ${sans};letter-spacing:-.045em"><span class="w">Say the</span><br><span class="w">promise</span><br><span class="w">first.</span></div>
    <div id="chips" style="display:flex;gap:16px;margin-top:46px;flex-wrap:nowrap"></div>`,
    `left:60px;width:960px;top:0;padding:54px 56px 58px;border-radius:40px;background:#1D2421;border:3px solid var(--mint);box-shadow:0 0 0 1px ${MINT_BG(.15)}, 0 30px 70px -20px rgba(0,0,0,.85), 0 0 80px -10px ${MINT_BG(.35)}`);
  { const h = tip.getBoundingClientRect().height; tip.style.top = (800 - h / 2) + 'px'; }
  const chipsEl = tip.querySelector('#chips'), ws = [...tip.querySelectorAll('.w')], tdot = tip.querySelector('#dot');
  const wAt = [cSay, cProm, cFirst];
  const chips = ['1 promise', '2 path', '3 pressure'].map(n => { const c = document.createElement('span'); c.textContent = n; c.style.cssText = `padding:10px 24px 12px;border-radius:999px;font:600 44px/1 ${mono};border:2px solid ${MINT_BG(.35)};color:var(--ink-3);white-space:nowrap`; chipsEl.appendChild(c); return c; });
  S.vis(tip, tipIn, { dy: 70, s: .94, d: .45, out: cue('Learn') - .25, od: .28, oy: -30 });
  S.each(t => {
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.26, 1, k).toFixed(3)})`; });
    const k = P(t, cProm, .25, ease.o3), c = chips[0];
    c.style.background = MINT_BG((.2 * k).toFixed(3)); c.style.borderColor = k > .5 ? 'var(--mint)' : MINT_BG(.35); c.style.color = k > .5 ? 'var(--mint-edge)' : 'var(--ink-3)';
    tdot.style.opacity = (.6 + .4 * Math.sin(t * 5)).toFixed(2);
  });

  // ================================================================ 7. end card
  const cLearn = cue('Learn'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const endIn = cLearn - .15;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  const eglow = S.mk('', `left:40px;top:440px;width:1000px;height:640px;background:radial-gradient(closest-side, ${MINT_BG(.24)}, transparent 100%)`, endG);
  const wm = S.mk(mark(72, 62), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:22px', endG);
  const url = S.mk(`<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>`, 'left:0;width:1080px;top:560px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  const ul = S.mk('', 'left:270px;width:540px;top:752px;height:8px;border-radius:4px;background:linear-gradient(90deg,transparent,var(--mint),transparent);transform-origin:50% 50%', endG);
  const lesson = S.mk(`<span style="display:inline-block;padding:10px 30px 12px;border-radius:999px;background:${MINT_BG(.14)};border:2px solid ${MINT_BG(.55)};color:var(--mint-edge);font:600 44px/1.1 ${mono};letter-spacing:.08em">FREE LESSON</span><div style="font:600 60px/1.1 ${sans};letter-spacing:-.035em;margin-top:30px">How to answer a<br>system design question</div>`, 'left:0;width:1080px;top:820px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;gap:18px;padding:18px 46px 20px;border-radius:999px;background:var(--mint);color:#0B2418;font:700 58px/1 ${mono}">${K.icon('link', 58, '#0B2418', 2.2)}link in bio</span>`, 'left:0;width:1080px;top:1140px;text-align:center', endG);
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
