SCENES['s00-open'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  S.hideChapter = C('Friday', 0, -.15);
  const tVa = C('Virginia') - .25, tBand = C('From seven') - .1, tNY = C('New York') - .2, tBusy = C('busiest') - .3;
  const tPriya = C('Priya') - .15, tSofia = C("Sofia's") - .15, tLeo = C("Leo's") - .15;
  const tOne = C('Can this evening') - .1, tMach = C('one machine') - .35;
  const tLine = C('The numbers and design') - .1, tOwn = C('our own estimates') - .2, tNot = C("not Uber's") - .1;
  const tTitle = C('This video') - .1, tChips = C('numbers to know') - .2;

  // ============================================================ A: Virginia, the clock, the peak
  {
    const R = K.rng(11);
    let dots = '';
    for (let y = 0; y < 14; y++) for (let x = 0; x < 22; x++) {
      // a rough blob of land: an ellipse with a seeded ragged edge
      const dx = (x - 10.5) / 10.8, dy = (y - 6.5) / 6.4, e = dx * dx + dy * dy + (R() - .5) * .22;
      if (e < 1) dots += `<span class="dt" style="position:absolute;left:${x * 30}px;top:${y * 30}px;width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.16)"></span>`;
    }
    const cx = 1190, cy = 330, rad = 190, pt = (deg, r) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
    const arc = (a0, a1, r) => { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
    let ticks = '';
    for (let h = 1; h <= 12; h++) { const [x0, y0] = pt(h * 30, rad - 4), [x1, y1] = pt(h * 30, rad - 22); ticks += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="rgba(255,255,255,.4)" stroke-width="4" stroke-linecap="round"/>`; }
    const html = `<div style="position:absolute;left:60px;top:40px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.1em">FRIDAY · US EAST</div>
      <div id="map" style="position:absolute;left:60px;top:120px;width:660px;height:420px;transform:scale(1.2);transform-origin:0 0">${dots}
        <div id="va" style="position:absolute;left:440px;top:150px;width:0;height:0"><div id="vag" style="position:absolute;left:-90px;top:-90px;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,rgba(201,139,255,.7),transparent 70%)"></div><div style="position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:var(--acc);border:4px solid #fff"></div></div>
        <div id="nyp" style="position:absolute;left:470px;top:70px;width:18px;height:18px;border-radius:50%;background:var(--sky)"></div>
      </div>
      <div id="vl" style="position:absolute;left:60px;top:660px;display:flex;align-items:center;gap:20px">${K.chip('Virginia (US East)', 'acc', 36)}</div>
      <svg width="1540" height="740" style="position:absolute;left:0;top:0;overflow:visible">
        <circle cx="${cx}" cy="${cy}" r="${rad}" fill="#17161F" stroke="rgba(255,255,255,.26)" stroke-width="4"/>
        ${ticks}
        <path id="band" d="${arc(210, 270, rad - 40)}" fill="none" stroke="var(--acc)" stroke-width="38" stroke-linecap="butt" stroke-dasharray="400" stroke-dashoffset="400" opacity=".9"/>
        <path id="hh" d="M${cx} ${cy}L${cx} ${cy - 104}" stroke="#fff" stroke-width="9" stroke-linecap="round" transform="rotate(210 ${cx} ${cy})"/>
        <path id="mh" d="M${cx} ${cy}L${cx} ${cy - 150}" stroke="#fff" stroke-width="5" stroke-linecap="round" transform="rotate(0 ${cx} ${cy})"/>
        <circle cx="${cx}" cy="${cy}" r="10" fill="#fff"/>
      </svg>
      <div id="bl" style="position:absolute;left:${cx - 180}px;top:${cy + 245}px;width:360px;text-align:center;font:600 56px/1 var(--mono);letter-spacing:-.03em;color:var(--acc-edge)">7 to 9 pm</div>
      <div id="tx" style="position:absolute;left:760px;top:40px;width:760px;text-align:center;font:500 38px/1 var(--mono);color:var(--ink-2)">Friday · 7:30 pm · New York</div>`;
    const card = S.mk(html, 'left:190px;top:160px;width:1540px;height:740px', S.main, 'card');
    S.rv(card, 1.45, { tilt: true, dy: 50, d: .9, out: tPriya - .2, od: .5 });
    const $ = id => card.querySelector('#' + id);
    const dt = [...card.querySelectorAll('.dt')], band = $('band'), hh = $('hh'), mh = $('mh');
    S.each(t => {
      dt.forEach((d, i) => { d.style.opacity = P(t, 1.5 + (i % 22) * .02, .5, ease.o3); });
      const a = P(t, tVa, .5, ease.o4); $('va').style.opacity = a; $('vag').style.transform = `scale(${(.8 + .25 * Math.sin(t * 3.2)).toFixed(3)})`;
      $('vl').style.opacity = a; $('vl').style.transform = `translateY(${(1 - a) * 14}px)`;
      const n = P(t, tNY, .4); $('nyp').style.opacity = n; $('nyp').style.transform = `scale(${1 + .4 * Math.sin(t * 4)})`;
      $('tx').style.opacity = P(t, 1.7, .5) ; $('tx').textContent = 'Friday · 7:30 pm · New York';
      const k = P(t, tBand, 1.3, ease.io2); band.style.strokeDashoffset = (400 * (1 - k)).toFixed(1);
      hh.setAttribute('transform', `rotate(${(210 + 15 * P(t, tBand + .3, 2.2, ease.io2)).toFixed(2)} ${cx} ${cy})`);
      mh.setAttribute('transform', `rotate(${(0 + 180 * P(t, tBand + .3, 2.2, ease.io2)).toFixed(2)} ${cx} ${cy})`);
      $('bl').style.opacity = P(t, tBand + .9, .5); $('bl').style.transform = `translateY(${(1 - P(t, tBand + .9, .5)) * 14}px)`;
      band.style.opacity = (.8 + .2 * Math.sin(t * 3 + 1)) * (1 + .0);
      const bz = P(t, tBusy, .6); $('bl').style.textShadow = `0 0 ${(26 * bz).toFixed(0)}px rgba(201,139,255,${(.55 * bz).toFixed(2)})`;
    });
  }

  // ============================================================ B: three devices in turn
  {
    const phone = (id, x, y, kind) => `<div id="${id}" style="position:absolute;left:${x}px;top:${y}px;width:380px;height:580px">
        <div style="position:absolute;inset:0;border-radius:48px;background:#0B0B11;border:2px solid rgba(255,255,255,.14);box-shadow:var(--shadow-lg)"></div>
        <div style="position:absolute;inset:12px;border-radius:38px;background:#17161F;overflow:hidden">${kind}</div></div>`;
    const priya = `<div style="position:absolute;left:20px;top:26px;font:600 36px/1 var(--sans);letter-spacing:-.03em">My orders</div>
      <div style="position:absolute;left:18px;top:100px;width:324px;height:64px;border-radius:18px;background:rgba(61,181,255,.2);border:2px solid var(--sky);display:flex;align-items:center;padding:0 16px;font:500 28px/1 var(--mono);color:var(--sky-edge);white-space:nowrap">#9101 · on its way</div>
      <div style="position:absolute;left:18px;top:176px;width:324px;height:64px;border-radius:18px;background:rgba(255,255,255,.06);display:flex;align-items:center;padding:0 16px;font:500 28px/1 var(--mono);color:var(--ink-2);white-space:nowrap">#9033 · delivered</div>
      <div style="position:absolute;left:18px;top:252px;width:324px;height:64px;border-radius:18px;background:rgba(255,255,255,.06)"></div>`;
    const leo = `<div style="position:absolute;left:20px;top:26px;font:600 32px/1 var(--sans);letter-spacing:-.03em">On a delivery</div>
      <div style="position:absolute;left:178px;top:280px;width:0;height:0"><div class="ring" style="position:absolute;left:-90px;top:-90px;width:180px;height:180px;border-radius:50%;border:4px solid var(--acc)"></div><div class="ring" style="position:absolute;left:-90px;top:-90px;width:180px;height:180px;border-radius:50%;border:4px solid var(--acc)"></div><div style="position:absolute;left:-16px;top:-16px;width:32px;height:32px;border-radius:50%;background:var(--acc);border:4px solid #fff"></div></div>
      <div style="position:absolute;left:20px;top:450px;font:500 30px/1.2 var(--mono);color:var(--acc-edge)">location ping</div>`;
    const html = `
      ${phone('p1', 70, 70, priya)}
      <div id="t1" style="position:absolute;left:510px;top:190px;width:520px;height:430px">
        <div style="position:absolute;inset:0;border-radius:36px;background:#0B0B11;border:2px solid rgba(255,255,255,.14);box-shadow:var(--shadow-lg)"></div>
        <div style="position:absolute;inset:14px;border-radius:26px;background:#17161F;overflow:hidden">
          <div style="position:absolute;left:28px;top:28px;font:600 38px/1 var(--sans);letter-spacing:-.03em">Casa Verde</div>
          <div id="no" style="position:absolute;left:24px;top:104px;width:456px;height:130px;border-radius:24px;background:rgba(117,208,121,.12);border:2px solid var(--ok);padding:22px 26px"><div style="font:600 32px/1 var(--mono);color:var(--ok)">New order</div><div style="font:500 30px/1.25 var(--sans);margin-top:12px;color:var(--ink-2)">2 × margherita</div></div>
          <div style="position:absolute;left:24px;top:256px;width:480px;height:70px;border-radius:20px;background:rgba(255,255,255,.06)"></div>
        </div></div>
      ${phone('p2', 1090, 70, leo)}
      <div id="l1" style="position:absolute;left:70px;top:662px;width:380px;text-align:center">${K.chip('Priya', 'sky', 34)}</div>
      <div id="l2" style="position:absolute;left:510px;top:662px;width:520px;text-align:center">${K.chip('Sofia · restaurant', 'ok', 34)}</div>
      <div id="l3" style="position:absolute;left:1090px;top:662px;width:380px;text-align:center">${K.chip('Leo · rider', 'acc', 34)}</div>`;
    const card = S.mk(html, 'left:190px;top:160px;width:1540px;height:740px', S.main, 'card');
    S.rv(card, tPriya, { tilt: true, dy: 40, d: .7, out: tOne - .3, od: .4 });
    const $ = id => card.querySelector('#' + id), rings = [...card.querySelectorAll('.ring')];
    const pop = (ids, t0) => S.each(t => ids.forEach(id => { const a = P(t, t0, .55, ease.o4); $(id).style.opacity = a; $(id).style.transform = `translateY(${((1 - a) * 40).toFixed(1)}px) scale(${lerp(.94, 1, a).toFixed(3)})`; }));
    pop(['p1', 'l1'], tPriya); pop(['t1', 'l2'], tSofia); pop(['p2', 'l3'], tLeo);
    S.each(t => {
      $('no').style.boxShadow = `0 0 ${(30 * P(t, tSofia + .4, .4) * (.5 + .5 * Math.sin(t * 5))).toFixed(0)}px rgba(117,208,121,.5)`;
      rings.forEach((r, i) => { const k = ((t * .7 + i * .5) % 1), on = P(t, tLeo + .2, .3); r.style.opacity = (on * (1 - k)).toFixed(3); r.style.transform = `scale(${lerp(.25, 1.15, k).toFixed(3)})`; });
    });
  }

  // ============================================================ C: one machine?
  {
    const html = `<div style="position:absolute;left:0;right:0;top:120px;text-align:center;font:600 190px/1 var(--sans);letter-spacing:-.05em"><span id="a1">1 machine</span><span id="a2" style="color:var(--acc-edge)">?</span></div>
      <div id="sb" style="position:absolute;left:0;right:0;top:360px;text-align:center;font:500 46px/1.2 var(--sans);color:var(--ink-3)">the whole Friday peak</div>`;
    const card = S.mk(html, 'left:240px;top:290px;width:1440px;height:480px', S.main, 'card');
    S.rv(card, tOne, { tilt: true, dy: 40, d: .7, out: tLine - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const q = P(t, tMach, .4, ease.o4);
      $('a2').style.opacity = q; $('a2').style.display = 'inline-block'; $('a2').style.transform = `scale(${lerp(.5, 1, q)})`;
      $('sb').style.opacity = P(t, tOne + .5, .6);
      card.style.boxShadow = `var(--shadow), 0 0 ${(70 * q * (.6 + .4 * Math.sin(t * 3))).toFixed(0)}px rgba(201,139,255,.28)`;
    });
  }

  // ============================================================ D: the line card
  {
    const html = `<div style="position:absolute;left:0;right:0;top:56px;text-align:center;font:500 32px/1 var(--mono);color:var(--ink-3);letter-spacing:.1em">THE NUMBERS AND DESIGN HERE ARE</div>
      <div style="position:absolute;left:0;right:0;top:150px;text-align:center;font:600 126px/1.05 var(--sans);letter-spacing:-.045em"><span id="w1" style="color:var(--ink-2)">Our own estimates,</span><br><span id="w2" style="color:var(--ink-2)">not Uber's.</span></div>`;
    const card = S.mk(html, 'left:180px;top:270px;width:1560px;height:470px', S.main, 'card');
    S.rv(card, tLine, { tilt: true, dy: 40, d: .7, out: tTitle - .3, od: .4 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      const o = P(t, tOwn, .35), n = P(t, tNot, .35);
      $('w1').style.color = o > .5 ? '#fff' : 'var(--ink-2)'; $('w1').style.textShadow = `0 0 ${(30 * o).toFixed(0)}px rgba(201,139,255,${(.5 * o).toFixed(2)})`;
      $('w2').style.color = n > .5 ? 'var(--acc-edge)' : 'var(--ink-2)'; $('w2').style.textShadow = `0 0 ${(30 * n).toFixed(0)}px rgba(201,139,255,${(.5 * n).toFixed(2)})`;
    });
  }

  // ============================================================ E: the title card
  {
    const ttl = S.mk('Numbers to know', 'left:0;width:1920px;top:190px;text-align:center;font:600 150px/1.05 var(--sans);letter-spacing:-.045em');
    S.rv(ttl, tTitle, { d: .9, dy: 44, s: .98 });
    const sub = S.mk("sizing Uber Eats' dinner peak on one machine", 'left:0;width:1920px;top:395px;text-align:center;font:500 52px/1 var(--mono);color:var(--acc-edge);letter-spacing:-.02em');
    S.rv(sub, tTitle + .4, { d: .9, dy: 24 });
    const chips = ['peak', 'latency', 'one machine', 'database', 'cache', 'app servers', 'queues and logs', 'decide'];
    const row = (items, top, t0) => {
      const el = S.mk(items.map(c => K.chip(c, 'mute', 36)).join(''), `left:0;width:1920px;top:${top}px;display:flex;justify-content:center;gap:22px`);
      [...el.children].forEach((c, i) => K.show(S, c, t0 + i * .22, undefined, { dy: 18 }));
      return el;
    };
    row(chips.slice(0, 4), 560, tChips); row(chips.slice(4), 650, tChips + .9);
    const mark = S.mk(`<div style="width:50px;height:50px;border-radius:16px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 48px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:790px;display:flex;justify-content:center;align-items:center;gap:20px');
    S.rv(mark, tTitle + .9, { d: 1, dy: 20 });
    const line = S.mk('', 'left:560px;width:800px;top:360px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);transform-origin:50% 50%');
    S.each(t => {
      const a = P(t, tTitle + .3, 1.1, ease.o4); line.style.opacity = a * (.75 + .25 * Math.sin(t * 2.2)); line.style.transform = `scaleX(${a})`;
      ttl.style.transform = `scale(${1 + .012 * P(t, tTitle, 6, ease.lin)})`;
    });
  }
};
