SCENES['s04-tables'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Each entity becomes') - .2, S.docked()), tB = C('Money goes in'), tC = C('And the order item keeps'), tD = C('Every table needs');
  const row = (id, l, r, mark, st) => `<div id="${id}" style="position:absolute;${st};height:110px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 30px;white-space:nowrap">${mark}<span style="font:600 38px/1 var(--mono)">${l}</span><span style="font:500 30px/1.1 var(--sans);color:var(--ink-2)">${r}</span></div>`;

  // ================================================== A: entities become tables
  {
    const names = ['customers', 'restaurants', 'dishes', 'orders', 'order_items', 'payments', 'riders', 'deliveries'];
    const cols = [['id', 'PK'], ['customer_id', 'FK'], ['restaurant_id', 'FK'], ['status', ''], ['total_cents', ''], ['created_at', 'UTC']];
    const html = `${K.kick('ENTITIES → TABLES', 'left:44px;top:40px')}
      <div style="position:absolute;left:44px;top:96px;width:600px;display:flex;flex-wrap:wrap;gap:16px">${names.map((n, i) => `<div id="n${i}" style="padding:16px 22px;border-radius:16px;background:var(--sunken);border:2px solid transparent;font:600 32px/1 var(--mono);color:${n === 'orders' ? 'var(--lilac-edge)' : '#fff'}">${n}</div>`).join('')}</div>
      <div id="ot" style="position:absolute;left:740px;top:40px;width:716px;height:500px;border-radius:24px;background:var(--sunken);border:2px solid rgba(201,139,255,.45);padding:26px 34px">
        <div style="font:600 34px/1 var(--mono);color:var(--lilac-edge);margin-bottom:22px">orders</div>
        ${cols.map((c, i) => `<div id="c${i}" style="display:flex;justify-content:space-between;align-items:center;height:66px;border-top:1.5px solid rgba(255,255,255,.08);font:500 34px/1 var(--mono);color:#fff">${c[0]}<span style="font:500 26px/1 var(--mono);color:var(--ink-3)">${c[1]}</span></div>`).join('')}</div>`;
    const card = S.mk(html, 'left:210px;top:225px;width:1500px;height:580px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    names.forEach((n, i) => K.show(S, $('n' + i), tA + .3 + i * .14, { dy: 14, s: .9 }));
    const tCol = C('only the columns'), tR = C('screens and rules');
    K.show(S, $('ot'), tCol - .3, { dx: 30, dy: 0 }); K.lit(S, $('n3'), tCol - .3);
    cols.forEach((c, i) => K.show(S, $('c' + i), tCol + i * .2, { dx: 16, dy: 0 }));
  }

  // ================================================== B: money and time
  {
    const html = `${K.kick('MONEY', 'left:44px;top:40px')}
      ${row('m0', 'price_cents 1090', 'whole cents', K.tick(48), 'left:44px;top:84px;width:700px')}
      ${row('m1', 'numeric 10.90', 'exact decimal', K.tick(48), 'left:44px;top:212px;width:700px')}
      ${row('m2', 'float 10.9', 'stored as an approximation', K.cross(48), 'left:44px;top:340px;width:700px')}
      ${K.kick('TIME', 'left:800px;top:40px')}
      <div id="ut" style="position:absolute;left:800px;top:84px;width:656px;height:240px;border-radius:22px;background:var(--sunken);border:2px solid transparent;padding:28px 32px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3)">created_at</div>
        <div style="font:600 46px/1 var(--mono);margin-top:22px">2026-12-04 00:30 <span style="color:var(--lilac-edge)">UTC</span></div>
        <div style="font:500 30px/1 var(--sans);color:var(--ink-2);margin-top:26px">= 7:30 pm in New York</div></div>
      <div id="rg" style="position:absolute;left:800px;top:350px;display:flex;gap:14px">${['Virginia', 'Frankfurt', 'Mumbai'].map(x => `<div style="padding:16px 20px;border-radius:16px;background:var(--sunken);text-align:center"><div style="font:600 30px/1 var(--sans)">${x}</div><div style="font:500 24px/1 var(--mono);color:var(--ok);margin-top:10px">00:30 UTC</div></div>`).join('')}</div>`;
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:520px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tT = C('Times go in UTC');
    K.show(S, $('m0'), C('whole cents') - .2, { dx: -20, dy: 0 }); K.show(S, $('m1'), C('an exact decimal') - .2, { dx: -20, dy: 0 }); K.show(S, $('m2'), C('never a floating-point') - .1, { dx: -20, dy: 0 });
    K.lit(S, $('m2'), C('never a floating-point') + .2, tT, 'alert');
    K.show(S, $('ut'), tT - .1, { dx: 20, dy: 0 }); K.lit(S, $('ut'), tT + .2, Infinity);
    K.show(S, $('rg'), C('three regions agree') - .1, { dy: 14 });
  }

  // ================================================== C: the price paid
  {
    const html = `${K.kick('MENU · dishes', 'left:44px;top:40px')}
      <div id="mn" style="position:absolute;left:44px;top:90px;width:600px;height:220px;border-radius:24px;background:var(--sunken);border:2px solid transparent;padding:30px 34px">
        <div style="font:600 40px/1 var(--sans)">Margherita</div><div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin-top:12px">dish 9 · Casa Verde</div>
        <div style="display:flex;align-items:baseline;gap:20px;margin-top:30px"><span id="old" style="font:600 52px/1 var(--mono)">$10.90</span><span id="new" style="font:600 52px/1 var(--mono);color:var(--rose-edge)">→ $11.50</span></div></div>
      ${K.who('sf', 'Sofia', 'raises the price', 'rose', 'store', 'left:44px;top:340px')}
      ${K.kick('ORDER 9101 · order_items', 'left:760px;top:40px')}
      ${K.tbl('oi', 'order_items', ['order', 'dish', 'qty', 'price_cents'], [['9101', '9', '2', '1090'], ['9101', '14', '1', '310']], { w: [110, 80, 60, 190], fs: 34, style: 'left:760px;top:90px' })}
      <div id="lk" style="position:absolute;left:760px;top:360px;width:650px">${K.pill(K.icon('lock', 30, 'currentColor', 2) + ' the price paid, frozen: still $10.90', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:30px;padding:12px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:240px;width:1500px;height:500px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, out: tD - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tR = C('raises the Margherita'), tStill = C('must still say');
    K.lit(S, $('oi-r0c3'), C('keeps the price paid') - .1, tR);
    K.show(S, $('mn'), tR - .5, { dy: 16 }); K.show(S, $('sf'), tR - .3, { dy: 16 }); K.show(S, $('new'), C('to $11.50') - .1, { dx: -14, dy: 0 });
    S.each(t => { const k = P(t, C('to $11.50'), .4); $('old').style.color = k > .5 ? 'var(--ink-3)' : '#fff'; $('old').style.textDecoration = k > .5 ? 'line-through' : 'none'; });
    K.lit(S, $('oi-r0'), tStill - .1, Infinity, 'lilac'); K.show(S, $('lk'), tStill, { dy: 14 });
  }

  // ================================================== D: primary keys
  {
    const html = `${K.kick('PRIMARY KEY: NEVER CHANGES', 'left:44px;top:40px')}
      ${row('k0', 'id 9101', 'a number from a sequence', K.tick(48), 'left:44px;top:90px;width:1412px')}
      ${row('k1', 'id 0193f2a4-7c1e-…', 'a UUID any region can create', K.tick(48), 'left:44px;top:218px;width:1412px')}
      <div id="k2" style="position:absolute;left:44px;top:346px;width:1412px;height:110px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 30px;white-space:nowrap">${K.cross(48)}<span style="font:600 38px/1 var(--mono)">key = <span id="em">priya@example.com</span></span><span id="ch" style="font:500 30px/1.1 var(--sans);color:var(--alert)">customers change their email</span></div>
      <div id="uq" style="position:absolute;left:44px;top:480px">${K.pill('email: an ordinary column, UNIQUE', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:32px;padding:12px 26px')}</div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tD - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tE = C('Never a business value'), tCh = C('because customers change');
    K.show(S, $('k0'), C('Use one the system') - .1, { dx: -20, dy: 0 }); K.show(S, $('k1'), C('or a UUID') - .1, { dx: -20, dy: 0 });
    K.show(S, $('k2'), tE - .1, { dx: -20, dy: 0 }); K.show(S, $('ch'), tCh - .1, { dx: 16, dy: 0 }); K.lit(S, $('k2'), tCh, Infinity, 'alert');
    S.each(t => { $('em').textContent = t > tCh + .6 ? 'priya.n@example.com' : 'priya@example.com'; });
    K.show(S, $('uq'), C('Keep those as ordinary') - .1, { dy: 14 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Write the tables that matter, with their keys. Say how money is stored.');
};
