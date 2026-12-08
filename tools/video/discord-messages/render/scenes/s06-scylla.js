SCENES['s06-scylla'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tSpeaks = C('ScyllaDB speaks'), tModel = C('the data model'), tCode = C('most of the code'), tBut = C('But it is written'), tCpp = C('C plus plus'), tNoGC = C('no garbage collector'),
    tShard = C('gives each CPU core'), tMem = C('its own memory'), tSlice = C('own slice'), tBusy = C('One busy shard'), tAlone = C('busy alone');
  const t2020 = C('By twenty twenty'), tEvery = C('every other database'), tLast = C('Messages went last'), tBig = C('the biggest cluster'), tExp = C('wanted experience'),
    tBlock = C('One blocker'), tRev = C('Reverse queries'), tOpp = C('opposite order'), tSlow = C('too slow'), tFast = C('ScyllaDB made them fast');

  // ============================================================ A: what stays, what changes
  {
    const tIn = 2.2, tOut = tShard - .3;
    const W = 1640, H = 560;
    const col = (id, x, head, kind, rows) => `<div id="${id}" style="position:absolute;left:${x}px;top:60px;width:720px;height:440px;border-radius:26px;background:var(--sunken);padding:44px">
      <div style="font:500 32px/1 var(--mono);letter-spacing:.12em;color:${kind === 'ok' ? 'var(--ok)' : 'var(--acc-edge)'};margin-bottom:40px">${head}</div>
      ${rows.map((r, i) => `<div class="rw" style="display:flex;align-items:center;gap:24px;margin-bottom:34px"><div style="width:62px;height:62px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:${kind === 'ok' ? 'rgba(117,208,121,.15)' : 'rgba(255,122,198,.16)'};color:${kind === 'ok' ? 'var(--ok)' : 'var(--acc-edge)'}">${K.icon(kind === 'ok' ? 'check' : 'bolt', 34, 'currentColor', 2.4)}</div><div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em">${r}</div></div>`).join('')}</div>`;
    const html = col('cs', 70, 'STAYS', 'ok', ['query language', 'data model', 'most of the code']) + col('cc', 850, 'CHANGES', 'acc', ['written in C++', 'no GC to pause', 'a shard per core']);
    const card = S.mk(html, `left:140px;top:250px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const rs = [...$('cs').querySelectorAll('.rw')], rc = [...$('cc').querySelectorAll('.rw')];
    const ts = [tSpeaks + .5, tModel, tCode], tc = [tCpp, tNoGC, tShard - .6];
    S.each(t => {
      K.fx($('cs'), P(t, tSpeaks - .2, .5), 20);
      K.fx($('cc'), P(t, tBut - .3, .5), 20);
      $('cs').style.opacity *= lerp(1, .45, P(t, tBut - .2, .5));
      rs.forEach((r, i) => K.fx(r, P(t, ts[i] - .25, .45), 0, -30));
      rc.forEach((r, i) => K.fx(r, P(t, tc[i] - .25, .45), 0, -30));
    });
  }

  // ============================================================ B: a shard per core
  {
    const tIn = tShard - .1, tOut = t2020 - .3;
    const W = 1640, H = 720, N = 6, CW = 230, CG = 22, X0 = (W - N * CW - (N - 1) * CG) / 2;
    let html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 58px/1 var(--sans);letter-spacing:-.03em">one ScyllaDB node: <span style="color:var(--acc-edge)">a shard per CPU core</span></div>`;
    for (let i = 0; i < N; i++) html += `<div class="sh" style="position:absolute;left:${X0 + i * (CW + CG)}px;top:170px;width:${CW}px;height:420px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);padding:22px 18px;display:flex;flex-direction:column;align-items:center;gap:16px">
      <div style="color:var(--ink-2)">${K.icon('cpu', 60, 'currentColor', 1.6)}</div><div style="font:600 34px/1 var(--sans)">core ${i + 1}</div>
      <div class="mm" style="width:100%;height:84px;border-radius:14px;background:rgba(255,255,255,.07);display:flex;align-items:center;justify-content:center;font:500 28px/1 var(--mono);color:var(--ink-2)">memory</div>
      <div class="dd" style="width:100%;height:84px;border-radius:14px;background:rgba(255,255,255,.07);display:flex;align-items:center;justify-content:center;font:500 28px/1 var(--mono);color:var(--ink-2)">data ${String.fromCharCode(65 + i)}</div></div>`;
    html += `<div id="al" style="position:absolute;left:0;width:${W}px;top:620px;text-align:center">${K.chip('one busy shard stays busy alone', 'acc', 'font-size:34px')}</div>`;
    const card = S.mk(html, `left:140px;top:170px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id), shs = [...card.querySelectorAll('.sh')];
    S.each(t => {
      K.fx($('hd'), P(t, tShard - .1, .5));
      shs.forEach((e, i) => {
        K.fx(e, P(t, tShard + .1 + i * .1, .5), 30);
        K.fx(e.querySelector('.mm'), P(t, tMem - .3 + i * .05, .4), 10);
        K.fx(e.querySelector('.dd'), P(t, tSlice - .3 + i * .05, .4), 10);
        const busy = i === 2 ? P(t, tBusy - .2, .4) : 0, calm = i !== 2 ? P(t, tAlone - .3, .5) : 0;
        K.tint(e, busy > .01 ? 'alert' : calm > .01 ? 'ok' : 'mute', Math.max(busy, calm));
        if (busy > .5) e.style.transform += ` translateY(${(Math.sin(t * 20) * 3).toFixed(1)}px)`;
      });
      K.fx($('al'), P(t, tAlone - .3, .5), 16);
    });
  }

  // ============================================================ C: every other database first; messages last; reverse queries
  {
    const tIn = t2020 - .1;
    const W = 1640, H = 740, N = 5;
    let html = `<div id="hd" style="position:absolute;left:70px;top:50px;display:flex;align-items:center;gap:24px"><span style="font:600 58px/1 var(--sans);letter-spacing:-.03em">by 2020: every other database on ScyllaDB</span></div>`;
    for (let i = 0; i < N; i++) html += `<div class="db" style="position:absolute;left:${70 + i * 230}px;top:170px;width:200px;height:150px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px"><div style="color:var(--ink-2)">${K.icon('db', 50, 'currentColor', 1.6)}</div><div class="nm" style="font:500 28px/1 var(--mono);color:var(--ink-2)">database</div></div>`;
    html += `<div id="mg" style="position:absolute;left:${70 + N * 230 + 20}px;top:150px;width:340px;height:190px;border-radius:26px;background:var(--sunken);border:3px dashed rgba(255,255,255,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div style="font:600 44px/1 var(--sans)">messages</div><div id="mgs" style="font:500 28px/1.2 var(--mono);color:var(--ink-3);text-align:center">waits</div></div>
      <div id="why" style="position:absolute;left:70px;top:380px;display:flex;gap:20px">${K.chip('the biggest cluster', 'mute')}${K.chip('experience first', 'mute')}</div>
      <div id="rv" style="position:absolute;left:70px;top:480px;width:1500px;height:200px;border-radius:26px;background:var(--sunken);border:2px solid var(--alert);display:flex;align-items:center;gap:40px;padding:0 44px">
        <div style="flex:none"><div style="font:500 30px/1 var(--mono);color:var(--ink-3);margin-bottom:14px">one blocker</div><div style="font:600 48px/1 var(--sans)">reverse queries</div></div>
        <div id="rows" style="flex:1;display:flex;gap:14px;align-items:center;position:relative;height:80px">${[0, 1, 2, 3, 4, 5].map(i => `<div class="r" style="flex:1;height:60px;border-radius:12px;background:rgba(255,255,255,.1)"></div>`).join('')}<div id="cur" style="position:absolute;top:-6px;width:12px;height:92px;border-radius:6px;background:var(--alert)"></div></div>
        <div id="st" style="flex:none;width:250px">${K.chip('too slow', 'alert', 'font-size:34px')}</div></div>`;
    const card = S.mk(html, `left:140px;top:160px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id), dbs = [...card.querySelectorAll('.db')], RW = $('rows').clientWidth;
    S.each(t => {
      K.fx($('hd'), P(t, t2020 - .1, .5));
      dbs.forEach((d, i) => {
        K.fx(d, P(t, t2020 + i * .1, .4), 20);
        const f = P(t, tEvery - .4 + i * .3, .4);
        d.style.transform += ` rotateY(${(Math.sin(f * Math.PI) * 70).toFixed(1)}deg)`;
        const on = f > .5; K.tint(d, on ? 'acc' : 'mute', on ? 1 : 0);
        d.querySelector('.nm').textContent = on ? 'ScyllaDB' : 'database'; d.querySelector('.nm').style.color = on ? 'var(--acc-edge)' : 'var(--ink-2)';
      });
      K.fx($('mg'), P(t, tLast - .3, .5), 0, 30);
      const ready = P(t, tFast + .3, .5);
      $('mg').style.borderStyle = ready > .5 ? 'solid' : 'dashed'; $('mg').style.borderColor = ready > .5 ? 'var(--acc)' : 'rgba(255,255,255,.35)';
      $('mgs').innerHTML = ready > .5 ? '<span style="color:var(--acc-edge)">ready to move</span>' : 'goes last';
      const why = $('why'); K.fx(why, P(t, tBig - .3, .5), 14); why.children[1].style.opacity = P(t, tExp - .3, .4);
      why.style.opacity *= lerp(1, .45, P(t, tBlock - .3, .5));
      const rv = $('rv'); K.fx(rv, P(t, tBlock - .3, .5), 30);
      const ok = P(t, tFast - .2, .5);
      rv.style.borderColor = ok > .5 ? 'var(--ok)' : 'var(--alert)';
      $('st').innerHTML = ok > .5 ? K.chip(K.icon('check', 30, 'currentColor', 2.6) + 'fast now', 'ok', 'font-size:34px') : K.chip('too slow', 'alert', 'font-size:34px');
      $('st').style.opacity = t > tFast - .2 ? 1 : P(t, tSlow - .2, .4);
      // a cursor reads the partition from the end backwards: slow, then fast
      const w = RW;
      const sp = ok > .5 ? 1.8 : .35, ph = t > tRev - .2 ? ((t - (tRev - .2)) * sp) % 1 : 0;
      const cur = $('cur'); cur.style.left = ((1 - ph) * (w - 12)) + 'px'; cur.style.opacity = P(t, tOpp - .4, .4);
      cur.style.background = ok > .5 ? 'var(--ok)' : 'var(--alert)';
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say what stays the same, and what gets better.');
};
