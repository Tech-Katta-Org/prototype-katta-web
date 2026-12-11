SCENES['s01-link-drops'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('Uber Eats runs three regions') - .2, S.docked());
  const tEvery = C('A copy to the other region'), tTrip = C('takes a round trip'), tNight = C('At nineteen thirty'), tPart = C('This is a network partition'),
    tPriya = C('Priya orders the last'), tNadia = C('Nadia sells the same'), tDown = C('Is Virginia down'), tInside = C('From inside'), tTimeout = tInside + .8;

  // ============================================ the normal evening
  S.fig('cap-normal', { in: t0, out: tNight - .3, maxH: 640, cy: 440, od: .5,
    anchors: [[t0 + .1, 0], [tEvery - .1, 1], [tTrip - .1, 2], [C('about eighty milliseconds') + .9, 3]] });
  const chips = S.mk(`<div id="c1">${K.pill(K.icon('bolt', 30, 'currentColor', 2) + ' a write inside one region: about 2 ms', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:32px;padding:10px 26px')}</div>
    <div id="c2" style="margin-top:20px">${K.pill(K.icon('globe', 30, 'currentColor', 2) + ' Frankfurt to Virginia and back: about 80 ms', 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:32px;padding:10px 26px')}</div>`,
    'left:0;width:1920px;top:790px;display:flex;flex-direction:column;align-items:center');
  K.show(S, chips.querySelector('#c1'), C('about two milliseconds') - .3, { dy: 12, out: tNight - .3 });
  K.show(S, chips.querySelector('#c2'), C('about eighty milliseconds') - .6, { dy: 12, out: tNight - .3 });

  // ============================================ 19:30
  S.fig('cap-partition', { in: tNight - .1, out: tDown - .3, maxH: 780, cy: 525, od: .5,
    anchors: [[tNight - .1, 0], [tPriya - .1, 1], [tNadia - .1, 2], [tDown - 1.7, 3]] });

  // ============================================ slow or dead: the same silence
  {
    const html = `
      ${K.kick('FROM INSIDE FRANKFURT, THE SAME SILENCE', 'left:44px;top:40px')}
      ${K.box('bA', 'Virginia is down', 'no reply', 'left:44px;top:110px;width:560px;height:190px', 44)}
      <div id="eq" style="position:absolute;left:640px;top:150px;width:120px;text-align:center;font:600 110px/1 var(--sans);color:var(--lilac-edge)">=</div>
      ${K.box('bB', 'The link is slow', 'no reply yet', 'left:796px;top:110px;width:560px;height:190px', 44)}
      <div id="tl" style="position:absolute;left:44px;top:372px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE ONLY TOOL: A TIMEOUT</div>
      <div id="bar" style="position:absolute;left:44px;top:430px;width:1312px;height:46px;border-radius:23px;background:var(--sunken);border:2px solid rgba(255,255,255,.14);overflow:hidden"><div id="fill" style="height:100%;width:0;background:linear-gradient(90deg,rgba(201,139,255,.55),rgba(201,139,255,.9))"></div></div>
      <div id="tm" style="position:absolute;left:44px;top:500px;font:600 38px/1.2 var(--sans);letter-spacing:-.01em;white-space:nowrap">waiting for Virginia…</div>`;
    const card = S.mk(html, 'left:260px;top:250px;width:1400px;height:600px', S.main, 'card');
    S.rv(card, tDown - .1, { tilt: true, d: .8 });
    const $ = id => card.querySelector('#' + id);
    K.show(S, $('bA'), tDown, { dx: -20, dy: 0 }); K.show(S, $('bB'), C('or is the link slow') - .1, { dx: 20, dy: 0 }); K.show(S, $('eq'), C('they look the same') - .2, { dy: 0, s: .8 });
    K.lit(S, $('bA'), C('they look the same'), Infinity, 'lilac'); K.lit(S, $('bB'), C('they look the same'), Infinity, 'lilac');
    const fill = $('fill'), tm = $('tm');
    S.each(t => { const k = P(t, tTimeout - .6, 1.5, ease.lin); fill.style.width = (k * 100) + '%';
      const done = t > tTimeout + .9; tm.textContent = done ? 'timeout: treat Virginia as unreachable' : 'waiting for Virginia…'; tm.style.color = done ? 'var(--alert)' : '#fff';
      $('bar').style.opacity = P(t, tTimeout - .9, .4); $('tl').style.opacity = P(t, tTimeout - .9, .4); $('tm').style.opacity = P(t, tTimeout - .9, .4); });
  }

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['A partition is not a crash: both sides are alive', C('a partition is not a crash')],
    ['A slow link and a dead link look the same', C('A slow link and a dead link')],
    ['Which two writes can arrive on opposite sides at once?', C('ask which two writes')],
  ]);
};
