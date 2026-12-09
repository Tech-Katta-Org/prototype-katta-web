SCENES['s02-finding'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const W = 1500, H = 640;
  const arrowDefs = `<defs><marker id="m1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E8D2FF"/></marker><marker id="m2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#BDE6FF"/></marker><marker id="m3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#FF8A8A"/></marker></defs>`;
  // ================================================== A: DNS lookup + cache
  {
    const tIn = 2.3, tOut = C('There is a twist') - .3;
    const px = 230, dx = 1270, y1 = 285, y2 = 375;
    const card = S.mk(`
      <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">${arrowDefs}
        <line id="q" x1="0" y1="0" x2="0" y2="0" stroke="#E8D2FF" stroke-width="5" stroke-linecap="round" marker-end="url(#m1)"/>
        <line id="a" x1="0" y1="0" x2="0" y2="0" stroke="#BDE6FF" stroke-width="5" stroke-linecap="round" marker-end="url(#m2)"/>
        <circle id="pk" r="13" fill="#fff"/>
        <line id="nq" x1="${px + 130}" y1="${y1}" x2="${dx - 130}" y2="${y1}" stroke="rgba(255,138,138,.7)" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round"/>
      </svg>
      ${K.node(px, 330, 'phone', 'Phone', '', 'sky')}${K.node(dx, 330, 'globe', 'DNS', 'the name directory', 'lilac')}
      <div id="bq" style="position:absolute;left:${(px + dx) / 2 - 300}px;top:190px;width:600px;text-align:center">${K.pill('api.ubereats.example ?', 'var(--lilac-edge)', 'rgba(201,139,255,.14)')}</div>
      <div id="ba" style="position:absolute;left:${(px + dx) / 2 - 330}px;top:416px;width:660px;text-align:center;display:flex;justify-content:center;gap:16px">${K.pill('203.0.113.20', 'var(--mint-edge)', 'rgba(61,220,151,.14)')}${K.pill('TTL 60 s', 'var(--ink-2)', 'rgba(255,255,255,.07)')}</div>
      <div id="cache" style="position:absolute;left:${px - 150}px;top:470px;width:300px;height:130px;border-radius:26px;background:var(--sunken);border:2px solid var(--mint);display:flex;align-items:center;justify-content:center;gap:18px;box-shadow:0 0 40px -12px rgba(61,220,151,.4)">
        <div style="font:500 26px/1.2 var(--mono);color:var(--mint-edge)">cached<br><span id="cip" style="color:#fff;font-weight:600">203.0.113.20</span></div></div>
      <div id="cnt" style="position:absolute;left:${px + 190}px;top:496px;font:600 64px/1 var(--mono);letter-spacing:-.04em">60<span style="font-size:34px;color:var(--ink-3);letter-spacing:0"> s</span></div>
      <div id="nomore" style="position:absolute;left:${px + 190}px;top:578px;font:500 30px/1.2 var(--mono);color:var(--ink-3);white-space:nowrap">no new lookup while it lasts</div>`,
      `left:210px;top:200px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const q = $('q'), a = $('a'), pk = $('pk'), bq = $('bq'), ba = $('ba'), cache = $('cache'), cnt = $('cnt'), nomore = $('nomore'), nq = $('nq');
    const tq = C('api.ubereats.example'), ta = C('address'), tc = C('keeps the answer'), tn = C('so it doesnt ask every time');
    S.each(t => {
      const qk = P(t, tq + .3, .9, ease.io2), ak = P(t, ta - .5, .9, ease.io2);
      q.setAttribute('x1', px + 130); q.setAttribute('y1', y1); q.setAttribute('x2', lerp(px + 130, dx - 130, qk)); q.setAttribute('y2', y1);
      a.setAttribute('x1', dx - 130); a.setAttribute('y1', y2); a.setAttribute('x2', lerp(dx - 130, px + 130, ak)); a.setAttribute('y2', y2);
      q.style.opacity = qk > .02 ? 1 : 0; a.style.opacity = ak > .02 ? 1 : 0;
      const m1 = t >= tq + .3 && t < ta - .5, m2 = t >= ta - .5 && t < ta + .5;
      pk.style.opacity = m1 || m2 ? 1 : 0;
      if (m1) { pk.setAttribute('cx', lerp(px + 130, dx - 130, qk)); pk.setAttribute('cy', y1); } else if (m2) { pk.setAttribute('cx', lerp(dx - 130, px + 130, ak)); pk.setAttribute('cy', y2); }
      bq.style.opacity = P(t, tq, .6); bq.style.transform = `translateY(${(1 - P(t, tq, .6)) * 12}px)`;
      ba.style.opacity = P(t, ta + .3, .6); ba.style.transform = `translateY(${(1 - P(t, ta + .3, .6)) * 12}px)`;
      const cc = P(t, tc, .7); cache.style.opacity = cc; cache.style.transform = `scale(${lerp(.92, 1, cc)})`;
      cnt.style.opacity = cc; cnt.firstChild.nodeValue = String(Math.max(0, Math.round(60 - Math.max(0, t - tc - .3) * 6)));
      nomore.style.opacity = P(t, tn, .6);
      nq.style.opacity = P(t, tn + .1, .6) * (1 - P(t, tOut - .5, .4)) * 0;
    });
  }
  // ================================================== B: private -> public (figure)
  {
    const tIn = C('There is a twist') - .1, tOut = C('It means nobody') - .15;
    S.fig('nw-ip', { in: tIn, out: tOut, w: 1560, cy: 500, anchors: [[tIn + .1, 0], [C('Her router swaps') - .1, 1], [C('This is called NAT') - .1, 2]], od: .6 });
    const nat = S.mk(K.pill('NAT · network address translation', 'var(--lilac-edge)', 'rgba(201,139,255,.18)', 'border:1.5px solid rgba(201,139,255,.5)'), 'left:1000px;top:126px');
    S.rv(nat, C('This is called NAT') - .15, { out: tOut, od: .5, d: .6, dy: 14 });
  }
  // ================================================== C: nobody can start a connection
  {
    const tIn = C('It means nobody') - .1, tOut = C('So if your server') - .3;
    const y1 = 300, y2 = 370, X = [230, 700, 1270];
    const card = S.mk(`
      <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">${arrowDefs}
        <line id="ok1" x1="${X[0] + 130}" y1="${y1}" x2="${X[0] + 130}" y2="${y1}" stroke="#E8D2FF" stroke-width="5" stroke-linecap="round" marker-end="url(#m1)"/>
        <line id="ok2" x1="${X[1] + 130}" y1="${y1}" x2="${X[1] + 130}" y2="${y1}" stroke="#E8D2FF" stroke-width="5" stroke-linecap="round" marker-end="url(#m1)"/>
        <line id="bad" x1="${X[2] - 130}" y1="${y2}" x2="${X[2] - 130}" y2="${y2}" stroke="#FF8A8A" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"/>
        <g id="x" stroke="#FF8A8A" stroke-width="7" stroke-linecap="round"><line x1="${X[1] + 160}" y1="${y2 - 26}" x2="${X[1] + 212}" y2="${y2 + 26}"/><line x1="${X[1] + 212}" y1="${y2 - 26}" x2="${X[1] + 160}" y2="${y2 + 26}"/></g>
      </svg>
      ${K.node(X[0], 330, 'phone', 'Phone', '192.168.1.23', 'sky')}${K.node(X[1], 330, 'shield', 'Home router', 'public 198.51.100.14', 'mist')}${K.node(X[2], 330, 'server', 'Uber Eats LB', '203.0.113.20', 'lilac')}
      <div id="lok" style="position:absolute;left:${(X[0] + X[1]) / 2 - 300}px;top:190px;width:600px;text-align:center;font:500 30px/1 var(--mono);color:var(--lilac-edge)">phone opens the connection</div>
      <div id="lbad" style="position:absolute;left:${(X[1] + X[2]) / 2 - 300}px;top:190px;width:600px;text-align:center;font:500 30px/1 var(--mono);color:var(--alert)">server tries first: dropped</div>
      <div id="rule" style="position:absolute;left:0;top:545px;width:${W}px;text-align:center">${K.pill('Only the phone can start a connection', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px;padding:12px 30px;border:1.5px solid rgba(201,139,255,.5)')}</div>`,
      `left:210px;top:200px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const ok1 = $('ok1'), ok2 = $('ok2'), bad = $('bad'), x = $('x'), lok = $('lok'), lbad = $('lbad'), rule = $('rule');
    const tNo = C('nobody can start'), tMust = C('The phone must start it');
    S.each(t => {
      const a = P(t, tIn + .6, 1.0, ease.io2), b = P(t, tIn + 1.4, 1.0, ease.io2);
      const a2 = P(t, tMust - .2, 1.0, ease.io2), a3 = P(t, tMust + .8, 1.0, ease.io2);
      const bk = P(t, tNo, 1.0, ease.io2);
      bad.setAttribute('x2', lerp(X[2] - 130, X[1] + 215, bk)); bad.style.opacity = bk > .02 ? 1 : 0;
      x.style.opacity = P(t, tNo + .9, .35); x.style.transform = `scale(${lerp(.6, 1, P(t, tNo + .9, .35))})`; x.style.transformOrigin = `${X[1] + 186}px ${y2}px`;
      ok1.setAttribute('x2', lerp(X[0] + 130, X[1] - 130, a2)); ok1.style.opacity = a2 > .02 ? 1 : 0;
      ok2.setAttribute('x2', lerp(X[1] + 130, X[2] - 130, a3)); ok2.style.opacity = a3 > .02 ? 1 : 0;
      lok.style.opacity = P(t, tMust, .6); lbad.style.opacity = P(t, tNo + .6, .6); rule.style.opacity = P(t, tMust + .4, .6);
    });
  }
  // ================================================== D: how a server reaches a phone
  {
    const tIn = C('So if your server') - .1, tOut = tipAt - .2;
    const title = S.mk('The server needs to reach a phone', 'left:0;width:1920px;top:196px;text-align:center;font:600 58px/1.1 var(--sans);letter-spacing:-.03em');
    S.rv(title, tIn, { out: tOut, od: .5 });
    const opts = [
      { x: 250, ic: 'wifi', h: 'Keep a connection open', s: 'the phone started it, so replies can flow', at: C('keep a connection open'), col: 'sky' },
      { x: 990, ic: 'bell', h: 'Send a push notification', s: 'the phone maker\'s service delivers it', at: C('send a push'), col: 'lilac' },
    ];
    opts.forEach((o, i) => {
      const col = o.col === 'sky' ? ['rgba(61,181,255,.14)', 'var(--sky)', 'var(--sky-edge)'] : ['rgba(201,139,255,.16)', 'var(--lilac)', 'var(--lilac-edge)'];
      const el = S.mk(`<div style="width:110px;height:110px;border-radius:32px;background:${col[0]};border:2px solid ${col[1]};color:${col[2]};display:flex;align-items:center;justify-content:center;margin-bottom:30px;position:relative"><div class="rg" style="position:absolute;inset:-2px;border-radius:32px;border:3px solid ${col[1]};opacity:0"></div>${K.icon(o.ic, 60)}</div><div style="font:600 52px/1.1 var(--sans);letter-spacing:-.03em;margin-bottom:16px">${o.h}</div><div style="font:500 34px/1.3 var(--sans);color:var(--ink-2)">${o.s}</div>`, `left:${o.x}px;top:330px;width:680px;height:420px;padding:48px 52px`, S.main, 'card');
      S.rv(el, o.at - .25, { tilt: true, out: tOut, od: .5, d: .8 });
      const rg = el.querySelector('.rg');
      S.each(t => { const k = ((t - o.at) % 1.6) / 1.6; const on = t > o.at && t < tOut; rg.style.opacity = on ? (1 - k) * .8 : 0; rg.style.transform = `scale(${1 + k * .6})`; });
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say what is public and what stays private.');
};
