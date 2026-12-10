SCENES['s06-app'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tHc = C('which skips') - .3, tNo = C('There is no honest') - .25, tSum = C('So estimate from') - .25, tD = C('The guess could') - .25, tE = C('The next bottleneck') - .25;
  const rise = (el, a, d = .5, dy = 18) => { const k = P(S.t, a, d, ease.o4); el.style.opacity = k; el.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px)`; return k; };

  // ============================================================ A: the figure: balancer, stateless servers, add one
  {
    const t0 = 2.05, tSl = C('They are stateless') - .1, tAdd = C('Uber Eats scales') - .1, tLb = C('behind a load balancer') - .2;
    S.fig('nm-app', { in: 2.0, out: tHc - .1, od: .5, maxH: 700, cy: 540, map: K.stepmap([[t0, 0, tSl - t0], [tSl, 1, tAdd - tSl], [tAdd, 2, tLb - tAdd], [tLb, 3, 2.6]]) });
  }

  // ============================================================ A2: a failed health check
  {
    const tFail = C('fail a health check') - .35;
    const SY = i => 70 + i * 116;
    let html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE LOAD BALANCER SKIPS A FAILED SERVER</div>
      <div id="lb" style="position:absolute;left:40px;top:${70 + 1.5 * 116 - 10}px;width:300px;height:140px;border-radius:28px;background:rgba(201,139,255,.14);border:3px solid var(--acc);display:flex;align-items:center;justify-content:center;font:600 40px/1.1 var(--sans);text-align:center">load<br>balancer</div>
      <svg id="sv" width="1100" height="520" style="position:absolute;left:0;top:0;overflow:visible">`;
    for (let i = 0; i < 4; i++) html += `<path class="ln" d="M340 ${70 + 1.5 * 116 + 60} C 500 ${70 + 1.5 * 116 + 60}, 520 ${SY(i) + 44}, 650 ${SY(i) + 44}" stroke="rgba(255,255,255,.35)" stroke-width="4" fill="none"/>`;
    html += `</svg>`;
    for (let i = 0; i < 4; i++) html += `<div class="sv" style="position:absolute;left:650px;top:${SY(i)}px;width:380px;height:88px;border-radius:22px;background:var(--sunken);border:3px solid rgba(255,255,255,.3);display:flex;align-items:center;gap:20px;padding:0 26px;font:600 36px/1 var(--sans);white-space:nowrap"><span class="ic" style="display:flex">${K.icon('server', 44, 'currentColor')}</span>app server ${i + 1}<span class="x" style="margin-left:auto;display:flex;opacity:0">${K.icon('cross', 44, 'var(--alert)', 3)}</span></div>`;
    html += `<div id="hc" style="position:absolute;left:1060px;top:${SY(2) + 6}px">${K.chip('health check failed', 'alert', 32)}</div>
      <div id="sk" style="position:absolute;left:1060px;top:${SY(2) + 70}px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">the balancer skips it</div>`;
    const card = S.mk(html, 'left:210px;top:230px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tHc, { tilt: true, d: .7, out: tNo - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), ln = [...card.querySelectorAll('.ln')], sv = [...card.querySelectorAll('.sv')];
    const NS = 'http://www.w3.org/2000/svg', dots = [];
    ln.forEach((l, i) => { for (let k = 0; k < 3; k++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 8); c.setAttribute('fill', 'var(--acc)'); $('sv').appendChild(c); dots.push({ c, l, i, k }); } });
    S.each(t => {
      const f = P(t, tFail, .5);
      ln[2].setAttribute('stroke', f > .5 ? 'rgba(255,138,138,.7)' : 'rgba(255,255,255,.35)'); ln[2].setAttribute('stroke-dasharray', f > .5 ? '6 14' : 'none');
      sv[2].style.borderColor = f > .5 ? 'var(--alert)' : 'rgba(255,255,255,.3)'; sv[2].style.color = f > .5 ? 'var(--alert)' : '#fff'; sv[2].querySelector('.x').style.opacity = f;
      dots.forEach(({ c, l, i, k }) => {
        const u = ((t * .7 + k / 3 + i * .17) % 1), p = l.getPointAtLength(l.getTotalLength() * u), dead = i === 2 && f > .5 && u > .4;
        c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('opacity', dead ? 0 : (Math.min(1, u * 8, (1 - u) * 8) * P(t, tHc + .3, .4)).toFixed(2));
      });
      rise($('hc'), tFail + .1, .4); rise($('sk'), tFail + .6, .5);
    });
  }

  // ============================================================ B: no honest number for one app server
  {
    const html = `<div style="position:absolute;left:0;right:0;top:60px;text-align:center;font:500 44px/1 var(--mono);color:var(--ink-3);letter-spacing:.04em">one app server</div>
      <div style="position:absolute;left:0;right:0;top:140px;text-align:center;font:600 190px/1 var(--mono);letter-spacing:-.05em"><span id="q" style="color:var(--acc-edge);display:inline-block">?</span> a second</div>
      <div id="dp" style="position:absolute;left:0;right:0;top:390px;text-align:center;font:600 62px/1.1 var(--sans);letter-spacing:-.03em">it depends on <span style="color:var(--acc-edge)">the code</span></div>
      <div id="ng" style="position:absolute;left:0;right:0;top:500px;text-align:center">${K.chip('nginx, static files, one core: 145,551 a second', 'mute', 30)}</div>`;
    const card = S.mk(html, 'left:180px;top:260px;width:1560px;height:600px', S.main, 'card');
    S.rv(card, tNo, { tilt: true, d: .7, out: tSum - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => { rise($('dp'), C('because it depends') - .2, .5); rise($('ng'), C('on the code') + .3, .5); $('q').style.transform = `scale(${1 + .06 * Math.sin(t * 3)})`; });
  }

  // ============================================================ C: the sum, line by line
  {
    const rows = [
      { y: 56, parts: [['50 + 500 + 4,000 + 12,500 + 30,000', C('At the peak') - .1, '#fff'], [' ≈ 47,000 a second', C('forty-seven thousand') - .2, 'var(--acc-edge)']], sz: 50, nx: C('Suppose a request') },
      { y: 190, parts: [['a request: 4 ms of CPU', C('costs four') - .2, '#fff'], [' → 1 vCPU: 250 a second', C('One v C P U') - .15, 'var(--acc-edge)']], sz: 50, nx: C('a sixteen') },
      { y: 324, parts: [['16 vCPUs → 4,000 at best', C('a sixteen') - .15, '#fff'], [' · half → 2,000', C('Plan on half') - .15, 'var(--acc-edge)']], sz: 50, nx: C('Forty-seven thousand divided') },
      { y: 470, parts: [['47,000 ÷ 2,000', C('Forty-seven thousand divided') - .15, '#fff'], [' ≈ 24 servers', C('about twenty-four') - .2, 'var(--acc-edge)']], sz: 88, nx: 1e9 },
    ];
    let html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">ESTIMATE FROM CPU TIME</div>`;
    rows.forEach((r, i) => { html += `<div class="row" style="position:absolute;left:40px;top:${r.y + 20}px;width:1480px;font:600 ${r.sz}px/1.1 var(--mono);letter-spacing:-.03em;white-space:nowrap">${r.parts.map((p, j) => `<span class="pt" style="display:inline-block;color:${p[2]}">${p[0].replace(/ /g, '&nbsp;')}</span>`).join('')}</div>`; });
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tSum, { tilt: true, d: .7, out: tD - .3, od: .4 });
    const rw = [...card.querySelectorAll('.row')];
    S.each(t => rows.forEach((r, i) => {
      const dim = P(t, r.nx - .1, .5);
      rw[i].style.opacity = lerp(1, .5, i < 3 ? dim : 0);
      [...rw[i].querySelectorAll('.pt')].forEach((e, j) => { const a = P(t, r.parts[j][1], .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${((1 - a) * 18).toFixed(1)}px)`; });
    }));
  }

  // ============================================================ D: the guess could be off by 3 times
  {
    const BW = 1280, X = n => 40 + BW * (n - 0) / 80;
    const html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE GUESS COULD BE OFF BY 3×</div>
      <div id="rg" style="position:absolute;left:${X(8)}px;top:190px;width:${X(72) - X(8)}px;height:90px;border-radius:20px;background:rgba(201,139,255,.28);border:3px solid var(--acc);transform-origin:50% 50%"></div>
      <div id="p8" style="position:absolute;left:${X(8) - 110}px;top:300px;width:220px;text-align:center;font:600 54px/1 var(--mono)">8</div>
      <div id="p24" style="position:absolute;left:${X(24) - 110}px;top:120px;width:220px;text-align:center;font:600 64px/1 var(--mono);color:var(--acc-edge)">24</div>
      <div id="p72" style="position:absolute;left:${X(72) - 110}px;top:300px;width:220px;text-align:center;font:600 54px/1 var(--mono)">72</div>
      <div id="dot" style="position:absolute;left:${X(24) - 14}px;top:213px;width:28px;height:44px;border-radius:8px;background:#fff"></div>
      <div id="sv" style="position:absolute;left:40px;top:390px;width:1480px;text-align:center;font:500 40px/1.2 var(--sans);color:var(--ink-2)">servers: a third as many, or three times as many</div>
      <div id="ms" style="position:absolute;left:40px;top:480px;width:1480px;text-align:center"><span style="font:600 84px/1 var(--sans);letter-spacing:-.03em;color:var(--acc-edge)">So measure.</span></div>`;
    const card = S.mk(html, 'left:180px;top:230px;width:1560px;height:600px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .7, out: tE - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      $('rg').style.transform = `scaleX(${P(t, tD + .2, .8, ease.o3)})`; $('rg').style.opacity = P(t, tD + .2, .3);
      rise($('p24'), tD + .1, .4); rise($('p8'), tD + .7, .4); rise($('p72'), tD + .8, .4); rise($('dot'), tD + .1, .4);
      rise($('sv'), C('off by three') - .1, .5); rise($('ms'), C('so measure') - .15, .5);
    });
  }

  // ============================================================ E: the next bottleneck: every server leans on the database
  {
    const COLS = 6, ROWS = 4, SW = 90, SG = 22;
    let html = `<div style="position:absolute;left:40px;top:20px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE NEXT BOTTLENECK</div>
      <div id="grid" style="position:absolute;left:60px;top:100px;width:${COLS * (SW + SG)}px;height:${ROWS * (SW + SG)}px"></div>
      <div id="nm" style="position:absolute;left:60px;top:570px;width:${COLS * (SW + SG)}px;text-align:center;font:600 46px/1 var(--sans)">24 app servers</div>
      <svg id="sv" width="1560" height="620" style="position:absolute;left:0;top:0;overflow:visible"></svg>
      <div id="db" style="position:absolute;left:0;top:0">${K.node(1250, 300, 'db', 'one primary', 'the database', 'alert', 150)}</div>
      <div id="cn" style="position:absolute;left:760px;top:560px;width:700px;text-align:center;font:600 46px/1.15 var(--sans);color:var(--alert)">every added server leans on it</div>
      <div id="pl" style="position:absolute;left:60px;top:625px;width:${COLS * (SW + SG)}px;text-align:center">${K.chip('pool connections', 'ok', 40, 'padding:10px 30px')}</div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:690px', S.main, 'card');
    S.rv(card, tE, { tilt: true, d: .7, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id), g = $('grid'), sv = $('sv'), NS = 'http://www.w3.org/2000/svg', boxes = [], lines = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = (i % COLS) * (SW + SG), y = Math.floor(i / COLS) * (SW + SG);
      const e = document.createElement('div'); e.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${SW}px;height:${SW}px;border-radius:20px;background:var(--sunken);border:2px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;color:var(--ink-2)`; e.innerHTML = K.icon('server', 44); g.appendChild(e); boxes.push(e);
      const sx = 60 + x + SW, sy = 100 + y + SW / 2, l = document.createElementNS(NS, 'path');
      l.setAttribute('d', `M${sx} ${sy} C ${sx + 260} ${sy}, 1000 ${300 + (sy - 300) * .12}, 1175 ${300 + (sy - 300) * .12}`); l.setAttribute('fill', 'none'); l.setAttribute('stroke-width', 3); sv.appendChild(l); lines.push(l);
    }
    const tIn = C('The next bottleneck') + .5, tPool = C('which every added') - .1, tEvery = C('which every added') - .1;
    S.each(t => {
      boxes.forEach((b, i) => { const a = P(t, tE + .1 + i * .02, .4, ease.o4); b.style.opacity = a; b.style.transform = `scale(${lerp(.8, 1, a)})`; });
      rise($('nm'), tE + .6, .5);
      const d = P(t, tIn - .3, .5, ease.o4); $('db').style.opacity = d; $('db').style.transform = `translateY(${(1 - d) * 24}px)`;
      lines.forEach((l, i) => { const a = P(t, tIn + i * .035, .5); l.setAttribute('stroke', `rgba(255,138,138,${(.55 * a).toFixed(2)})`); });
      rise($('cn'), tEvery, .5); rise($('pl'), tEvery + .8, .5);
      $('db').style.filter = `drop-shadow(0 0 ${(26 * P(t, tEvery, .6) * (.5 + .5 * Math.sin(t * 4))).toFixed(0)}px rgba(255,138,138,.6))`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Estimate from CPU time.<br>Then measure.');
};
