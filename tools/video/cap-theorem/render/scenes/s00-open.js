SCENES['s00-open'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tLondon = C('She is in London'), tItem = C('the last mushroom risotto'), tPrice = C('$18.40'), tSame = C('At the same moment'),
    tTwo = C('One portion, two buyers'), tTalk = C("can't talk"), tVideo = C('This video shows');
  S.hideChapter = tVideo - .2;

  // ---------------------------------------------------------------- Priya's phone
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div style="position:absolute;inset:16px;border-radius:50px;background:#17161F;overflow:hidden;padding:30px 26px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:30px"><div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 40px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div></div>
      <div style="font:600 40px/1.05 var(--sans);letter-spacing:-.03em">Olive &amp; Thyme</div>
      <div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin:10px 0 30px">restaurant 58</div>
      <div id="item"><div style="font:500 32px/1.2 var(--sans);color:var(--ink-2)">Mushroom risotto</div>
        <div id="pcnt" style="display:inline-block;margin-top:12px;padding:6px 16px;border-radius:999px;background:rgba(201,139,255,.16);font:500 28px/1.2 var(--mono);color:var(--lilac-edge)">1 left</div></div>
      <div style="height:2px;background:rgba(255,255,255,.08);margin:30px 0 20px"></div>
      <div id="tot" style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:500 28px/1 var(--mono);color:var(--ink-3)">TOTAL</span><span style="font:600 46px/1 var(--mono);letter-spacing:-.02em">$18.40</span></div>
      <div id="btn" style="margin-top:40px;height:84px;border-radius:24px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 34px/1 var(--sans);position:relative;overflow:hidden">Place order<div id="rip" style="position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.55);left:50%;top:50%;margin:-15px;opacity:0"></div></div>
      <div id="who" style="position:absolute;left:26px;bottom:30px;font:500 26px/1 var(--mono);color:var(--sky-edge);display:flex;gap:10px;align-items:center">${K.icon('pin', 30, 'var(--sky)')}Priya · London</div>
    </div>`, 'left:190px;top:165px;width:370px;height:740px');
  S.rv(phone, S.LEAD + .5, { tilt: true, dy: 60, d: .9 });
  S.each(t => { phone.style.left = lerp(775, 190, P(t, tSame - .35, .9, ease.io3)) + 'px'; });
  const $p = id => phone.querySelector('#' + id);
  K.show(S, $p('item'), tItem - .2); K.show(S, $p('tot'), tPrice - .25); K.show(S, $p('who'), tLondon - .1);
  const btn = $p('btn'), rip = $p('rip'), tap = tSame - .5;
  S.each(t => {
    btn.style.opacity = P(t, tPrice, .5);
    const pr = P(t, tap, .12, ease.lin) * (1 - P(t, tap + .12, .3, ease.o2)); btn.style.transform = `scale(${1 - .04 * pr})`;
    const rk = P(t, tap, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 11})`;
  });

  // ---------------------------------------------------------------- Nadia's till
  const till = S.mk(`
    <div style="font:500 28px/1 var(--mono);color:var(--lilac-edge);letter-spacing:.08em">THE TILL · RESTAURANT 58</div>
    <div style="font:600 44px/1.1 var(--sans);letter-spacing:-.025em;margin-top:20px">Nadia, Olive &amp; Thyme</div>
    <div style="display:flex;align-items:center;gap:30px;margin-top:44px;padding:26px 30px;border-radius:22px;background:var(--sunken)">
      <div style="font:600 42px/1.1 var(--sans);letter-spacing:-.02em;flex:1">Mushroom risotto</div>
      <div id="tcnt" style="padding:8px 20px;border-radius:999px;background:rgba(201,139,255,.16);font:500 30px/1.2 var(--mono);color:var(--lilac-edge)">1 left</div></div>
    <div id="walk" style="display:flex;align-items:center;gap:16px;margin-top:34px;font:500 32px/1.2 var(--sans);color:var(--ink-2)">${K.icon('user', 40, 'var(--ink-3)')}A walk-in diner pays at the till</div>`,
    'left:900px;top:250px;width:820px;padding:44px 52px 52px', S.main, 'card');
  S.rv(till, tSame - .1, { tilt: true, d: .8 });
  K.show(S, till.querySelector('#walk'), tSame + .5, { dy: 12 });

  // both counters drop to zero at the same moment: one portion, two buyers
  const pc = $p('pcnt'), tc = till.querySelector('#tcnt');
  S.each(t => {
    const z = t > tTwo - .35;
    [pc, tc].forEach(e => { e.textContent = z ? '0 left' : '1 left'; e.style.background = z ? 'rgba(255,138,138,.16)' : 'rgba(201,139,255,.16)'; e.style.color = z ? 'var(--alert)' : 'var(--lilac-edge)'; });
  });
  const two = S.mk(K.pill(K.cross(32) + ' one portion, two buyers', 'var(--alert)', 'rgba(255,138,138,.12)', 'font-size:34px;padding:12px 28px 12px 12px'), 'left:900px;top:792px');
  K.show(S, two, tTwo - .1, { dy: 12 });

  // the two sides can't talk: a dashed link with a cross between phone and till
  const svg = S.svgLayer();
  const NS = 'http://www.w3.org/2000/svg';
  const ln = document.createElementNS(NS, 'path'); ln.setAttribute('d', 'M590 540 H880'); ln.setAttribute('stroke', 'var(--alert)'); ln.setAttribute('stroke-width', 4); ln.setAttribute('stroke-dasharray', '14 12'); ln.setAttribute('fill', 'none'); svg.appendChild(ln);
  const x = document.createElementNS(NS, 'path'); x.setAttribute('d', 'M715 515 l50 50 M765 515 l-50 50'); x.setAttribute('stroke', 'var(--alert)'); x.setAttribute('stroke-width', 8); x.setAttribute('stroke-linecap', 'round'); svg.appendChild(x);
  S.each(t => { const a = P(t, tTalk - .2, .5); ln.style.opacity = a; x.style.opacity = a; });

  // ---------------------------------------------------------------- title
  S.dimMain(tVideo - .1);
  const tt = S.mk(`<div style="font:500 36px/1 var(--mono);color:var(--acc-edge);letter-spacing:.14em;margin-bottom:34px">CONCEPT // 07</div>
    <div style="font:600 150px/1 var(--sans);letter-spacing:-.05em">CAP theorem</div>
    <div style="font:500 60px/1.15 var(--sans);color:var(--ink-2);letter-spacing:-.02em;margin-top:30px">when two copies can't talk</div>
    <div id="ul" style="width:520px;height:5px;margin:46px auto 0;border-radius:3px;background:linear-gradient(90deg,transparent,var(--lilac),transparent)"></div>`,
    'left:0;width:1920px;top:300px;text-align:center', S.stage, '');
  tt.style.position = 'absolute'; tt.style.zIndex = 12;
  S.rv(tt, tVideo, { d: 1, dy: 40, s: .98, tilt: true });
  const ul = tt.querySelector('#ul');
  S.each(t => { const a = P(t, tVideo + .5, 1.1, ease.o4); ul.style.transform = `scaleX(${a})`; ul.style.opacity = a; });
};
