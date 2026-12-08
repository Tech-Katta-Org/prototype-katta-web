SCENES['s09-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tEnd = C('Read the full article');
  // ================================================== checklist
  const items = [
    ['bolt', 'Fast: memory, one command at a time', C('Redis is fast because'), '1'],
    ['layers', 'Name the structure for each job', C('Name the structure'), '2'],
    ['repeat', 'A cache with an expiry; delete on change', C('Use Redis as a cache'), '3'],
    ['scale', 'Set maxmemory and an eviction policy', C('Set max memory'), '4'],
    ['shield', 'Know what a crash and a failover can lose', C('Know what a crash'), '5–6'],
    ['globe', 'Redis Cluster for keys; a cache per region', C('Split keys with Redis Cluster'), '7–8'],
    ['db', "Data you can't lose: in a database", C("And keep data you can't lose"), '5'],
  ];
  const RH = 96;
  let html = '';
  items.forEach((it, i) => {
    html += `<div class="it" style="position:absolute;left:44px;right:44px;top:${32 + i * RH}px;height:${RH - 14}px;display:flex;align-items:center;gap:28px;border-radius:24px;background:var(--sunken);padding:0 30px">
      <div style="width:58px;height:58px;border-radius:50%;background:rgba(255,162,77,.16);display:flex;align-items:center;justify-content:center;color:var(--peach-edge);flex:none">${K.icon(it[0], 32, 'currentColor', 2)}</div>
      <div style="font:600 40px/1.1 var(--sans);letter-spacing:-.025em;flex:1;white-space:nowrap">${it[1]}</div>
      <div style="font:500 28px/1 var(--mono);color:var(--ink-3);flex:none">ch. ${it[3]}</div></div>`;
  });
  const card = S.mk(html, `left:230px;top:150px;width:1460px;height:${32 + items.length * RH + 18}px`, S.main, 'card');
  S.rv(card, 1.6, { tilt: true, out: tEnd - .25, od: .7, d: .9 });
  [...card.querySelectorAll('.it')].forEach((e, i) => S.rv(e, items[i][2] - .15, { d: .6, dx: 36, dy: 0 }));
  // ================================================== end card
  const head = S.mk('Read the full article,<br>free', 'left:0;width:1920px;top:250px;text-align:center;font:600 124px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .1, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:596px;text-align:center;font:500 84px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('at tech dot katta') - .1, { d: .9, dy: 28 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:780px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:552px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--peach),transparent)');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};
