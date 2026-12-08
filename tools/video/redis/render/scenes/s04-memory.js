SCENES['s04-memory'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tOut = C('Now, memory runs out'), tBill = C('And count the bill early');

  // ================================================== A: expiry, on access and in the background
  {
    const tTouch = C('when someone touches them'), tBg = C('and in a background task'), tMany = C('many times a second');
    // [key, ttl label, expired?]
    const keys = [['sess:77', '20 min'], ['menu:42', '0 s', 1], ['otp:user:77', '41 min'], ['menu:7', '3 min'], ['menu:19', '0 s', 1], ['sess:12', '9 min'],
      ['cart:12', '2 h'], ['menu:3', '0 s', 1], ['sess:40', '15 min'], ['menu:88', '4 min'], ['sess:9', '0 s', 1], ['top:nyc', '6 h']];
    let g = '';
    keys.forEach(([k, ttl, x], i) => {
      const cx = 70 + (i % 4) * 320, cy = 150 + Math.floor(i / 4) * 120;
      g += `<div class="ky" style="position:absolute;left:${cx}px;top:${cy}px;width:296px;height:96px;border-radius:18px;background:var(--sunken);border:2px ${x ? 'dashed var(--alert)' : 'solid var(--line-2)'};padding:12px 20px">
        <div style="font:500 30px/1.2 var(--mono);color:#fff">${k}</div><div style="font:500 28px/1.2 var(--mono);color:${x ? 'var(--alert)' : 'var(--ink-3)'}">${x ? 'expired' : 'TTL ' + ttl}</div></div>`;
    });
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Any key can have an expiry</div>${g}
      <div id="l1" style="position:absolute;left:70px;top:530px;display:flex;align-items:center;gap:16px;font:500 32px/1.2 var(--mono);color:var(--peach-edge)">${K.icon('check', 36, 'currentColor', 2.4)}on access: GET menu:42 finds it expired, deletes it</div>
      <div id="l2" style="position:absolute;left:70px;top:530px;display:flex;align-items:center;gap:16px;font:500 32px/1.2 var(--mono);color:var(--peach-edge)">${K.icon('repeat', 36, 'currentColor', 2)}in the background: test a few random keys, many times a second</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, out: tOut - .3, od: .5, d: .8 });
    const ky = [...card.querySelectorAll('.ky')], $ = q => card.querySelector(q);
    // background sampler: every 0.45 s it picks 3 keys (fixed list, so the frame is a pure function of t)
    const picks = [[0, 7, 9], [4, 2, 11], [5, 10, 3], [8, 6, 1], [9, 0, 2], [3, 11, 5]];
    // when each expired key is removed: menu:42 on access, the others when the sampler first picks them
    const rm = keys.map(([, , x], i) => { if (!x) return Infinity; if (i === 1) return tTouch + 1.0; const j = picks.findIndex(p => p.includes(i)); return tBg + (j < 0 ? picks.length : j + 1) * .45; });
    S.each(t => {
      const k = Math.floor((t - tBg) / .45);
      ky.forEach((e, i) => {
        e.style.opacity = P(t, 2.4 + i * .06, .4) * (1 - .92 * P(t, rm[i], .4));
        const on = t >= tBg && k < picks.length && picks[k].includes(i);
        e.style.boxShadow = on ? '0 0 0 6px rgba(255,162,77,.35)' : '';
      });
      const g1 = P(t, tTouch, .3) * (1 - P(t, tTouch + .9, .3)); if (g1 > 0) ky[1].style.boxShadow = `0 0 0 ${(g1 * 10).toFixed(1)}px rgba(255,162,77,.4)`;
      $('#l1').style.opacity = P(t, tTouch, .4) * (1 - P(t, tBg - .3, .3)); $('#l2').style.opacity = P(t, tBg, .4);
    });
  }

  // ================================================== B: maxmemory and the eviction policy (the article's figure)
  S.fig('redis-evict', { in: tOut - .2, out: tBill - .3, maxW: 1640, cy: 525, od: .5,
    map: K.steps([[tOut - .2, 0], [C('and the eviction policy') - .2, 1], [C('The default is') - .2, 3], [C('For a cache') - .2, 2]]) });

  // ================================================== C: count the bill
  {
    const tMil = C('Two million carts'), tGb = C('about four gigabytes'), tOver = C('before overhead');
    const card = S.mk(`
      <div style="position:absolute;left:0;width:1400px;top:56px;text-align:center;font:600 52px/1 var(--sans);letter-spacing:-.03em">Count the bill early</div>
      <div id="sum" style="position:absolute;left:0;width:1400px;top:180px;text-align:center;font:600 76px/1 var(--mono);letter-spacing:-.02em"><span id="n1" style="color:#fff">2,000,000</span><span style="color:var(--ink-3)"> carts × </span><span id="n2">2 KB</span></div>
      <div id="eq" style="position:absolute;left:0;width:1400px;top:300px;text-align:center;font:600 150px/1 var(--mono);letter-spacing:-.04em;color:var(--peach-edge)">≈ <span id="gb">0</span> GB</div>
      <div id="ov" style="position:absolute;left:0;width:1400px;top:490px;display:flex;justify-content:center;gap:24px">${K.pill('+ overhead per key', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:32px;padding:12px 28px')}${K.pill('× each replica', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:32px;padding:12px 28px')}</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tBill - .2, { tilt: true, out: tipAt - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q);
    S.each(t => {
      $('#sum').style.opacity = P(t, tMil - .1, .5);
      const e = P(t, tGb - .9, 1.2, ease.o3); $('#eq').style.opacity = P(t, tGb - .9, .4); $('#gb').textContent = (4 * e).toFixed(e < 1 ? 1 : 0);
      const o = P(t, tOver, .5); $('#ov').style.opacity = o; $('#ov').style.transform = `translateY(${(1 - o) * 20}px)`;
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, 'For a cache: maxmemory<br>with allkeys-lru. Say what<br>happens at the limit.');
};
