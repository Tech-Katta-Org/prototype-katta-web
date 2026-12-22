SCENES['s08-places-words'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tipAt = C('In the interview');
  const tB = C('First places') - .15, tLink = C('The Nearby search') - .15, tD = C('Now words') - .1, tE = C('An inverted index turns') - .2;

  // ============================================================ A: two questions
  {
    const t1 = C('Restaurants near Priya') - .15, t2 = C('Dishes with') - .15;
    const html = `<div id="h" style="position:absolute;left:0;right:0;top:50px;text-align:center;font:600 76px/1 var(--sans);letter-spacing:-.04em">One sorted list can't answer these</div>
      <div id="c1" style="position:absolute;left:50px;top:210px;width:700px;height:400px;border-radius:30px;background:var(--sunken);padding:46px 46px"><div style="font:600 56px/1.1 var(--sans);letter-spacing:-.03em">Restaurants near Priya</div><div style="font:500 40px/1.2 var(--sans);color:var(--ink-2);margin-top:26px">two numbers at once</div><div style="display:flex;gap:18px;margin-top:40px">${K.chip('latitude', 'acc', 36)}${K.chip('longitude', 'acc', 36)}</div></div>
      <div id="c2" style="position:absolute;left:810px;top:210px;width:700px;height:400px;border-radius:30px;background:var(--sunken);padding:46px 46px"><div style="font:600 56px/1.1 var(--sans);letter-spacing:-.03em">Dishes with "margherita"</div><div style="font:500 40px/1.2 var(--sans);color:var(--ink-2);margin-top:26px">a word inside a value</div><div style="display:flex;gap:18px;margin-top:40px">${K.chip('Garlic margherita bread', 'acc', 32)}</div></div>`;
    const card = S.mk(html, 'left:180px;top:220px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, 1.6, { tilt: true, d: .8, out: tB - .3, od: .5 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => { $('h').style.opacity = P(t, 1.7, .6); [[$('c1'), t1], [$('c2'), t2]].forEach(([e, t0]) => { const a = P(t, t0, .5, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 30}px)`; e.style.boxShadow = `inset 0 0 0 2px rgba(201,139,255,${(.6 * P(t, t0, .3)).toFixed(2)})`; }); });
  }

  // ============================================================ B: places (figure)
  {
    const tLat = C('A B-tree on latitude') - .1, tSp = C('A spatial index groups') - .1, tOnly = C('only the groups') - .15;
    const f = S.fig('ix-geo-band', { in: tB, out: tLink - .3, maxH: 600, cy: 450, od: .5, map: K.stepmap([[tB + .05, 0, tLat - tB - .05], [tLat, 1, tSp - tLat - .2], [tSp, 2, tOnly - tSp], [tOnly, 3, 2]]) });
    const add = K.under(S, f);
    add(0, 'a latitude band runs around the planet', 'B-tree: almost all of what it reads is far away', 'alert', tLat + .3, tSp - .1, 1600, 50);
    add(0, 'spatial index: bounding boxes', 'close boxes are grouped, so only the boxes near Priya are read', 'ok', tSp + .1, undefined, 1700, 50);
  }

  // ============================================================ C: the Nearby search lesson
  {
    const html = `<div style="position:absolute;left:60px;top:46px;display:flex;align-items:center;gap:30px"><span style="display:flex;color:var(--acc-edge)">${K.icon('pin', 110, 'currentColor', 1.8)}</span><div><div style="font:600 70px/1 var(--sans);letter-spacing:-.04em">Nearby search</div><div style="font:500 40px/1 var(--mono);color:var(--ink-3);margin-top:16px">the lesson that goes deeper</div></div></div>`;
    const card = S.mk(html, 'left:340px;top:380px;width:1240px;height:250px', S.main, 'card');
    S.rv(card, tLink, { tilt: true, d: .5, out: tD - .3, od: .4 });
  }

  // ============================================================ D: words in a B-tree
  {
    const tAny = C('anywhere in the name') - .3;
    const N = ['Caesar salad', 'Garlic margherita bread', 'Margherita pizza', 'Spicy margherita wrap', 'Tiramisu', 'Truffle margherita fries'], hit = [1, 3, 5];
    const hl = n => '<span>' + n.replace(/margherita/i, m => `<b style="font-weight:600;color:var(--acc-edge)">${m}</b>`) + '</span>';
    const html = `<div style="position:absolute;left:50px;top:30px;font:600 50px/1 var(--sans);letter-spacing:-.03em">B-tree on dish names</div><div style="position:absolute;left:50px;top:98px;font:500 32px/1 var(--mono);color:var(--ink-3)">sorted by the start of the name</div>` +
      N.map((n, i) => `<div class="dr" style="position:absolute;left:50px;top:${170 + i * 84}px;width:760px;height:72px;border-radius:16px;background:var(--sunken);display:flex;align-items:center;padding:0 30px;font:500 40px/1 var(--sans)">${hl(n)}</div>`).join('') +
      `<div id="q" style="position:absolute;left:880px;top:170px;width:620px;height:100px;border-radius:20px;border:2px solid rgba(255,255,255,.3);display:flex;align-items:center;padding:0 30px;gap:20px;font:600 44px/1 var(--mono)"><span style="color:var(--ink-3)">find</span>"margherita"</div>
      <div id="no" style="position:absolute;left:880px;top:320px;width:620px;font:600 52px/1.15 var(--sans);color:var(--alert)">the word can be anywhere in the name</div>
      <div id="no2" style="position:absolute;left:880px;top:490px;width:620px;font:500 38px/1.3 var(--mono);color:var(--ink-3)">sorted order cannot jump to it</div>`;
    const card = S.mk(html, 'left:180px;top:220px;width:1560px;height:680px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .7, out: tE - .3, od: .5 });
    const $ = id => card.querySelector('#' + id), dr = [...card.querySelectorAll('.dr')];
    const tQ = C('cannot find margherita') - .6;
    S.each(t => {
      dr.forEach((e, i) => { const a = P(t, tD + .1 + i * .1, .4, ease.o4), h = hit.includes(i) ? P(t, tAny + hit.indexOf(i) * .25, .35) : 0; e.style.opacity = a; e.style.boxShadow = `inset 0 0 0 2px rgba(255,138,138,${(.8 * h).toFixed(2)})`; e.style.background = `rgba(255,138,138,${(.04 + .12 * h).toFixed(2)})`; });
      $('q').style.opacity = P(t, tQ, .45); $('no').style.opacity = P(t, tAny, .45); $('no2').style.opacity = P(t, tAny + .7, .45);
    });
  }

  // ============================================================ E: inverted index (figure)
  {
    const tFor = C('for each word') - .15, tOne = C('A search reads one') - .15;
    const f = S.fig('ix-inverted', { in: tE, out: tipAt - .5, maxH: 580, cy: 446, od: .4, map: K.stepmap([[tE + .05, 0, tFor - tE - .3], [tFor, 1, 1.5], [tFor + 1.6, 2, Math.max(.8, tOne - tFor - 1.7)], [tOne, 3, 2]]) });
    const add = K.under(S, f);
    add(0, 'word → the dishes that contain it', 'the data, turned around', 'acc', tE + .3, tOne - .1, 1700, 52);
    add(0, 'one short list', 'not every menu', 'ok', tOne, undefined, 1200, 56);
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Near me: spatial.<br>Words: inverted.');
};
