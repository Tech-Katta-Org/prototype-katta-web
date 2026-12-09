SCENES['s09-sharded'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tHist = C("Priya's history is harder") - .15, tGl = C('A global index is kept') - .15, tPr = C('The price is the write') - .15, tRt = C('There are two routes') - .15;
  const tFin = C("Priya's history can be") - .3;

  // ============================================================ A: shards and indexes (figure)
  {
    const tLive = C("Casa Verde's live orders") - .1;
    const f = S.fig('ix-gsi', { in: 1.6, out: tRt - .3, maxH: 700, cy: 520, od: .5, map: K.stepmap([[1.65, 0, tHist - 1.7], [tHist, 1, tGl - tHist - .2], [tGl, 2, tPr - tGl - .2], [tPr, 3, 2.1]]) });
    const add = K.beside(S, f, 560), Y = 250;
    add(Y, 'sharded by<br>restaurant', 'each shard keeps a local index on its own rows', 'mute', 1.9, tLive - .1, 54);
    add(Y, 'live orders:<br>1 shard,<br>1 lookup', 'Casa Verde, restaurant 42', 'ok', tLive, tHist - .1, 54);
    add(Y, 'local index:<br>ask every shard', 'merge the answers; the slowest shard sets the time', 'alert', tHist, tGl - .1, 54);
    add(Y, 'global index:<br>1 lookup', 'sharded by customer_id: all of her entries in one place', 'ok', tGl, tPr - .1, 54);
    add(Y, 'each new order<br>touches 2 shards', 'the order\'s shard and the index\'s shard', 'alert', tPr, undefined, 54);
  }

  // ============================================================ B: two routes
  {
    const t1 = C('Update the index in the same') - .15, t2 = C('Or update it a moment later') - .15, tZ = C('Uber Eats takes the second') - .1;
    const box = (id, x, title, rows) => `<div id="${id}" style="position:absolute;left:${x}px;top:60px;width:720px;height:520px;border-radius:30px;background:var(--sunken);padding:44px 46px"><div style="font:600 52px/1.1 var(--sans);letter-spacing:-.03em">${title}</div>${rows.map(r => `<div style="display:flex;align-items:center;gap:18px;margin-top:30px;font:500 38px/1.2 var(--sans);color:var(--ink-2)">${K.icon(r[0], 40, r[0] === 'check' ? 'var(--ok)' : r[0] === 'cross' ? 'var(--alert)' : 'var(--ink-3)', 2.8)}<span>${r[1]}</span></div>`).join('')}<div class="zt" style="position:absolute;left:46px;bottom:40px;opacity:0">${K.chip('✓ Uber Eats takes this one', 'acc', 36)}</div></div>`;
    const html = box('b1', 44, 'Same transaction', [['check', 'the index is never behind'], ['cross', 'both shards in one transaction'], ['cross', 'slower writes']]) + box('b2', 796, 'A moment later', [['check', 'the order stays on its own shard'], ['check', 'fast write'], ['clock', 'the index is briefly behind']]) + `<div style="position:absolute;left:0;right:0;top:20px"></div>`;
    const card = S.mk(html, 'left:190px;top:230px;width:1540px;height:640px', S.main, 'card');
    S.rv(card, tRt, { tilt: true, d: .7, out: tFin - .3, od: .5 });
    const b1 = card.querySelector('#b1'), b2 = card.querySelector('#b2'), zt = b2.querySelector('.zt');
    S.each(t => {
      [[b1, t1], [b2, t2]].forEach(([e, t0]) => { const a = P(t, t0, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 30}px)`; });
      const z = P(t, tZ, .5, ease.o4); zt.style.opacity = z; b2.style.boxShadow = `inset 0 0 0 3px rgba(201,139,255,${z.toFixed(2)})`; b1.style.opacity *= 1 - .5 * z;
    });
  }

  // ============================================================ C: what each one means for Uber Eats
  {
    const tCV = C("Casa Verde's live orders", 1) - .25;
    const row = (id, y, title, sub, k, lag) => `<div id="${id}" style="position:absolute;left:44px;right:44px;top:${y}px;height:230px;border-radius:28px;background:var(--sunken);padding:34px 44px"><div style="font:600 52px/1.1 var(--sans);letter-spacing:-.03em">${title}</div>
      <div style="position:relative;margin-top:36px;height:60px"><div style="position:absolute;left:0;right:0;top:28px;height:4px;border-radius:2px;background:rgba(255,255,255,.2)"></div>
      <div style="position:absolute;left:0;top:6px;width:48px;height:48px;border-radius:50%;background:#fff"></div><div style="position:absolute;left:0;top:-30px;font:500 28px/1 var(--mono);color:var(--ink-3)">order placed</div>
      <div class="lg" style="position:absolute;left:${lag ? 0 : 0}px;top:6px;width:48px;height:48px;border-radius:50%;background:${k === 'warn' ? 'var(--warn)' : 'var(--ok)'}" data-lag="${lag}"></div>
      <div style="position:absolute;left:${lag + 70}px;top:-4px;font:600 44px/1.1 var(--sans);color:${k === 'warn' ? 'var(--warn)' : 'var(--ok)'};white-space:nowrap">${sub}</div></div></div>`;
    const html = row('r1', 40, "Priya's history", 'a few seconds behind: fine', 'warn', 520) + row('r2', 310, "Casa Verde's live orders", 'exact: its own shard', 'ok', 0);
    const card = S.mk(html, 'left:190px;top:250px;width:1540px;height:590px', S.main, 'card');
    S.rv(card, tFin, { tilt: true, d: .7, out: tipAt - .5, od: .4 });
    const r1 = card.querySelector('#r1'), r2 = card.querySelector('#r2'), l1 = r1.querySelector('.lg'), l2 = r2.querySelector('.lg');
    S.each(t => {
      const a = P(t, tFin + .1, .5, ease.o4), b = P(t, tCV, .5, ease.o4);
      r1.style.opacity = a; r1.style.transform = `translateY(${(1 - a) * 24}px)`; r2.style.opacity = b; r2.style.transform = `translateY(${(1 - b) * 24}px)`;
      l1.style.transform = `translateX(${(520 * P(t, tFin + .4, 1.6, ease.io2)).toFixed(1)}px)`; l2.style.transform = `translateX(0)`; l2.style.opacity = b;
      l2.style.boxShadow = `0 0 ${(16 * Math.abs(Math.sin(t * 3))).toFixed(0)}px rgba(117,208,121,.6)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Know which queries<br>ask every shard.');
};
