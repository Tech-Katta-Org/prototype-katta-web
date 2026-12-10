SCENES['s05-relations'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('One to many') - .2, S.docked()), tB = C('Many to many'), tC = C('One to one is rare'), tD = C('Then let the database');
  const head = (t, sub) => `<div style="position:absolute;left:44px;top:36px;display:flex;align-items:baseline;gap:22px;white-space:nowrap"><span style="font:600 50px/1 var(--sans);letter-spacing:-.03em">${t}</span><span style="font:500 30px/1 var(--mono);color:var(--lilac-edge)">${sub}</span></div>`;
  const svg = paths => `<svg width="1500" height="640" style="position:absolute;left:0;top:0;overflow:visible">${paths}</svg>`;

  // ================================================== A: one to many
  {
    const html = `${head('One to many', 'the many side holds the id')}
      ${K.tbl('r', 'restaurants', ['id', 'name'], [['42', 'Casa Verde']], { w: [80, 230], fs: 34, style: 'left:44px;top:170px' })}
      ${K.tbl('d', 'dishes', ['id', 'restaurant_id', 'name'], [['9', '42', 'Margherita'], ['14', '42', 'Tiramisu']], { w: [70, 250, 230], fs: 34, style: 'left:760px;top:170px' })}
      ${svg(`<path id="a0" d="M470 268 C 600 268, 640 290, 860 292" stroke="var(--lilac)" stroke-width="4" fill="none"/><path id="a1" d="M470 268 C 600 268, 640 350, 860 352" stroke="var(--lilac)" stroke-width="4" fill="none"/>`)}
      <div id="nt" style="position:absolute;left:44px;top:450px;font:500 32px/1.3 var(--sans);color:var(--ink-2)">Casa Verde has many dishes; each dish points back with <span style="font-family:var(--mono);color:var(--lilac-edge)">restaurant_id</span></div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:580px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tM = C('has many dishes'), tH = C("holds the restaurant's id");
    K.show(S, $('r'), tA + .3, { dx: -20, dy: 0 }); K.show(S, $('d'), tM - .2, { dx: 20, dy: 0 });
    K.lit(S, $('d-r0c1'), tH - .1); K.lit(S, $('d-r1c1'), tH + .1);
    K.draw(S, $('a0'), tH, .5); K.draw(S, $('a1'), tH + .2, .5); K.show(S, $('nt'), tH + .4, { dy: 12 });
  }

  // ================================================== B: many to many
  {
    const html = `${head('Many to many', 'a table of its own')}
      ${K.tbl('o', 'orders', ['id'], [['9101'], ['9102']], { w: [110], fs: 34, style: 'left:44px;top:190px' })}
      ${K.tbl('x', 'order_items', ['order_id', 'dish_id', 'qty', 'price'], [['9101', '9', '2', '1090'], ['9101', '14', '1', '310'], ['9102', '9', '1', '1090']], { w: [150, 130, 70, 110], fs: 34, style: 'left:390px;top:150px' })}
      ${K.tbl('d', 'dishes', ['id', 'name'], [['9', 'Margherita'], ['14', 'Tiramisu']], { w: [70, 220], fs: 34, style: 'left:1090px;top:190px' })}
      ${svg(`<path id="b0" d="M200 290 L390 290" stroke="var(--sky)" stroke-width="4" fill="none"/><path id="b1" d="M200 350 L390 410" stroke="var(--sky)" stroke-width="4" fill="none"/>
             <path id="b2" d="M970 290 L1090 290" stroke="var(--rose)" stroke-width="4" fill="none"/><path id="b3" d="M970 350 L1090 350" stroke="var(--rose)" stroke-width="4" fill="none"/>`)}
      <div id="nt" style="position:absolute;left:44px;top:480px;font:500 32px/1.3 var(--sans);color:var(--ink-2)">one row for each pair, with its <span style="font-family:var(--mono);color:var(--lilac-edge)">qty</span> and <span style="font-family:var(--mono);color:var(--lilac-edge)">price</span> · key (order_id, dish_id)</div>`;
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('o'), C('an order holds') - .2, { dx: -20, dy: 0 }); K.show(S, $('d'), C('and a dish is in') - .2, { dx: 20, dy: 0 });
    const tT = C('That needs a table'), tR = C('with one row for each pair');
    K.show(S, $('x'), tT - .1, { dy: 18 }); [0, 1, 2, 3].forEach(i => K.draw(S, $('b' + i), tT + .3 + i * .15, .4));
    [0, 1, 2].forEach(i => K.lit(S, $('x-r' + i), tR + i * .3, C('and its quantity') + 1.4));
    K.show(S, $('nt'), C('and its quantity') - .1, { dy: 12 });
  }

  // ================================================== C: one to one
  {
    const html = `${head('One to one', 'rare: maybe just columns?')}
      ${K.tbl('o', 'orders', ['id', 'status'], [['9101', 'delivered']], { w: [110, 190], fs: 34, style: 'left:44px;top:190px' })}
      ${K.tbl('v', 'deliveries', ['order_id', 'rider_id', 'picked_up_at'], [['9101', '12', '00:52']], { w: [150, 140, 220], fs: 34, style: 'left:760px;top:190px' })}
      ${svg(`<path id="c0" d="M440 290 L760 290" stroke="var(--lilac)" stroke-width="4" fill="none"/>`)}
      <div id="ds" style="position:absolute;left:760px;top:400px">${K.pill(K.icon('server', 30, 'currentColor', 2) + ' written by another service: Dispatch', 'var(--lime-edge)', 'rgba(163,230,53,.12)', 'font-size:30px;padding:12px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:230px;width:1500px;height:560px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, out: tD - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('o'), tC + .2, { dx: -20, dy: 0 });
    const tK = C('Uber Eats keeps deliveries apart');
    K.show(S, $('v'), tK - .2, { dx: 20, dy: 0 }); K.draw(S, $('c0'), tK, .5); K.show(S, $('ds'), C('because another service') - .1, { dy: 14 });
  }

  // ================================================== D: constraints
  {
    const rows = [
      ['INSERT order · restaurant_id 999', 'FOREIGN KEY', 'no such restaurant', C('A foreign key refuses')],
      ['INSERT payment · pay_8Kq2…, again', 'UNIQUE', 'one payment per reference', C('A unique constraint')],
      ['UPDATE dish 9 · price_cents −500', 'CHECK > 0', 'whichever service sent it', C('A check refuses')],
    ];
    let html = K.kick('BAD WRITES, STOPPED AT THE DATABASE', 'left:44px;top:40px');
    rows.forEach((r, i) => { html += `<div id="w${i}" style="position:absolute;left:44px;top:${90 + i * 130}px;width:1412px;height:112px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 30px;white-space:nowrap">
      ${K.cross(48)}<span style="font:500 32px/1 var(--mono);color:#fff;width:800px;overflow:hidden">${r[0]}</span>
      <span style="font:600 32px/1 var(--mono);color:var(--alert)">${r[1]}</span><span style="font:500 26px/1 var(--sans);color:var(--ink-3)">${r[2]}</span></div>`; });
    html += `<div id="ct" style="position:absolute;left:44px;top:494px">${K.pill(K.icon('db', 32, 'currentColor', 2) + " PostgreSQL doesn't index a foreign key's column: add it yourself", 'var(--warn)', 'rgba(255,170,92,.12)', 'font-size:30px;padding:12px 26px')}</div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:580px', S.main, 'card');
    S.rv(card, tD - .1, { tilt: true, d: .8 });
    rows.forEach((r, i) => { const e = card.querySelector('#w' + i); K.show(S, e, r[3] - .2, { dx: -30, dy: 0 }); K.lit(S, e, r[3] + .4, i < 2 ? rows[i + 1][3] - .1 : C('One catch'), 'alert'); });
    K.show(S, card.querySelector('#ct'), C('One catch') - .1, { dy: 14 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'A table for every many-to-many. Name the constraints that protect money.');
};
