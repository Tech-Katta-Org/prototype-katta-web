SCENES['s03-api'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tGet = C('The second call'), tTable = C('The data is one'), tSafe = C('Accept only');
  const mono = (sz, col = 'var(--ink-2)') => `font:500 ${sz}px/1.25 var(--mono);color:${col};white-space:pre`;
  // lights each line in turn: the line being spoken carries the accent, earlier ones rest
  const lineLights = (els, times) => S.each(t => els.forEach((e, i) => {
    const a = P(t, times[i] - .25, .45, ease.o4), nx = i + 1 < times.length ? times[i + 1] - .25 : 1e9;
    const lit = P(t, times[i] - .25, .3) * (1 - P(t, nx, .4));
    e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 30}px)`;
    e.style.background = `rgba(61,220,151,${(.12 * lit).toFixed(3)})`;
    e.style.boxShadow = `inset 5px 0 0 rgba(61,220,151,${lit.toFixed(3)})`;
  }));
  // ============================================================ A: POST /links
  {
    const tIn = 2.1, tOut = tGet - .3;
    const L = [
      ['<span style="color:var(--acc-edge)">POST</span>&nbsp;/links', '', C('A POST')],
      ['{ "url":     "https://www.ubereats.example/offers/pizza-friday",', '', C('the long URL')],
      ['  "alias":   "pizza-friday",', 'optional', C('custom name')],
      ['  "expires": "2026-12-31",', 'optional', C('an expiry date')],
      ['  "private": false }', 'optional', C('whether the link')],
      ['→ <span style="color:#fff">201</span>  { "short": "zot.to/pizza-friday" }', '', C('It returns')],
    ];
    let html = '';
    L.forEach((l, i) => {
      const y = i === 0 ? 50 : i === 5 ? 540 : 150 + (i - 1) * 84;
      html += `<div class="ln" style="position:absolute;left:44px;right:44px;top:${y}px;height:${i === 0 ? 76 : 70}px;border-radius:14px;display:flex;align-items:center;padding:0 32px;${i === 0 ? 'font:600 52px/1 var(--mono);color:#fff;letter-spacing:-.02em' : mono(34, i === 5 ? 'var(--ink)' : 'var(--ink-2)')}">${l[0]}${l[1] ? `<span class="opt" style="margin-left:auto;font:500 28px/1 var(--mono);color:var(--ink-3);padding:6px 16px;border-radius:999px;background:rgba(255,255,255,.06)">${l[1]}</span>` : ''}</div>`;
    });
    const card = S.mk(html, 'left:200px;top:190px;width:1520px;height:660px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    lineLights([...card.querySelectorAll('.ln')], L.map(l => l[2]));
    const opts = [...card.querySelectorAll('.opt')]; S.each(t => opts.forEach(o => { o.style.opacity = P(t, C('optionally') - .1, .5); }));
  }
  // ============================================================ B: GET /code
  {
    const tIn = tGet - .1, tOut = tTable - .3;
    const R = [
      ['302', 'Location: https://www.ubereats.example/offers/pizza-friday', C('a redirect')],
      ['404', 'the code never existed', C('a four oh four')],
      ['410', 'the link has expired', C('a four ten')],
    ];
    let html = `<div id="sl" style="position:absolute;left:76px;top:54px;display:flex;align-items:baseline;gap:26px"><span style="font:600 56px/1 var(--mono);letter-spacing:-.03em">zot.to/pizza-friday</span><span style="font:500 34px/1 var(--sans);color:var(--ink-3)">the short link itself</span></div>
      <div id="gt" style="position:absolute;left:44px;right:44px;top:150px;height:76px;border-radius:14px;display:flex;align-items:center;padding:0 32px;font:600 52px/1 var(--mono);letter-spacing:-.02em"><span style="color:var(--acc-edge)">GET</span>&nbsp;/pizza-friday<span style="margin-left:auto;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:0">one call per tap</span></div>`;
    R.forEach((r, i) => {
      html += `<div class="rr" style="position:absolute;left:44px;right:44px;top:${276 + i * 118}px;height:100px;border-radius:20px;background:var(--sunken);display:flex;align-items:center;gap:40px;padding:0 32px"><span class="code" style="font:600 60px/1 var(--mono);letter-spacing:-.03em;width:150px">${r[0]}</span><span style="${mono(i ? 36 : 32, 'var(--ink-2)')}">${r[1]}</span></div>`;
    });
    const card = S.mk(html, 'left:200px;top:190px;width:1520px;height:660px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const sl = card.querySelector('#sl'), gt = card.querySelector('#gt'), rows = [...card.querySelectorAll('.rr')], tg = C('a GET');
    S.each(t => {
      sl.style.opacity = P(t, tIn + .2, .5);
      const g = P(t, tg - .25, .45, ease.o4); gt.style.opacity = g; gt.style.transform = `translateX(${(1 - g) * 30}px)`;
      rows.forEach((e, i) => {
        const t0 = R[i][2] - .25, nx = i + 1 < R.length ? R[i + 1][2] - .25 : tOut;
        const a = P(t, t0, .45, ease.o4), lit = P(t, t0, .3) * (1 - P(t, nx, .4));
        e.style.opacity = a * lerp(.55, 1, lit); e.style.transform = `translateX(${(1 - a) * 30}px)`;
        e.style.boxShadow = `inset 0 0 0 2px rgba(61,220,151,${(.7 * lit).toFixed(3)})`;
        e.querySelector('.code').style.color = lit > .5 ? 'var(--acc-edge)' : '#fff';
      });
    });
  }
  // ============================================================ C: one table, one lookup by key
  {
    const tIn = tTable - .1, tOut = tSafe - .3;
    const tKey = C('keyed by the code'), tLook = C('Every open is one'), tNo = C('no joins'), tKV = C('So a key value'), tRel = C('a relational table');
    const TX = 480, cols = [300, 480, 300], TW = cols[0] + cols[1] + cols[2], RH = 84;
    const rows = [['4fRk2QxT9mb', '…/track/9101?ref=sms', '8 Dec 2026'], ['pizza-friday', '…/offers/pizza-friday', '31 Dec 2026'], ['2Bi81Kq', '…/menu/42', 'never']];
    const cell = (txt, w, st) => `<div style="width:${w}px;padding:0 26px;${st}">${txt}</div>`;
    let html = `<div id="tt" style="position:absolute;left:${TX}px;top:44px;font:600 44px/1 var(--sans);letter-spacing:-.02em">links table</div>
      <div style="position:absolute;left:${TX}px;top:120px;width:${TW}px;height:${RH * 4 + 4}px;border-radius:22px;border:2px solid rgba(255,255,255,.16);overflow:hidden">
        <div style="display:flex;align-items:center;height:${RH}px;background:rgba(255,255,255,.05);font:600 34px/1 var(--sans)"><div id="kh" style="width:${cols[0]}px;padding:0 26px;display:flex;align-items:center;gap:12px">code (key)</div>${cell('long_url', cols[1], '')}${cell('expires', cols[2], '')}</div>
        ${rows.map((r, i) => `<div class="tr" style="display:flex;align-items:center;height:${RH}px;border-top:1px dashed rgba(255,255,255,.14);font:500 32px/1 var(--mono);color:var(--ink-2)">${cell(r[0], cols[0], '')}${cell(r[1], cols[1], '')}${cell(r[2], cols[2], '')}</div>`).join('')}
      </div>
      <div id="rq" style="position:absolute;left:44px;top:${120 + RH * 2 + 14}px;width:340px;height:${RH - 28}px;border-radius:16px;border:2px solid var(--sky);background:rgba(61,181,255,.12);display:flex;align-items:center;justify-content:center;font:500 30px/1 var(--mono);color:var(--sky-edge)">GET /pizza-friday</div>
      <svg width="1600" height="700" style="position:absolute;left:0;top:0;overflow:visible"><line id="ar" x1="384" y1="${120 + RH * 2 + 42}" x2="384" y2="${120 + RH * 2 + 42}" stroke="#B4F3D6" stroke-width="4" stroke-linecap="round"/></svg>
      <div id="no" style="position:absolute;left:${TX}px;top:${120 + RH * 4 + 36}px;display:flex;gap:18px">${K.pill('one lookup', 'var(--mint-edge)', 'rgba(61,220,151,.14)')}${K.pill('no joins', 'var(--ink-2)', 'rgba(255,255,255,.07)')}${K.pill('no ranges', 'var(--ink-2)', 'rgba(255,255,255,.07)')}</div>
      <div id="ok" style="position:absolute;left:${TX}px;top:${120 + RH * 4 + 120}px;display:flex;gap:22px;font:600 36px/1 var(--sans)"><span id="ok1" style="display:flex;align-items:center;gap:12px">${K.icon('check', 36, 'var(--ok)', 2.6)}key-value store</span><span id="ok2" style="display:flex;align-items:center;gap:12px;margin-left:24px">${K.icon('check', 36, 'var(--ok)', 2.6)}relational table, keyed by code</span></div>`;
    const card = S.mk(html, 'left:130px;top:170px;width:1660px;height:720px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id), trs = [...card.querySelectorAll('.tr')];
    S.each(t => {
      $('kh').style.color = P(t, tKey - .2, .4) > .5 ? 'var(--acc-edge)' : '#fff';
      const rq = P(t, tLook - .3, .45, ease.o4); $('rq').style.opacity = rq; $('rq').style.transform = `translateX(${(1 - rq) * -30}px)`;
      const ar = P(t, tLook + .1, .5, ease.io2); $('ar').setAttribute('x2', lerp(384, TX - 8, ar)); $('ar').style.opacity = ar > .02 ? 1 : 0;
      const hit = P(t, tLook + .55, .35);
      trs.forEach((r, i) => {
        r.style.background = i === 1 ? `rgba(61,220,151,${(.16 * hit).toFixed(3)})` : '';
        r.style.color = i === 1 && hit > .5 ? 'var(--mint-edge)' : 'var(--ink-2)';
        r.style.opacity = i === 1 ? 1 : lerp(1, .5, hit);
      });
      const nn = P(t, tNo - .3, .5); $('no').style.opacity = nn; $('no').style.transform = `translateY(${(1 - nn) * 16}px)`;
      [[$('ok1'), tKV], [$('ok2'), tRel]].forEach(([e, t0]) => { const a = P(t, t0 - .2, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 24}px)`; });
    });
  }
  // ============================================================ D: three guards
  {
    const tIn = tSafe - .1;
    const G = [['globe', 'web addresses', 'http and https only', C('Accept only')], ['shield', 'phishing lists', 'known bad sites refused', C('check them')], ['clock', 'rate limits', 'links per account', C('and limit')]];
    let html = `<div style="position:absolute;left:60px;top:50px;font:600 56px/1 var(--sans);letter-spacing:-.03em">Before a link is stored</div>`;
    G.forEach((g, i) => {
      html += `<div class="gd" style="position:absolute;left:${60 + i * 470}px;top:170px;width:430px;height:380px;border-radius:28px;background:var(--sunken);padding:44px 40px">
        <div class="gi" style="width:110px;height:110px;border-radius:30px;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;color:var(--ink-3)">${K.icon(g[0], 60, 'currentColor', 1.8)}</div>
        <div style="font:600 44px/1.1 var(--sans);letter-spacing:-.02em;margin-top:40px">${g[1]}</div>
        <div style="font:500 30px/1.25 var(--mono);color:var(--ink-3);margin-top:16px">${g[2]}</div></div>`;
    });
    const card = S.mk(html, 'left:220px;top:200px;width:1480px;height:620px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const gds = [...card.querySelectorAll('.gd')];
    S.each(t => gds.forEach((e, i) => {
      const t0 = G[i][3] - .25, nx = i + 1 < G.length ? G[i + 1][3] - .25 : 1e9;
      const a = P(t, t0, .5, ease.o4), lit = P(t, t0, .3) * (1 - P(t, nx, .4));
      e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 30}px)`;
      e.style.boxShadow = `inset 0 0 0 2px rgba(61,220,151,${(.6 * lit).toFixed(3)})`;
      const gi = e.querySelector('.gi'); gi.style.background = `rgba(61,220,151,${(.06 + .12 * lit).toFixed(3)})`; gi.style.color = lit > .5 ? 'var(--acc-edge)' : 'var(--ink-3)';
    }));
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Name the status codes.<br>One lookup by key.');
};
