SCENES['s00-open'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  S.chapterHold = C('Amara has', 0, .3); // the title docks just after the voice starts
  S.hideChapter = C('Amara has', 0, .2);
  const tStart = C('Amara has'), tKenji = C('Kenji, an engineer'), tSays = C('says one line'), tNo = C('There is no single right answer');
  const tHow = C('He is watching how'), tOut = C('In this video');

  // ---------------------------------------------------------------- the room: Amara, Kenji, the question, the clock
  const person = (ic, name, role, col) => `<div style="display:flex;align-items:center;gap:22px"><div style="width:96px;height:96px;border-radius:30px;background:color-mix(in srgb, var(--${col}) 16%, transparent);border:2px solid var(--${col});display:flex;align-items:center;justify-content:center;color:var(--${col}-edge)">${K.icon(ic, 52)}</div><div><div style="font:600 44px/1.1 var(--sans);letter-spacing:-.02em">${name}</div><div style="font:500 28px/1.3 var(--mono);color:var(--ink-3)">${role}</div></div></div>`;
  const card = S.mk(`
    <div id="pr" style="position:absolute;left:70px;top:70px">${person('user', 'Amara', 'the candidate', 'sky')}</div>
    <div id="ke" style="position:absolute;left:70px;top:250px">${person('user', 'Kenji', 'an engineer at Uber Eats', 'mint')}</div>
    <div id="q" style="position:absolute;left:640px;top:236px;padding:30px 44px;border-radius:34px 34px 34px 8px;background:var(--sunken);border:2px solid var(--mint);font:600 56px/1.1 var(--sans);letter-spacing:-.03em;white-space:nowrap">"Design order tracking<br>for Uber Eats."</div>
    <div id="clk" style="position:absolute;right:70px;top:60px;text-align:right"><div style="font:500 28px/1 var(--mono);color:var(--ink-3);display:flex;align-items:center;gap:12px;justify-content:flex-end">${K.icon('clock', 34, 'var(--ink-3)')}TIME LEFT</div><div id="tm" style="font:600 96px/1.1 var(--mono);letter-spacing:-.04em;margin-top:8px">45:00</div></div>
    <div id="no" style="position:absolute;left:70px;top:480px;display:flex;align-items:center;gap:20px"><span style="position:relative;font:500 36px/1 var(--mono);color:var(--ink-3);padding:14px 26px;border-radius:999px;background:rgba(255,255,255,.05)">the one right answer<i id="st" style="position:absolute;left:12px;right:12px;top:50%;height:4px;border-radius:2px;background:var(--alert);transform-origin:0 50%"></i></span></div>
    <div id="how" style="position:absolute;left:600px;top:480px">${K.pill('how she gets to a design', 'var(--mint-edge)', 'rgba(61,220,151,.16)', 'font-size:36px;padding:14px 30px')}</div>`,
    'left:200px;top:200px;width:1520px;height:620px', S.main, 'card');
  S.rv(card, tStart - .3, { tilt: true, dy: 50, d: .9, out: tOut - .3, od: .6 });
  const $ = q => card.querySelector(q);
  S.each(t => {
    const a = P(t, tStart, .5); $('#pr').style.opacity = a;
    const k = P(t, tKenji - .1, .5); $('#ke').style.opacity = k; $('#ke').style.transform = `translateY(${(1 - k) * 16}px)`;
    const q = P(t, tSays + .2, .5, ease.o4); $('#q').style.opacity = q; $('#q').style.transform = `translateX(${(1 - q) * -30}px) scale(${lerp(.96, 1, q)})`;
    const left = Math.max(0, 45 * 60 - Math.max(0, t - tSays)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    $('#tm').textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    $('#tm').style.color = t > tSays ? '#fff' : 'var(--ink-3)';
    const n = P(t, tNo, .4); $('#no').style.opacity = n; $('#st').style.transform = `scaleX(${P(t, tNo + .5, .45, ease.io2)})`;
    const h = P(t, tHow + .3, .5); $('#how').style.opacity = h; $('#how').style.transform = `translateY(${(1 - h) * 16}px)`;
  });

  // ---------------------------------------------------------------- title and the method's three words
  const ttl = S.mk('How to answer a<br>system design question', 'left:0;width:1920px;top:210px;text-align:center;font:600 112px/1.04 var(--sans);letter-spacing:-.05em');
  S.rv(ttl, tOut - .1, { d: .9, dy: 44, s: .98 });
  const mm = S.mk(K.pill('her whole answer, from first minute to last', 'var(--ink-2)', 'rgba(255,255,255,.06)', 'font-size:34px;padding:12px 30px'), 'left:0;width:1920px;top:500px;text-align:center');
  S.rv(mm, C('her whole answer') - .1, { d: .6, dy: 20 });
  const words = [['A promise', C('a promise she writes')], ['written first', C('she writes first')], ['kept to the end', C('and keeps to the end')]];
  const row = S.mk(words.map(([w], i) => `${i ? '<span class="sep" style="color:var(--ink-3)">·</span>' : ''}<span class="w">${w}</span>`).join(''), 'left:0;width:1920px;top:640px;display:flex;justify-content:center;gap:34px;font:600 84px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap');
  const ws = [...row.querySelectorAll('.w')];
  S.each(t => {
    row.style.opacity = P(t, words[0][1] - .3, .4);
    ws.forEach((w, i) => { const k = P(t, words[i][1] - .08, .3); w.style.color = k > .5 ? 'var(--mint)' : `rgba(255,255,255,${lerp(.25, 1, k).toFixed(3)})`; w.style.transform = `translateY(${(1 - k) * 10}px)`; });
  });
  const line = S.mk('', 'left:660px;width:600px;top:470px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--mint),transparent)');
  S.each(t => { const a = P(t, tOut + .4, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
};
