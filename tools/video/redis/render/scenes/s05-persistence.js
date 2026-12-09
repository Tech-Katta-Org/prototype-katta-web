SCENES['s05-persistence'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tDisk = C('Redis can write to disk'), tBoth = C('You can run both together');

  // ================================================== A: a restart empties memory
  {
    const tStop = C('when Redis stops'), tCache = C('For a cache'), tCart = C("For Priya's cart");
    const key = (id, k, what, y) => `<div id="${id}" style="position:absolute;left:70px;top:${y}px;width:400px;height:120px;border-radius:22px;background:var(--sunken);border:2px solid var(--line-2);padding:18px 26px">
      <div style="font:500 34px/1.2 var(--mono);color:#fff">${k}</div><div style="font:500 28px/1.3 var(--mono);color:var(--ink-3)">${what}</div></div>`;
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;display:flex;align-items:center;gap:22px"><span style="font:600 52px/1 var(--sans);letter-spacing:-.03em">Redis restarts</span><span id="stop">${K.pill('memory: empty', 'var(--alert)', 'rgba(255,138,138,.12)')}</span></div>
      ${key('k1', 'menu:42', 'a cached menu', 190)}${key('k2', 'cart:77', "Priya's cart", 350)}
      <div id="a1" style="position:absolute;left:520px;top:222px;display:flex;align-items:center;gap:18px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">${K.icon('check', 42, 'var(--ok)', 2.4)}fine: it refills from the database</div>
      <div id="a2" style="position:absolute;left:520px;top:382px;display:flex;align-items:center;gap:18px;font:500 34px/1.2 var(--sans);color:var(--ink-2)">${K.icon('cross', 42, 'var(--alert)', 2.4)}Uber Eats wants it back</div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, 1.0, { tilt: true, out: tDisk - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q);
    S.each(t => {
      const e = P(t, tStop + .2, .6);
      for (const k of ['#k1', '#k2']) { $(k).style.opacity = lerp(1, .35, e); $(k).style.borderStyle = e > .5 ? 'dashed' : 'solid'; }
      $('#stop').style.opacity = e;
      $('#a1').style.opacity = P(t, tCache, .5); $('#a2').style.opacity = P(t, tCart, .5);
      $('#k1').style.borderColor = t > tCache ? 'var(--ok)' : ''; $('#k2').style.borderColor = t > tCart ? 'var(--alert)' : '';
    });
  }

  // ================================================== B: snapshot vs append-only file (the article's figure)
  S.fig('redis-persist', { in: tDisk - .2, out: tBoth - .3, maxW: 1640, cy: 525, od: .5,
    map: K.steps([[tDisk - .2, 0], [C('but a crash loses everything') - .2, 1], [C('The append-only file') - .2, 2]]) });

  // ================================================== C: both together; the fork needs memory to spare
  {
    const tFork = C('Writing a snapshot needs'), tPause = C('the fork can pause'), tSpare = C('so leave memory');
    const card = S.mk(`
      <div style="position:absolute;left:70px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Snapshot + append-only file, together</div>
      <div id="fk" style="position:absolute;left:70px;top:170px;width:1260px;height:420px">
        <div style="position:absolute;left:0;top:30px;width:330px;height:150px;border-radius:26px;background:color-mix(in srgb, var(--peach) 14%, var(--card));border:2px solid var(--peach);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font:600 38px/1 var(--sans)">Redis</div><div style="font:500 28px/1 var(--mono);color:var(--ink-2)">serving commands</div></div>
        <div id="ps" style="position:absolute;left:0;top:196px;width:330px;text-align:center">${K.pill('pauses briefly', 'var(--warn)', 'rgba(255,170,92,.12)')}</div>
        <svg width="1260" height="420" style="position:absolute;left:0;top:0;overflow:visible"><path id="fa" d="M330 105 H 520" stroke="var(--ink-3)" stroke-width="3" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path d="M510 95 l12 10 -12 10" id="fh" stroke="var(--ink-3)" stroke-width="3" fill="none"/></svg>
        <div id="fl" style="position:absolute;left:360px;top:60px;font:500 28px/1 var(--mono);color:var(--ink-3)">fork</div>
        <div id="ch" style="position:absolute;left:540px;top:30px;width:370px;height:150px;border-radius:26px;background:var(--sunken);border:2px solid var(--line-2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font:600 38px/1 var(--sans)">a copy</div><div style="font:500 28px/1 var(--mono);color:var(--ink-2)">writes the snapshot</div></div>
        <div id="fi" style="position:absolute;left:960px;top:50px;display:flex;align-items:center;gap:16px;color:var(--ink-2)">${K.icon('doc', 80, 'currentColor', 1.5)}<div style="font:500 30px/1.3 var(--mono)">dump.rdb</div></div>
        <div id="mm" style="position:absolute;left:0;top:300px;width:1260px">
          <div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-bottom:14px">server memory</div>
          <div style="height:56px;border-radius:14px;background:rgba(255,255,255,.06);position:relative;overflow:hidden"><div style="position:absolute;left:0;top:0;height:100%;width:55%;background:var(--peach)"></div><div id="cw" style="position:absolute;left:55%;top:0;height:100%;width:0;background:repeating-linear-gradient(135deg,rgba(255,215,176,.5) 0 10px,rgba(255,215,176,.2) 10px 20px)"></div></div>
          <div style="display:flex;justify-content:space-between;font:500 28px/1.3 var(--mono);margin-top:10px"><span style="color:var(--ink-2)">the data</span><span id="sp" style="color:var(--peach-edge)">room for pages changed meanwhile</span></div></div>
      </div>`,
      'left:260px;top:210px;width:1400px;height:620px', S.main, 'card');
    S.rv(card, tBoth - .2, { tilt: true, out: tipAt - .3, od: .5, d: .8 });
    const $ = q => card.querySelector(q);
    S.each(t => {
      const f = P(t, tFork, .6); $('#fa').style.strokeDashoffset = 1 - P(t, C('a fork'), .6, ease.io2);
      $('#fh').style.opacity = P(t, C('a fork') + .5, .2); $('#fl').style.opacity = P(t, C('a fork'), .4);
      $('#fk').style.opacity = P(t, tBoth + .3, .5);
      $('#ch').style.opacity = P(t, C('a fork') + .5, .5); $('#fi').style.opacity = P(t, C('a fork') + 1.2, .5);
      $('#ps').style.opacity = P(t, tPause, .4);
      $('#mm').style.opacity = P(t, tSpare - .3, .5); $('#cw').style.width = (P(t, tSpare, 1.2, ease.o3) * 25) + '%';
      $('#sp').style.opacity = P(t, tSpare + .4, .5);
    });
  }

  S.dimMain(tipAt);
  S.tip(tipAt, "Say what a crash loses.<br>Keep data you can't lose<br>in a database.");
};
