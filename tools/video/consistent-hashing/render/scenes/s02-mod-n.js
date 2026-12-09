SCENES['s02-mod-n'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tA = Math.max(C('The plainest') - .2, S.docked()), tB = C('A moved key') - .15;

  // ================================================== A: twenty keys, % 4 then % 5
  {
    const CW = 62, GAP = 6, X0 = 205, YH = 150, Y4 = 238, Y5 = 326;
    const cx = i => X0 + i * (CW + GAP);
    let html = `
      <div id="f" style="position:absolute;left:60px;top:34px;font:600 60px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap"></div>
      <div style="position:absolute;left:44px;top:${YH + 14}px;font:500 28px/1 var(--mono);color:var(--ink-3)">hash</div>
      <div id="l4" style="position:absolute;left:44px;top:${Y4 + 14}px;font:600 34px/1 var(--mono)">% 4</div>
      <div id="l5" style="position:absolute;left:44px;top:${Y5 + 14}px;font:600 34px/1 var(--mono);color:var(--lilac-edge)">% 5</div>`;
    for (let i = 0; i < 20; i++) {
      html += `<div id="h${i}" style="position:absolute;left:${cx(i)}px;top:${YH}px;width:${CW}px;height:56px;border-radius:14px;background:rgba(255,255,255,.06);font:500 30px/56px var(--mono);text-align:center;color:var(--ink-2)">${i}</div>`;
      html += `<div id="a${i}" style="position:absolute;left:${cx(i)}px;top:${Y4}px;width:${CW}px;height:56px;border-radius:14px;background:var(--sunken);border:2px solid rgba(255,255,255,.25);font:600 34px/52px var(--sans);text-align:center">${'ABCD'[i % 4]}</div>`;
      html += `<div id="b${i}" style="position:absolute;left:${cx(i)}px;top:${Y5}px;width:${CW}px;height:56px;border-radius:14px;background:var(--sunken);border:2px solid rgba(255,255,255,.25);font:600 34px/52px var(--sans);text-align:center">${'ABCDE'[i % 5]}</div>`;
    }
    html += `
      <svg width="1580" height="140" style="position:absolute;left:0;top:398px;overflow:visible">
        <path id="br1" d="M${cx(0)} 6v12H${cx(3) + CW}v-12" fill="none" stroke="var(--ok)" stroke-width="4"/>
        <path id="br2" d="M${cx(4)} 6v12H${cx(19) + CW}v-12" fill="none" stroke="var(--alert)" stroke-width="4"/></svg>
      <div id="s4" style="position:absolute;left:${cx(0)}px;top:430px;font:600 44px/1 var(--sans);color:var(--ok)">4 stay</div>
      <div id="s16" style="position:absolute;left:${cx(4)}px;top:430px;font:600 44px/1 var(--sans);color:var(--alert)">16 move</div>
      <div id="pc" style="position:absolute;left:${cx(14)}px;top:416px;font:600 84px/1 var(--sans);letter-spacing:-.04em;color:var(--alert)">80%</div>
      <div id="m" style="position:absolute;left:${cx(0)}px;top:560px;width:${20 * (CW + GAP) - GAP}px;height:64px;border-radius:16px;background:rgba(255,255,255,.06);overflow:hidden">
        <div id="mv" style="position:absolute;left:0;top:0;height:64px;width:0;background:rgba(255,138,138,.28);border:2px solid var(--alert);border-radius:16px"></div>
        <div id="mt" style="position:absolute;left:0;top:0;width:100%;height:64px;font:600 32px/64px var(--mono);white-space:nowrap"></div></div>
      <div id="ml" style="position:absolute;left:44px;top:578px;font:500 26px/1 var(--mono);color:var(--ink-3)">40 M</div>`;
    const card = S.mk(html, 'left:130px;top:195px;width:1580px;height:700px', S.main, 'card');
    S.rv(card, tA, { tilt: true, d: .8, out: tB - .3 });
    const $ = id => card.querySelector('#' + id);
    const f = $('f'), tH = C('A hash turns'), t4 = C('With four nodes'), tZ = C('Zero is A'), tAlone = C('Every app server'), tE = C('Now add E'), t5 = C('The rule becomes'), tAgree = C('A key stays'), tOnly = C('only zero'), tSix = C('Sixteen move'), tPct = C('So eighty'), tM = C('thirty-two million');
    S.each(t => { f.innerHTML = t < tE ? `hash(key) <span style="color:var(--ink-3)">%</span> 4` : `hash(key) <span style="color:var(--ink-3)">%</span> <span style="color:var(--lilac-edge)">5</span>`; });
    K.show(S, f, tA + .15, { dy: 12 });
    K.show(S, $('l4'), t4 - .2, { dy: 0 }); K.show(S, $('l5'), t5 - .1, { dy: 0 });
    for (let i = 0; i < 20; i++) {
      K.show(S, $('h' + i), lerp(tH, tH + 1.6, i / 19), { dy: 8 });
      K.show(S, $('a' + i), lerp(t4 + .3, tZ + 2.4, i / 19), { dy: 8 });
      K.show(S, $('b' + i), lerp(t5, t5 + 2.3, i / 19), { dy: 8 });
      // colour the verdict: same node stays (green), different node moves (red)
      const e = $('b' + i), stay = i < 4;
      S.each(t => { const k = P(t, tOnly + (stay ? 0 : .3 + (i - 4) * .03), .3); const c = stay ? '117,208,121' : '255,138,138'; e.style.borderColor = k > 0 ? `rgba(${c},${.3 + .7 * k})` : 'rgba(255,255,255,.25)'; e.style.background = k > 0 ? `rgba(${c},${.18 * k})` : 'var(--sunken)'; });
    }
    // highlight the first four cells as the narration says zero, one, two, three
    [0, 1, 2, 3].forEach(i => K.lit(S, $('h' + i), C(['zero', 'one', 'two', 'three'][i], i === 0 ? 1 : 0, 0) , tSix, 'ok'));
    K.show(S, $('br1'), tOnly + .6, { dy: 0 }); K.show(S, $('s4'), tOnly + .8, { dy: 8 });
    K.show(S, $('br2'), tSix, { dy: 0 }); K.show(S, $('s16'), tSix + .1, { dy: 8 });
    K.show(S, $('pc'), tPct - .1, { dy: 10 });
    K.show(S, $('m'), tM - .4, { dy: 8 }); K.show(S, $('ml'), tM - .4, { dy: 0 });
    $('mt').innerHTML = `<span style="margin-left:24px;color:#fff">32 M keys move</span><span style="position:absolute;right:24px;color:var(--ink-2)">8 M stay</span>`;
    S.each(t => { $('mv').style.width = (P(t, tM, .8, ease.o3) * 0.8 * 100) + '%'; });
  }

  // ================================================== B: what the database sees
  {
    const html = `
      <div style="position:absolute;left:50px;top:44px;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">ONE KEY, AFTER THE RESIZE</div>
      <div id="old" style="position:absolute;left:50px;top:110px;width:300px;height:200px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.18)">
        <div style="position:absolute;left:26px;top:20px;font:600 56px/1 var(--sans)">D</div><div style="position:absolute;left:26px;top:92px;font:500 30px/1.25 var(--mono);color:var(--ink-3)">old node</div>
        <div id="ghost" style="position:absolute;left:26px;top:140px">${K.pill('order:9101', 'var(--ink-3)', 'rgba(255,255,255,.06)', 'font-size:28px;padding:6px 16px')}</div></div>
      <div id="new" style="position:absolute;left:430px;top:110px;width:300px;height:200px;border-radius:26px;background:var(--sunken);border:2px solid var(--lilac)">
        <div style="position:absolute;left:26px;top:20px;font:600 56px/1 var(--sans);color:var(--lilac-edge)">E</div><div style="position:absolute;left:26px;top:92px;font:500 30px/1.25 var(--mono);color:var(--ink-3)">new node</div>
        <div style="position:absolute;left:26px;top:140px;font:500 30px/1 var(--mono);color:var(--ink-3)">no key here</div></div>
      <div id="rd" style="position:absolute;left:50px;top:330px;width:680px;font:500 34px/1.3 var(--sans);color:var(--ink-2)"></div>
      <div id="dbn" style="position:absolute;left:430px;top:430px;width:300px;height:130px;border-radius:26px;background:rgba(61,220,151,.12);border:2px solid var(--mint);display:flex;align-items:center;justify-content:center;gap:16px;font:600 38px/1 var(--sans)">${K.icon('db', 56, 'var(--mint-edge)', 1.7)}Database</div>
      <svg width="760" height="620" style="position:absolute;left:0;top:0;overflow:visible"><path id="ar" d="M580 330 V430" fill="none" stroke="var(--alert)" stroke-width="5" stroke-dasharray="10 8"/><path id="ar2" d="M200 330 C200 380 360 330 430 430" fill="none" stroke="none"/></svg>
      <div id="rows"></div>`;
    const card = S.mk(html, 'left:130px;top:195px;width:1580px;height:700px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tipAt - .5 });
    const $ = id => card.querySelector('#' + id);
    const tMoved = C('A moved key'), tNew = C('The new node'), tFive = C("At five o'clock"), tStorm = C('A miss storm'), tPeak = C('At the peak');
    K.show(S, $('old'), tMoved - .1, { dy: 0 }); K.show(S, $('new'), tMoved + .5, { dy: 0 });
    K.lit(S, $('old'), tMoved + 1.2, tNew, 'mist');
    S.each(t => { $('ghost').style.opacity = P(t, tMoved + .2, .4) * (.5 + .1 * Math.sin(t * 4)); });
    K.show(S, $('rd'), tMoved + 1.6, { dy: 8 }); $('rd').innerHTML = `nobody asks D any more`;
    S.each(t => { $('rd').innerHTML = t < tNew ? 'Nobody asks D any more.' : '<span style="color:var(--alert)">E lacks the key: a miss.</span>'; });
    K.lit(S, $('new'), tNew, Infinity, 'alert');
    K.draw(S, $('ar'), tNew + .5, .5); K.show(S, $('dbn'), tNew + .3, { dy: 0 });
    // the bars
    const x0 = 860, W = 640, MAXV = 160000, rows = [
      ['READS/S · 17:00', 50000, tFive, '255,255,255', 150],
      ['MISSES/S · % N · 17:00', 40000, tFive + 1.4, '255,138,138', 290],
      ['MISSES/S · % N · PEAK', 160000, tPeak, '255,138,138', 430]];
    let h = '';
    rows.forEach((r, i) => { h += `<div id="r${i}" style="position:absolute;left:${x0}px;top:${r[4]}px;width:${W + 50}px;height:120px">
      <div style="position:absolute;left:110px;top:0;font:500 28px/1 var(--mono);color:var(--ink-3);white-space:nowrap">${r[0]}</div>
      <div style="position:absolute;left:0;top:44px;width:${W}px;height:60px;border-radius:14px;background:rgba(255,255,255,.06)"></div>
      <div class="f" style="position:absolute;left:0;top:44px;height:60px;width:0;border-radius:14px;background:rgba(${r[3]},.3);border:2px solid rgba(${r[3]},.9)"></div>
      <div class="v" style="position:absolute;left:18px;top:44px;font:600 36px/60px var(--mono);white-space:nowrap">${r[1].toLocaleString('en-US')}</div></div>`; });
    h += `<div id="lim" style="position:absolute;left:${x0 + W * 20000 / MAXV}px;top:120px;width:4px;height:460px;background:var(--ok)"></div>
      <div id="limt" style="position:absolute;left:${x0 + W * 20000 / MAXV - 12}px;top:84px;font:500 28px/1 var(--mono);color:var(--ok);white-space:nowrap">database limit: 20,000</div>`;
    $('rows').innerHTML = h;
    rows.forEach((r, i) => { const el = $('r' + i); K.show(S, el, r[2] - .1, { dy: 8 }); const f = el.querySelector('.f'); S.each(t => { f.style.width = (W * r[1] / MAXV * P(t, r[2], .9, ease.o3)) + 'px'; }); });
    K.show(S, $('lim'), tFive, { dy: 0 }); K.show(S, $('limt'), tFive, { dy: 0 });
    // the storm: the 40,000 bar goes over the limit line (red) and the card shakes a little
    K.show(S, S.mk(`<div style="font:600 48px/1 var(--sans);color:var(--alert);letter-spacing:-.02em">A miss storm</div>`, 'left:860px;top:30px;white-space:nowrap', card), tStorm - .1, { dy: 8 });
    S.each(t => { $('limt').style.opacity = P(t, tFive, .4) * (1 - P(t, tStorm - .1, .3)); });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Four to five nodes moves 80% of the keys. Say it in numbers.');
};
