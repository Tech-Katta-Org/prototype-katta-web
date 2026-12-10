SCENES['s00-open'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  S.hideChapter = C('Priya opens', 0, .2);
  const tOpen = C('Priya opens'), tSess = C('Her session'), tCart = C('her cart'), tTop = C("tonight's top"), tNone = C('None of them');
  const tRedis = C('They came from Redis'), tMs = C('under a millisecond each'), tOut = C('This video shows');

  // ---------------------------------------------------------------- phone: the Uber Eats app filling in
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div style="position:absolute;inset:16px;border-radius:50px;background:#17161F;overflow:hidden;padding:34px 26px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:30px"><div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--peach),var(--rose))"></div><div style="font:600 40px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div></div>
      <div id="r0" style="font:600 34px/1.1 var(--sans);margin-bottom:22px">Hi, Priya</div>
      <div id="r1" style="background:#221F2C;border-radius:22px;padding:18px 22px;margin-bottom:22px;display:flex;justify-content:space-between;align-items:center"><span style="font:600 30px/1 var(--sans)">Cart</span><span style="font:500 28px/1 var(--mono);color:var(--ink-2)">2 dishes</span></div>
      <div id="r2" style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:16px">TOP TONIGHT</div>
      ${['Restaurant 42', 'Restaurant 7', 'Restaurant 19'].map((n, i) => `<div class="rr" style="display:flex;align-items:center;gap:16px;background:#221F2C;border-radius:20px;padding:16px 18px;margin-bottom:14px"><span style="width:44px;height:44px;border-radius:12px;background:rgba(255,162,77,.16);color:var(--peach-edge);display:flex;align-items:center;justify-content:center;font:600 26px/1 var(--mono)">${i + 1}</span><span style="font:600 30px/1 var(--sans)">${n}</span></div>`).join('')}
    </div>`, 'left:180px;top:170px;width:400px;height:740px');
  S.rv(phone, tOpen - .3, { tilt: true, dy: 60, d: .9, out: tOut - .3, od: .6 });
  const rows = [['#r0', tSess], ['#r1', tCart], ['#r2', tTop]].map(([q, t]) => [phone.querySelector(q), t]);
  const rr = [...phone.querySelectorAll('.rr')];
  S.each(t => {
    for (const [e, t0] of rows) { const a = P(t, t0 + .55, .4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 14}px)`; }
    rr.forEach((e, i) => { const a = P(t, tTop + .6 + i * .15, .4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 14}px)`; });
  });

  // ---------------------------------------------------------------- the trip: app -> Redis, three keys, the database untouched
  const W = 1100, H = 660, APP = [130, 330], RD = [590, 200], DB = [590, 520];
  const card = S.mk(`
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">
      <path d="M${APP[0] + 70} ${APP[1]} Q 380 190 ${RD[0] - 90} ${RD[1]}" fill="none" stroke="rgba(255,215,176,.45)" stroke-width="3" stroke-dasharray="3 13" stroke-linecap="round"/>
      <path id="dbline" d="M${APP[0] + 70} ${APP[1] + 20} Q 380 520 ${DB[0] - 90} ${DB[1]}" fill="none" stroke="rgba(237,234,245,.18)" stroke-width="3" stroke-dasharray="3 13" stroke-linecap="round"/>
      <circle id="pk" r="13" fill="#fff"/><circle id="ph" r="28" fill="rgba(255,162,77,.35)"/>
    </svg>
    <div style="position:absolute;left:${APP[0] - 70}px;top:${APP[1] - 70}px;width:140px;height:140px;border-radius:40px;background:rgba(61,181,255,.14);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('server', 70)}</div>
    <div style="position:absolute;left:${APP[0] - 130}px;top:${APP[1] + 86}px;width:260px;text-align:center;font:600 34px/1.1 var(--sans)">Uber Eats API<div style="font:500 28px/1.3 var(--mono);color:var(--ink-3)">Virginia</div></div>
    <div id="rd" style="position:absolute;left:${RD[0] - 90}px;top:${RD[1] - 90}px;width:340px;height:180px;border-radius:30px;background:rgba(255,162,77,.14);border:2px solid var(--peach);display:flex;align-items:center;gap:22px;padding:0 30px;color:var(--peach-edge)">${K.icon('chip', 84, 'currentColor', 1.5)}<div><div style="font:600 46px/1 var(--sans);color:#fff;letter-spacing:-.02em">Redis</div><div style="font:500 28px/1.3 var(--mono);color:var(--ink-2);margin-top:6px">in memory</div></div></div>
    <div id="db" style="position:absolute;left:${DB[0] - 90}px;top:${DB[1] - 80}px;width:340px;height:160px;border-radius:30px;background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.25);display:flex;align-items:center;gap:22px;padding:0 30px;color:var(--ink-3)">${K.icon('db', 70, 'currentColor', 1.5)}<div style="font:600 40px/1 var(--sans);color:var(--ink-2)">Database</div></div>
    <div id="dbx" style="position:absolute;left:${DB[0] + 280}px;top:${DB[1] - 20}px;font:500 30px/1.2 var(--mono);color:var(--ink-3);white-space:nowrap">not touched</div>
    <div id="keys" style="position:absolute;left:${RD[0] + 280}px;top:${RD[1] - 100}px;display:flex;flex-direction:column;gap:14px">
      ${['sess:77', 'cart:77', 'top:nyc'].map(k => `<div class="k">${K.pill(k)}</div>`).join('')}</div>
    <div id="ms" style="position:absolute;left:${RD[0] - 90}px;top:${RD[1] + 112}px;width:340px;text-align:center;font:600 44px/1 var(--mono);color:var(--peach-edge)">&lt; 1 ms each</div>`,
    `left:660px;top:200px;width:${W}px;height:${H}px`, S.main, 'card');
  S.rv(card, tOpen + .2, { tilt: true, dy: 50, d: .9, out: tOut - .3, od: .6 });
  const pk = card.querySelector('#pk'), ph = card.querySelector('#ph'), rd = card.querySelector('#rd'), db = card.querySelector('#db'), dbx = card.querySelector('#dbx'), ms = card.querySelector('#ms');
  const ks = [...card.querySelectorAll('.k')];
  const A0 = [APP[0] + 70, APP[1]], CQ = [380, 190], R0 = [RD[0] - 90, RD[1]];
  const trips = [tSess, tCart, tTop].map(t => t + .15);
  S.each(t => {
    let on = false;
    for (const t0 of trips) {
      const u = (t - t0) / 1.1; if (u < 0 || u > 1) continue; on = true;
      const k = u < .5 ? ease.io2(u * 2) : ease.io2(2 - u * 2), p = K.bez(A0, CQ, R0, k);
      pk.setAttribute('cx', p[0]); pk.setAttribute('cy', p[1]); ph.setAttribute('cx', p[0]); ph.setAttribute('cy', p[1]);
    }
    pk.style.opacity = on ? 1 : 0; ph.style.opacity = on ? 1 : 0;
    const hit = trips.reduce((m, t0) => Math.max(m, P(t, t0 + .5, .2) * (1 - P(t, t0 + .7, .5))), 0);
    rd.style.boxShadow = `0 0 0 ${(hit * 14).toFixed(1)}px rgba(255,162,77,${(hit * .25).toFixed(3)})`;
    ks.forEach((e, i) => { const a = P(t, trips[i] + .5, .4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * -20}px)`; });
    const n = P(t, tNone - .1, .5); db.style.opacity = lerp(1, .45, n); dbx.style.opacity = n;
    card.querySelector('#dbline').style.opacity = lerp(1, .3, n);
    const r = P(t, tRedis, .5); rd.style.transform = `scale(${1 + .05 * Math.sin(r * Math.PI)})`;
    ms.style.opacity = P(t, tMs, .5);
  });

  // ---------------------------------------------------------------- title
  const ttl = S.mk('Redis', 'left:0;width:1920px;top:250px;text-align:center;font:600 168px/1 var(--sans);letter-spacing:-.05em');
  S.rv(ttl, C('Redis is') - .2, { d: .9, dy: 44, s: .98 });
  const items = [["what it is", C('Redis is')], ['what to use it for', C('what to use it for')], ['what to say in the interview', C('what to say about it')]];
  const row = S.mk('', 'left:0;width:1920px;top:500px;display:flex;justify-content:center;gap:28px');
  items.forEach(([txt, t]) => { const e = document.createElement('div'); e.innerHTML = K.pill(txt, 'var(--peach-edge)', 'rgba(255,162,77,.14)', 'font-size:36px;padding:12px 30px'); row.appendChild(e); S.rv(e, t - .05, { d: .7, dy: 24 }); });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:700px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, C('design interview') - .2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:450px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--peach),transparent)');
  S.each(t => { const a = P(t, C('Redis is') + .4, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
};
