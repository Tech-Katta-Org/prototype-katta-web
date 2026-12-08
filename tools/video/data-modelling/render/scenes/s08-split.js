SCENES['s08-split'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Splitting a database') - .2, 2.3), tB = C('Zotato is already split'), tC = C('Now suppose'), tD = C('Avoid keys that pile up');

  // ================================================== A: cheaper steps first
  {
    const steps = [['Indexes', 'for the busy queries', C('indexes, a cache')], ['A cache', 'reads that can be a little old', C('a cache')], ['Read replicas', 'reads, a moment behind', C('read replicas')], ['Partitions', 'old data, dropped by month', C('and partitions')]];
    let html = `${K.kick('CHEAPER STEPS FIRST', 'left:44px;top:40px')}`;
    steps.forEach((s, i) => { html += `<div id="s${i}" style="position:absolute;left:${44 + i * 40}px;top:${92 + i * 112}px;width:${1000 - i * 40}px;height:96px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:24px;padding:0 28px;white-space:nowrap">${K.tick(44)}<span style="font:600 38px/1 var(--sans)">${s[0]}</span><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">${s[1]}</span></div>`; });
    html += `<div id="sh" style="position:absolute;left:1120px;top:92px;width:336px;height:432px;border-radius:24px;border:3px dashed rgba(255,138,138,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px"><div style="font:600 40px/1.1 var(--sans);color:var(--alert)">Sharding</div><div style="font:500 26px/1.3 var(--sans);color:var(--ink-3)">expensive: joins, transactions and foreign keys stop at the edges</div></div>`;
    const card = S.mk(html, 'left:210px;top:225px;width:1500px;height:580px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    K.show(S, card.querySelector('#sh'), tA + .3, { dx: 20, dy: 0 });
    steps.forEach((s, i) => K.show(S, card.querySelector('#s' + i), s[2] - .2, { dx: -24, dy: 0 }));
  }

  // ================================================== B: regions
  {
    const reg = (id, name, sub, x) => `<div id="${id}" style="position:absolute;left:${x}px;top:110px;width:400px;height:250px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.12);padding:24px 28px">
      <div style="display:flex;align-items:center;gap:12px;font:600 38px/1 var(--sans)">${K.icon('globe', 36, 'var(--lilac-edge)')}${name}</div><div class="in" style="margin-top:26px;display:flex;flex-direction:column;gap:10px"></div></div>`;
    const item = (id, txt, col) => `<div id="${id}" style="padding:10px 16px;border-radius:12px;background:rgba(255,255,255,.06);font:500 23px/1.1 var(--mono);color:${col};white-space:nowrap">${txt}</div>`;
    const html = `${K.kick('THE FIRST SPLIT: REGIONS', 'left:44px;top:40px')}
      ${reg('va', 'Virginia', 'us-east', 44)}${reg('fr', 'Frankfurt', 'eu-central', 550)}${reg('mu', 'Mumbai', 'ap-south', 1056)}
      <svg width="1500" height="640" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="arc" d="M520 150 C 560 60, 640 60, 580 150" stroke="none" fill="none"/>
        <path id="x80" d="M550 250 L444 250" stroke="var(--alert)" stroke-width="4" stroke-dasharray="10 10" fill="none"/>
        <path id="cp" d="M550 310 L452 310" stroke="var(--sky)" stroke-width="4" fill="none" marker-end="url(#ac)"/><defs><marker id="ac" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--sky)"/></marker></defs></svg>
      <div id="ms" style="position:absolute;left:44px;top:430px">${K.pill(K.cross(32) + ' every read across the Atlantic: ~80 ms', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:30px;padding:8px 24px 8px 10px')}</div>
      <div id="hs" style="position:absolute;left:44px;top:500px">${K.pill(K.icon('route', 30, 'currentColor', 2) + ' afterwards: a copy for her history', 'var(--sky-edge)', 'rgba(61,181,255,.12)', 'font-size:30px;padding:10px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:215px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    $('va').querySelector('.in').innerHTML = item('i0', 'Casa Verde: orders', 'var(--rose-edge)') + item('i3', 'Priya: account', 'var(--sky-edge)');
    $('fr').querySelector('.in').innerHTML = item('i1', 'Bramble, London: orders', 'var(--rose-edge)') + item('i2', 'Priya’s London order', 'var(--sky-edge)');
    $('mu').querySelector('.in').innerHTML = item('i4', 'Mumbai restaurants', 'var(--ink-2)');
    ['va', 'fr', 'mu'].forEach((r, i) => K.show(S, $(r), tB + .3 + i * .2, { dy: 16 }));
    K.show(S, $('i4'), tB + 1, { dy: 8 });
    K.show(S, $('i0'), C('Casa Verde and its orders') - .1, { dy: 8 }); K.show(S, $('i1'), C("A London restaurant's") - .1, { dy: 8 });
    K.show(S, $('i2'), C('that order lives in Frankfurt') - .1, { dy: 8 }); K.lit(S, $('fr'), C('When Priya orders') - .1, C('Across the Atlantic'), 'sky');
    K.show(S, $('i3'), C('When Priya orders') - .1, { dy: 8 });
    const tX = C('Across the Atlantic'), tCp = C('Only a copy');
    S.each(t => { const k = P(t, tX, .4) * (1 - P(t, tCp, .4)); $('x80').style.opacity = k; });
    K.show(S, $('ms'), tX + .2, { dy: 10 }); K.draw(S, $('cp'), tCp, .7); K.show(S, $('hs'), tCp + .3, { dy: 10 });
  }

  // ================================================== C: a shard key inside Virginia
  {
    const html = `${K.kick('VIRGINIA · shard = hash(restaurant_id)', 'left:44px;top:40px')}
      ${[0, 1, 2, 3].map(i => `<div id="h${i}" style="position:absolute;left:${44 + i * 356}px;top:96px;width:336px;height:250px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.12);padding:22px 24px"><div style="font:600 32px/1 var(--mono)">shard ${i + 1}</div><div class="in" style="margin-top:20px;display:flex;flex-direction:column;gap:10px"></div></div>`).join('')}
      <div id="tx" style="position:absolute;left:44px;top:366px">${K.pill(K.tick(32) + ' items and payments carry restaurant_id too: one transaction, one shard', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:30px;padding:8px 24px 8px 10px')}</div>
      <div id="sc" style="position:absolute;left:44px;top:428px">${K.pill(K.icon('key', 30, 'currentColor', 2) + ' the schema changes: keys include restaurant_id · customer FK checked by the app', 'var(--warn)', 'rgba(255,170,92,.12)', 'font-size:28px;padding:10px 24px')}</div>
      <div id="fan" style="position:absolute;left:44px;top:490px">${K.pill(K.cross(32) + " Priya's history: ask every shard, merge", 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:30px;padding:8px 24px 8px 10px')}</div>
      <div id="cp" style="position:absolute;left:44px;top:552px">${K.pill(K.icon('layers', 30, 'currentColor', 2) + ' orders_by_customer: a copy keyed by customer, a few seconds behind', 'var(--sky-edge)', 'rgba(61,181,255,.12)', 'font-size:30px;padding:10px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:205px;width:1500px;height:630px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, out: tD - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const it = (id, txt, col) => `<div id="${id}" style="padding:8px 14px;border-radius:12px;background:rgba(255,255,255,.06);font:500 24px/1.1 var(--mono);color:${col};white-space:nowrap">${txt}</div>`;
    $('h1').querySelector('.in').innerHTML = it('cv', 'Casa Verde: live', 'var(--rose-edge)') + it('o1', '9101 + items + pay', '#fff');
    [0, 1, 2, 3].forEach(i => $('h' + i).querySelector('.in').insertAdjacentHTML('beforeend', it('p' + i, 'Priya · order', 'var(--sky-edge)')));
    const tK = C('Choose a shard key'), tBy = C('By restaurant'), tT = C('is still one transaction'), tS = C("But Priya's history"), tCp = C('So keep a smaller copy');
    [0, 1, 2, 3].forEach(i => K.show(S, $('h' + i), tC + .3 + i * .15, { dy: 16 }));
    K.show(S, $('cv'), tBy + .2, { dy: 8 }); K.lit(S, $('h1'), tBy + .2, tS, 'lilac'); K.show(S, $('o1'), C('Give the items and payments') - .1, { dy: 8 });
    K.show(S, $('tx'), tT - .1, { dy: 10 }); K.show(S, $('sc'), C('So the schema changes') - .1, { dy: 10 });
    [0, 1, 2, 3].forEach(i => { K.show(S, $('p' + i), tS + i * .15, { dy: 8 }); K.lit(S, $('p' + i), tS + .3, tCp + .5, 'alert'); });
    K.show(S, $('fan'), tS + .5, { dy: 10 }); K.show(S, $('cp'), tCp, { dy: 10 });
  }

  // ================================================== D: hot keys
  {
    const bars = (id, hs, hot) => `<div id="${id}" style="position:absolute;bottom:0;left:0;right:0;height:300px;display:flex;align-items:flex-end;gap:22px">${hs.map((h, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:10px"><div class="b" data-h="${h}" style="width:100%;height:${h}px;border-radius:14px 14px 6px 6px;background:${hot && i === 0 ? 'var(--alert)' : 'var(--lilac)'};opacity:.85;transform-origin:50% 100%"></div></div>`).join('')}</div>`;
    const html = `
      <div id="L" style="position:absolute;left:44px;top:40px;width:640px;height:520px">
        <div style="font:600 40px/1 var(--sans)">By city</div><div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin-top:12px">New York · Boston · Philadelphia · DC</div>
        <div style="position:absolute;left:0;right:0;top:120px;height:300px">${bars('bl', [280, 60, 50, 40], true)}</div>
        <div id="hot" style="position:absolute;left:0;top:450px;font:500 28px/1.2 var(--sans);color:var(--alert)">New York runs hot; the rest idle</div></div>
      <div id="R" style="position:absolute;left:816px;top:40px;width:640px;height:520px">
        <div style="font:600 40px/1 var(--sans)">By hash(restaurant_id)</div><div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin-top:12px">shards 1 · 2 · 3 · 4</div>
        <div style="position:absolute;left:0;right:0;top:120px;height:300px">${bars('br', [112, 108, 115, 110], false)}</div>
        <div id="ev" style="position:absolute;left:0;top:450px;font:500 28px/1.2 var(--sans);color:var(--ok)">spread evenly</div></div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tD - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tCity = C('By city'), tH = C('A hash of restaurant');
    K.show(S, $('L'), tD + .2, { dx: -20, dy: 0 }); K.show(S, $('R'), tH - .3, { dx: 20, dy: 0 });
    [['bl', tCity], ['br', tH]].forEach(([id, t0]) => [...$(id).querySelectorAll('.b')].forEach((b, i) => S.each(t => { b.style.transform = `scaleY(${P(t, t0 + i * .1, .7, ease.o3).toFixed(3)})`; })));
    K.show(S, $('hot'), C('runs hot') - .1, { dy: 10 }); K.show(S, $('ev'), C('spreads them evenly') - .1, { dy: 10 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Name the shard key, the queries it keeps on one shard, and the one it makes expensive.');
};
