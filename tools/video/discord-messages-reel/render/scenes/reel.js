/* The reel, one scene. Every time is a word cue from audio/reel.words.json, so the picture follows the voice.
   Discord's message store: thousands of identical reads become one database query (request coalescing). */
SCENES.reel = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const ROSE = '#FF7AC6', ROSEE = '#FFC6E6', OK = '#75D079', ALERT = '#FF8A8A';
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const mark = (px, fs) => `<div style="width:${px}px;height:${px}px;border-radius:${px * .32}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${fs}px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`;
  // a seeded random, so the reel's parallel segments draw the same dots (never Math.random at seek time)
  let seed = 42; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

  // ================================================================ 1. hook (frame 1 already shows it)
  const cAt = cue('At Discord'), tHookOut = cAt - .4;
  const hookG = S.mk('', 'inset:0');
  const glow = S.mk('', 'left:90px;top:440px;width:900px;height:800px;background:radial-gradient(closest-side, rgba(255,122,198,.34), transparent 100%)', hookG);
  S.mk(mark(60, 50), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:20px', hookG);
  // little reader dots drifting in toward the middle, under the text
  const hdots = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + rnd() * .2, r0 = 470 + rnd() * 60, ph = rnd(); return { el: S.mk('', `left:0;top:0;width:18px;height:18px;border-radius:50%;background:${i % 5 ? 'rgba(255,255,255,.55)' : ROSE}`, hookG), a, r0, ph }; });
  const hookT = S.mk(`<div style="font:600 104px/1.08 var(--sans);letter-spacing:-.04em">Thousands of reads.<br>Your database<br>should <span style="color:var(--acc)">answer once.</span></div>`, 'left:0;width:1080px;top:600px;text-align:center', hookG);
  S.mk(`DISCORD'S MESSAGE STORE`, `left:0;width:1080px;top:1110px;text-align:center;font:500 40px/1 ${mono};color:var(--ink-3);letter-spacing:.05em`, hookG);
  S.each(t => {
    const k = P(t, 0, 1.5, ease.o3), ex = P(t, tHookOut, .34, ease.io2);
    hookT.style.transform = `scale(${lerp(1.04, 1, k)})`;
    glow.style.opacity = (.62 + .26 * Math.sin(t * 2.3)).toFixed(3);
    glow.style.transform = `scale(${1 + .03 * Math.sin(t * 1.7)})`;
    hdots.forEach(d => { const u = (t * .28 + d.ph) % 1, r = lerp(d.r0, 120, ease.io2(u)); d.el.style.transform = `translate(${(540 + Math.cos(d.a) * r - 9).toFixed(1)}px,${(800 + Math.sin(d.a) * r * .82 - 9).toFixed(1)}px)`; d.el.style.opacity = (Math.sin(u * Math.PI) * .9).toFixed(3); });
    hookG.style.opacity = (1 - ex).toFixed(3); hookG.style.visibility = ex > .995 ? 'hidden' : 'visible';
    hookG.style.transform = `translateY(${(COVER ? 120 : 0) - ex * 40}px) scale(${1 - ex * .04})`;
  });
  if (COVER) S.each(t => { S.stage.querySelector('#cap').style.display = 'none'; });

  // ================================================================ cues for the rest
  const cPing = cue('at-everyone'), cSends = cue('sends'), cOnce = cue('once', 1), cThey = cue('They all hit'), cHot = cue('runs hot');
  const cSo = cue('So Discord'), cDS = cue('data service'), cEvery = cue('Every request'), cSame = cue('same instance');
  const cFirst = cue('The first one'), cQueries = cue('queries'), cRest = cue('The rest wait'), cShare = cue('share'), cAnswer = cue('answer', 1);
  const cThous = cue('Thousands of reads'), cOneQ = cue('one query'), cInt = cue('In a system');
  const tEnd = cInt - .35;                                    // everything leaves for the tip card

  // ================================================================ 2. the ping: a chat card, readers stream to it
  const chat = S.mk(`
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:28px"><span style="font:600 48px/1 ${mono};color:var(--ink-3)">#</span><span style="font:600 48px/1 ${sans};letter-spacing:-.02em">channel 42</span></div>
    <div id="msg" style="display:flex;gap:22px;align-items:flex-start">
      <div style="width:84px;height:84px;border-radius:50%;flex:none;background:rgba(61,181,255,.18);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('user', 46)}</div>
      <div style="font:500 48px/1.25 ${sans};color:var(--ink-2)"><span style="padding:2px 12px 4px;border-radius:12px;background:rgba(255,122,198,.2);color:var(--acc-edge);font-weight:600">@everyone</span> The new season is live.</div>
    </div>`, 'left:90px;top:330px;width:900px;padding:40px 44px 46px', S.main, 'card');
  const msg = chat.querySelector('#msg');
  S.vis(chat, cAt - .25, { dy: 60, d: .45, out: cThey - .1, od: .35, oy: -40 });
  S.each(t => { const k = P(t, cPing - .15, .4, ease.o3); msg.style.opacity = k; msg.style.transform = `translateY(${(1 - k) * 26}px)`; });
  const crowd = S.mk(`<span style="font:600 64px/1 ${sans};letter-spacing:-.03em">thousands of people</span><br><span style="font:500 44px/1.6 ${mono};color:var(--ink-3)">open it at once</span>`, 'left:0;width:1080px;top:1110px;text-align:center');
  S.vis(crowd, cSends - .05, { dy: 24, out: cThey - .1, od: .3 });
  // readers fly in from the edges to the card
  const fly = Array.from({ length: 64 }, (_, i) => {
    const side = i % 4, u = rnd(), t0 = cSends - .2 + (i / 64) * (cOnce - cSends + .2) + rnd() * .2;
    const from = side % 2 ? [20, 660 + u * 340] : [1060, 660 + u * 340];   // from the sides, above the text below
    return { el: S.mk('', `left:0;top:0;width:22px;height:22px;border-radius:50%;background:${i % 6 ? '#fff' : ROSE};box-shadow:0 0 14px rgba(255,255,255,.35)`), t0, from, to: [300 + rnd() * 480, 560 + rnd() * 60] };
  });
  S.each(t => fly.forEach(d => {
    const k = P(t, d.t0, .85, ease.io2), on = k > 0 && k < 1 && t < cThey;
    d.el.style.opacity = on ? Math.min(1, k * 4, (1 - k) * 6).toFixed(3) : 0;
    if (on) d.el.style.transform = `translate(${lerp(d.from[0], d.to[0], k) - 11}px,${lerp(d.from[1], d.to[1], k) - 11}px)`;
  }));

  // ================================================================ 3. the stream, the database, the hot partition
  const SRC_Y = 400, DB_Y = 1040, DB_H = 200, INST_Y = 760, INST_H = 130;
  const pill42 = S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:12px 32px 14px;border-radius:999px;background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.18);font:600 48px/1 ${mono}"># channel 42</span>`, 'left:0;width:1080px;top:270px;text-align:center');
  S.vis(pill42, cThey - .05, { dy: 20, out: cFirst - .1, od: .3 });
  const db = S.mk(`<div style="display:flex;align-items:center;gap:26px">${K.icon('db', 84, 'currentColor', 1.6)}<div><div style="font:600 56px/1.05 ${sans};letter-spacing:-.03em;color:#fff">database</div><div style="font:500 40px/1.3 ${mono};color:var(--ink-3)">channel 42's partition</div></div></div>`,
    `left:170px;top:${DB_Y}px;width:740px;height:${DB_H}px;display:flex;align-items:center;justify-content:center;border-radius:36px;background:var(--card);border:3px solid rgba(255,255,255,.18);color:var(--ink-2)`);
  S.vis(db, cThey - .1, { dy: 50, d: .45, out: tEnd, od: .3 });
  const hot = S.mk(`<span style="display:inline-block;padding:10px 26px 12px;border-radius:999px;background:rgba(255,138,138,.16);border:2px solid ${ALERT};color:${ALERT};font:700 44px/1 ${mono};letter-spacing:.06em">HOT PARTITION</span>`, `left:0;width:1080px;top:${DB_Y - 96}px;text-align:center`);
  S.vis(hot, cHot - .1, { dy: 16, out: cSo + .2, od: .3 });
  const cool = S.mk(`<span style="display:inline-block;padding:10px 26px 12px;border-radius:999px;background:rgba(117,208,121,.14);border:2px solid ${OK};color:${OK};font:700 44px/1 ${mono};letter-spacing:.06em">calm: 1 query</span>`, `left:0;width:1080px;top:${DB_Y + DB_H + 20}px;text-align:center`);
  S.vis(cool, cOneQ - .05, { dy: 16, out: tEnd, od: .25 });
  S.each(t => {
    const heat = P(t, cHot - .2, .5) * (1 - P(t, cOneQ - .1, .6, ease.io2)), calm = P(t, cOneQ - .1, .6, ease.io2);
    const pulse = .5 + .5 * Math.sin(t * 7);
    db.style.borderColor = heat > .01 ? `rgba(255,138,138,${(.4 + .6 * heat).toFixed(3)})` : calm > .01 ? `rgba(117,208,121,${(.3 + .7 * calm).toFixed(3)})` : 'rgba(255,255,255,.18)';
    db.style.boxShadow = heat > .01 ? `0 0 ${(40 + 50 * pulse) * heat}px ${(4 * heat).toFixed(1)}px rgba(255,138,138,${(.45 * heat).toFixed(3)})` : calm > .01 ? `0 0 60px -6px rgba(117,208,121,${(.45 * calm).toFixed(3)})` : 'var(--shadow)';
    db.style.color = heat > .3 ? ALERT : calm > .3 ? OK : 'var(--ink-2)';
  });

  // ================================================================ 4. data services in front: A, B, C; then everything for channel 42 goes to B
  const IX = [90, 410, 730], IW = 260;
  const dsLab = S.mk(`DATA SERVICES`, `left:0;width:1080px;top:${INST_Y - 72}px;text-align:center;font:600 44px/1 ${mono};letter-spacing:.1em;color:var(--acc-edge)`);
  S.vis(dsLab, cDS - .1, { dy: 16, out: cRest - .3, od: .25 });
  const inst = ['A', 'B', 'C'].map((n, i) => {
    const e = S.mk(`<span style="font:600 72px/1 ${sans};letter-spacing:-.03em">${n}</span>`, `left:${IX[i]}px;top:${INST_Y}px;width:${IW}px;height:${INST_H}px;display:flex;align-items:center;justify-content:center;border-radius:30px;background:var(--card);border:3px solid rgba(255,255,255,.18)`);
    S.vis(e, cDS - .05 + i * .12, { dy: 40, d: .4, out: tEnd, od: .25 });
    return e;
  });
  S.each(t => {
    const b = P(t, cSame - .2, .4);
    inst[1].style.borderColor = `rgba(255,122,198,${lerp(.18, 1, b).toFixed(3)})`;
    inst[1].style.background = b > .01 ? `color-mix(in srgb, ${ROSE} ${Math.round(16 * b)}%, var(--card))` : 'var(--card)';
    inst[1].style.boxShadow = b > .01 ? `0 0 ${50 * b}px -6px rgba(255,122,198,${(.5 * b).toFixed(3)})` : 'var(--shadow)';
    inst[1].style.color = b > .5 ? ROSEE : '#fff';
    [0, 2].forEach(i => { inst[i].style.opacity = String(lerp(1, .45, b) * parseFloat(inst[i].style.opacity || 1)); });
  });
  const sameLab = S.mk(`<span style="font:500 44px/1 ${mono};color:var(--acc-edge)">all of channel 42 → B</span>`, `left:0;width:1080px;top:${INST_Y + INST_H + 34}px;text-align:center`);
  S.vis(sameLab, cSame - .1, { dy: 14, out: cFirst - .05, od: .25 });

  // the stream of reads: from the top, into the database (before the service), over A, B, C, then only into B
  const STREAM_T0 = cThey - .1, STREAM_T1 = cFirst - .95, N = 90, TRAVEL = .9;
  const sdots = Array.from({ length: N }, (_, i) => {
    const s = STREAM_T0 + (i / N) * (STREAM_T1 - STREAM_T0);
    const x0 = 200 + rnd() * 680;
    let to;
    if (s < cDS - .3) to = [300 + rnd() * 480, DB_Y + 10];                      // straight into the partition
    else if (s < cSame - .4) to = [IX[i % 3] + IW / 2 + (rnd() - .5) * 120, INST_Y + 20]; // spread over A, B, C
    else to = [540 + (rnd() - .5) * 140, INST_Y + 20];                           // every one to B
    return { el: S.mk('', `left:0;top:0;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 0 14px rgba(255,255,255,.35)`), s, x0, to };
  });
  S.each(t => sdots.forEach(d => {
    const k = (t - d.s) / TRAVEL, on = k > 0 && k < 1;
    d.el.style.opacity = on ? Math.min(1, k * 5, (1 - k) * 5).toFixed(3) : 0;
    if (on) { const e = ease.io2(k); d.el.style.transform = `translate(${lerp(d.x0, d.to[0], e) - 11}px,${lerp(SRC_Y, d.to[1], e) - 11}px)`; }
  }));

  // ================================================================ 5. coalescing: one query, the rest wait, one answer for all
  const BX = 540, BY = INST_Y + INST_H / 2;
  const wait = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * (1.12 + .76 * i / 9), r = 230;
    const x = BX + Math.cos(a) * r * 1.6, y = BY + Math.sin(a) * r * .95 - 90;
    const e = S.mk(`${K.icon('check', 30, '#0F1A12', 3)}`, `left:${x - 26}px;top:${y - 26}px;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#fff;box-shadow:0 0 18px rgba(255,255,255,.35)`);
    const line = S.mk('', `left:${BX}px;top:${BY - INST_H / 2}px;width:${Math.hypot(x - BX, y - (BY - INST_H / 2))}px;height:4px;border-radius:2px;background:${OK};transform-origin:0 50%;transform:rotate(${Math.atan2(y - (BY - INST_H / 2), x - BX)}rad)`);
    return { e, line, i };
  });
  S.each(t => wait.forEach(({ e, line, i }) => {
    const a = P(t, cRest - .2 + i * .05, .35), out = P(t, tEnd, .3, ease.io2), ans = P(t, cShare + .05 + i * .04, .3);
    e.style.opacity = (a * (1 - out)).toFixed(3);
    e.style.transform = `scale(${lerp(.4, 1, a)})`;
    e.style.background = ans > .5 ? OK : '#fff';
    e.firstChild.style.opacity = ans;
    const lk = P(t, cShare - .05 + i * .04, .25) * (1 - P(t, cShare + .55 + i * .04, .35));
    line.style.opacity = (lk * .85 * (1 - out)).toFixed(3);
    line.style.transform = line.style.transform.replace(/ scaleX\([^)]*\)/, '') + ` scaleX(${lk.toFixed(3)})`;
  }));
  const restLab = S.mk(`<span style="font:600 52px/1 ${sans};letter-spacing:-.02em">the rest wait</span>`, `left:0;width:1080px;top:440px;text-align:center`);
  S.vis(restLab, cRest - .05, { dy: 16, out: cThous - .2, od: .25 });
  // the one query: B down to the database and back
  const q = S.mk('', `left:0;top:0;width:40px;height:40px;border-radius:50%;background:${ROSE};box-shadow:0 0 0 8px rgba(255,122,198,.28), 0 0 36px 8px rgba(255,122,198,.5)`);
  const qLab = S.mk(`<span style="font:600 48px/1 ${mono};color:var(--acc-edge)">1 query</span>`, `left:600px;top:${INST_Y + INST_H + 40}px`);
  S.vis(qLab, cQueries - .1, { dx: -16, dy: 0, out: cThous - .2, od: .25 });
  S.each(t => {
    const down = P(t, cQueries - .1, .7, ease.io2), up = P(t, cAnswer - .45, .5, ease.io2);
    const on = t > cQueries - .1 && t < cAnswer + .1;
    q.style.opacity = on ? 1 : 0;
    const y0 = INST_Y + INST_H, y1 = DB_Y;
    const y = up > 0 ? lerp(y1, y0, up) : lerp(y0, y1, down);
    q.style.transform = `translate(${BX - 20}px,${y - 20}px)`;
    q.style.background = up > 0 ? OK : ROSE;
  });
  // the payoff: thousands of reads, one query
  const pay = S.mk(`<div id="th" style="font:500 52px/1.2 ${mono};color:var(--ink-3)">thousands of reads</div><div id="oq" style="font:600 170px/1 ${sans};letter-spacing:-.05em;color:var(--acc);margin-top:8px">1 query</div>`, 'left:0;width:1080px;top:290px;text-align:center');
  S.vis(pay, cThous - .15, { dy: 30, d: .4, out: tEnd, od: .3 });
  const oq = pay.querySelector('#oq'), th = pay.querySelector('#th');
  S.each(t => { const k = P(t, cOneQ - .1, .35, ease.o3); oq.style.opacity = k; oq.style.transform = `scale(${lerp(.9, 1, k)})`; th.style.opacity = lerp(1, .45, k); });

  // ================================================================ 6. the interview tip
  const cCoal = cue('coalesce'), cIdent = cue('identical'), cReads = cue('reads', 1), cRoute = cue('route'), cBy = cue('by key'), cKey = cue('key');
  const tipIn = tEnd + .2;
  const tip = S.mk(`
    <div style="display:flex;align-items:center;gap:18px;font:600 44px/1 ${mono};letter-spacing:.12em;color:var(--acc-edge);margin-bottom:34px"><i id="dot" style="display:inline-block;width:18px;height:18px;border-radius:50%;background:var(--acc)"></i>IN THE INTERVIEW</div>
    <div style="font:600 104px/1.08 ${sans};letter-spacing:-.045em"><span class="w">Coalesce</span><br><span class="w">identical</span> <span class="w">reads.</span><br><span class="w">Route</span> <span class="w">by</span> <span class="w">key.</span></div>`,
    'left:60px;width:960px;top:0;padding:54px 56px 62px;border-radius:40px;background:#221E2E;border:3px solid var(--acc);box-shadow:0 0 0 1px rgba(255,122,198,.15), 0 30px 70px -20px rgba(0,0,0,.85), 0 0 80px -10px rgba(255,122,198,.35)');
  { const h = tip.getBoundingClientRect().height; tip.style.top = (800 - h / 2) + 'px'; }
  const ws = [...tip.querySelectorAll('.w')], tdot = tip.querySelector('#dot'), wAt = [cCoal, cIdent, cReads, cRoute, cBy, cKey];
  S.vis(tip, tipIn, { dy: 70, s: .94, d: .45, out: cue('Learn') - .25, od: .28, oy: -30 });
  S.each(t => {
    ws.forEach((w, i) => { const k = P(t, wAt[i] - .05, .2, ease.o3); w.style.color = `rgba(255,255,255,${lerp(.26, 1, k).toFixed(3)})`; });
    tdot.style.opacity = (.6 + .4 * Math.sin(t * 5)).toFixed(2);
  });

  // ================================================================ 7. end card
  const cLearn = cue('Learn'), cTech = cue('tech'), cKatta = cue('katta'), cCC = cue('cc');
  const endIn = cLearn - .15;
  const endG = S.mk('', 'inset:0'); endG.style.willChange = 'opacity';
  const eglow = S.mk('', 'left:40px;top:440px;width:1000px;height:640px;background:radial-gradient(closest-side, rgba(255,122,198,.3), transparent 100%)', endG);
  const wm = S.mk(mark(72, 62), 'left:0;width:1080px;top:340px;display:flex;justify-content:center;align-items:center;gap:22px', endG);
  const url = S.mk(`<span class="u">tech</span><span class="u">.katta</span><span class="u">.cc</span>`, 'left:0;width:1080px;top:560px;text-align:center;white-space:nowrap;font:600 150px/1 var(--sans);letter-spacing:-.05em', endG);
  const uparts = [...url.querySelectorAll('.u')], uat = [cTech, cKatta, cCC];
  const ul = S.mk('', `left:270px;width:540px;top:752px;height:8px;border-radius:4px;background:linear-gradient(90deg,transparent,var(--acc),transparent);transform-origin:50% 50%`, endG);
  const lesson = S.mk(`<span style="display:inline-block;padding:10px 30px 12px;border-radius:999px;background:rgba(117,208,121,.14);border:2px solid rgba(117,208,121,.55);color:${OK};font:600 44px/1.1 ${mono};letter-spacing:.08em">FREE CASE STUDY</span><div style="font:600 62px/1.1 ${sans};letter-spacing:-.035em;margin-top:34px">Discord's<br>message store</div>`, 'left:0;width:1080px;top:830px;text-align:center', endG);
  const bio = S.mk(`<span style="display:inline-flex;align-items:center;gap:18px;padding:18px 46px 20px;border-radius:999px;background:var(--acc);color:#2A0F1E;font:700 58px/1 ${mono}">${K.icon('link', 58, '#2A0F1E', 2.2)}link in bio</span>`, 'left:0;width:1080px;top:1170px;text-align:center', endG);
  { const full = uparts.reduce((a, p) => a + p.getBoundingClientRect().width, 0); if (full > 940) url.style.fontSize = Math.floor(150 * 940 / full) + 'px'; }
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
