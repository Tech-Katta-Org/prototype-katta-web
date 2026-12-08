SCENES['s02-structures'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tStr = 2.0, tHash = C('A hash holds'), tZ = C('A sorted set keeps'), tStream = C('A stream is'), tGeo = C('And geo commands');
  // one structure per card: name, what it is, its command on the left; the data on the right
  const panel = (name, desc, cmds, right, tin, tout) => {
    const el = S.mk(`
      <div style="position:absolute;left:64px;top:60px;width:560px">
        <div style="font:600 64px/1 var(--sans);letter-spacing:-.035em">${name}</div>
        <div style="font:500 34px/1.3 var(--sans);color:var(--ink-2);margin-top:22px">${desc}</div>
        <div style="display:flex;flex-direction:column;align-items:flex-start;gap:16px;margin-top:40px">${cmds}</div></div>
      <div style="position:absolute;left:680px;top:50px;width:660px;height:520px">${right}</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(el, tin, { tilt: true, out: tout - .3, od: .5, d: .8 });
    return q => el.querySelector(q);
  };
  const row = (k, v, id = '', extra = '') => `<div ${id ? `id="${id}"` : ''} style="display:flex;justify-content:space-between;align-items:center;height:70px;padding:0 26px;border-radius:16px;background:var(--sunken);margin-bottom:12px;font:500 32px/1 var(--mono);${extra}"><span style="color:var(--ink-2)">${k}</span><span>${v}</span></div>`;
  const keyHead = (k, sub = '') => `<div style="display:flex;align-items:baseline;gap:18px;margin-bottom:20px"><span style="font:600 40px/1 var(--mono);color:var(--peach-edge)">${k}</span><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">${sub}</span></div>`;

  // ================================================== string: a cached menu, then a counter
  {
    const tCtr = C('A string can also be a counter');
    const $ = panel('String', 'One value under one key.', `<div id="c1">${K.cmd("SET menu:42 '{…}' EX 300")}</div><div id="c2">${K.cmd('INCR orders:today')}</div>`,
      `<div id="m">${keyHead('menu:42', "restaurant 42's menu")}<div style="height:150px;border-radius:20px;background:var(--sunken);padding:24px 28px;font:500 30px/1.5 var(--mono);color:var(--ink-2)">{ "dishes": [ … ] }</div>
        <div style="margin-top:18px;display:flex;align-items:center;gap:16px;font:500 32px/1 var(--mono);color:var(--ink-2)">${K.icon('clock', 38, 'var(--peach-edge)')}expires in <b id="ttl" style="color:#fff;font-weight:600">300</b> s</div></div>
       <div id="ctr" style="position:absolute;left:0;top:330px">${keyHead('orders:today', 'a counter')}<div id="cv" style="font:600 96px/1 var(--mono);letter-spacing:-.03em">41</div></div>`,
      tStr, tHash);
    S.each(t => {
      $('#c1').style.opacity = P(t, tStr + .4, .5);
      const k = P(t, C('with an expiry'), .5); $('#ttl').textContent = Math.round(300 - Math.max(0, t - C('with an expiry')) * 1);
      const c = P(t, tCtr, .5); $('#c2').style.opacity = c; $('#ctr').style.opacity = c; $('#m').style.opacity = lerp(1, .5, c);
      const n = Math.max(0, Math.floor((t - tCtr - .6) / .55)); $('#cv').textContent = 41 + Math.min(n, 3);
    });
  }
  // ================================================== hash: Priya's cart, one field per dish
  {
    const tAdd = C('so adding a dish');
    const $ = panel('Hash', 'Fields inside one key.', `<div id="c1">${K.cmd('HINCRBY cart:77 dish:12 1')}</div>`,
      `${keyHead('cart:77', "Priya's cart")}${row('dish:9', '1')}${row('dish:4', '1')}<div id="new">${row('dish:12', '1', 'nr', 'border:2px solid var(--peach);background:rgba(255,162,77,.12)')}</div>
       <div id="only" style="font:500 30px/1.3 var(--mono);color:var(--peach-edge);margin-top:14px">only this field changes</div>`,
      tHash, tZ);
    S.each(t => {
      $('#c1').style.opacity = P(t, tAdd - .2, .5);
      const a = P(t, tAdd + .3, .5); $('#new').style.opacity = a; $('#new').style.transform = `translateY(${(1 - a) * 24}px)`;
      $('#only').style.opacity = P(t, C('only that field'), .5);
    });
  }
  // ================================================== sorted set: tonight's top restaurants
  {
    const tInc = C('Every order adds one'), tTop = C("and tonight's top ten");
    const R = [['r7', 121], ['r19', 119], ['r42', 118], ['r3', 96]];
    let rows = ''; R.forEach(([k, v], i) => rows += `<div class="zr" style="position:absolute;left:0;width:660px">${row(`<span class="rk" style="color:var(--ink-3);margin-right:22px">${i + 1}</span>${k}`, `<span class="sc">${v}</span>`)}</div>`);
    const $ = panel('Sorted set', 'Members kept in order of a score.', `<div id="c1">${K.cmd('ZINCRBY top:nyc 1 r42')}</div><div id="c2">${K.cmd('ZRANGE top:nyc 0 9 REV')}</div>`,
      `${keyHead('top:nyc', 'tonight, New York')}<div style="position:relative;height:340px">${rows}</div>`, tZ, tStream);
    const zr = [...document.querySelectorAll('.zr')].slice(-4), sc = zr.map(e => e.querySelector('.sc')), rk = zr.map(e => e.querySelector('.rk'));
    S.each(t => {
      $('#c1').style.opacity = P(t, tInc - .2, .5); $('#c2').style.opacity = P(t, tTop, .5);
      const n = clamp(Math.floor((t - tInc - .3) / .45), 0, 5), te = tInc + .3 + n * .45; // r42 gets five orders
      const posOf = m => { const sc2 = [121, 119, 118 + m, 96]; const o = [0, 1, 2, 3].sort((a, b) => sc2[b] - sc2[a] || a - b); return i => o.indexOf(i); };
      const p0 = posOf(Math.max(0, n - 1)), p1 = posOf(n), k = n ? P(t, te, .35, ease.io2) : 1;
      sc[2].textContent = 118 + n;
      zr.forEach((e, i) => {
        e.style.top = (lerp(p0(i), p1(i), k) * 82) + 'px'; rk[i].textContent = p1(i) + 1;
        e.firstChild.style.border = i === 2 ? '2px solid var(--peach)' : '';
      });
    });
  }
  // ================================================== stream, then plain pub/sub
  {
    const tLeo = C('adds his location'), tRead = C('and several services read'), tPub = C('Plain publish and subscribe'), tNow = C('listening right now');
    let ent = ''; for (let i = 0; i < 6; i++) ent += `<div class="se" style="position:absolute;left:${i * 104}px;top:0;width:92px;height:92px;border-radius:16px;background:var(--sunken);border:2px solid rgba(255,162,77,.5);display:flex;align-items:center;justify-content:center;font:500 28px/1 var(--mono);color:var(--ink-2)">${i + 1}</div>`;
    const $ = panel('Stream', 'An append-only log.', `<div id="c1">${K.cmd('XADD rider:leo * lat 40.75 …')}</div>`,
      `<div id="st">${keyHead('rider:leo', "Leo's positions")}<div style="position:relative;height:100px">${ent}</div>
         <div style="position:relative;height:120px;margin-top:12px;font:500 28px/1.2 var(--mono)">
           <div id="rA" style="position:absolute;left:${5 * 104 - 20}px;top:0;color:var(--sky-edge);white-space:nowrap">▲ tracking</div>
           <div id="rB" style="position:absolute;left:${2 * 104 - 10}px;top:52px;color:var(--sky-edge);white-space:nowrap">▲ ETA, reading behind</div></div></div>
       <div id="ps" style="position:absolute;left:0;top:300px;width:660px">
         <div style="font:600 36px/1 var(--sans);margin-bottom:22px">Plain pub/sub</div>
         <div style="display:flex;align-items:center;gap:20px;font:500 28px/1.2 var(--mono)">
           ${K.cmd('PUBLISH', 28)}<span style="color:var(--ink-3)">→</span>
           <span id="s1" style="white-space:nowrap;padding:10px 18px;border-radius:14px;background:rgba(61,181,255,.14);color:var(--sky-edge)">listening ✓</span>
           <span id="s2" style="white-space:nowrap;padding:10px 18px;border-radius:14px;background:rgba(255,138,138,.12);color:var(--alert)">offline: missed</span></div></div>`,
      tStream, tGeo);
    const se = [...document.querySelectorAll('.se')].slice(-6);
    S.each(t => {
      $('#c1').style.opacity = P(t, tLeo - .2, .5);
      se.forEach((e, i) => { const a = P(t, i < 2 ? tStream + .3 + i * .3 : tLeo + (i - 2) * .55, .35); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 30}px)`; });
      $('#rA').style.opacity = P(t, tRead, .4); $('#rB').style.opacity = P(t, tRead + .5, .4);
      const p = P(t, tPub - .2, .5); $('#ps').style.opacity = p; $('#st').style.opacity = lerp(1, .45, p);
      $('#s1').style.opacity = P(t, tPub + 1.0, .4); $('#s2').style.opacity = P(t, tNow - .3, .4);
    });
  }
  // ================================================== geo: within 3 km of Priya, nearest first
  {
    const tR = C('restaurants within'), tN = C('nearest first');
    const pts = [[120, -60], [-150, 90], [60, 150], [-90, -140], [240, 120], [-260, -40], [300, -150], [-60, 205]];
    const CX = 330, CY = 250, RAD = 210;
    let dots = '';
    pts.forEach(([x, y], i) => dots += `<circle class="gd" cx="${CX + x}" cy="${CY + y}" r="12" fill="rgba(255,255,255,.35)"/>`);
    const inside = pts.map(([x, y], i) => [Math.hypot(x, y), i]).filter(([d]) => d < RAD).sort((a, b) => a[0] - b[0]);
    let nums = ''; inside.forEach(([d, i], r) => nums += `<text class="gn" data-i="${i}" x="${CX + pts[i][0] + 18}" y="${CY + pts[i][1] - 14}" style="font:600 28px var(--mono);fill:var(--peach-edge)">${r + 1}</text>`);
    const $ = panel('Geo', 'Points you can search by distance.', `<div id="c1">${K.cmd('GEOSEARCH rest:nyc …', 30)}</div><div id="c2">${K.cmd('BYRADIUS 3 km ASC', 30)}</div>`,
      `<svg width="660" height="520" viewBox="0 0 660 520" style="overflow:visible">
        <rect x="0" y="0" width="660" height="500" rx="24" fill="rgba(255,255,255,.03)"/>
        <circle id="rad" cx="${CX}" cy="${CY}" r="${RAD}" fill="rgba(255,162,77,.08)" stroke="var(--peach)" stroke-width="3" stroke-dasharray="8 10"/>
        ${dots}${nums}
        <circle cx="${CX}" cy="${CY}" r="18" fill="var(--sky)"/><text x="${CX}" y="${CY + 58}" text-anchor="middle" style="font:600 30px var(--sans);fill:#fff">Priya</text>
        <text id="km" x="${CX + RAD * .72 + 14}" y="${CY - RAD * .72}" style="font:500 30px var(--mono);fill:var(--peach-edge)">3 km</text></svg>`,
      tGeo, tipAt);
    const gd = [...document.querySelectorAll('.gd')].slice(-pts.length), gn = [...document.querySelectorAll('.gn')].slice(-inside.length);
    S.each(t => {
      $('#c1').style.opacity = P(t, tGeo + .3, .5); $('#c2').style.opacity = P(t, tR, .5);
      const r = P(t, tR, .9, ease.o3); $('#rad').setAttribute('r', (RAD * r).toFixed(1)); $('#rad').style.opacity = r; $('#km').style.opacity = r;
      gd.forEach((e, i) => { const d = Math.hypot(...pts[i]); const on = d < RAD * r; e.setAttribute('fill', on ? 'var(--peach)' : 'rgba(255,255,255,.35)'); });
      gn.forEach((e, r2) => { e.style.opacity = P(t, tN + r2 * .25, .3); });
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, 'Name the structure:<br>a hash for the cart, a sorted set<br>for the ranking.');
};
