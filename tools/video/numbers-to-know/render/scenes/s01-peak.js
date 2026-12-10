SCENES['s01-peak'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');

  // the six questions: label, rate, cue where its bar starts, sum lines (or a tag)
  const rows = [
    { n: 'Orders', v: 50, at: C('Placing an order') - .2, sum: ['1M orders a day ÷ 86,400 s ≈ 12/s', '× 4 for dinner ≈ 50'], sAt: [C('One million') - .1, C('four times busier') - .6] },
    { n: 'My orders', v: 500, at: C('Opening My orders') - .2, tag: 'our estimate' },
    { n: 'Tablets', v: 4000, at: C('Restaurant tablets') - .2, sum: ['20,000 restaurants ÷ 5 s', '= 4,000/s · arithmetic'], sAt: [C('every five seconds') - .1, C('with twenty thousand') - .1] },
    { n: 'Pings', v: 12500, at: C("Leo's riders") - .2, sum: ['50,000 riders ÷ 4 s', '= 12,500/s · arithmetic'], sAt: [C('every four seconds') - .1, C('with fifty thousand') - .1] },
    { n: 'Menus', v: 30000, at: C('Menu pages') - .2, tag: 'our estimate' },
    { n: 'Link opens', v: 350000, at: C('short link opens') - .3, tag: 'our estimate' },
  ];
  const tSpan = C('The rates span') - .2, tNo = C('so no single design') - .1, tAll = C('all six') - .15;
  const X0 = 320, BW = 640, LO = 10, HI = 500000, RH = 98, R0 = 104;
  const X = v => BW * Math.log10(v / LO) / Math.log10(HI / LO);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const off = r => 22 + (fmt(r.v).length + 2) * 30.5 + 28;

  let html = `<div style="position:absolute;left:44px;top:30px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">FRIDAY PEAK · REQUESTS A SECOND · LOG SCALE</div>`;
  [10, 100, 1000, 10000, 100000].forEach(v => {
    html += `<div class="gl" style="position:absolute;left:${X0 + X(v)}px;top:${R0 - 14}px;width:2px;height:${6 * RH + 6}px;background:rgba(255,255,255,.09);transform-origin:50% 0"></div>
      <div class="tk" style="position:absolute;left:${X0 + X(v) - 80}px;top:${R0 + 6 * RH - 2}px;width:160px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">${fmt(v)}</div>`;
  });
  html += `<div class="tk" style="position:absolute;left:${X0 - 40}px;top:${R0 + 6 * RH + 44}px;font:500 28px/1 var(--mono);color:var(--ink-3)">each line is 10 times the one before</div>`;
  rows.forEach((r, i) => {
    const y = R0 + i * RH;
    html += `<div class="lb" style="position:absolute;left:44px;top:${y}px;width:${X0 - 70}px;height:70px;display:flex;align-items:center;font:600 40px/1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${r.n}</div>
      <div class="bar" style="position:absolute;left:${X0}px;top:${y + 6}px;width:${X(r.v)}px;height:58px;border-radius:14px;background:rgba(201,139,255,.85);transform-origin:0 50%"></div>
      <div class="vl" style="position:absolute;left:${X0 + X(r.v) + 22}px;top:${y}px;height:70px;display:flex;align-items:center;font:600 50px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap">0/s</div>`;
    if (r.sum) html += `<div class="sm" style="position:absolute;left:${X0 + X(r.v) + off(r)}px;top:${y - 2}px;width:${1530 - (X0 + X(r.v) + off(r))}px;font:500 28px/1.25 var(--mono);color:var(--ink-2);white-space:nowrap"><div class="s0"></div><div class="s1" style="color:#fff"></div></div>`;
    if (r.tag) html += `<div class="tg" style="position:absolute;left:${X0 + X(r.v) + off(r)}px;top:${y + 10}px">${K.chip(r.tag, 'mute', 28)}</div>`;
  });
  // the span bracket and the crossed-out question
  const yTop = R0 + 35, yBot = R0 + 5 * RH + 35;
  html += `<svg width="1560" height="780" style="position:absolute;left:0;top:0;overflow:visible"><path id="br" d="M1236 ${yTop} H1262 V${yBot} H1236" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${2 * 26 + yBot - yTop}" stroke-dashoffset="${2 * 26 + yBot - yTop}"/></svg>
    <div id="sp" style="position:absolute;left:1286px;top:${(yTop + yBot) / 2 - 150}px;width:260px"><div style="font:600 62px/1 var(--mono);letter-spacing:-.04em;color:var(--acc-edge);white-space:nowrap">7,000×</div><div style="font:500 40px/1.15 var(--sans);color:var(--ink-2);margin-top:12px">apart</div></div>
    <div id="one" style="position:absolute;left:1286px;top:${(yTop + yBot) / 2 + 30}px;width:260px"><div style="position:relative;display:inline-block;font:600 38px/1.2 var(--sans);letter-spacing:-.02em;color:var(--ink-2)">one design<br>for all six?<span id="st" style="position:absolute;left:-6px;top:50%;height:5px;width:0;border-radius:3px;background:var(--alert);transform:rotate(-7deg);transform-origin:0 50%"></span></div></div>`;

  const card = S.mk(html, 'left:180px;top:150px;width:1560px;height:780px', S.main, 'card');
  S.rv(card, 2.0, { tilt: true, d: .9, out: tipAt - .5, od: .4 });
  const q = sel => [...card.querySelectorAll(sel)], $ = id => card.querySelector('#' + id);
  const gl = q('.gl'), tk = q('.tk'), lb = q('.lb'), bar = q('.bar'), vl = q('.vl');
  const sm = q('.sm'), tg = q('.tg'), br = $('br');
  const sums = rows.map((r, i) => r.sum ? sm.shift() : null), tags = rows.map(r => r.tag ? tg.shift() : null);
  const tLab = C('listing') - .1;

  S.each(t => {
    gl.forEach((g, i) => { g.style.transform = `scaleY(${P(t, 1.8 + i * .12, .6, ease.o3)})`; });
    tk.forEach((e, i) => { e.style.opacity = P(t, 2.0 + i * .1, .5); });
    rows.forEach((r, i) => {
      // label list fades in while "listing what the system is asked"
      const la = P(t, tLab + i * .25, .5, ease.o4);
      lb[i].style.opacity = la; lb[i].style.transform = `translateX(${(1 - la) * -24}px)`;
      // bar race: grow on its cue
      const g = P(t, r.at, .95, ease.o3), nxt = rows[i + 1] ? rows[i + 1].at : tSpan;
      const cur = P(t, nxt, .5);                                     // the newest bar is bright; older ones dim
      bar[i].style.transform = `scaleX(${g.toFixed(4)})`; bar[i].style.opacity = g < .01 ? 0 : (lerp(1, .5, cur)).toFixed(3);
      bar[i].style.boxShadow = `0 0 ${(30 * g * (1 - cur)).toFixed(0)}px rgba(201,139,255,${(.45 * (1 - cur)).toFixed(2)})`;
      vl[i].style.opacity = P(t, r.at + .1, .3);
      vl[i].textContent = fmt(r.v * g) + '/s';
      vl[i].style.transform = `translateX(${(X(r.v) * (g - 1)).toFixed(1)}px)`;
      vl[i].style.color = g > .99 ? '#fff' : 'var(--ink-2)';
      lb[i].style.color = lerp(1, .55, cur) < .8 ? 'var(--ink-2)' : '#fff';
      if (sums[i]) {
        const e = sums[i], [a, b] = r.sAt; e.querySelector('.s0').textContent = r.sum[0]; e.querySelector('.s1').textContent = r.sum[1];
        const o = 1 - P(t, tSpan - .2, .3);
        e.querySelector('.s0').style.opacity = P(t, a, .4) * o; e.querySelector('.s1').style.opacity = P(t, b, .4) * o;
        e.querySelector('.s0').style.transform = `translateY(${(1 - P(t, a, .4)) * 12}px)`; e.querySelector('.s1').style.transform = `translateY(${(1 - P(t, b, .4)) * 12}px)`;
      }
      if (tags[i]) { const a = P(t, r.at + .9, .4) * (1 - P(t, tSpan - .2, .3)); tags[i].style.opacity = a; tags[i].style.transform = `translateX(${(1 - a) * 20}px)`; }
    });
    // the span: bracket draws, the factor appears, then the question is struck out
    const sA = P(t, tSpan, .8, ease.io2);
    br.style.strokeDashoffset = (parseFloat(br.getAttribute('stroke-dasharray')) * (1 - sA)).toFixed(1);
    $('sp').style.opacity = P(t, tSpan + .3, .5); $('sp').style.transform = `translateX(${(1 - P(t, tSpan + .3, .5)) * 30}px)`;
    $('one').style.opacity = P(t, tNo, .5); $('one').style.transform = `translateY(${(1 - P(t, tNo, .5)) * 16}px)`;
    $('st').style.width = (210 * P(t, tAll, .5, ease.io2)).toFixed(1) + 'px';
    $('one').firstChild.style.color = P(t, tAll + .2, .4) > .5 ? 'var(--ink-3)' : 'var(--ink-2)';
    $('sp').firstChild.style.textShadow = `0 0 ${(28 * P(t, tSpan + .4, .6) * (.5 + .5 * Math.sin(t * 3))).toFixed(0)}px rgba(201,139,255,.5)`;
  });

  S.dimMain(tipAt);
  S.tip(tipAt, 'List the questions.<br>Rate each one.');
};
