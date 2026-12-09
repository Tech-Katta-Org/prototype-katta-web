SCENES['s10-close'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tEnd = C('Read the full article'), tQ = C('ask one question'), tA = C('hash mod N'), tB = C('With a ring');
  const q = S.mk('How many keys move,<br>and can the database<br>take their misses?', 'left:0;width:1920px;top:270px;text-align:center;font:600 92px/1.1 var(--sans);letter-spacing:-.04em');
  S.rv(q, C('How many keys') - .2, { panel: true, d: .9, dy: 34, out: tA - .35 });
  const row = (y, name, ans, verdict, col, bg, at, out) => {
    const e = S.mk(`<div style="width:1500px;display:flex;align-items:center;gap:34px;padding:0 44px;height:190px;border-radius:30px;background:${bg};border:2px solid ${col}">
      <div style="font:600 50px/1.1 var(--sans);letter-spacing:-.03em;width:520px">${name}</div>
      <div style="font:600 56px/1 var(--mono);letter-spacing:-.03em;flex:1;white-space:nowrap">${ans}</div>
      <div style="font:600 64px/1 var(--sans);color:${col}">${verdict}</div></div>`, `left:210px;top:${y}px`);
    S.rv(e, at, { panel: true, d: .8, dy: 24, out });
    return e;
  };
  row(240, 'hash % N', '80% move', 'No', 'var(--alert)', 'rgba(255,138,138,.1)', tA - .1, tEnd - .35);
  row(480, 'ring, slow and warmed', 'a fifth, in slices', 'Yes', 'var(--ok)', 'rgba(117,208,121,.1)', tB - .1, tEnd - .35);
  const q2 = S.mk('How many keys move, and can the database take their misses?', 'left:210px;top:130px;width:1500px;font:500 34px/1.2 var(--mono);color:var(--ink-3)');
  S.rv(q2, tA - .1, { d: .7, dy: 10, out: tEnd - .35 });
  const head = S.mk('Read the<br>full article', 'left:0;width:1920px;top:250px;text-align:center;font:600 124px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .1, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:596px;text-align:center;font:500 84px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('tech dot katta') - .1, { d: .9, dy: 28 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:780px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:552px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--lilac),transparent);transform-origin:50% 50%');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};
