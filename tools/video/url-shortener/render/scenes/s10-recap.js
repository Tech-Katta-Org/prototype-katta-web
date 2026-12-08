SCENES['s10-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  document.querySelector('#chapter .ttl').textContent = 'Recap';
  const tEnd = C('Read the full article');
  // ================================================== checklist, each line ticking as it is spoken
  const items = [
    ['Two paths: making links, opening them', '1', C('Split making')],
    ['The numbers: 1,200 writes, 350,000 reads a second', '2', C('Do the numbers')],
    ['Counter blocks, shuffled, random tail for private', '5', C('Use a counter')],
    ['Answer with a 302', '6', C('Answer with')],
    ['A cache in front, then the CDN', '7', C('Put a cache')],
    ['Three regions', '8', C('Serve three regions')],
    ['Clicks counted off the redirect path', '9', C('count clicks off')],
  ];
  const RH = 96;
  let html = '';
  items.forEach((it, i) => {
    html += `<div class="it" style="position:absolute;left:44px;right:44px;top:${30 + i * RH}px;height:${RH - 14}px;display:flex;align-items:center;gap:28px;border-radius:22px;background:var(--sunken);padding:0 30px">
      <div class="ck" style="width:56px;height:56px;border-radius:50%;border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;flex:none"><span class="cm" style="display:flex">${K.icon('check', 34, 'var(--mint-edge)', 2.8)}</span></div>
      <div style="font:600 40px/1.1 var(--sans);letter-spacing:-.025em;flex:1;white-space:nowrap">${it[0]}</div>
      <div style="font:500 28px/1 var(--mono);color:var(--ink-3);flex:none">ch. ${it[1]}</div></div>`;
  });
  const card = S.mk(html, `left:210px;top:150px;width:1500px;height:${30 + items.length * RH + 16}px`, S.main, 'card');
  S.rv(card, 1.4, { tilt: true, out: tEnd - .25, od: .7, d: .9 });
  const els = [...card.querySelectorAll('.it')];
  els.forEach((e, i) => {
    const t0 = items[i][2] - .2, ck = e.querySelector('.ck'), cm = e.querySelector('.cm');
    S.each(t => {
      const a = P(t, t0, .55, ease.o4); e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 36}px)`;
      const k = P(t, t0 + .25, .35, ease.o4); cm.style.opacity = k; cm.style.transform = `scale(${lerp(.4, 1, k)})`;
      ck.style.background = `rgba(61,220,151,${(.18 * k).toFixed(3)})`; ck.style.borderColor = k > .5 ? 'var(--mint)' : 'rgba(255,255,255,.2)';
    });
  });
  // ================================================== end card
  const head = S.mk('Read the article<br>and try the lab', 'left:0;width:1920px;top:220px;text-align:center;font:600 120px/1.06 var(--sans);letter-spacing:-.05em');
  S.rv(head, tEnd - .1, { panel: true, d: 1, dy: 44, s: .98 });
  const url = S.mk('tech.katta.cc', 'left:0;width:1920px;top:560px;text-align:center;font:500 84px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.01em');
  S.rv(url, C('at tech') - .1, { d: .9, dy: 28 });
  const sub = S.mk('Design a URL shortener', 'left:0;width:1920px;top:680px;text-align:center;font:500 40px/1 var(--sans);color:var(--ink-3)');
  S.rv(sub, C('try the lab') - .1, { d: .9, dy: 20 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:790px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, tEnd + 1.2, { d: 1, dy: 20 });
  const line = S.mk('', 'left:660px;width:600px;top:520px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);transform-origin:50% 50%');
  S.each(t => { const a = P(t, tEnd + .6, 1.1, ease.o4); line.style.opacity = a * (.75 + .25 * Math.sin(t * 2.2)); line.style.transform = `scaleX(${a})`; });
  S.hideChapter = tEnd + .1;
};
