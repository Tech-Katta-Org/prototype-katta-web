SCENES['s10-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tEnd = C('Read the full article');
  // ================================================== checklist
  const items = [
    ['user', 'Start with the callers; map each requirement', C('Start with the callers'), '1'],
    ['route', 'Choose the style by who is calling', C('Choose the style'), '2'],
    ['repeat', 'Resources as nouns; know what is safe to retry', C('Name resources'), '3'],
    ['doc', 'Clear status codes, one error shape', C('Return clear status codes'), '4'],
    ['key', 'Page every list; a key on every paid write', C('Page every list'), '5'],
    ['layers', 'Add, never rename', C('Add, never rename'), '6'],
    ['shield', 'Check who is calling, and whether they may', C('And check who'), '9']
  ];
  const RH = 98;
  let html = '';
  items.forEach((it, i) => {
    html += `<div class="it" style="position:absolute;left:48px;right:48px;top:${34 + i * RH}px;height:${RH - 14}px;display:flex;align-items:center;gap:30px;border-radius:24px;background:var(--sunken);padding:0 32px">
      <div class="ck" style="width:60px;height:60px;border-radius:50%;background:rgba(201,139,255,.16);display:flex;align-items:center;justify-content:center;color:var(--lilac-edge);flex:none">${K.icon(it[0], 34, 'currentColor', 2)}</div>
      <div style="font:600 42px/1.1 var(--sans);letter-spacing:-.025em;flex:1;white-space:nowrap">${it[1]}</div>
      <div style="font:500 26px/1 var(--mono);color:var(--ink-3);flex:none">ch. ${it[3]}</div></div>`;
  });
  const card = S.mk(html, `left:230px;top:175px;width:1460px;height:${34 + items.length * RH + 20}px`, S.main, 'card');
  S.rv(card, 2.4, { tilt: true, out: tEnd - .25, od: .7, d: .9 });
  [...card.querySelectorAll('.it')].forEach((e, i) => S.rv(e, items[i][2] - .15, { d: .6, dx: 36, dy: 0 }));
  // ================================================== end card
  const head = S.mk('Read the<br>full article', 'left:0;width:1920px;top:250px;text-align:center;font:600 124px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .1, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:596px;text-align:center;font:500 84px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('at tech.katta.cc') - .1, { d: .9, dy: 28 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:780px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:552px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--lilac),transparent);transform-origin:50% 50%');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};
