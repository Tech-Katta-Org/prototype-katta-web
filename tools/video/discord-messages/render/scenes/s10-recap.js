SCENES['s10-recap'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tEnd = C('Read the full case study');
  // ================================================== checklist
  const items = [
    ['clock', 'Bound partitions with a time bucket', C('Bound every partition'), '2, 4'],
    ['route', 'Coalesce reads, route by key', C('Coalesce identical reads'), '5'],
    ['layers', 'Quorum spreads a hot spot', C('Remember that quorum'), '4'],
    ['shield', 'Copy with checkpoints, compare, switch', C('for a big migration'), '8'],
  ];
  const RH = 128;
  let html = `<div style="position:absolute;left:48px;top:34px;font:500 30px/1 var(--mono);letter-spacing:.12em;color:var(--acc-edge)">TO RECAP</div>`;
  items.forEach((it, i) => {
    html += `<div class="it" style="position:absolute;left:48px;right:48px;top:${96 + i * RH}px;height:${RH - 20}px;display:flex;align-items:center;gap:30px;border-radius:24px;background:var(--sunken);padding:0 34px">
      <div class="ck" style="width:68px;height:68px;border-radius:50%;background:rgba(255,122,198,.16);display:flex;align-items:center;justify-content:center;color:var(--acc-edge);flex:none">${K.icon(it[0], 38, 'currentColor', 2)}</div>
      <div style="font:600 48px/1.1 var(--sans);letter-spacing:-.025em;flex:1;white-space:nowrap">${it[1]}</div>
      <div class="tk" style="width:60px;height:60px;border-radius:50%;border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;color:var(--ok);flex:none">${K.icon('check', 34, 'currentColor', 2.6)}</div></div>`;
  });
  const card = S.mk(html, `left:230px;top:200px;width:1460px;height:${96 + items.length * RH + 20}px`, S.main, 'card');
  S.rv(card, 1.75, { tilt: true, out: tEnd - .25, od: .7, d: .9 });
  const its = [...card.querySelectorAll('.it')];
  its.forEach((e, i) => S.rv(e, Math.max(items[i][2] - .2, 1.95), { d: .6, dx: 36, dy: 0 }));
  S.each(t => its.forEach((e, i) => {
    const nx = items[i + 1], cur = !nx || t < nx[2] - .2;
    e.style.boxShadow = cur && t > items[i][2] - .2 ? '0 0 0 2px var(--acc)' : 'none';
    const tk = e.querySelector('.tk'), k = P(t, items[i][2] + .6, .4);
    tk.style.borderColor = k > .5 ? 'var(--ok)' : 'rgba(255,255,255,.2)'; tk.style.background = k > .5 ? 'rgba(117,208,121,.15)' : 'transparent';
    tk.firstChild.style.opacity = k; tk.style.transform = `scale(${1 + .15 * Math.sin(Math.PI * k)})`;
  }));
  // ================================================== end card
  const wrap = S.mk('', 'left:0;top:0;width:1920px;height:1080px');
  S.rv(wrap, tEnd - .1, { panel: true, d: .5, dy: 0, s: 1 });
  const mark = S.mk(K.mark(64), 'left:0;width:1920px;top:250px;display:flex;justify-content:center;align-items:center;gap:24px', wrap);
  const kick = S.mk('FREE CASE STUDY', 'left:0;width:1920px;top:400px;text-align:center;font:500 34px/1 var(--mono);letter-spacing:.16em;color:var(--ink-3)', wrap);
  const head = S.mk("Discord's message store", 'left:0;width:1920px;top:460px;text-align:center;font:600 96px/1.05 var(--sans);letter-spacing:-.045em', wrap);
  const urlParts = [['tech', C('tech')], ['.', C('dot')], ['katta', C('katta')], ['.', C('dot', 1)], ['cc', C('cc')]];
  const url = S.mk(urlParts.map(p => `<span class="u" style="display:inline-block">${p[0]}</span>`).join(''), 'left:0;width:1920px;top:660px;text-align:center;font:500 92px/1 var(--mono);letter-spacing:-.01em;color:var(--ink-3)', wrap);
  const us = [...url.querySelectorAll('.u')];
  const line = S.mk('', 'left:610px;width:700px;top:790px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent)', wrap);
  S.each(t => {
    K.fx(mark, P(t, tEnd - .1, .8), 24);
    K.fx(kick, P(t, tEnd + .2, .6), 16);
    K.fx(head, P(t, C('case study') - .2, .8), 30, 0, .98);
    url.style.opacity = P(t, C('try the lab') - .2, .6);
    us.forEach((u, i) => {
      const k = P(t, urlParts[i][1] - .15, .35);
      u.style.color = k > .5 ? 'var(--acc-edge)' : 'var(--ink-3)';
      u.style.transform = `translateY(${(-10 * Math.sin(Math.PI * k)).toFixed(1)}px)`;
      u.style.textShadow = k > .5 ? '0 0 28px rgba(255,122,198,.45)' : 'none';
    });
    const la = P(t, C('cc') + .1, .8, ease.o4); line.style.opacity = la; line.style.transform = `scaleX(${la})`;
  });
  S.hideChapter = tEnd + .1;
};
