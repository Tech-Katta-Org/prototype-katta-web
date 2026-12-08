SCENES['s07-copies'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('Store each fact once') - .2, S.docked()), tB = C('Some copies are worth keeping');

  // ================================================== A: normalised against denormalised
  {
    const html = `
      ${K.kick('NORMALISED', 'left:44px;top:40px')}${K.kick('DENORMALISED', 'left:780px;top:40px')}
      <div id="L" style="position:absolute;left:44px;top:84px;width:676px;height:470px">
        <div id="rr" style="position:absolute;left:0;top:0;width:676px;height:100px;border-radius:20px;background:var(--sunken);border:2px solid rgba(255,255,255,.12);display:flex;align-items:center;gap:24px;padding:0 26px;white-space:nowrap">
          <span style="font:500 26px/1 var(--mono);color:var(--lilac-edge)">restaurants 42</span><span class="nm" style="font:600 34px/1 var(--sans)">Casa Verde</span></div>
        ${[0, 1, 2, 3].map(i => `<div style="position:absolute;left:90px;top:${140 + i * 80}px;width:586px;height:64px;border-radius:16px;background:rgba(255,255,255,.05);display:flex;align-items:center;gap:20px;padding:0 22px;font:500 28px/1 var(--mono);color:var(--ink-2);white-space:nowrap">order ${9101 + i * 37} <span style="color:var(--ink-3)">→ restaurant_id 42</span></div>`).join('')}
        <svg width="100" height="470" style="position:absolute;left:0;top:0;overflow:visible"><path d="M44 100 V${140 + 3 * 80 + 32} ${[0, 1, 2, 3].map(i => `M44 ${172 + i * 80} H88`).join(' ')}" stroke="rgba(201,139,255,.6)" stroke-width="3" fill="none"/></svg></div>
      <div id="R" style="position:absolute;left:780px;top:84px;width:676px;height:470px">
        ${[0, 1, 2, 3].map(i => `<div id="d${i}" style="position:absolute;left:0;top:${i * 100}px;width:676px;height:84px;border-radius:18px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:20px;padding:0 24px;white-space:nowrap"><span style="font:500 28px/1 var(--mono);color:var(--ink-2)">order ${9101 + i * 37}</span><span class="nm" style="font:600 32px/1 var(--sans)">Casa Verde</span></div>`).join('')}
        <div id="two" style="position:absolute;left:0;top:461px">${K.pill(K.cross(32) + ' one restaurant, two names', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:30px;padding:8px 24px 8px 10px')}</div></div>
      <div id="ok" style="position:absolute;left:44px;top:545px">${K.pill(K.tick(32) + ' one row changes', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:30px;padding:8px 24px 8px 10px')}</div>`;
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:620px', S.main, 'card');
    S.rv(card, tA, { tilt: true, out: tB - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tD = C('Denormalised'), tRn = C('Now Casa Verde renames'), tN = C('Normalised, one row'), tE = C('every copy must change'), tMiss = C('Miss one');
    K.show(S, $('L'), tA + .2, { dx: -20, dy: 0 }); K.show(S, $('R'), tD - .2, { dx: 20, dy: 0 });
    const NEW = 'Casa Verde Pizzeria';
    const nm = $('rr').querySelector('.nm');
    S.each(t => { nm.textContent = t > tN ? NEW : 'Casa Verde'; nm.style.color = t > tN ? 'var(--ok)' : '#fff'; });
    K.lit(S, $('rr'), tN - .1, tB, 'ok'); K.show(S, $('ok'), tN + .3, { dy: 10 });
    [0, 1, 2, 3].forEach(i => { const e = $('d' + i), n = e.querySelector('.nm'); const at = tE + i * .35;
      S.each(t => { const done = i < 3 && t > at; n.textContent = done ? NEW : 'Casa Verde'; n.style.color = done ? 'var(--ok)' : (i === 3 && t > tMiss ? 'var(--alert)' : '#fff'); }); });
    K.lit(S, $('d3'), tMiss, Infinity, 'alert'); K.show(S, $('two'), tMiss + .2, { dy: 10 });
    S.each(t => { $('R').style.opacity = t < tD - .2 ? .0 : 1; });
  }

  // ================================================== B: copies worth keeping
  {
    const html = `
      <div id="fz" style="position:absolute;left:44px;top:40px">${K.pill(K.icon('lock', 30, 'currentColor', 2) + ' the price paid: history, frozen on purpose', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:30px;padding:12px 24px')}</div>
      ${K.kick("CASA VERDE'S RATING · 2,000 VIEWS A MINUTE", 'left:44px;top:128px')}
      <div id="w" style="position:absolute;left:44px;top:174px;width:1412px;height:116px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:24px;padding:0 30px;white-space:nowrap">
        <span style="font:600 34px/1 var(--sans);width:380px">Work it out each view</span><span style="font:500 26px/1 var(--mono);color:var(--ink-2)">6,000 reviews × 2,000</span><span style="margin-left:auto;font:600 32px/1 var(--mono);color:var(--alert)">12 million rows a minute</span></div>
      <div id="k" style="position:absolute;left:44px;top:310px;width:1412px;height:116px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:24px;padding:0 30px;white-space:nowrap">
        <span style="font:600 34px/1 var(--sans);width:380px">Keep it on the row</span><span style="font:500 26px/1 var(--mono);color:var(--ink-2)">restaurants 42 · rating 4.6</span><span style="margin-left:auto;font:600 32px/1 var(--mono);color:var(--ok)">2,000 rows a minute</span></div>
      <div id="up" style="position:absolute;left:520px;top:440px;font:500 28px/1 var(--mono);color:var(--ink-2)">+1 update per review, in the same transaction</div>
      <div id="ca" style="position:absolute;left:44px;top:500px">${K.pill(K.icon('bolt', 30, 'currentColor', 2) + ' or no copy: cache card:42 for a minute', 'var(--sky-edge)', 'rgba(61,181,255,.12)', 'font-size:30px;padding:12px 24px')}</div>`;
    const card = S.mk(html, 'left:210px;top:210px;width:1500px;height:610px', S.main, 'card');
    S.rv(card, tB - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const tW = C('Working it out'), tK = C("Keeping it on the restaurant's row");
    K.show(S, $('fz'), C('The price paid is history') - .1, { dy: 12 });
    K.show(S, $('w'), C("Casa Verde's rating") - .1, { dx: -20, dy: 0 }); K.lit(S, $('w'), C('six thousand reviews') - .1, tK, 'alert');
    K.show(S, $('k'), tK - .1, { dx: -20, dy: 0 }); K.lit(S, $('k'), tK + .2, C('Or skip the copy'), 'ok');
    K.show(S, $('up'), C('one extra update') - .1, { dy: 10 }); K.show(S, $('ca'), C('Or skip the copy') - .1, { dy: 12 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say “normalised, except…”, and name each copy with how it stays in step.');
};
