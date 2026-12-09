SCENES['s03-models'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Relational first') - .2, S.docked()), tB = C('A document database'), tC = C('A key-value store'), tD = C('A wide-column database'), tE = C('And a graph database');
  const head = (kind, db) => `<div style="position:absolute;left:44px;top:36px;display:flex;align-items:baseline;gap:22px;white-space:nowrap"><span style="font:600 50px/1 var(--sans);letter-spacing:-.03em">${kind}</span><span style="font:500 32px/1 var(--mono);color:var(--lilac-edge)">${db}</span></div>`;

  // ================================================== A: relational, one transaction
  {
    const html = `${head('Relational', 'PostgreSQL · tables, joins, transactions')}
      <div id="br" style="position:absolute;left:44px;top:130px;width:1412px;height:330px;border-radius:26px;border:3px dashed rgba(255,255,255,.18)">
        <div style="position:absolute;left:24px;top:-20px;padding:0 12px;background:var(--card);font:600 28px/36px var(--mono);color:var(--ink-3)">BEGIN</div>
        <div id="cm" style="position:absolute;right:24px;bottom:-20px;padding:0 12px;background:var(--card);font:600 28px/36px var(--mono);color:var(--ink-3)">COMMIT</div></div>
      ${K.tbl('o', 'orders', ['id', 'total'], [['9101', '2490']], { w: [110, 110], style: 'left:84px;top:180px' })}
      ${K.tbl('i', 'order_items', ['dish', 'qty', 'price'], [['9', '2', '1090'], ['14', '1', '310']], { w: [80, 60, 110], style: 'left:470px;top:180px' })}
      ${K.tbl('p', 'payments', ['id', 'order', 'amount'], [['501', '9101', '2490']], { w: [90, 110, 120], style: 'left:900px;top:180px' })}
      <div id="bolt" style="position:absolute;left:700px;top:96px;color:var(--alert)">${K.icon('bolt', 90, 'currentColor', 2)}</div>
      <div id="none" style="position:absolute;left:44px;top:492px">${K.pill(K.cross(34) + ' a crash halfway: none of them', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:32px;padding:10px 26px 10px 12px')}</div>
      <div id="money" style="position:absolute;left:800px;top:492px">${K.pill(K.icon('lock', 32, 'currentColor', 2) + ' money lives here', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:32px;padding:12px 26px')}</div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:590px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tPl = C('Placing order'), tW = C('writes the order'), tI = C('two items'), tP = C('and a payment'), tAll = C('all or nothing'), tCr = C('A crash halfway'), tNo = C('none of them'), tM = C("That's why money");
    K.show(S, $('br'), tPl - .2, { dy: 0 });
    [['o', [tW]], ['i', [tI, tI + .3]], ['p', [tP]]].forEach(([id, ts]) => { K.show(S, $(id), tPl, { dy: 14 });
      ts.forEach((t0, r) => { const row = $(`${id}-r${r}`); S.each(t => { const a = P(t, t0 - .1, .4), b = P(t, tCr + .2, .5, ease.io2) * (1 - P(t, tM - .3, .5));
        row.style.opacity = (a * (1 - .8 * b)).toFixed(3); row.style.color = b > .3 ? 'var(--alert)' : '#fff'; row.style.textDecoration = b > .5 ? 'line-through' : 'none'; }); }); });
    K.lit(S, $('br'), tAll - .1, tCr, 'lilac');
    S.each(t => { const k = P(t, tAll - .1, .4) * (1 - P(t, tCr, .3)); $('cm').style.color = k > .5 ? 'var(--lilac-edge)' : 'var(--ink-3)'; });
    K.show(S, $('bolt'), tCr - .1, { s: .4, dy: -20, out: tM - .3 });
    K.show(S, $('none'), tNo - .1, { dx: -20, dy: 0 }); K.show(S, $('money'), tM - .1, { dx: 20, dy: 0 });
  }

  // ================================================== B: document
  {
    const ln = (id, x, c = 'var(--ink-2)') => `<div id="${id}" style="font:500 30px/1.55 var(--mono);color:${c};white-space:pre;border-radius:10px;padding:0 12px;margin-left:-12px;border:2px solid transparent">${x}</div>`;
    const doc = (id, lines, st) => `<div id="${id}" style="position:absolute;${st};border-radius:20px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:16px 18px">${lines.map(x => `<div style="font:500 24px/1.5 var(--mono);color:var(--ink-2);white-space:pre">${x}</div>`).join('')}</div>`;
    const html = `${head('Document', 'MongoDB · one record, nested')}
      <div id="d" style="position:absolute;left:44px;top:130px;width:760px;height:410px;border-radius:24px;background:#14131B;border:1px solid rgba(255,255,255,.08);padding:24px 34px">
        ${ln('a0', '{"_id": 9101,', '#fff')}${ln('a1', ' "restaurant": "Casa Verde",')}
        <div id="its" style="border-radius:12px;border:2px solid transparent;padding:0 12px;margin-left:-12px">${ln('a2', ' "items": [')}${ln('a3', '   {"dish": "Margherita", "qty": 2},')}${ln('a4', '   {"dish": "Tiramisu", "qty": 1}],')}</div>
        ${ln('a5', ' "total_cents": 2490}')}</div>
      <div id="n0" style="position:absolute;left:850px;top:140px;display:flex;align-items:center;gap:16px;font:600 36px/1.1 var(--sans)">${K.tick(46)}one read, no join</div>
      <div id="n1" style="position:absolute;left:850px;top:222px;display:flex;align-items:center;gap:16px;font:600 36px/1.1 var(--sans)">${K.cross(46)}copies change everywhere</div>
      <div id="n2" style="position:absolute;left:850px;top:304px">${K.pill('size limit: 16 MiB a document', 'var(--warn)', 'rgba(255,170,92,.12)', 'font-size:30px;padding:10px 24px')}</div>
      <div id="rp" style="position:absolute;left:850px;top:390px;width:620px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em;margin-bottom:14px">RIDER PAPERS: SHAPES DIFFER</div>
        ${doc('r0', ['{"city": "Mumbai",', ' "scooter": true,', ' "licence": "…"}'], 'left:0;top:40px;width:296px')}
        ${doc('r1', ['{"city": "Paris",', ' "bicycle": true}'], 'left:310px;top:40px;width:296px')}</div>`;
    const card = S.mk(html, 'left:210px;top:205px;width:1500px;height:640px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('d'), C('stores the order') - .2, { dy: 16 }); K.lit(S, $('its'), C('with its items') - .1, C('One read') + 1.2);
    K.show(S, $('n0'), C('One read') - .1, { dx: 20, dy: 0 }); K.show(S, $('n1'), C('But copies') - .1, { dx: 20, dy: 0 });
    K.lit(S, $('a1'), C('But copies') - .1, C('a size limit') - .1, 'alert');
    K.show(S, $('n2'), C('a size limit') - .1, { dx: 20, dy: 0 });
    K.show(S, $('rp'), C('Use it when') - .1, { dy: 16 });
  }

  // ================================================== C: key-value cache
  {
    const html = `${head('Key-value', 'Redis · a value by its key')}
      ${K.box('api', 'API server', 'menu page', 'left:44px;top:200px;width:290px;height:150px')}
      <div id="kv" style="position:absolute;left:470px;top:150px;width:520px;height:250px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);padding:26px 30px">
        <div style="font:500 26px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">REDIS</div>
        <div style="display:flex;gap:18px;align-items:center;margin-top:30px;white-space:nowrap"><span id="key" style="padding:12px 20px;border-radius:14px;background:rgba(201,139,255,.16);font:600 38px/1 var(--mono);color:var(--lilac-edge)">menu:42</span><span style="font:500 34px/1 var(--mono);color:var(--ink-3)">→</span><span id="val" style="font:500 30px/1.2 var(--mono);color:var(--ink-2)">the menu page</span></div>
        <div id="del" style="font:500 30px/1 var(--mono);color:var(--alert);margin-top:30px">deleted · next read fills it again</div></div>
      <div id="pg" style="position:absolute;left:1120px;top:150px;width:340px;height:250px;border-radius:24px;background:rgba(61,220,151,.08);border:2px solid rgba(61,220,151,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:var(--mint-edge)">${K.icon('db', 70)}<div style="font:600 34px/1 var(--sans);color:#fff">PostgreSQL</div><div id="pr" style="font:500 28px/1 var(--mono);color:var(--ink-2)">Margherita 1090</div></div>
      <svg width="1500" height="640" style="position:absolute;left:0;top:0;overflow:visible"><path id="hit" d="M334 275 L470 275" stroke="var(--lilac)" stroke-width="5" fill="none"/></svg>
      <div id="fast" style="position:absolute;left:44px;top:390px">${K.pill(K.icon('bolt', 30, 'currentColor', 2) + ' in memory, very fast', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:30px;padding:10px 24px')}</div>
      ${K.who('sf', 'Sofia', 'Margherita → $11.50', 'rose', 'store', 'left:1000px;top:470px')}
      <div id="truth" style="position:absolute;left:470px;top:440px;font:500 28px/1.3 var(--sans);color:var(--ink-3);width:480px">the database stays the source of truth</div>`;
    const card = S.mk(html, 'left:210px;top:205px;width:1500px;height:640px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, out: tD - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tF = C('finds a value'), tV = C('very fast'), tM = C("Uber Eats keeps Casa Verde's menu"), tS = C('When Sofia changes'), tU = C('the database is updated'), tX = C('the cached menu is deleted');
    K.show(S, $('kv'), tF - .2, { dy: 16 }); K.show(S, $('api'), tM - .2, { dx: -20, dy: 0 }); K.draw(S, $('hit'), tM + .3, .5);
    K.lit(S, $('key'), C('under menu') - .1, tS);
    K.show(S, $('fast'), tV - .1, { dy: 12 });
    K.show(S, $('pg'), tS - .3, { dx: 20, dy: 0 }); K.show(S, $('sf'), tS - .1, { dy: 16 }); K.show(S, $('truth'), tU, { dy: 10 });
    S.each(t => { $('pr').textContent = t > tU ? 'Margherita 1150' : 'Margherita 1090'; $('pr').style.color = t > tU ? 'var(--ok)' : 'var(--ink-2)'; });
    K.lit(S, $('pg'), tU - .1, tX, 'ok');
    K.show(S, $('del'), tX, { dy: 8 });
    S.each(t => { const k = P(t, tX - .1, .4); $('key').style.textDecoration = k > .5 ? 'line-through' : 'none'; $('key').style.color = k > .5 ? 'var(--alert)' : 'var(--lilac-edge)'; $('val').style.opacity = 1 - .75 * k; });
  }

  // ================================================== D: wide-column
  {
    const times = ['01:02:04', '01:02:08', '01:02:12', '01:02:16', '01:02:20'];
    const html = `${head('Wide-column', 'Cassandra · partitions, sorted inside')}
      <div style="position:absolute;left:44px;top:140px;font:500 28px/1 var(--mono);color:var(--ink-3)">partition key: (rider, day)</div>
      <div id="pt" style="position:absolute;left:44px;top:190px;width:1412px;height:170px;border-radius:24px;background:var(--sunken);border:2px solid rgba(163,230,53,.45);padding:22px 28px">
        <div style="font:600 32px/1 var(--mono);color:var(--lime-edge)">Leo · rider 12 · 2026-12-04</div>
        <div id="cells" style="position:relative;display:flex;gap:14px;margin-top:26px">${times.map((x, i) => `<span id="c${i}" style="padding:12px 18px;border-radius:14px;background:rgba(255,255,255,.07);font:500 30px/1 var(--mono);color:#fff">${x}</span>`).join('')}
          <span id="cn" style="padding:12px 18px;border-radius:14px;background:rgba(163,230,53,.18);border:2px solid var(--lime);font:600 30px/1 var(--mono);color:var(--lime-edge)">01:02:24</span></div></div>
      <div id="srt" style="position:absolute;left:44px;top:388px;font:500 30px/1 var(--mono);color:var(--ink-2)">clustering column: time · oldest → newest</div>
      <div id="cheap" style="position:absolute;left:44px;top:450px">${K.pill(K.tick(34) + ' a new ping: a cheap write at the end', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:32px;padding:10px 26px 10px 12px')}</div>`;
    const card = S.mk(html, 'left:210px;top:230px;width:1500px;height:580px', S.main, 'card');
    S.rv(card, tD - .1, { tilt: true, out: tE - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tG = C("groups Leo's pings"), tSo = C('sorted by time'), tN = C('A new ping');
    times.forEach((x, i) => K.show(S, $('c' + i), tG + i * .18, { dx: 16, dy: 0 }));
    K.show(S, $('srt'), tSo - .1, { dy: 10 });
    K.show(S, $('cn'), tN, { dx: 60, dy: 0, d: .7 }); K.show(S, $('cheap'), C('a cheap write') - .1, { dy: 12 });
  }

  // ================================================== E: graph
  {
    const N = [['pr', 'Priya', 230, 300, 'sky'], ['cv', 'Casa Verde', 620, 170, 'rose'], ['tm', 'Tom', 620, 430, 'sky'], ['ph', 'Pho 88', 1010, 300, 'rose']];
    const html = `${head('Graph', 'Neo4j · nodes and relationships')}
      <svg width="1500" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <path id="e0" d="M300 280 L540 190" stroke="var(--lilac)" stroke-width="4" fill="none"/>
        <path id="e1" d="M690 430 L640 220" stroke="var(--lilac)" stroke-width="4" fill="none"/>
        <path id="e2" d="M700 420 L940 320" stroke="var(--lilac)" stroke-width="4" fill="none"/></svg>
      ${N.map(n => `<div id="${n[0]}" style="position:absolute;left:${n[2] - 110}px;top:${n[3] - 40}px;width:220px;height:80px;border-radius:40px;background:var(--sunken);border:2px solid rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font:600 32px/1 var(--sans);color:${n[4] === 'sky' ? 'var(--sky-edge)' : 'var(--rose-edge)'}">${n[1]}</div>`).join('')}
      <div id="hops" style="position:absolute;left:44px;top:520px;font:500 30px/1 var(--mono);color:var(--ink-2)">walks relationships, many hops deep</div>
      <div id="nn" style="position:absolute;left:1140px;top:120px">${K.pill('Uber Eats: not needed', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:32px;padding:12px 26px')}</div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tE - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tW = C('walks relationships'), tH = C('many hops deep');
    N.forEach((n, i) => K.show(S, $(n[0]), tE + .2 + i * .15, { s: .8, dy: 0 }));
    [0, 1, 2].forEach(i => K.draw(S, $('e' + i), tW + i * .35, .45));
    K.show(S, $('hops'), tH - .2, { dy: 10 });
    K.show(S, $('nn'), C("Uber Eats doesn't need one") - .1, { dx: 20, dy: 0 });
    S.each(t => { const k = P(t, C("Uber Eats doesn't need one"), .5); card.querySelector('svg').style.opacity = 1 - .5 * k; });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'PostgreSQL, with one reason. Another store only for a named job.');
};
