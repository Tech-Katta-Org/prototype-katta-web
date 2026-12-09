SCENES['s10-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tEnd = C('Read the full article');
  const items = [
    ['wifi', 'A partition loses messages; the machines still run', C('A partition loses messages'), '1'],
    ['scale', 'While it lasts, a side must refuse or accept', C('During one'), '2'],
    ['lock', 'Refuse: a majority writes; the cost is errors', C('Refusing needs'), '3'],
    ['repeat', 'Accept: merge rules; the cost is a fix afterwards', C('Accepting needs'), '4'],
    ['layers', 'Decide per feature; escrow for counted stock', C('Decide per feature'), '5'],
    ['clock', 'With no partition, the price is latency', C('Even when nothing is broken'), '6'],
    ['user', 'Give users the level they need', C('Give users the level'), '7'],
    ['shield', 'Plan the recovery up front', C('And plan the recovery'), '9'],
  ];
  const RH = 84;
  let html = '';
  items.forEach((it, i) => {
    html += `<div class="it" style="position:absolute;left:44px;right:44px;top:${28 + i * RH}px;height:${RH - 12}px;display:flex;align-items:center;gap:28px;border-radius:22px;background:var(--sunken);padding:0 30px">
      <div style="width:54px;height:54px;border-radius:50%;background:rgba(201,139,255,.16);display:flex;align-items:center;justify-content:center;color:var(--lilac-edge);flex:none">${K.icon(it[0], 32, 'currentColor', 2)}</div>
      <div style="font:600 40px/1.1 var(--sans);letter-spacing:-.025em;flex:1;white-space:nowrap">${it[1]}</div>
      <div style="font:500 28px/1 var(--mono);color:var(--ink-3);flex:none">ch. ${it[3]}</div></div>`;
  });
  const card = S.mk(html, `left:190px;top:140px;width:1540px;height:${28 + items.length * RH + 16}px`, S.main, 'card');
  const tCard = Math.max(C("Let's put it together"), S.docked());
  S.rv(card, tCard, { tilt: true, out: tEnd - .25, od: .7, d: .9 });
  [...card.querySelectorAll('.it')].forEach((e, i) => S.rv(e, Math.max(items[i][2] - .15, tCard + .35), { d: .6, dx: 36, dy: 0 }));
  const head = S.mk('Read the<br>full article', 'left:0;width:1920px;top:250px;text-align:center;font:600 124px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .1, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:596px;text-align:center;font:500 84px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('tech dot katta dot cc') - .1, { d: .9, dy: 28 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:780px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:552px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--lilac),transparent);transform-origin:50% 50%');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};
