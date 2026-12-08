SCENES['s06-indexes'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Without an index') - .2, S.docked()), tB = C('So take each endpoint'), tC = C('Column order matters');

  // ================================================== A: a full scan
  {
    const N = 9;
    let rows = '';
    for (let i = 0; i < N; i++) rows += `<div style="height:44px;margin-bottom:10px;border-radius:10px;background:rgba(255,255,255,.06);display:flex;align-items:center;padding:0 20px;font:500 24px/1 var(--mono);color:var(--ink-3)">order ${9093 + i * 3} · restaurant ${[17, 42, 8, 42, 3, 51, 42, 26, 9][i]}</div>`;
    const html = `${K.kick('NO INDEX: READ EVERY ROW', 'left:44px;top:40px')}
      <div id="tb" style="position:absolute;left:44px;top:90px;width:640px;height:${N * 54}px;overflow:hidden">${rows}<div id="sw" style="position:absolute;left:0;right:0;top:0;height:44px;border-radius:10px;background:rgba(255,138,138,.25);border:2px solid var(--alert)"></div></div>
      <div id="ct" style="position:absolute;left:760px;top:120px;width:700px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3)">rows read, for one question</div>
        <div id="n" style="font:600 84px/1 var(--mono);color:#fff;margin-top:24px">0</div></div>
      <div id="tab" style="position:absolute;left:760px;top:330px">${K.who('tw', 'Casa Verde', 'asks every few seconds', 'rose', 'store', 'position:relative')}</div>
      <div id="sink" style="position:absolute;left:760px;top:470px">${K.pill('that would sink the database', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:32px;padding:12px 26px')}</div>`;
    const card = S.mk(html, 'left:210px;top:225px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const sw = $('sw'), n = $('n'), tH = C('With hundreds of millions');
    S.each(t => { const u = ((t - tA) % 1.6) / 1.6; sw.style.transform = `translateY(${(u * (N - 1) * 54).toFixed(1)}px)`;
      const k = P(t, tA + .5, tH - tA, ease.lin), big = P(t, tH, 1.2, ease.o3);
      const v = Math.round(big > 0 ? lerp(1200, 300000000, big) : lerp(0, 1200, k)); n.textContent = v.toLocaleString('en-US'); n.style.color = big > .3 ? 'var(--alert)' : '#fff'; });
    K.show(S, $('tab'), C("Casa Verde's tablet") - .1, { dx: 20, dy: 0 }); K.show(S, $('sink'), C('that would sink') - .1, { dy: 12 });
  }

  // ================================================== B: endpoint to index, and inside it
  {
    const keys = [['76', 'Dec 3'], ['77', 'Nov 28'], ['77', 'Dec 1'], ['77', 'Dec 3'], ['77', 'Dec 4'], ['78', 'Nov 30']];
    const html = `
      <div id="ep" style="position:absolute;left:44px;top:40px;width:1412px;height:110px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 30px;white-space:nowrap">
        <span style="font:600 34px/1 var(--mono);color:var(--sky-edge)">GET /v1/customers/77/orders</span><span style="font:500 34px/1 var(--mono);color:var(--ink-3)">→</span>
        <span id="ix" style="font:600 34px/1 var(--mono);color:var(--lilac-edge)">INDEX (customer_id, created_at)</span></div>
      <div id="fl" style="position:absolute;left:44px;top:176px;font:500 28px/1.3 var(--sans);color:var(--ink-2)">filters by customer · sorts by time</div>
      <div id="ls" style="position:absolute;left:44px;top:236px;width:620px">${keys.map((k, i) => `<div id="k${i}" style="height:52px;margin-bottom:8px;border-radius:12px;background:rgba(255,255,255,.06);border:2px solid transparent;display:flex;align-items:center;gap:30px;padding:0 22px;font:500 30px/1 var(--mono);color:${k[0] === '77' ? '#fff' : 'var(--ink-3)'}"><span>${k[0]}</span><span>${k[1]}</span></div>`).join('')}</div>
      <svg width="1500" height="640" style="position:absolute;left:0;top:0;overflow:visible"><path id="up" d="M690 520 L690 300" stroke="var(--lilac)" stroke-width="5" fill="none" marker-end="url(#ah)"/><defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--lilac)"/></marker></defs></svg>
      <div id="tg" style="position:absolute;left:740px;top:300px;width:700px;font:600 40px/1.2 var(--sans)">Priya's orders sit together, already in order</div>
      <div id="st" style="position:absolute;left:740px;top:440px">${K.pill(K.tick(34) + ' newest first: read 20, then stop', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:32px;padding:10px 26px 10px 12px')}</div>`;
    const card = S.mk(html, 'left:210px;top:220px;width:1500px;height:600px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, out: tC - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tPr = C("Priya's order history"), tOne = C('One index on customer'), tTo = C('Her orders sit together'), tR = C('reads her latest twenty');
    K.show(S, $('ix'), tOne - .1, { dx: 20, dy: 0 }); K.show(S, $('fl'), tPr, { dy: 10 }); K.lit(S, $('ep'), tPr, tTo, 'sky');
    K.show(S, $('ls'), tOne + .4, { dy: 16 });
    [1, 2, 3, 4].forEach(i => K.lit(S, $('k' + i), tTo + (4 - i) * .12, Infinity));
    K.show(S, $('tg'), tTo, { dx: 20, dy: 0 }); K.draw(S, $('up'), tR - .1, .7); K.show(S, $('st'), tR + .2, { dy: 12 });
  }

  // ================================================== C: column order, and the other endpoints
  {
    const row = (id, a, b, mark, top) => `<div id="${id}" style="position:absolute;left:44px;top:${top}px;width:1412px;height:100px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:26px;padding:0 30px;white-space:nowrap">${mark}<span style="font:500 32px/1 var(--mono);color:#fff;width:620px">${a}</span><span style="font:600 32px/1 var(--mono);color:var(--lilac-edge)">${b}</span></div>`;
    const html = `${K.kick('(customer_id, created_at)', 'left:44px;top:40px')}
      ${row('q0', 'WHERE customer_id = 77', 'uses it', K.tick(46), 84)}
      ${row('q1', 'every order placed today', 'no help', K.cross(46), 200)}
      ${K.kick('THE OTHER BUSY ENDPOINTS', 'left:44px;top:334px')}
      ${row('q2', 'live: placed, cooking, ready', '(restaurant_id, status)', K.icon('store', 40, 'var(--rose-edge)'), 380)}
      ${row('q3', 'the menu', 'dishes (restaurant_id)', K.icon('doc', 40, 'var(--ink-2)'), 496)}
      <div id="cost" style="position:absolute;left:44px;top:620px">${K.pill('each index: work on every write', 'var(--warn)', 'rgba(255,170,92,.12)', 'font-size:30px;padding:10px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:170px;width:1500px;height:700px', S.main, 'card');
    S.rv(card, tC - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('q0'), C('this index helps') - .2, { dx: -24, dy: 0 }); K.lit(S, $('q0'), C('names the customer') - .1, C('It does nothing'), 'ok');
    K.show(S, $('q1'), C('It does nothing') - .1, { dx: -24, dy: 0 }); K.lit(S, $('q1'), C('It does nothing') + .3, C("Casa Verde's live orders"), 'alert');
    K.show(S, $('q2'), C("Casa Verde's live orders") - .2, { dx: -24, dy: 0 }); K.show(S, $('q3'), C('The menu needs') - .2, { dx: -24, dy: 0 });
    K.show(S, $('cost'), C('But every index') - .1, { dy: 12 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'An index next to each busy endpoint. Say why its columns are in that order.');
};
