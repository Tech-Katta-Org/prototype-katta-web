SCENES['s01-outlives'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Follow order') - .2, S.docked()), tB = C('So data modelling is not');

  // ================================================== A: four people, one order
  {
    const html = `
      <svg width="1500" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="l0" d="M460 120 C 560 120, 560 250, 600 270" stroke="var(--rose)" stroke-width="4" fill="none"/>
        <path id="l1" d="M1040 120 C 940 120, 940 250, 900 270" stroke="var(--lime)" stroke-width="4" fill="none"/>
        <path id="l2" d="M460 500 C 560 500, 560 370, 600 350" stroke="var(--sky)" stroke-width="4" fill="none"/>
        <path id="l3" d="M1040 500 C 940 500, 940 370, 900 350" stroke="var(--mist-edge)" stroke-width="4" fill="none"/></svg>
      ${K.who('p0', 'Sofia', 'marks it ready', 'rose', 'store', 'left:20px;top:73px;width:440px')}
      ${K.who('p1', 'Leo', 'picks it up', 'lime', 'route', 'left:1040px;top:73px;width:440px')}
      ${K.who('p2', 'Priya', 'watches its status', 'sky', 'phone', 'left:20px;top:453px;width:440px')}
      ${K.who('p3', 'Kenji', 'refunds the tiramisu', 'mist', 'user', 'left:1040px;top:453px;width:440px')}
      <div id="ord" style="position:absolute;left:600px;top:200px;width:300px;height:220px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);text-align:center;padding-top:34px">
        <div style="font:500 26px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.06em">orders</div>
        <div style="font:600 76px/1 var(--mono);letter-spacing:-.02em;margin-top:22px">9101</div>
        <div id="st" style="font:500 28px/1 var(--mono);color:var(--ink-2);margin-top:20px">placed</div></div>
      <div id="pay" style="position:absolute;left:600px;top:436px;width:300px;text-align:center;font:500 24px/1.3 var(--mono);color:var(--mist-edge)">payments 877<br>refund · 310 cents</div>
      <div id="same" style="position:absolute;left:0;width:1500px;top:575px;text-align:center">${K.pill('all four read the same rows', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:32px;padding:12px 28px')}</div>`;
    const card = S.mk(html, 'left:210px;top:190px;width:1500px;height:640px');
    S.rv(card, tA, { panel: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('ord'), tA, { s: .9, dy: 0 });
    const cues = [C("Sofia's tablet"), C("Leo's app"), C("Priya's app"), C('Kenji in support')];
    cues.forEach((c, i) => { K.show(S, $('p' + i), c - .2, { dy: 0, dx: i % 2 ? 30 : -30 }); K.draw(S, $('l' + i), c, .55); K.lit(S, $('p' + i), c, i < 3 ? cues[i + 1] - .1 : C('All four'), ['rose', 'ok', 'sky', 'mist'][i]); });
    const st = $('st'), steps = [[0, 'placed'], [C('marks it ready'), 'ready'], [C('picks it up'), 'picked up'], [C('A week later'), 'delivered']];
    S.each(t => { let v = steps[0][1]; for (const [a, x] of steps) if (t >= a) v = x; st.textContent = v; });
    K.show(S, $('pay'), C('refund the tiramisu'), { dy: 12 }); K.lit(S, $('ord'), C('All four'), Infinity, 'lilac'); K.show(S, $('same'), C('All four') + .1, { dy: 16 });
  }

  // ================================================== B: four moments in the interview
  {
    const stops = [
      ['Requirements', C('With the requirements'), 'name the entities', ['customers', 'restaurants', 'dishes', 'orders', 'riders', 'deliveries']],
      ['API', C('With the API'), 'each endpoint names its data', ['POST /v1/orders', 'GET …/menu']],
      ['Design', C('In the design'), 'the database, one reason', ['PostgreSQL', 'main tables']],
      ['Deep dives', C('And in the deep dives'), 'the details', ['indexes', 'copies', 'how the data splits']],
    ];
    let html = `<div style="position:absolute;left:60px;right:60px;top:92px;height:4px;border-radius:2px;background:rgba(255,255,255,.12)"></div><div id="bar" style="position:absolute;left:60px;top:92px;width:1380px;height:4px;border-radius:2px;background:var(--lilac);transform-origin:0 50%"></div>`;
    stops.forEach((s, i) => { const x = 60 + i * 360;
      html += `<div id="s${i}" style="position:absolute;left:${x}px;top:0;width:345px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">${i + 1}</div>
        <div class="dot" style="width:30px;height:30px;border-radius:50%;background:var(--card);border:4px solid rgba(255,255,255,.3);margin:32px 0 26px"></div>
        <div style="font:600 44px/1.1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${s[0]}</div>
        <div style="font:500 30px/1.25 var(--sans);color:var(--ink-2);margin:12px 0 26px">${s[2]}</div>
        <div id="c${i}" style="display:flex;flex-wrap:wrap;gap:10px">${s[3].map(x => `<span style="padding:10px 16px;border-radius:12px;background:var(--sunken);font:500 28px/1.2 var(--mono);color:#fff;white-space:nowrap">${x}</span>`).join('')}</div></div>`; });
    const card = S.mk(html, 'left:180px;top:270px;width:1560px;height:560px');
    S.rv(card, tB - .1, { panel: true, d: .8 });
    const bar = card.querySelector('#bar');
    S.each(t => { let k = 0; stops.forEach((s, i) => { if (t > s[1]) k = Math.max(k, i * 360 / 1380 + P(t, s[1], .6) * 360 / 1380); }); bar.style.transform = `scaleX(${Math.min(1, k + .02)})`; });
    stops.forEach((s, i) => { const e = card.querySelector('#s' + i), dot = e.querySelector('.dot');
      S.each(t => { const on = P(t, s[1] - .1, .4); e.style.opacity = .35 + .65 * on; dot.style.borderColor = on > .5 ? 'var(--lilac)' : 'rgba(255,255,255,.3)'; dot.style.background = on > .5 ? 'var(--lilac)' : 'var(--card)'; });
      [...card.querySelector('#c' + i).children].forEach((c, j) => K.show(S, c, s[1] + .3 + j * .25, { dy: 10 })); });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Each decision at its moment. Stop when the model serves the requirements.');
};
