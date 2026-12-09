SCENES['s08-regions'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tServe = C('So serve redirects'), tLate = C('If Arjun taps'), tShard = C('And the table itself');
  // ============================================================ A: four round trips from Mumbai to Virginia
  {
    const tIn = 2.0, tOut = tServe - .3;
    const tTap = C('Tapping a short link'), tFour = C('four round trips'), tVa = C('Virginia'), tArjun = C('Arjun in Mumbai'), tPay = C('would pay about'), tSec = C('almost a second');
    const W = 1640, H = 770, LX = 520, SX = 1180, Y0 = 250, DY = 96;
    const trips = [['DNS', C('DNS')], ['TCP', C('TCP')], ['TLS', C('TLS')], ['request', C('and then the request')]];
    const cities = [['Priya', 'New York', C('New York')], ['Amara', 'London', C('London')], ['Arjun', 'Mumbai', C('Mumbai')]];
    let html = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>
        <marker id="m1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#BDE6FF"/></marker>
        <marker id="m2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto"><path d="M0 0L10 5L0 10z" fill="#B4F3D6"/></marker></defs>
      <line x1="${LX}" y1="${Y0 - 50}" x2="${LX}" y2="${Y0 + 3 * DY + 70}" stroke="rgba(255,255,255,.2)" stroke-dasharray="4 8" stroke-width="2"/>
      <line x1="${SX}" y1="${Y0 - 50}" x2="${SX}" y2="${Y0 + 3 * DY + 70}" stroke="rgba(255,255,255,.2)" stroke-dasharray="4 8" stroke-width="2"/>`;
    trips.forEach((_, i) => { const y = Y0 + i * DY; html += `<line id="to${i}" x1="${LX}" y1="${y}" x2="${LX}" y2="${y}" stroke="#BDE6FF" stroke-width="4" stroke-linecap="round" marker-end="url(#m1)"/><line id="tb${i}" x1="${SX}" y1="${y + 36}" x2="${SX}" y2="${y + 36}" stroke="#B4F3D6" stroke-width="4" stroke-linecap="round" marker-end="url(#m2)"/><circle id="tp${i}" r="11" fill="#fff"/>`; });
    html += '</svg>';
    html += `<div id="cities" style="position:absolute;left:56px;top:36px;display:flex;gap:18px">${cities.map(c => `<span class="ct" style="display:inline-flex;align-items:center;gap:12px;padding:10px 22px;border-radius:999px;background:rgba(255,255,255,.07);font:500 30px/1 var(--mono);color:var(--ink-2)">${K.icon('pin', 30, 'currentColor', 2)}${c[0]} · ${c[1]}</span>`).join('')}</div>`;
    html += `<div style="position:absolute;left:${LX - 200}px;top:126px;width:400px;text-align:center;font:600 36px/1 var(--sans);color:var(--sky-edge);display:flex;justify-content:center;gap:12px">${K.icon('phone', 38, 'currentColor', 2)}<span id="who">phone</span></div>
      <div style="position:absolute;left:${SX - 200}px;top:126px;width:400px;text-align:center;font:600 36px/1 var(--mono);color:var(--mint-edge);display:flex;justify-content:center;gap:12px">${K.icon('server', 38, 'currentColor', 2)}zot.to<span id="va" style="font:500 30px/1.2 var(--mono);color:var(--ink-3)">Virginia</span></div>`;
    trips.forEach((r, i) => { const y = Y0 + i * DY; html += `<div id="tl${i}" style="position:absolute;left:${LX + 40}px;top:${y - 44}px;width:${SX - LX - 80}px;text-align:center;font:600 32px/1 var(--mono)">${i + 1} · ${r[0]}</div><div id="tm${i}" style="position:absolute;left:${SX + 50}px;top:${y + 2}px;font:600 40px/1 var(--mono);color:var(--ink-2)">200 ms</div>`; });
    html += `<div id="tot" style="position:absolute;left:56px;right:56px;top:${H - 140}px;height:104px;border-radius:24px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 36px"><span style="font:600 40px/1 var(--sans);letter-spacing:-.02em">4 round trips</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">before the redirect even arrives</span><span id="tv" style="margin-left:auto;font:600 64px/1 var(--mono);letter-spacing:-.04em">0 ms</span></div>`;
    const card = S.mk(html, `left:140px;top:140px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id), cts = [...card.querySelectorAll('.ct')];
    trips.forEach((r, i) => {
      const y = Y0 + i * DY, to = $('to' + i), tb = $('tb' + i), tp = $('tp' + i), tl = $('tl' + i), tm = $('tm' + i), t0 = r[1] - .2, tms = tPay + i * .55;
      S.each(t => {
        const a = P(t, t0, .45, ease.io2), b = P(t, t0 + .45, .45, ease.io2);
        to.setAttribute('x2', lerp(LX, SX - 10, a)); tb.setAttribute('x2', lerp(SX, LX + 10, b)); to.style.opacity = a > .02 ? 1 : 0; tb.style.opacity = b > .02 ? 1 : 0;
        // after the first pass, Arjun's slow trips replay one by one as the milliseconds are counted
        const ra = clamp((t - tms) / .5), mv0 = t >= t0 && t < t0 + .9, mv1 = ra > 0 && ra < 1;
        tp.style.opacity = mv0 || mv1 ? 1 : 0;
        if (mv0) { if (t < t0 + .45) { tp.setAttribute('cx', lerp(LX, SX, a)); tp.setAttribute('cy', y); } else { tp.setAttribute('cx', lerp(SX, LX, b)); tp.setAttribute('cy', y + 36); } }
        else if (mv1) { const u = ease.io2(ra); if (u < .5) { tp.setAttribute('cx', lerp(LX, SX, u * 2)); tp.setAttribute('cy', y); } else { tp.setAttribute('cx', lerp(SX, LX, u * 2 - 1)); tp.setAttribute('cy', y + 36); } }
        tl.style.opacity = P(t, t0, .4); tm.style.opacity = P(t, tms + .4, .3);
        tm.style.color = P(t, tSec - .2, .4) > .5 ? 'var(--alert)' : 'var(--ink-2)';
      });
    });
    S.each(t => {
      cts.forEach((e, i) => {
        const a = P(t, cities[i][2] - .2, .4, ease.o4), ar = P(t, tArjun - .2, .4);
        e.style.opacity = a * (i === 2 ? 1 : lerp(1, .45, ar)); e.style.transform = `translateY(${(1 - a) * 14}px)`;
        if (i === 2) { e.style.background = ar > .5 ? 'rgba(61,181,255,.16)' : 'rgba(255,255,255,.07)'; e.style.color = ar > .5 ? 'var(--sky-edge)' : 'var(--ink-2)'; }
      });
      $('who').textContent = t > tArjun - .2 ? 'Arjun · Mumbai' : 'phone';
      $('va').style.opacity = P(t, tVa - .2, .4);
      const tt = P(t, tFour - .3, .5); $('tot').style.opacity = tt; $('tot').style.transform = `translateY(${(1 - tt) * 18}px)`;
      const ms = [0, 1, 2, 3].reduce((s, i) => s + 200 * P(t, tPay + i * .55 + .4, .3, ease.o3), 0);
      $('tv').textContent = (ms >= 799 ? '≈ 800' : Math.round(ms)) + ' ms';
      $('tv').style.color = P(t, tSec - .2, .4) > .5 ? 'var(--alert)' : '#fff';
      $('tv').style.transform = `scale(${1 + .12 * Math.sin(Math.PI * P(t, tSec - .2, .5, ease.lin))})`;
    });
  }
  // ============================================================ B: three regions, each with its own copy (the article's figures from here)
  S.fig('us-regions', {
    in: tServe - .1, out: tLate - .3, maxW: 1660, cy: 520, od: .6,
    anchors: [[tServe, 0], [C('Frankfurt and Mumbai') - .2, 1], [C('each from its own') - .2, 2], [C('New links are written') - .2, 3]],
  });
  S.fig('us-new-link', {
    in: tLate - .1, out: tShard - .3, maxW: 1600, cy: 520, od: .6,
    anchors: [[tLate, 0], [C('before its copy') - .2, 1], [C('Mumbai asks Virginia') - .2, 2], [C('answering four oh four') - .2, 3]],
  });
  S.fig('us-shards', {
    in: tShard - .1, out: tipAt - .3, maxW: 1660, cy: 520, od: .6,
    anchors: [[tShard, 0], [C('hash of the code') - .3, 1], [C('so every lookup') - .3, 2], [C('exactly one shard') - .3, 3]],
  });
  S.dimMain(tipAt);
  S.tip(tipAt, 'Serve near the user.<br>Handle a copy that is behind.');
};
