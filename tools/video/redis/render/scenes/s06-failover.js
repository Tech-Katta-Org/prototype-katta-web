SCENES['s06-failover'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tAsync = C('Replication is asynchronous'), tWait = C('The wait command');
  const box = (id, x, y, w, title, sub, col = 'peach') => {
    const c = { peach: ['color-mix(in srgb, var(--peach) 14%, var(--card))', 'var(--peach)'], mist: ['var(--sunken)', 'rgba(255,255,255,.25)'], sky: ['rgba(61,181,255,.14)', 'var(--sky)'] }[col];
    return `<div id="${id}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:140px;border-radius:26px;background:${c[0]};border:2px solid ${c[1]};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><div style="font:600 38px/1 var(--sans)">${title}</div><div class="sub" style="font:500 28px/1 var(--mono);color:var(--ink-2)">${sub}</div></div>`;
  };

  // ================================================== A: a file on disk vs a replica
  {
    const tDown = C('but Redis is down'), tRep = C('A replica keeps');
    const card = S.mk(`
      <div id="L" style="position:absolute;left:70px;top:60px;width:580px">
        <div style="font:600 44px/1 var(--sans);letter-spacing:-.02em;margin-bottom:40px">A file on disk</div>
        <div style="position:relative;height:150px">${box('p1', 0, 0, 300, 'Redis', 'restarting', 'mist')}<div style="position:absolute;left:340px;top:30px;color:var(--ink-3)">${K.icon('doc', 80, 'currentColor', 1.5)}</div></div>
        <div id="dn" style="margin-top:30px">${K.pill('down until it has loaded', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:30px;padding:10px 24px')}</div></div>
      <div id="R" style="position:absolute;left:740px;top:60px;width:600px">
        <div style="font:600 44px/1 var(--sans);letter-spacing:-.02em;margin-bottom:40px">A replica</div>
        <div style="position:relative;height:150px">${box('p2', 0, 0, 260, 'Primary', 'serving')}${box('r2', 320, 0, 260, 'Replica', 'a second copy')}
          <svg width="600" height="150" style="position:absolute;left:0;top:0;overflow:visible"><path d="M262 70 H 316" stroke="var(--peach-edge)" stroke-width="3" stroke-dasharray="6 8"/></svg></div>
        <div id="up" style="margin-top:30px">${K.pill('a copy keeps running', 'var(--ok)', 'rgba(117,208,121,.12)', 'font-size:30px;padding:10px 24px')}</div></div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, 1.0, { tilt: true, out: tAsync - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q);
    S.each(t => {
      $('#dn').style.opacity = P(t, tDown, .5);
      const r = P(t, tRep - .1, .6); $('#R').style.opacity = r; $('#R').style.transform = `translateX(${(1 - r) * 30}px)`; $('#up').style.opacity = P(t, tRep + .8, .5);
    });
  }

  // ================================================== B: an acknowledged write, lost (the article's figure)
  S.fig('redis-failover', { in: tAsync - .2, out: tWait - .3, maxW: 1640, cy: 525, od: .5,
    map: K.steps([[tAsync - .2, 0], [C('Priya adds a second dish') - .2, 1], [C('Then it crashes') - .2, 2], [C('A replica is promoted') - .2, 3]]) });

  // ================================================== C: WAIT
  {
    const tUntil = C('wait until a replica has'), tLess = C('That makes a loss'), tNot = C('but not impossible');
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;display:flex;align-items:center;gap:24px"><span style="font:600 52px/1 var(--sans);letter-spacing:-.03em">WAIT</span>${K.cmd('WAIT 1 100', 32)}<span style="font:500 28px/1.2 var(--mono);color:var(--ink-3)">1 replica, at most 100 ms</span></div>
      ${box('ca', 70, 200, 280, 'Cart API', 'waiting…', 'sky')}${box('pr', 560, 200, 280, 'Primary', 'has the write')}${box('rp', 1050, 200, 280, 'Replica', '')}
      <svg width="1400" height="620" style="position:absolute;left:0;top:0;overflow:visible">
        <path d="M350 270 H 556" stroke="var(--ink-3)" stroke-width="3"/><path d="M840 270 H 1046" stroke="var(--peach-edge)" stroke-width="3" stroke-dasharray="6 8"/>
        <circle id="d1" r="12" fill="var(--peach)"/><circle id="d2" r="12" fill="var(--ok)"/></svg>
      <div id="ok" style="position:absolute;left:70px;top:370px;font:500 32px/1.2 var(--mono);color:var(--ok)">→ 1: a replica has it</div>
      <div id="l1" style="position:absolute;left:70px;top:470px;display:flex;align-items:center;gap:16px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">${K.icon('check', 40, 'var(--ok)', 2.4)}a loss is much less likely</div>
      <div id="l2" style="position:absolute;left:720px;top:470px;display:flex;align-items:center;gap:16px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">${K.icon('cross', 40, 'var(--alert)', 2.4)}but not impossible</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tWait - .2, { tilt: true, out: tipAt - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q), sub = $('#ca .sub'), rsub = $('#rp .sub');
    const t1 = tUntil, t2 = t1 + 1.0, t3 = t2 + .9;
    S.each(t => {
      const a = clamp((t - t1) / 1.0), b = clamp((t - t3) / .9);
      $('#d1').setAttribute('cx', lerp(840, 1046, ease.io2(a))); $('#d1').setAttribute('cy', 270); $('#d1').style.opacity = a > 0 && a < 1 ? 1 : 0;
      $('#d2').setAttribute('cx', lerp(1046, 840, ease.io2(clamp((t - t2) / .6)))); $('#d2').setAttribute('cy', 290); $('#d2').style.opacity = t > t2 && t < t2 + .6 ? 1 : 0;
      rsub.textContent = t > t2 ? 'has it too' : 'not yet';
      const done = t > t3; sub.textContent = done ? 'OK' : t > tWait ? 'waiting…' : '';
      $('#ca').style.borderColor = done ? 'var(--ok)' : '';
      $('#ok').style.opacity = P(t, t3, .4);
      $('#l1').style.opacity = P(t, tLess, .5); $('#l2').style.opacity = P(t, tNot - .1, .5);
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, 'Replicas are asynchronous:<br>a failover can lose<br>the last writes.');
};
