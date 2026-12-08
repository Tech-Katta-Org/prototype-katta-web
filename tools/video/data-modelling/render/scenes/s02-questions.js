SCENES['s02-questions'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('A schema is an answer') - .2, S.docked()), tB = C('Three things decide');

  // ================================================== A: the questions the app asks
  {
    const rows = [
      ['Priya', 'sky', 'Place my order', '~12 a second', 'all or nothing', C('Priya places an order')],
      ['Casa Verde', 'rose', 'My live orders?', 'every few seconds', 'fresh', C("Casa Verde's tablet asks")],
      ['Everyone', 'mist', 'The menu', 'busiest read', 'a minute old is fine', C('Everyone reads the menu')],
      ['Leo', 'lime', 'Here is my location', 'every 4 seconds', 'losing one is fine', C("Leo's app sends")],
    ];
    const col = { sky: 'var(--sky-edge)', rose: 'var(--rose-edge)', mist: 'var(--mist-edge)', lime: 'var(--lime-edge)' };
    const w = [250, 420, 330, 380];
    let html = `<div style="position:absolute;left:44px;top:36px;display:flex;gap:16px;font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">${['WHO ASKS', 'THE QUESTION', 'HOW OFTEN', 'HOW FRESH'].map((x, j) => `<div style="width:${w[j]}px">${x}</div>`).join('')}</div>`;
    rows.forEach((r, i) => { html += `<div id="r${i}" style="position:absolute;left:28px;right:28px;top:${92 + i * 112}px;height:96px;border-radius:20px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:16px;padding:0 16px">
      <div style="width:${w[0]}px;font:600 36px/1 var(--sans);color:${col[r[1]]}">${r[0]}</div>
      <div style="width:${w[1]}px;font:500 34px/1.1 var(--sans);color:#fff">${r[2]}</div>
      <div style="width:${w[2]}px;font:500 30px/1 var(--mono);color:var(--ink-2)">${r[3]}</div>
      <div style="width:${w[3]}px;font:500 30px/1.1 var(--sans);color:var(--ink-2)">${r[4]}</div></div>`; });
    html += `<div id="q" style="position:absolute;left:44px;top:552px;font:500 30px/1 var(--sans);color:var(--ink-3)">Who asks · how often · how fresh must the answer be?</div>`;
    const card = S.mk(html, 'left:200px;top:210px;width:1520px;height:610px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('q'), C('Who asks') - .1, { dy: 10 });
    rows.forEach((r, i) => { K.show(S, $('r' + i), r[5] - .2, { dx: -30, dy: 0 }); K.lit(S, $('r' + i), r[5], i < 3 ? rows[i + 1][5] - .1 : tB - .3, 'lilac'); });
  }

  // ================================================== B: three deciders, and the size
  {
    const tR = C('Reads against writes'), tT = C('What must change together'), tS = C('And size'), tM = C('A million orders'), tOne = C('One server holds that'), tF = C('But fifty thousand riders'), tD = C("That's a different problem");
    const chip = (id, ic, t, sub) => `<div id="${id}" style="flex:1;height:150px;border-radius:24px;background:var(--sunken);border:2px solid transparent;padding:30px 30px;white-space:nowrap">
      <div style="display:flex;gap:14px;align-items:center;font:600 36px/1.1 var(--sans);letter-spacing:-.02em"><span style="color:var(--lilac-edge);display:flex">${K.icon(ic, 38)}</span>${t}</div><div style="font:500 26px/1.25 var(--mono);color:var(--ink-3);margin-top:16px">${sub}</div></div>`;
    const html = `
      <div style="position:absolute;left:40px;right:40px;top:36px;display:flex;gap:24px">
        ${chip('k0', 'scale', 'Reads vs writes', 'menu: read all day')}
        ${chip('k1', 'lock', 'Changes together', 'order + items + payment')}
        ${chip('k2', 'layers', 'Size', 'rows × bytes')}</div>
      <div id="m1" style="position:absolute;left:40px;right:40px;top:230px;height:150px;border-radius:24px;background:var(--sunken);border:2px solid transparent;padding:0 36px;display:flex;align-items:center;gap:26px;white-space:nowrap">
        <span style="font:600 40px/1 var(--mono)">1,000,000 orders/day</span><span style="font:500 36px/1 var(--mono);color:var(--ink-3)">×</span>
        <span style="font:600 40px/1 var(--mono)">~1 KB</span><span style="font:500 36px/1 var(--mono);color:var(--ink-3)">≈</span>
        <span style="font:600 40px/1 var(--mono);color:var(--lilac-edge)">~365 GB a year</span>
        <span id="ok1" style="margin-left:auto;display:flex;align-items:center;gap:14px;font:500 30px/1 var(--sans);color:var(--ok)">${K.tick(46)} one server</span></div>
      <div id="m2" style="position:absolute;left:40px;right:40px;top:400px;height:150px;border-radius:24px;background:var(--sunken);border:2px solid transparent;padding:0 36px;display:flex;align-items:center;gap:26px;white-space:nowrap">
        <span style="font:600 40px/1 var(--mono)">50,000 riders</span><span style="font:500 36px/1 var(--mono);color:var(--ink-3)">÷</span>
        <span style="font:600 40px/1 var(--mono)">a ping every 4 s</span><span style="font:500 36px/1 var(--mono);color:var(--ink-3)">=</span>
        <span style="font:600 40px/1 var(--mono);color:var(--alert)">12,500 writes/s</span>
        <span id="ok2" style="margin-left:auto;font:500 30px/1 var(--sans);color:var(--alert)">a different problem</span></div>`;
    const card = S.mk(html, 'left:200px;top:215px;width:1520px;height:590px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    [[tR, tT], [tT, tS], [tS, tM]].forEach(([a, b], i) => { K.show(S, $('k' + i), a - .2, { dy: 16 }); K.lit(S, $('k' + i), a, b - .1); });
    K.show(S, $('m1'), tM - .2, { dx: -30, dy: 0 }); K.show(S, $('ok1'), tOne - .1, { dx: 20, dy: 0 }); K.lit(S, $('m1'), tOne - .1, tF - .1, 'ok');
    K.show(S, $('m2'), tF - .2, { dx: -30, dy: 0 }); K.show(S, $('ok2'), tD - .1, { dx: 20, dy: 0 }); K.lit(S, $('m2'), tD - .1, Infinity, 'alert');
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'List the main questions. One size estimate before anyone says sharding.');
};
