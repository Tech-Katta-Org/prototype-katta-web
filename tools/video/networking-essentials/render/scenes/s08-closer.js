SCENES['s08-closer'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tReg = C('A cloud region'), tCdn = C('For things many people read'), tCity = C("And keep a city's");
  // ================================================== A: distance costs time
  {
    const q = S.mk('Distance costs time', 'left:0;width:1920px;top:300px;text-align:center;font:600 150px/1 var(--sans);letter-spacing:-.05em');
    S.rv(q, Math.max(2.4, C('Distance costs time') - .2), { panel: true, out: tReg - .35, od: .5, d: .9, dy: 40 });
    const rows = [['New York', '8 ms'], ['Chicago', '25 ms'], ['London', '80 ms'], ['Mumbai', '200 ms']];
    let h = '';
    rows.forEach((r, i) => { h += `<div class="r" style="display:inline-flex;align-items:baseline;gap:14px;margin:0 22px;padding:16px 30px;border-radius:22px;background:var(--card);box-shadow:var(--shadow);font:500 36px/1 var(--mono);color:var(--ink-2)">${r[0]}<span style="font:600 50px/1 var(--mono);color:${i === 3 ? 'var(--alert)' : '#fff'}">${r[1]}</span></div>`; });
    const row = S.mk(h, 'left:0;width:1920px;top:560px;text-align:center');
    const sub = S.mk('round trip from Virginia, about', 'left:0;width:1920px;top:500px;text-align:center;font:500 32px/1 var(--mono);color:var(--ink-3)');
    S.rv(sub, C('so get closer') - .3, { out: tReg - .35, od: .5, d: .6, dy: 14 });
    [...row.querySelectorAll('.r')].forEach((e, i) => S.rv(e, C('so get closer') + i * .2, { out: tReg - .35, od: .5, d: .6, dy: 22 }));
  }
  // ================================================== B: zones in a region
  {
    const tIn = tReg - .2, tOut = tCdn - .3;
    const tZ = C('separate buildings'), tMs = C('a millisecond or two'), tRun = C('Run in three zones'), tDown = C('and you survive') - .1;
    const XS = [80, 580, 1080], BW = 340;
    let html = `<div style="position:absolute;left:40px;top:40px;width:1420px;height:430px;border-radius:30px;border:2px dashed rgba(201,139,255,.45);background:rgba(201,139,255,.05)"></div>
      <div style="position:absolute;left:72px;top:58px;font:500 30px/1 var(--mono);letter-spacing:.1em;color:var(--lilac-edge)">US EAST · VIRGINIA</div>`;
    ['A', 'B', 'C'].forEach((z, i) => {
      html += `<div class="z" style="position:absolute;left:${XS[i]}px;top:130px;width:${BW}px;height:300px;border-radius:26px;background:var(--sunken);border:2px solid rgba(255,255,255,.22);text-align:center">
        <div class="ic" style="margin-top:34px;color:var(--lilac-edge)">${K.icon('server', 100, 'currentColor', 1.6)}</div>
        <div style="font:600 46px/1 var(--sans);margin-top:18px">Zone ${z}</div>
        <div class="st" style="margin-top:20px;display:inline-block">${K.pill('serving', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:30px')}</div></div>`;
    });
    [0, 1].forEach(i => { html += `<div class="ms" style="position:absolute;left:${XS[i] + BW}px;top:262px;width:${XS[i + 1] - XS[i] - BW}px;text-align:center"><div style="font:500 28px/1 var(--mono);color:var(--ink-2)">1–2 ms</div><div style="height:3px;background:rgba(232,210,255,.6);margin:10px 8px 0;border-radius:2px"></div></div>`; });
    html += `<div id="note" style="position:absolute;left:0;top:500px;width:1500px;text-align:center;font:600 50px/1 var(--sans);letter-spacing:-.03em">A building goes down. The region keeps serving.</div>`;
    const card = S.mk(html, 'left:210px;top:260px;width:1500px;height:590px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const zs = [...card.querySelectorAll('.z')], mss = [...card.querySelectorAll('.ms')], note = card.querySelector('#note');
    S.each(t => {
      zs.forEach((z, i) => {
        const a = P(t, Math.min(tZ - .3, tIn + .5) + i * .3, .6, ease.o4); z.style.opacity = a; z.style.transform = `translateY(${(1 - a) * 30}px)`;
        const dn = i === 2 ? P(t, tDown, .5) : 0;
        z.style.borderColor = dn > .5 ? 'var(--alert)' : 'rgba(255,255,255,.22)';
        z.querySelector('.ic').style.color = dn > .5 ? 'var(--alert)' : 'var(--lilac-edge)';
        z.querySelector('.ic').style.opacity = 1 - .5 * dn;
        const st = z.querySelector('.st span, .st > *');
        if (i === 2) { const pill = z.querySelector('.st'); pill.innerHTML = dn > .5 ? K.pill('down', 'var(--alert)', 'rgba(255,138,138,.14)', 'font-size:30px') : K.pill('serving', 'var(--ok)', 'rgba(117,208,121,.14)', 'font-size:30px'); }
        z.style.boxShadow = i < 2 && t > tRun ? `0 0 ${24 + 10 * Math.sin(t * 4 + i)}px -6px rgba(117,208,121,.55)` : 'none';
      });
      mss.forEach(m => { m.style.opacity = P(t, tMs - .2, .6); });
      note.style.opacity = P(t, tDown - .1, .6); note.style.transform = `translateY(${(1 - P(t, tDown - .1, .6)) * 14}px)`;
    });
  }
  // ================================================== C: CDN
  S.fig('cdn-edge', { in: tCdn - .2, out: tCity - .3, w: 1500, cy: 520, od: .6, map: t => Math.max(0, t - (tCdn - .1)) % 9.8 });
  // ================================================== D: regions
  S.fig('nw-regions', { in: tCity - .2, out: tipAt - .3, w: 1500, cy: 500, od: .6,
    anchors: [[tCity - .1, 0], [C('A New York order') - .1, 0], [C('London rider') - .6, 1], [C('and Asia in Mumbai') - .8, 2]] });
  // ================================================== tip
  S.dimMain(tipAt);
  S.tip(tipAt, 'Ask where the users are<br>before you draw regions.');
};
