SCENES['s07-writes'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tB = C("Amazon's managed") - .35, tC = C('A queue hands') - .3, tD = C('The pings are stored') - .3, tD2 = C('At that old rate') - .3, tE = C('Pings arrive constantly') - .25;
  const rise = (el, a, d = .5, dy = 18) => { const k = P(S.t, a, d, ease.o4); el.style.opacity = k; el.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px)`; return k; };
  const NS = 'http://www.w3.org/2000/svg';
  const dotsOn = (svg, n, col, r = 8) => { const a = []; for (let i = 0; i < n; i++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', r); c.setAttribute('fill', col); c.setAttribute('opacity', 0); svg.appendChild(c); a.push(c); } return a; };

  // ============================================================ A: Leo's stream: pings a second, bytes, MB a second
  {
    const tRid = C('fifty thousand riders') - .2, tEv = C('every four seconds') - .2, tEq = C('That is twelve') - .15, tBy = C('A ping is about') - .2, tF = C('one hundred to') - .1, tMb = C('so the stream is') - .1, tOne = C('one to two megabytes') - .1;
    const html = `<div style="position:absolute;left:0;top:0">${K.node(150, 230, 'phone', 'Leo', 'rider', 'sky', 130)}</div>
      <div id="r1" style="position:absolute;left:330px;top:50px;width:1190px;white-space:nowrap">
        <span id="a1" style="font:600 56px/1 var(--mono);letter-spacing:-.03em">50,000 riders</span><span id="a2" style="font:600 56px/1 var(--mono);letter-spacing:-.03em;color:var(--ink-3);margin-left:20px">× 1 ping / 4 s</span></div>
      <div id="r2" style="position:absolute;left:330px;top:130px;white-space:nowrap"><span style="font:600 84px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge)">= 12,500</span><span style="font:500 44px/1 var(--sans);color:var(--ink-2);margin-left:22px">writes a second</span></div>
      <div id="r3" style="position:absolute;left:330px;top:290px;width:1190px">
        <div style="display:flex;gap:14px">${['rider id', 'latitude', 'longitude', 'time'].map(f => `<div class="fd" style="height:84px;padding:0 26px;border-radius:18px;background:rgba(201,139,255,.14);border:2px solid var(--acc);display:flex;align-items:center;font:500 34px/1 var(--mono);color:var(--acc-edge);white-space:nowrap">${f}</div>`).join('')}</div>
        <div id="by" style="margin-top:22px;white-space:nowrap"><span style="font:600 56px/1 var(--mono);letter-spacing:-.03em">≈ 100 to 150 B</span><span style="font:500 40px/1 var(--sans);color:var(--ink-3);margin-left:20px">one ping</span></div></div>
      <div id="r4" style="position:absolute;left:330px;top:500px;width:1190px;white-space:nowrap">
        <div style="font:500 36px/1 var(--mono);color:var(--ink-3)">12,500 × 100 to 150 B</div>
        <div style="margin-top:16px"><span style="font:600 100px/1 var(--mono);letter-spacing:-.04em;color:#fff">≈ 1 to 2 MB/s</span></div></div>
      <div id="r5" style="position:absolute;left:1040px;top:640px">${K.chip('4 hours ≈ 27 GB', 'mute', 34)}</div>
      <svg id="sv" width="1560" height="720" style="position:absolute;left:0;top:0;overflow:visible"></svg>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:720px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, d: .8, out: tB - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), fd = [...card.querySelectorAll('.fd')];
    const ds = dotsOn($('sv'), 10, 'var(--sky)', 7), ring = dotsOn($('sv'), 2, 'none', 56);
    ring.forEach(r => { r.setAttribute('stroke', 'var(--sky)'); r.setAttribute('stroke-width', 3); r.setAttribute('cx', 150); r.setAttribute('cy', 230); });
    S.each(t => {
      rise($('a1'), tRid, .5); rise($('a2'), tEv, .5); $('a1').style.display = $('a2').style.display = 'inline-block';
      const q = P(t, tEq, .5, ease.o4); $('r2').style.opacity = q; $('r2').style.transform = `translateY(${(1 - q) * 18}px)`;
      const dim = P(t, tBy, .5); $('r1').style.opacity = lerp(1, .5, dim); $('r2').style.opacity = q * lerp(1, .5, dim);
      fd.forEach((f, i) => { const a = P(t, tBy + .1 + i * .18, .45, ease.o4); f.style.opacity = a; f.style.transform = `translateY(${(1 - a) * 16}px)`; });
      rise($('by'), tF, .5); rise($('r4'), tMb, .6); rise($('r5'), tOne + 1.0, .5);
      $('r3').style.opacity = lerp(1, .55, P(t, tMb, .5));
      // pings leave Leo's phone, a ring pulses with each
      const on = P(t, 2.0, .5);
      ds.forEach((c, i) => { const u = (t * .45 + i / ds.length) % 1; c.setAttribute('cx', 220 + 90 * u); c.setAttribute('cy', 230 + (i % 3 - 1) * 14 * u); c.setAttribute('opacity', (on * (1 - u) * Math.min(1, u * 6)).toFixed(2)); });
      ring.forEach((r, i) => { const u = (t * .6 + i * .5) % 1; r.setAttribute('r', 66 + 50 * u); r.setAttribute('opacity', (on * .7 * (1 - u)).toFixed(2)); });
    });
  }

  // ============================================================ B: against a Kafka broker
  {
    const tK = C('sixty-three megabytes') - .3, tL = C("Leo's stream is") - .2, tNo = C('a log needs') - .2;
    const BW = 1200, X0 = 270;
    const html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">MEGABYTES A SECOND, TO SCALE</div>
      <div id="l1" style="position:absolute;left:40px;top:130px;width:230px;font:600 36px/1.1 var(--sans)">Kafka<div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">smallest broker</div></div>
      <div id="b1" style="position:absolute;left:${X0}px;top:122px;width:${BW}px;height:86px;border-radius:16px;background:rgba(255,255,255,.26);transform-origin:0 50%"></div>
      <div id="v1" style="position:absolute;left:${X0}px;top:122px;width:${BW}px;height:86px;display:flex;align-items:center;justify-content:flex-end;padding-right:30px;font:600 56px/1 var(--mono);letter-spacing:-.03em">63 MB/s</div>
      <div id="l2" style="position:absolute;left:40px;top:300px;width:230px;font:600 36px/1.1 var(--sans)">Leo's<br>stream</div>
      <div id="b2" style="position:absolute;left:${X0}px;top:292px;width:${BW * 2 / 63}px;height:86px;border-radius:12px;background:var(--acc);transform-origin:0 50%;box-shadow:0 0 30px rgba(201,139,255,.5)"></div>
      <div id="v2" style="position:absolute;left:${X0 + BW * 2 / 63 + 26}px;top:292px;height:86px;display:flex;align-items:center;font:600 56px/1 var(--mono);letter-spacing:-.03em;color:var(--acc-edge);white-space:nowrap">1 to 2 MB/s</div>
      <div id="pc" style="position:absolute;left:40px;top:430px;width:1480px;text-align:center"><span style="font:600 150px/1 var(--mono);letter-spacing:-.05em;color:var(--acc-edge)">≈ 3%</span><span style="font:500 44px/1.1 var(--sans);color:var(--ink-2);margin-left:30px">of one broker</span></div>
      <div id="nc" style="position:absolute;left:40px;top:620px;width:1480px;text-align:center;display:flex;justify-content:center;gap:22px">${K.chip('a log needs no cluster for rate', 'ok', 36)}${K.chip('keep 3 copies', 'mute', 36)}</div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:720px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      rise($('l1'), tK, .4); $('b1').style.opacity = P(t, tK, .3); $('b1').style.transform = `scaleX(${P(t, tK, 1.0, ease.o3)})`; rise($('v1'), tK + .7, .5, 10);
      rise($('l2'), tL, .4); $('b2').style.opacity = P(t, tL, .3); $('b2').style.transform = `scaleX(${P(t, tL, .8, ease.o3)})`; rise($('v2'), tL + .5, .5);
      rise($('pc'), C('three per cent') - .3, .6); rise($('nc'), tNo, .5);
      $('b1').style.opacity = lerp(1, .6, P(t, tL, .5)) * P(t, tK, .3);
    });
  }

  // ============================================================ C: a log versus a queue
  {
    const tLog = tC + .2, tQ = C('A queue hands') - .15, tFifo = C('three hundred transactions') - .5, tRc = C('transactions a second') - .1;
    const lane = (id, top, title, sub, col) => `<div id="${id}" style="position:absolute;left:30px;top:${top}px;width:1500px;height:230px;border-radius:26px;background:var(--sunken);border:2px solid ${col}">
        <div style="position:absolute;left:34px;top:24px;font:600 44px/1 var(--sans);letter-spacing:-.02em">${title}</div>
        <div style="position:absolute;left:34px;top:84px;width:520px;font:500 32px/1.25 var(--mono);color:var(--ink-3)">${sub}</div></div>`;
    const html = lane('la', 20, 'Log', 'many readers replay the stream', 'rgba(255,255,255,.18)') + lane('lq', 270, 'Queue', 'each message handled once', 'rgba(201,139,255,.55)')
      + `<svg id="sv" width="1560" height="520" style="position:absolute;left:0;top:0;overflow:visible"></svg>
      <div id="ff" style="position:absolute;left:30px;top:528px;width:740px;text-align:center">${K.chip('FIFO: 300 transactions a second', 'acc', 36)}</div>
      <div id="rc" style="position:absolute;left:790px;top:528px;width:740px;text-align:center">${K.chip('receipt emails: 50 a second', 'ok', 36)}</div>`;
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tD - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), sv = $('sv');
    // geometry: input line x 560..760, box 780..940, three consumers at x 1220
    const mk = (cy, label, col, nodes) => {
      let h = `<rect x="780" y="${cy - 54}" width="170" height="108" rx="22" fill="rgba(201,139,255,.14)" stroke="${col}" stroke-width="3"/><text x="865" y="${cy + 12}" text-anchor="middle" font-family="Geist Mono" font-weight="600" font-size="34" fill="#fff">${label}</text>
        <path d="M560 ${cy} H770" stroke="rgba(255,255,255,.3)" stroke-width="4"/>`;
      nodes.forEach((y, i) => { h += `<path d="M950 ${cy} C 1050 ${cy}, 1060 ${y}, 1150 ${y}" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none"/><rect x="1150" y="${y - 30}" width="300" height="60" rx="16" fill="#1C1B24" stroke="rgba(255,255,255,.35)" stroke-width="2.5"/><text x="1300" y="${y + 11}" text-anchor="middle" font-family="Geist Mono" font-weight="500" font-size="30" fill="#D9D5E6">${label === 'log' ? 'reader' : 'worker'} ${'ABC'[i]}</text>`; });
      return h;
    };
    const yL = [58, 135, 212], yQ = [308, 385, 462];
    sv.innerHTML = mk(135, 'log', 'rgba(255,255,255,.5)', yL) + mk(385, 'queue', 'var(--acc)', yQ);
    const din = dotsOn(sv, 5, 'var(--sky)', 9), dL = dotsOn(sv, 15, 'var(--sky)', 8), dQ = dotsOn(sv, 5, 'var(--acc)', 9), din2 = dotsOn(sv, 5, 'var(--sky)', 9);
    const bez = (p0, p1, p2, p3, u) => { const v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; };
    S.each(t => {
      const a = P(t, tLog, .6, ease.o4); $('la').style.opacity = a; $('la').style.transform = `translateY(${(1 - a) * 24}px)`;
      const b = P(t, tQ, .6, ease.o4); $('lq').style.opacity = b; $('lq').style.transform = `translateY(${(1 - b) * 24}px)`;
      sv.style.opacity = P(t, tLog + .1, .5);
      // log lane: every message reaches all three readers
      din.forEach((c, i) => { const u = (t * .5 + i / din.length) % 1; c.setAttribute('cx', 560 + 210 * u); c.setAttribute('cy', 135); c.setAttribute('opacity', (a * Math.min(1, u * 6, (1 - u) * 6)).toFixed(2)); });
      dL.forEach((c, i) => { const j = i % 3, m = Math.floor(i / 3), u = (t * .5 + m / 5) % 1; const p = bez([950, 135], [1050, 135], [1060, yL[j]], [1150, yL[j]], u); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('opacity', (a * Math.min(1, u * 6, (1 - u) * 6)).toFixed(2)); });
      // queue lane: each message goes to exactly one worker
      din2.forEach((c, i) => { const u = (t * .5 + i / din2.length) % 1; c.setAttribute('cx', 560 + 210 * u); c.setAttribute('cy', 385); c.setAttribute('opacity', (b * Math.min(1, u * 6, (1 - u) * 6)).toFixed(2)); });
      dQ.forEach((c, i) => { const ph = t * .5 + i / 5, m = Math.floor(ph), u = ph % 1, j = (m + i) % 3; const p = bez([950, 385], [1050, 385], [1060, yQ[j]], [1150, yQ[j]], u); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('opacity', (b * Math.min(1, u * 6, (1 - u) * 6)).toFixed(2)); });
      rise($('ff'), tFifo, .5); rise($('rc'), tRc + .3, .5);
    });
  }

  // ============================================================ D: Cassandra: Google's 2014 test
  {
    const tG = C("In Google's") - .15, tM = C('one million writes') - .2, tV = C('three hundred thirty virtual') - .2;
    const html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">CASSANDRA · GOOGLE'S 2014 TEST</div>
      <div id="s0" style="position:absolute;left:40px;top:150px;width:1480px;height:300px"><div style="position:absolute;left:0;top:70px;width:300px;font:600 44px/1.1 var(--sans)">pings<div style="font:500 30px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">12,500 a second</div></div>
        <div style="position:absolute;left:1100px;top:30px;width:380px;height:150px;border-radius:26px;background:rgba(201,139,255,.14);border:3px solid var(--acc);display:flex;align-items:center;justify-content:center;gap:16px;font:600 48px/1 var(--sans)">${K.icon('db', 60, 'var(--acc-edge)')}Cassandra</div>
        <svg id="sv0" width="1480" height="300" style="position:absolute;left:0;top:0;overflow:visible"></svg></div>
      <div id="m" style="position:absolute;left:40px;top:120px;width:1480px"><span style="font:600 120px/1 var(--mono);letter-spacing:-.05em">1,000,000</span><span style="font:500 52px/1 var(--sans);color:var(--ink-2);margin-left:28px">writes a second</span></div>
      <div id="v" style="position:absolute;left:40px;top:290px;width:1480px"><span style="font:600 120px/1 var(--mono);letter-spacing:-.05em;color:var(--acc-edge)">330</span><span style="font:500 52px/1 var(--sans);color:var(--ink-2);margin-left:28px">virtual machines</span></div>
      <div id="g" style="position:absolute;left:40px;top:440px;width:1480px"><span style="font:500 44px/1 var(--mono);color:var(--ink-3)">≈</span> <span style="font:600 100px/1 var(--mono);letter-spacing:-.05em">3,000</span><span style="font:500 52px/1 var(--sans);color:var(--ink-2);margin-left:28px">writes a second each</span></div>
      <div id="gr" style="position:absolute;left:40px;top:565px;width:1480px;display:flex;flex-wrap:wrap;gap:8px"></div>`;
    const card = S.mk(html, 'left:180px;top:210px;width:1560px;height:660px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tD2 - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), gr = $('gr'), cells = [];
    const sv0 = $('sv0'); sv0.innerHTML = '<path d="M330 105 H1080" stroke="rgba(255,255,255,.25)" stroke-width="4" fill="none"/>';
    const d0 = dotsOn(sv0, 20, 'var(--sky)', 8);
    for (let i = 0; i < 66; i++) { const c = document.createElement('div'); c.style.cssText = 'width:20px;height:20px;border-radius:5px;background:var(--acc)'; gr.appendChild(c); cells.push(c); }
    S.each(t => {
      { const a = P(t, tD + .3, .5) * (1 - P(t, tM - .15, .3)); $('s0').style.opacity = a;
        d0.forEach((c, i) => { const u = (t * .55 + i / d0.length) % 1; c.setAttribute('cx', 330 + 750 * u); c.setAttribute('cy', 105); c.setAttribute('opacity', (Math.min(1, u * 8, (1 - u) * 8)).toFixed(2)); }); }
      rise($('m'), tM, .5); rise($('v'), tV, .5); rise($('g'), tV + 1.4, .5);
      cells.forEach((c, i) => { const a = P(t, tV + .05 + i * .012, .3); c.style.opacity = a * .9; });
    });
  }

  // ============================================================ D2: at that old rate: about four machines
  {
    const tCalc = C('twelve thousand five hundred pings') - .3, tFour = C('about four machines') - .2, tCopy = C('for one copy') - .1;
    const html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">AT THAT OLD RATE</div>
      <div id="o" style="position:absolute;left:40px;top:90px;width:1480px;white-space:nowrap"><span style="font:600 56px/1 var(--mono);letter-spacing:-.04em;color:var(--ink-3)">1,000,000 ÷ 330 ≈ 3,000 each</span></div>
      <div id="c" style="position:absolute;left:40px;top:195px;width:1480px;white-space:nowrap"><span style="font:600 100px/1 var(--mono);letter-spacing:-.05em">12,500 ÷ 3,000</span></div>
      <div id="r" style="position:absolute;left:40px;top:320px;width:1480px;white-space:nowrap"><span style="font:600 100px/1 var(--mono);letter-spacing:-.05em;color:var(--acc-edge)">≈ 4 machines</span></div>
      <div id="ms" style="position:absolute;left:40px;top:460px;display:flex;gap:24px"></div>
      <div id="cp" style="position:absolute;left:40px;top:590px;width:1480px;white-space:nowrap"><span style="font:500 44px/1 var(--sans);color:var(--ink-2)">for one copy · with 3 copies, up to a dozen</span></div>`;
    const card = S.mk(html, 'left:180px;top:210px;width:1560px;height:660px', S.main, 'card');
    S.rv(card, tD2, { tilt: true, d: .8, out: tE - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), ms = $('ms'), boxes = [];
    for (let i = 0; i < 12; i++) { const e = document.createElement('div'); e.style.cssText = 'width:108px;height:108px;border-radius:26px;display:flex;align-items:center;justify-content:center;border:3px solid rgba(255,255,255,.25);color:var(--ink-3)'; e.innerHTML = K.icon('server', 58); ms.appendChild(e); boxes.push(e); }
    S.each(t => {
      rise($('o'), tD2 + .2, .5); rise($('c'), tCalc, .5); rise($('r'), tFour, .5);
      boxes.forEach((b, i) => {
        const a = i < 4 ? P(t, tFour + .2 + i * .15, .4, ease.o4) : P(t, tCopy + .9 + (i - 4) * .06, .4, ease.o4);
        b.style.opacity = a; b.style.transform = `scale(${lerp(.8, 1, a)})`;
        if (i < 4) { b.style.borderColor = 'var(--acc)'; b.style.color = 'var(--acc-edge)'; b.style.background = 'rgba(201,139,255,.16)'; }
      });
      rise($('cp'), tCopy + .6, .5);
    });
  }

  // ============================================================ E: their own store
  {
    const tOwn = C('their own store') - .45, tFl = C('a flood never') - .35;
    const html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">PINGS GET THEIR OWN STORE</div>
      <div id="l1" style="position:absolute;left:40px;top:130px;width:300px;font:600 40px/1.1 var(--sans)">pings<div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">12,500 a second</div></div>
      <div id="s1" style="position:absolute;left:1140px;top:100px;width:380px;height:140px;border-radius:26px;background:rgba(201,139,255,.14);border:3px solid var(--acc);display:flex;align-items:center;justify-content:center;gap:16px;font:600 44px/1 var(--sans)">${K.icon('db', 56, 'var(--acc-edge)')}Cassandra</div>
      <div id="l2" style="position:absolute;left:40px;top:340px;width:300px;font:600 40px/1.1 var(--sans)">orders<div style="font:500 28px/1.2 var(--mono);color:var(--ink-3);margin-top:8px">50 a second</div></div>
      <div id="s2" style="position:absolute;left:1140px;top:310px;width:380px;height:140px;border-radius:26px;background:rgba(117,208,121,.12);border:3px solid var(--ok);display:flex;align-items:center;justify-content:center;gap:16px;font:600 44px/1 var(--sans)">${K.icon('db', 56, 'var(--ok)')}PostgreSQL</div>
      <svg id="sv" width="1560" height="620" style="position:absolute;left:0;top:0;overflow:visible"><path d="M360 170 H1130" stroke="rgba(255,255,255,.25)" stroke-width="4" fill="none"/><path d="M360 380 H1130" stroke="rgba(117,208,121,.4)" stroke-width="4" fill="none"/></svg>
      <div id="ok" style="position:absolute;left:40px;top:520px;width:1480px;text-align:center"><span style="display:inline-flex;align-items:center;gap:18px;padding:16px 40px;border-radius:26px;background:rgba(117,208,121,.14);border:2px solid var(--ok);font:600 54px/1 var(--sans);color:var(--ok)">${K.icon('check', 54, 'var(--ok)', 2.8)}a flood never slows an order</span></div>`;
    const card = S.mk(html, 'left:180px;top:230px;width:1560px;height:620px', S.main, 'card');
    S.rv(card, tE, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id), sv = $('sv');
    const dp = dotsOn(sv, 22, 'var(--sky)', 8), dord = dotsOn(sv, 2, 'var(--ok)', 11);
    S.each(t => {
      rise($('l1'), tE + .1, .4); rise($('s1'), tE + .2, .4); rise($('l2'), tOwn, .4); rise($('s2'), tOwn + .1, .4); rise($('ok'), tFl, .6);
      const a = P(t, tE + .3, .4), b = P(t, tOwn + .3, .4);
      dp.forEach((c, i) => { const u = (t * .55 + i / dp.length) % 1; c.setAttribute('cx', 360 + 770 * u); c.setAttribute('cy', 170); c.setAttribute('opacity', (a * Math.min(1, u * 8, (1 - u) * 8)).toFixed(2)); });
      dord.forEach((c, i) => { const u = (t * .3 + i / dord.length) % 1; c.setAttribute('cx', 360 + 770 * u); c.setAttribute('cy', 380); c.setAttribute('opacity', (b * Math.min(1, u * 8, (1 - u) * 8)).toFixed(2)); });
      $('s1').style.boxShadow = `0 0 ${(30 * a * (.5 + .5 * Math.sin(t * 6))).toFixed(0)}px rgba(201,139,255,.45)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Messages times bytes<br>gives MB a second.');
};
