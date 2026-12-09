SCENES['s09-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tEnd = C('The full lesson') - .2;
  const items = [
    ['List the questions and their rates', C('List the questions')],
    ['Say where each number comes from', C('Say where each')],
    ['Count network round trips first', C('Count network')],
    ['Do the size sum before anyone says shard', C('Do the size')],
    ['Compare each rate with one part', C('Compare each')],
    ['Add a component only when a number needs it', C('Add a component')],
    ['Say availability as downtime', C('And say availability')],
  ];
  const RH = 92;
  let html = `<div style="position:absolute;left:50px;top:22px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.1em">NUMBERS TO KNOW</div>`;
  items.forEach((it, i) => {
    html += `<div class="it" style="position:absolute;left:44px;right:44px;top:${72 + i * RH}px;height:${RH - 12}px;display:flex;align-items:center;gap:28px;border-radius:22px;background:var(--sunken);padding:0 28px">
      <div class="ck" style="width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;flex:none"><span class="cm" style="display:flex">${K.icon('check', 32, 'var(--acc-edge)', 2.8)}</span></div>
      <div style="font:600 42px/1.1 var(--sans);letter-spacing:-.025em;white-space:nowrap">${it[0]}</div></div>`;
  });
  const card = S.mk(html, `left:230px;top:150px;width:1460px;height:${72 + items.length * RH + 20}px`, S.main, 'card');
  S.rv(card, 1.3, { tilt: true, out: tEnd - .25, od: .7, d: .9 });
  card.querySelectorAll('.it').forEach((e, i) => {
    const t0 = items[i][1] - .2, ck = e.querySelector('.ck'), cm = e.querySelector('.cm');
    S.each(t => {
      const a = P(t, 1.5 + i * .12, .5, ease.o4), k = P(t, t0 + .25, .35, ease.o4);
      e.style.opacity = a * lerp(.55, 1, P(t, t0, .3)); e.style.transform = `translateX(${(1 - a) * 36}px)`;
      cm.style.opacity = k; cm.style.transform = `scale(${lerp(.4, 1, k)})`;
      ck.style.background = `rgba(201,139,255,${(.2 * k).toFixed(3)})`; ck.style.borderColor = k > .5 ? 'var(--acc)' : 'rgba(255,255,255,.22)';
      e.style.boxShadow = `inset 5px 0 0 rgba(201,139,255,${(P(t, t0, .3) * (1 - P(t, (items[i + 1] ? items[i + 1][1] : 1e9) - .2, .4))).toFixed(2)})`;
    });
  });
  // end card
  const head = S.mk('The full lesson', 'left:0;width:1920px;top:200px;text-align:center;font:600 124px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .05, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:470px;text-align:center;font:500 96px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('tech dot') - .15, { d: .9, dy: 28 });
  const sub = S.mk("Numbers to know: sizing Uber Eats' dinner peak on one machine", 'left:0;width:1920px;top:620px;text-align:center;font:500 42px/1 var(--sans);color:var(--ink-3)');
  S.rv(sub, C('with every figure') - .1, { d: .9, dy: 20 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:770px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.3, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:420px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);transform-origin:50% 50%');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a * (.75 + .25 * Math.sin(t * 2.2)); line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};
