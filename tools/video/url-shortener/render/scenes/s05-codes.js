SCENES['s05-codes'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tCounter = C('A better way'), tBlocks = C('To keep the counter'), tCatch = C('There is a catch');
  const box = (id, html, w, st = '') => `<div id="${id}" style="position:absolute;width:${w}px;height:84px;border-radius:18px;display:flex;align-items:center;justify-content:center;gap:14px;${st}">${html}</div>`;
  const arrow = (id, x, y, w, lab) => `<div id="${id}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:84px">${lab ? `<div style="position:absolute;left:0;width:${w}px;top:0;text-align:center;font:500 28px/1 var(--mono);color:var(--ink-3)">${lab}</div>` : ''}<div style="position:absolute;left:10px;right:14px;top:46px;height:3px;background:rgba(255,255,255,.4)"></div><div style="position:absolute;right:4px;top:38px;width:0;height:0;border-left:16px solid rgba(255,255,255,.55);border-top:9px solid transparent;border-bottom:9px solid transparent"></div></div>`;
  const reveal = (el, t, t0, dx = 26) => { const a = P(t, t0, .45, ease.o4); el.style.opacity = a; el.style.transform = `translateX(${(1 - a) * dx}px)`; return a; };
  // ============================================================ A: hash the long URL (and the clash)
  {
    const tIn = 2.1, tOut = tCounter - .3;
    const tHash = C('hash the long'), tKeep = C('keep seven'), tTwo = C('But two different'), tShare = C('share those'), tCheck = C('so every create');
    const X = [56, 486, 606, 1016, 1116], W = [430, 120, 410, 100, 400];
    const row = (r, url, h1, h2, res, y) => `
      ${box('u' + r, `<span style="font:600 36px/1 var(--sans);letter-spacing:-.02em">${url}</span>`, W[0], `left:${X[0]}px;top:${y}px;background:var(--sunken);border:2px solid rgba(255,255,255,.14)`)}
      ${arrow('a' + r, X[1], y, W[1], 'hash')}
      ${box('h' + r, `<span class="h7" style="font:600 38px/1 var(--mono);padding:8px 14px;border-radius:12px">${h1}</span><span style="font:500 30px/1 var(--mono);color:var(--ink-3)">${h2}</span>`, W[2], `left:${X[2]}px;top:${y}px;background:var(--sunken);border:2px solid rgba(255,255,255,.14)`)}
      ${arrow('b' + r, X[3], y, W[3], '')}
      ${box('r' + r, res, W[4], `left:${X[4]}px;top:${y}px`)}`;
    const html = `<div style="position:absolute;left:56px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Idea 1: <span style="color:var(--ink-3)">hash the long URL</span></div>
      ${row(0, '…/offers/pizza-friday', 'a3F9kQ2', '7c1e09d4…', '<span style="font:500 36px/1 var(--mono);color:var(--mint-edge)">zot.to/a3F9kQ2</span>', 160)}
      ${row(1, '…/menu/42?ref=app', 'a3F9kQ2', 'e88b2f71…', '<span style="font:600 38px/1 var(--mono);color:var(--alert)">taken!</span>', 320)}
      <div id="ck" style="position:absolute;left:56px;top:480px;right:56px;height:110px;border-radius:24px;background:var(--alert-soft);border:2px solid rgba(255,138,138,.45);display:flex;align-items:center;gap:24px;padding:0 36px;font:600 42px/1 var(--sans);letter-spacing:-.02em;color:#fff">${K.icon('repeat', 48, 'var(--alert)', 2)}every create must check the table, and try again</div>`;
    const card = S.mk(html, 'left:160px;top:190px;width:1600px;height:650px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const $ = id => card.querySelector('#' + id);
    S.each(t => {
      reveal($('u0'), t, tIn + .3); reveal($('a0'), t, tHash - .2); reveal($('h0'), t, tHash); reveal($('b0'), t, tKeep + .2); reveal($('r0'), t, tKeep + .5);
      const k = P(t, tKeep - .2, .4); const h70 = $('h0').querySelector('.h7'); h70.style.background = `rgba(61,220,151,${(.18 * k).toFixed(3)})`; h70.style.color = k > .5 ? 'var(--mint-edge)' : '#fff';
      $('r0').style.background = 'rgba(61,220,151,.12)'; $('r0').style.border = '2px solid rgba(61,220,151,.5)';
      reveal($('u1'), t, tTwo - .2); reveal($('a1'), t, tTwo + .3); reveal($('h1'), t, tTwo + .5); reveal($('b1'), t, tShare + .4); reveal($('r1'), t, tShare + .7);
      const c = P(t, tShare - .1, .4); const h71 = $('h1').querySelector('.h7'); h71.style.background = `rgba(255,138,138,${(.2 * c).toFixed(3)})`; h71.style.color = c > .5 ? 'var(--alert)' : '#fff';
      $('r1').style.background = 'var(--alert-soft)'; $('r1').style.border = '2px solid rgba(255,138,138,.55)';
      // once the clash shows, the first row's accent rests
      $('r0').style.opacity = Math.min(+$('r0').style.opacity, lerp(1, .55, c));
      const ck = P(t, tCheck - .2, .5, ease.o4); $('ck').style.opacity = ck; $('ck').style.transform = `translateY(${(1 - ck) * 24}px)`;
    });
  }
  // ============================================================ B1: a counter
  {
    const tIn = tCounter - .1, tOut = tBlocks - .3;
    const tEach = C('Each number'), tNever = C('so codes never');
    const nums = ['56,800,235,584', '56,800,235,585', '56,800,235,586'], codes = ['1000000', '1000001', '1000002'];
    let rows = '';
    nums.forEach((n, i) => { rows += `<div class="cr" style="position:absolute;left:56px;right:56px;top:${170 + i * 112}px;height:92px;border-radius:20px;background:var(--sunken);display:flex;align-items:center;padding:0 34px;gap:30px"><span style="font:500 30px/1 var(--mono);color:var(--ink-3);width:170px">link ${i + 1}</span><span style="font:600 40px/1 var(--mono);color:var(--ink-2);letter-spacing:-.02em">${n}</span><span style="font:500 34px/1 var(--mono);color:var(--ink-3)">→</span><span style="font:600 44px/1 var(--mono);letter-spacing:-.02em">${codes[i]}</span><span style="margin-left:auto">${K.icon('check', 44, 'var(--ok)', 2.6)}</span></div>`; });
    const html = `<div style="position:absolute;left:56px;top:50px;font:600 52px/1 var(--sans);letter-spacing:-.03em">Idea 2: <span style="color:var(--ink-3)">a counter</span></div>
      <div style="position:absolute;right:56px;top:58px;font:500 30px/1 var(--mono);color:var(--ink-3)">the number, written in base 62</div>
      ${rows}
      <div id="nv" style="position:absolute;left:56px;top:530px;font:600 48px/1 var(--sans);letter-spacing:-.02em;color:var(--acc-edge)">each number used once: codes never clash</div>`;
    const card = S.mk(html, 'left:160px;top:190px;width:1600px;height:650px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, od: .6, d: .9 });
    const crs = [...card.querySelectorAll('.cr')], nv = card.querySelector('#nv');
    S.each(t => {
      crs.forEach((e, i) => reveal(e, t, (i === 0 ? tEach - .3 : tEach + .35 * i) , 40));
      const a = P(t, tNever - .2, .5, ease.o4); nv.style.opacity = a; nv.style.transform = `translateY(${(1 - a) * 18}px)`;
    });
  }
  // ============================================================ B2: blocks of 10,000 (the article's figure)
  S.fig('us-blocks', {
    in: tBlocks - .1, out: tCatch - .3, maxW: 1660, cy: 520, od: .6,
    anchors: [[tBlocks, 0], [C('takes a block') - .2, 0], [C('and hands them out') - .2, 1], [C('The counter is asked') - .2, 2], [C('per ten thousand links') - .3, 3]],
  });
  // ============================================================ C: in order, shuffled, private
  {
    const tIn = tCatch - .1;
    const tOrder = C('come out in order'), tWalk = C('walk from one'), tShuf = C('So shuffle'), tRand = C('add four random'), tGuess = C('A guess then'), tChance = C('one chance in'), tTap = C('Nobody types');
    const chip = (txt, extra = '') => `<span class="cp" style="display:inline-flex;align-items:center;justify-content:center;gap:10px;width:290px;height:78px;border-radius:18px;font:500 34px/1 var(--mono);${extra}">${txt}</span>`;
    const lab = (t, y) => `<div style="position:absolute;left:50px;top:${y + 20}px;width:340px;font:600 36px/1.1 var(--sans);letter-spacing:-.02em">${t}</div>`;
    const rowA = ['100000G', '100000H', '100000I', '100000J'].map(c => chip(c, 'background:var(--alert-soft);border:2px solid rgba(255,138,138,.5);color:var(--alert)')).join('');
    const rowB = ['4fRk2Qx', 'Zp09aLm', 'c7TqW1e', 'Hh3uB8s'].map(c => chip(c, 'background:var(--sunken);border:2px solid rgba(255,255,255,.16);color:var(--ink-2)')).join('');
    const rowC = chip('4fRk2QxT9mb', 'background:rgba(61,220,151,.14);border:2px solid var(--mint);color:var(--mint-edge)') +
      ['4fRk2QxAAAA', '4fRk2Qx0001', '4fRk2QxzzZz'].map(c => chip(`${c}<span class="x" style="display:inline-flex">${K.icon('cross', 30, 'var(--alert)', 2.6)}</span>`, 'background:var(--sunken);border:2px solid rgba(255,255,255,.16);color:var(--ink-3)')).join('');
    const RX = 410;
    const html = `
      ${lab('counter, in order', 40)}<div id="ra" style="position:absolute;left:${RX}px;top:40px;display:flex;gap:16px">${rowA}</div>
      <div id="sa" style="position:absolute;left:${RX}px;top:136px;font:500 30px/1 var(--mono);color:var(--alert)">a guesser walks from one link to the next</div>
      <div id="cur" style="position:absolute;left:${RX - 8}px;top:32px;width:306px;height:94px;border-radius:22px;border:3px solid #fff;opacity:0"></div>
      ${lab('shuffled with a key', 220)}<div id="rb" style="position:absolute;left:${RX}px;top:220px;display:flex;gap:16px">${rowB}</div>
      <div id="sb" style="position:absolute;left:${RX}px;top:316px;font:500 30px/1 var(--mono);color:var(--ink-3)">neighbours look unrelated</div>
      ${lab('private: + 4 random', 400)}<div id="rc" style="position:absolute;left:${RX}px;top:400px;display:flex;gap:16px">${rowC}</div>
      <div id="sc" style="position:absolute;left:${RX}px;top:496px;font:600 36px/1 var(--mono);color:var(--mint-edge)">each guess: 1 chance in 14.8 million</div>
      <div id="tp" style="position:absolute;left:50px;right:50px;top:580px;height:96px;border-radius:24px;background:var(--sunken);display:flex;align-items:center;gap:22px;padding:0 34px;font:600 40px/1 var(--sans);letter-spacing:-.02em">${K.icon('phone', 46, 'var(--sky)', 2)}tapped, not typed: 11 characters cost nothing</div>`;
    const card = S.mk(html, 'left:130px;top:165px;width:1660px;height:720px', S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const chipsA = [...$('ra').children], chipsB = [...$('rb').children], chipsC = [...$('rc').children];
    const lbls = [...card.children].filter(e => e.style.width === '340px');
    S.each(t => {
      lbls[0].style.opacity = P(t, tOrder - .4, .5); lbls[1].style.opacity = P(t, tShuf - .3, .5); lbls[2].style.opacity = P(t, tRand - .3, .5);
      chipsA.forEach((e, i) => { const a = P(t, tOrder - .3 + i * .12, .4, ease.o4); e.style.opacity = a * lerp(1, .5, P(t, tShuf, .5)); e.style.transform = `translateY(${(1 - a) * 18}px)`; });
      // the guesser's cursor steps from one live link to the next
      const w = clamp((t - tWalk + .1) / 1.6), wi = Math.min(3, Math.floor(w * 4));
      const cur = $('cur'); cur.style.opacity = (t > tWalk - .1 ? 1 : 0) * (1 - P(t, tShuf - .2, .4));
      cur.style.left = (RX - 8 + lerp(0, 306 * 3, ease.io2(clamp(w * 1.05)))) + 'px';
      $('sa').style.opacity = P(t, tWalk, .5) * lerp(1, .5, P(t, tShuf, .5));
      chipsB.forEach((e, i) => { const a = P(t, tShuf + .1 + i * .12, .4, ease.o4); e.style.opacity = a * lerp(1, .6, P(t, tRand, .5)); e.style.transform = `rotateX(${(1 - a) * 80}deg)`; });
      $('sb').style.opacity = P(t, C('secret key') - .1, .5) * lerp(1, .6, P(t, tRand, .5));
      chipsC.forEach((e, i) => { const a = P(t, tRand - .2 + i * .15, .4, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 18}px)`; const x = e.querySelector('.x'); if (x) { const k = P(t, tGuess + (i - 1) * .3, .3, ease.o4); x.style.opacity = k; x.style.transform = `scale(${lerp(1.8, 1, k)})`; } });
      const sc = P(t, tChance - .3, .5); $('sc').style.opacity = sc;
      const tp = P(t, tTap - .2, .5, ease.o4); $('tp').style.opacity = tp; $('tp').style.transform = `translateY(${(1 - tp) * 20}px)`;
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Compare, choose, and<br>keep private links private.');
};
