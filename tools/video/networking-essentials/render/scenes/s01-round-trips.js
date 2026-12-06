SCENES['s01-round-trips'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  // ============================================================ A: one round trip
  {
    const tIn = 2.3, tOut = C('Inside one data center') - .15;
    const W = 1520, H = 640;
    const card = S.mk(`
      <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">
        <defs><marker id="ah1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="12" markerHeight="12" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E8D2FF"/></marker><marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="12" markerHeight="12" orient="auto"><path d="M0 0L10 5L0 10z" fill="#BDE6FF"/></marker></defs>
        <line id="lo" x1="0" y1="0" x2="0" y2="0" stroke="#E8D2FF" stroke-width="5" stroke-linecap="round" marker-end="url(#ah1)"/>
        <line id="lb" x1="0" y1="0" x2="0" y2="0" stroke="#BDE6FF" stroke-width="5" stroke-linecap="round" marker-end="url(#ah2)"/>
        <circle id="pk" r="13" fill="#fff"/>
        <line id="dist" x1="0" y1="0" x2="0" y2="0" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round"/>
      </svg>
      <div id="nph" style="position:absolute;left:0;top:0;width:170px;text-align:center"><div style="width:150px;height:150px;margin:0 auto 16px;border-radius:40px;background:rgba(61,181,255,.14);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('phone', 78)}</div><div style="font:600 36px/1 var(--sans)">Phone</div></div>
      <div id="nsv" style="position:absolute;left:0;top:0;width:170px;text-align:center"><div style="width:150px;height:150px;margin:0 auto 16px;border-radius:40px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;color:var(--lilac-edge)">${K.icon('server', 78)}</div><div style="font:600 36px/1 var(--sans)">Server</div></div>
      <div id="rtl" style="position:absolute;left:0;top:34px;width:${W}px;text-align:center">${K.pill('ONE ROUND TRIP', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'letter-spacing:.14em')}</div>
      <div id="ms" style="position:absolute;left:0;top:468px;width:${W}px;text-align:center;font:600 112px/1 var(--mono);letter-spacing:-.04em">0<span style="font-size:52px;color:var(--ink-3);letter-spacing:0"> ms</span></div>
      <div id="msl" style="position:absolute;left:0;top:590px;width:${W}px;text-align:center;font:500 30px/1 var(--mono);color:var(--ink-3)">out and back</div>`,
      `left:200px;top:190px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const lo = $('lo'), lb = $('lb'), pk = $('pk'), nph = $('nph'), nsv = $('nsv'), dist = $('dist'), ms = $('ms'), rtl = $('rtl'), msl = $('msl');
    const tOutgo = C('A message goes out'), tBack = C('the reply comes back'), tDist = C('distance costs time'), tCost = C('Round trips cost');
    const y1 = 300, y2 = 370, ny = 330;
    S.each(t => {
      const gap = lerp(560, 1100, P(t, tDist - .2, 1.6, ease.io3));
      const phX = W / 2 - gap / 2, svX = W / 2 + gap / 2;
      nph.style.left = (phX - 85) + 'px'; nph.style.top = (ny - 75) + 'px';
      nsv.style.left = (svX - 85) + 'px'; nsv.style.top = (ny - 75) + 'px';
      const x0 = phX + 100, x1 = svX - 100;
      const a = P(t, tOutgo - .1, 1.0, ease.io2), b = P(t, tBack - .1, 1.0, ease.io2);
      lo.setAttribute('x1', x0); lo.setAttribute('y1', y1); lo.setAttribute('x2', lerp(x0, x1, a)); lo.setAttribute('y2', y1);
      lb.setAttribute('x1', x1); lb.setAttribute('y1', y2); lb.setAttribute('x2', lerp(x1, x0, b)); lb.setAttribute('y2', y2);
      lo.style.opacity = a > .02 ? 1 : 0; lb.style.opacity = b > .02 ? 1 : 0;
      // packet
      const inOut = t >= tOutgo && t < tBack, inBack = t >= tBack && t < tBack + 1.3;
      pk.style.opacity = (inOut || inBack) ? 1 : 0;
      if (inOut) { pk.setAttribute('cx', lerp(x0, x1, a)); pk.setAttribute('cy', y1); } else if (inBack) { pk.setAttribute('cx', lerp(x1, x0, b)); pk.setAttribute('cy', y2); }
      dist.setAttribute('x1', phX); dist.setAttribute('x2', svX); dist.setAttribute('y1', 450); dist.setAttribute('y2', 450);
      dist.style.opacity = P(t, tDist - .2, .6) * .9;
      const k = P(t, tCost, .8) ; const dk = P(t, tDist - .2, 1.6, ease.io3);
      const val = t < tBack ? (a * 4) : lerp(8, 80, dk) * (t < tCost ? clamp((t - tBack) / 1.0) : 1);
      ms.firstChild.nodeValue = String(Math.round(t < tOutgo ? 0 : t < tBack ? a * 4 : val));
      ms.style.opacity = P(t, tOutgo - .2, .6);
      msl.style.opacity = P(t, tBack + .6, .6);
      msl.textContent = dk > .02 ? 'farther away, longer round trip' : 'one round trip, out and back';
      rtl.style.opacity = P(t, C('the round trip') - .2, .6);
    });
  }
  // ============================================================ B: bars
  {
    const tIn = C('Inside one data center') - .1, tOut = C('four') - .8;
    const W = 1520, H = 700, rows = [
      ['Same data centre', 0, .9, '< 1 ms', C('Inside one data center') + .2, 'var(--mint)'],
      ['Phone on 4G', 40, 80, '40 to 80 ms', C('From a phone on 4G') + .1, 'var(--sky)'],
      ['New York to London', 0, 80, 'about 80 ms', C('From New York to London') + .1, 'var(--lilac)'],
      ['US east coast to India', 0, 200, 'about 200 ms', C('From the US east coast') + .1, 'var(--rose)'],
    ];
    const X0 = 600, SC = 3.1; // px per ms
    let html = `<div style="position:absolute;left:44px;top:34px">${K.pill('ROUND TRIP TIME', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'letter-spacing:.14em')}</div>`;
    for (let g = 0; g <= 200; g += 50) html += `<div style="position:absolute;left:${X0 + g * SC}px;top:130px;height:480px;width:2px;background:rgba(255,255,255,.07)"></div><div class="mono" style="position:absolute;left:${X0 + g * SC - 40}px;top:626px;width:80px;text-align:center;font-size:26px;color:var(--ink-3)">${g}</div>`;
    html += `<div class="mono" style="position:absolute;left:${X0 + 200 * SC + 50}px;top:626px;font-size:26px;color:var(--ink-3)">ms</div>`;
    rows.forEach((r, i) => { const y = 160 + i * 112; html += `<div id="r${i}l" style="position:absolute;left:44px;top:${y}px;height:64px;display:flex;align-items:center;font:600 38px/1 var(--sans);letter-spacing:-.02em">${r[0]}</div><div id="r${i}b" style="position:absolute;left:${X0 + r[1] * SC}px;top:${y + 8}px;height:48px;width:${Math.max(8, (r[2] - r[1]) * SC)}px;border-radius:14px;background:${r[5]};transform-origin:0 50%"></div><div id="r${i}v" style="position:absolute;top:${y}px;height:64px;display:flex;align-items:center;font:600 36px/1 var(--mono);color:#fff;left:${X0 + r[2] * SC + 24}px;white-space:nowrap">${r[3]}</div>`; });
    const card = S.mk(html, `left:200px;top:170px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    rows.forEach((r, i) => {
      const l = card.querySelector(`#r${i}l`), b = card.querySelector(`#r${i}b`), v = card.querySelector(`#r${i}v`);
      S.each(t => {
        const k = P(t, r[4], .9, ease.io3), kv = P(t, r[4] + .5, .5);
        l.style.opacity = P(t, r[4] - .1, .5); l.style.transform = `translateX(${(1 - P(t, r[4] - .1, .5)) * -24}px)`;
        b.style.transform = `scaleX(${k})`; b.style.opacity = k > .01 ? 1 : 0;
        v.style.opacity = kv; v.style.transform = `translateX(${(1 - kv) * -14}px)`;
      });
    });
  }
  // ============================================================ C + D: the four trips on a cold connection, then a warm one
  {
    const tIn = C('four') - .7, tOut = C('So keep connections') - .3;
    const W = 1600, H = 760, LX = 330, SX = 930, Y0 = 168, DY = 108;
    const trips = [['DNS', 'find the address', C('DNS')], ['TCP', 'open a connection', C('TCP')], ['TLS', 'agree on encryption keys', C('TLS')], ['Request', 'the request itself', C('And then the request')]];
    let html = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs><marker id="ah5" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E8D2FF"/></marker><marker id="ah6" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#BDE6FF"/></marker></defs>
      <line x1="${LX}" y1="120" x2="${LX}" y2="${H - 100}" stroke="var(--fig-line)" stroke-dasharray="4 8" stroke-width="2"/><line x1="${SX}" y1="120" x2="${SX}" y2="${H - 100}" stroke="var(--fig-line)" stroke-dasharray="4 8" stroke-width="2"/>`;
    trips.forEach((_, i) => { const y = Y0 + i * DY; html += `<g id="tr${i}"><line id="to${i}" x1="${LX}" y1="${y}" x2="${LX}" y2="${y}" stroke="#E8D2FF" stroke-width="4" stroke-linecap="round" marker-end="url(#ah5)"/><line id="tb${i}" x1="${SX}" y1="${y + 44}" x2="${SX}" y2="${y + 44}" stroke="#BDE6FF" stroke-width="4" stroke-linecap="round" marker-end="url(#ah6)"/><circle id="tp${i}" r="11" fill="#fff"/></g>`; });
    html += '</svg>';
    html += `<div style="position:absolute;left:${LX - 150}px;top:34px;width:300px;display:flex;align-items:center;justify-content:center;gap:14px;font:600 36px/1 var(--sans);color:var(--sky-edge)">${K.icon('phone', 44)}Phone</div><div style="position:absolute;left:${SX - 150}px;top:34px;width:300px;display:flex;align-items:center;justify-content:center;gap:14px;font:600 36px/1 var(--sans);color:var(--lilac-edge)">${K.icon('server', 44)}Server</div>`;
    trips.forEach((r, i) => { const y = Y0 + i * DY; html += `<div id="tl${i}" style="position:absolute;left:${LX + 60}px;top:${y - 48}px;width:${SX - LX - 120}px;text-align:center;font:600 34px/1 var(--mono);color:#fff">${i + 1} · ${r[0]}</div><div id="td${i}" style="position:absolute;left:${SX + 70}px;top:${y + 2}px;font:500 32px/1.2 var(--sans);color:var(--ink-2);white-space:nowrap">${r[1]}</div><div id="tm${i}" style="position:absolute;left:44px;top:${y + 2}px;width:170px;font:500 30px/1.2 var(--mono);color:var(--ink-3)">~60 ms</div>`; });
    html += `<div id="tot" style="position:absolute;left:44px;top:${H - 190}px;width:${W - 88}px;height:130px;border-radius:24px;background:var(--sunken);display:flex;align-items:center;padding:0 40px;gap:30px"><div style="font:500 32px/1.1 var(--mono);color:var(--ink-3)" id="totl">running total</div><div id="totv" style="font:600 78px/1 var(--mono);letter-spacing:-.04em">0<span style="font-size:40px;color:var(--ink-3);letter-spacing:0"> ms</span></div><div id="totn" style="margin-left:auto;font:600 36px/1.15 var(--sans);color:var(--acc-edge);text-align:right">about a quarter of a second<br><span style="font:500 30px var(--sans);color:var(--ink-3)">before the server does any work</span></div></div>`;
    const card = S.mk(html, `left:160px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    card.insertAdjacentHTML('beforeend', `<div id="four" style="position:absolute;left:0;top:250px;width:${W}px;text-align:center;font:600 150px/1 var(--sans);letter-spacing:-.05em"><span id="fn" style="color:var(--lilac-edge)">1</span> round trips<div style="font:500 36px/1 var(--mono);color:var(--ink-3);margin-top:26px;letter-spacing:0">the first time, on a cold connection</div></div>`);
    { const tFour = C('four'), fo = $('four'), fn = $('fn'), tD = C('DNS');
      S.each(t => { const a = P(t, tFour - .2, .5) * (1 - P(t, tD - .45, .4)); fo.style.opacity = a; fo.style.transform = `scale(${lerp(.94, 1, a)})`; fn.textContent = '4'; fn.style.display = 'inline-block'; fn.style.transform = `scale(${1 + .28 * Math.sin(Math.PI * P(t, tFour - .05, .5, ease.lin))})`; }); }
    const tAfter = C('After that'), tEach = C('each new request'), tQ = C('a quarter');
    const totv = $('totv'), totn = $('totn'), totl = $('totl');
    trips.forEach((r, i) => {
      const y = Y0 + i * DY, to = $('to' + i), tb = $('tb' + i), tp = $('tp' + i), tl = $('tl' + i), td = $('td' + i), tm = $('tm' + i), g = $('tr' + i);
      const t0 = r[2] - .15;
      S.each(t => {
        const a = P(t, t0, .55, ease.io2), b = P(t, t0 + .55, .55, ease.io2);
        to.setAttribute('x2', lerp(LX, SX - 8, a)); tb.setAttribute('x2', lerp(SX, LX + 8, b)); to.style.opacity = a > .02 ? 1 : 0; tb.style.opacity = b > .02 ? 1 : 0;
        const mv = t >= t0 && t < t0 + 1.2;
        tp.style.opacity = mv ? 1 : 0;
        if (mv) { if (t < t0 + .55) { tp.setAttribute('cx', lerp(LX, SX, a)); tp.setAttribute('cy', y); } else { tp.setAttribute('cx', lerp(SX, LX, b)); tp.setAttribute('cy', y + 44); } }
        const ka = P(t, t0, .5);
        tl.style.opacity = ka; td.style.opacity = P(t, t0 + .2, .5); tm.style.opacity = P(t, t0 + 1.0, .5);
        // warm connection: the first three are paid once
        const dim = i < 3 ? 1 - .78 * P(t, tAfter, .8) : 1;
        g.style.opacity = dim; tl.style.opacity = ka * dim; td.style.opacity = P(t, t0 + .2, .5) * dim; tm.style.opacity = P(t, t0 + 1.0, .5) * dim;
        if (i === 3) { const hi = P(t, tEach - .2, .6); tl.style.color = hi > .5 ? 'var(--mint-edge)' : '#fff'; tl.style.transform = `scale(${1 + .12 * hi})`; }
      });
    });
    S.each(t => {
      let v = 0;
      trips.forEach((r, i) => { v = Math.max(v, 0); });
      const counts = trips.map(r => P(t, r[2] + .9, .6, ease.o3));
      v = counts.reduce((a, c) => a + 60 * c, 0);
      v = lerp(v, 60, P(t, tAfter + .2, 1.0, ease.io3));
      totv.firstChild.nodeValue = String(Math.round(v));
      const first = P(t, trips[0][2] - .1, .5);
      $('tot').style.opacity = first; $('tot').style.transform = `translateY(${(1 - first) * 20}px)`;
      const q1 = P(t, tQ, .6) * (1 - P(t, tAfter - .1, .5)), q2 = P(t, C('the connection stays open') + .2, .6);
      totn.style.opacity = Math.max(q1, q2);
      totn.innerHTML = t < tAfter - .1 ? 'about a quarter of a second<br><span style="font:500 30px var(--sans);color:var(--ink-3)">before the server does any work</span>' : '<span style="color:var(--mint-edge)">Open once, reuse</span><br><span style="font:500 30px var(--sans);color:var(--ink-3)">one round trip per new request</span>';
      totl.textContent = t < tAfter + .1 ? 'running total' : 'every new request';
    });
  }
  // ============================================================ E: checklist
  {
    const tIn = C('So keep connections') - .15;
    const items = [['Keep connections open', 'lock', C('keep connections open')], ['Use HTTP/2: many requests, one connection', 'layers', C('use HTTP/2')], ['Make fewer calls', 'route', C('make fewer calls')]];
    let html = `<div style="position:absolute;left:56px;top:40px;font:600 56px/1 var(--sans);letter-spacing:-.03em">Make fewer round trips</div>`;
    items.forEach((it, i) => { html += `<div id="ck${i}" style="position:absolute;left:56px;top:${170 + i * 130}px;width:1328px;height:104px;border-radius:26px;background:var(--sunken);display:flex;align-items:center;gap:26px;padding:0 34px"><div style="width:58px;height:58px;border-radius:50%;background:rgba(61,220,151,.16);display:flex;align-items:center;justify-content:center;color:var(--mint)">${K.icon('check', 36, 'currentColor', 2.6)}</div><div style="font:600 44px/1.1 var(--sans);letter-spacing:-.02em">${it[0]}</div></div>`; });
    const card = S.mk(html, 'left:260px;top:200px;width:1440px;height:590px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    items.forEach((it, i) => { const e = card.querySelector('#ck' + i); S.each(t => { const a = P(t, it[2] - .1, .6, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`; }); });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Count round trips before bytes.');
};
