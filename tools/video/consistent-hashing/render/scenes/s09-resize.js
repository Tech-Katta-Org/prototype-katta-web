SCENES['s09-resize'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview'), tIn = S.docked();
  const tFive = C('At five'), tPeak = C('At the peak'), tSecond = C('a slice at a time'), tAdd = C('Add one every five'), tDone = C('E is complete'),
    tThird = C('warm each slice'), tCopy = C('copy its keys'), tFourth = C('watch the database'), tOver = C('If it goes over'), tClimb = C('If it keeps climbing'), tSix = C('At six');

  // ================================================== A: misses now vs at the peak
  {
    const BX = 360, SC = 1000 / 40000;
    const rows = [['17:00', 10000, 'rgb(201,139,255)', 'var(--ink)', tFive], ['18:00 peak', 40000, 'var(--alert)', 'var(--alert)', tPeak]];
    let h = `${K.kick('RESIZE BEFORE THE LOAD · MISSES PER SECOND', 'left:60px;top:40px')}`;
    rows.forEach((r, i) => {
      const y = 190 + i * 190;
      h += `<div id="rl${i}" style="position:absolute;left:60px;top:${y + 18}px;font:600 44px/1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${r[0]}</div>
        <div style="position:absolute;left:${BX}px;top:${y}px;width:1000px;height:82px;border-radius:14px;background:var(--sunken)"></div>
        <div id="rb${i}" style="position:absolute;left:${BX}px;top:${y}px;width:${r[1] * SC}px;height:82px;border-radius:14px;background:${r[2]};opacity:.85;transform-origin:0 50%"></div>
        <div id="rv${i}" style="position:absolute;left:${BX + r[1] * SC + 22}px;top:${y + 18}px;font:600 44px/1 var(--mono);color:${r[3]};white-space:nowrap">${r[1].toLocaleString('en-US')}</div>`;
    });
    h += `<div id="lim" style="position:absolute;left:${BX + 20000 * SC - 2}px;top:150px;width:4px;height:420px;background:var(--alert);opacity:.9"></div>
      <div id="limt" style="position:absolute;left:${BX + 20000 * SC - 330}px;top:582px;width:660px;text-align:center;font:500 30px/1.2 var(--mono);color:var(--alert)">database limit · 20,000/s</div>
      <div id="ok" style="position:absolute;left:60px;top:560px;width:600px;white-space:nowrap">${K.pill('half the limit', 'var(--ink-2)', 'rgba(255,255,255,.08)', 'font-size:32px;padding:10px 26px')}</div>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .8, out: tSecond - .45 });
    const $ = id => card.querySelector('#' + id);
    rows.forEach((r, i) => { const at = r[4] - .1; K.show(S, $('rl' + i), at, { dy: 8 }); S.each(t => { $('rb' + i).style.transform = `scaleX(${P(t, at, .9, ease.o4)})`; }); K.show(S, $('rv' + i), at + .5, { dy: 6 }); });
    K.show(S, $('lim'), C('over the limit') - 1.6, { dy: 0 }); K.show(S, $('limt'), C('over the limit') - 1.4, { dy: 6 });
    K.show(S, $('ok'), tFive + 1.4, { dy: 6, out: tPeak });
  }

  // ================================================== B: a slice at a time
  {
    const TX = 90, TW = 1480, TY = 150, xm = m => TX + m / 60 * TW;
    let h = `${K.kick('E JOINS IN SLICES · ONE POINT EVERY 5 MINUTES', 'left:60px;top:40px')}
      <div style="position:absolute;left:${TX}px;top:${TY + 20}px;width:${TW}px;height:6px;border-radius:3px;background:rgba(255,255,255,.22)"></div>
      <div id="tl0" style="position:absolute;left:${TX - 40}px;top:${TY + 96}px;font:600 30px/1 var(--mono);color:var(--ink-2)">17:00</div>
      <div id="tl1" style="position:absolute;left:${TX + TW - 90}px;top:${TY + 96}px;font:600 30px/1 var(--mono);color:var(--ink-2)">18:00</div>
      <div id="promo" style="position:absolute;left:${TX + TW - 60}px;top:${TY - 70}px;width:120px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">promo</div>`;
    for (let i = 1; i <= 8; i++) {
      h += `<div id="pt${i}" style="position:absolute;left:${xm(i * 5) - 26}px;top:${TY - 6}px;width:52px;height:52px;border-radius:50%;background:rgba(201,139,255,.55);border:3px solid var(--lilac);display:flex;align-items:center;justify-content:center;font:600 28px/1 var(--mono)">${i}</div>`;
      if (i % 2 === 0 || i === 1) h += `<div id="pl${i}" style="position:absolute;left:${xm(i * 5) - 48}px;top:${TY + 62}px;width:96px;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">17:${String(i * 5).padStart(2, '0')}</div>`;
    }
    h += `<div id="each" style="position:absolute;left:60px;top:330px">${K.pill('each point ≈ 1/40 of the keys · ≈ 1,250 misses/s', 'var(--lilac-edge)', 'rgba(201,139,255,.16)', 'font-size:34px;padding:12px 30px')}</div>
      <div id="done" style="position:absolute;left:60px;top:420px">${K.pill('E complete by 17:40 · 20 minutes before the promo', 'var(--ink)', 'rgba(255,255,255,.1)', 'font-size:34px;padding:12px 30px')}</div>
      <div id="warm" style="position:absolute;left:60px;top:300px;width:1540px;display:flex;align-items:center;gap:26px">
        <div style="padding:20px 30px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.18);font:600 38px/1.1 var(--sans)">slice keys<br><span style="font:500 28px var(--mono);color:var(--ink-3)">on A, B, C, D</span></div>
        <div id="wa" style="font:600 52px/1 var(--sans);color:var(--ok)">→</div>
        <div style="padding:20px 30px;border-radius:22px;background:rgba(117,208,121,.12);border:2px solid var(--ok);font:600 38px/1.1 var(--sans)">copied to E<br><span style="font:500 28px var(--mono);color:var(--ink-3)">in the background</span></div>
        <div id="wb" style="font:600 52px/1 var(--sans);color:var(--ok)">→</div>
        <div style="padding:20px 30px;border-radius:22px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);font:600 38px/1.1 var(--sans)">point goes live<br><span style="font:500 28px var(--mono);color:var(--ink-3)">E already holds its keys</span></div></div>
      <div id="wl" style="position:absolute;left:60px;top:480px">${K.pill('a warm cache means few misses', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:34px;padding:12px 30px')}</div>
      <div id="db" style="position:absolute;left:60px;top:300px;width:1540px;height:340px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.08em">DATABASE · READS PER SECOND</div>
        <div style="position:absolute;left:0;top:60px;width:1240px;height:70px;border-radius:14px;background:var(--sunken)"></div>
        <div id="dbf" style="position:absolute;left:0;top:60px;width:1240px;height:70px;border-radius:14px;background:rgba(201,139,255,.7);transform-origin:0 50%"></div>
        <div style="position:absolute;left:${1240 * .75 - 2}px;top:40px;width:4px;height:110px;background:var(--warn)"></div>
        <div style="position:absolute;left:${1240 * .75 - 180}px;top:158px;width:360px;text-align:center;font:600 32px/1.2 var(--mono);color:var(--warn)">15,000/s</div>
        <div id="dbl" style="position:absolute;left:1262px;top:72px;font:600 40px/1 var(--mono)"></div>
        <div id="pa" style="position:absolute;left:0;top:222px">${K.pill('over it: pause', 'var(--warn)', 'rgba(255,170,92,.14)', 'font-size:34px;padding:12px 30px')}</div>
        <div id="cl" style="position:absolute;left:380px;top:222px">${K.pill('still climbing: remove the last point', 'var(--alert)', 'rgba(255,138,138,.14)', 'font-size:34px;padding:12px 30px')}</div></div>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tSecond - .15, { tilt: true, d: .8, out: tSix - .5 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('tl0'), tSecond, { dy: 6 }); K.show(S, $('tl1'), tSecond, { dy: 6 }); K.show(S, $('promo'), tDone - 1.5, { dy: 6 });
    // points light one by one, 5 minutes apart
    const t0 = C('E has eight points') - .2, t1 = C('Add one every five') + 2.2;
    for (let i = 1; i <= 8; i++) { const at = lerp(t0, t1, (i - 1) / 7); K.show(S, $('pt' + i), at, { dy: 0, s: .6 }); const pl = $('pl' + i); if (pl) K.show(S, pl, at + .1, { dy: 5 }); }
    K.show(S, $('each'), C('Each costs') - .1, { dy: 10, out: tThird - .4 });
    K.show(S, $('done'), tDone - .1, { dy: 10, out: tThird - .4 });
    // warm
    K.show(S, $('warm'), tThird + .5, { dy: 12, out: tFourth - .4 });
    K.show(S, $('wl'), C('before the point goes live') - .5, { dy: 10, out: tFourth - .4 });
    // watch the database
    const db = $('db'), dbl = $('dbl'), fill = $('dbf');
    K.show(S, db, tFourth - .1, { dy: 12, out: tSix - .6 });
    S.each(t => { // rises to about 11,000, then over 15,000 and keeps climbing
      let v = 9000;
      v = lerp(9000, 11500, P(t, tFourth + .3, 1.6)); v = lerp(v, 16400, P(t, tOver - .6, 1.0, ease.io2)); v = lerp(v, 19200, P(t, tClimb - .4, 1.6, ease.io2));
      fill.style.transform = `scaleX(${v / 20000})`; dbl.textContent = Math.round(v / 100) * 100 > 0 ? (Math.round(v / 100) * 100).toLocaleString('en-US') : '';
      fill.style.background = v > 15000 ? (v > 18000 ? 'rgba(255,138,138,.8)' : 'rgba(255,170,92,.8)') : 'rgba(201,139,255,.7)';
    });
    K.show(S, $('pa'), tOver - .1, { dy: 10 }); K.show(S, $('cl'), tClimb - .1, { dy: 10 });
  }

  // ================================================== C: at six, five nodes
  {
    const nodes = ['A', 'B', 'C', 'D', 'E'], COL = ['61,181,255', '61,220,151', '207,202,219', '255,122,198', '201,139,255'];
    let h = `${K.kick('18:00 · THE PROMO STARTS', 'left:60px;top:40px')}`;
    nodes.forEach((n, i) => {
      const x = 60 + i * 316;
      h += `<div class="nd" style="position:absolute;left:${x}px;top:170px;width:290px;height:300px;border-radius:26px;background:rgba(${COL[i]},.12);border:2px solid rgb(${COL[i]});text-align:center">
        <div style="font:600 80px/1 var(--sans);margin-top:30px;color:rgb(${COL[i]})">${n}</div>
        <div style="font:600 52px/1 var(--mono);margin-top:34px">40,000</div><div style="font:500 30px/1 var(--mono);margin-top:12px;color:var(--ink-3)">reads/s</div></div>`;
    });
    h += `<div id="sx" style="position:absolute;left:60px;top:530px">${K.pill('200,000 reads/s ÷ 5 nodes = 40,000 each', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:38px;padding:14px 32px')}</div>`;
    const card = S.mk(h, 'left:130px;top:190px;width:1660px;height:710px', S.main, 'card');
    S.rv(card, tSix - .15, { tilt: true, d: .8, out: tipAt - .5 });
    [...card.querySelectorAll('.nd')].forEach((e, i) => K.show(S, e, tSix + .1 + i * .35, { dy: 14 }));
    K.show(S, card.querySelector('#sx'), C('five nodes carry') + .5, { dy: 10 });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Before the peak, a slice at a time, warm, and watch the database.');
};
