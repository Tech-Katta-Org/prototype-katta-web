SCENES['s09-recovery'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('At nineteen thirty-three') - .2, S.docked());
  const tRecipe = C("Brewer's recipe"), tNotice = C('First, the regions notice'), tSends = C('Each sends the writes'), tMerge = C('Then they merge by rules'), tComp = C('No rule can merge that'), tSilent = C('The stock merge is silent'), tDbl = C('The double sale shows up'),
    tSay = C('Say Uber Eats had kept accepting'), tRule = C('The rule agreed in advance'), tRec = C('Uber Eats records each conflict'), tQ = C('The one question for every feature');

  // ============================================ the recipe
  {
    const steps = [['detect the partition', C('detect the partition')], ['run in partition mode', C('run in partition mode')], ['recover', C('then recover')]];
    const html = `
      <div style="font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">19:33 · THE LINK IS BACK</div>
      <div id="h" style="font:600 72px/1.08 var(--sans);letter-spacing:-.035em;margin-top:26px">The partition is over. The work is not.</div>
      <div id="st" style="display:flex;gap:24px;margin-top:50px">${steps.map((s, i) => `<div id="s${i}" style="flex:1;border-radius:22px;background:var(--sunken);border:2px solid transparent;padding:24px 28px"><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">STEP ${i + 1}</div><div style="font:600 42px/1.15 var(--sans);letter-spacing:-.02em;margin-top:14px">${s[0]}</div></div>`).join('')}</div>`;
    const card = S.mk(html, 'left:200px;top:270px;width:1520px;padding:50px 60px 60px', S.main, 'card');
    S.rv(card, t0, { tilt: true, out: tNotice - .3, d: .8 });
    K.show(S, card.querySelector('#h'), C('At nineteen thirty-three') + 1.2, { dy: 12 });
    steps.forEach((s, i) => { const e = card.querySelector('#s' + i); K.show(S, e, s[1] - .15, { dy: 14 }); K.lit(S, e, s[1], Infinity, 'lilac'); });
  }

  S.fig('cap-recovery', { in: tNotice - .1, out: tMerge - .3, maxH: 780, cy: 525, od: .5, anchors: [[tNotice - .1, 0], [tSends - .1, 1]] });

  // ============================================ the merge rules
  {
    const R = [['Order status', 'takes the furthest state', C('Order status takes')], ['Ratings', 'keep a sum and a count', C('Ratings keep')], ['Rider locations', 'keep the newest ping', C('Rider locations keep')]];
    const html = `${K.kick('MERGE RULES, CHOSEN IN ADVANCE', 'left:44px;top:34px')}` + R.map((r, i) => `<div id="m${i}" style="position:absolute;left:44px;top:${96 + i * 140}px;width:1312px;height:118px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;padding:0 34px">
      <span style="width:440px;font:600 44px/1 var(--sans);letter-spacing:-.02em">${r[0]}</span><span style="font:500 40px/1.2 var(--sans);color:var(--ink-2)">${r[1]}</span></div>`).join('');
    const card = S.mk(html, 'left:260px;top:270px;width:1400px;height:530px', S.main, 'card');
    S.rv(card, tMerge - .1, { tilt: true, out: tSay - .3, d: .8 });
    R.forEach((r, i) => { const e = card.querySelector('#m' + i); K.show(S, e, r[2] - .1, { dy: 14 }); K.lit(S, e, r[2], i < 2 ? R[i + 1][2] - .1 : tSay - .5, 'lilac'); });
  }

  // ============================================ the stock merge is silent; the order records show the double sale
  {
    const html = `${K.kick('SAY UBER EATS HAD KEPT ACCEPTING', 'left:44px;top:34px')}
      <div id="a" style="position:absolute;left:44px;top:100px;width:1312px;height:150px;border-radius:22px;background:var(--sunken);display:flex;align-items:center;gap:30px;padding:0 34px">
        <span style="font:600 40px/1.2 var(--mono)">set stock = 0 + set stock = 0</span><span style="font:600 40px/1 var(--mono);color:var(--ink-3)">→</span><span style="font:600 40px/1.2 var(--mono)">stock = 0</span></div>
      <div id="a2" style="position:absolute;left:44px;top:262px;font:500 38px/1.2 var(--sans);color:var(--ink-2)">The stock merge is silent: no conflict shows.</div>
      <div id="b" style="position:absolute;left:44px;top:350px;width:1312px;height:150px;border-radius:22px;background:rgba(255,138,138,.1);border:2px solid var(--alert);display:flex;align-items:center;gap:26px;padding:0 34px">${K.cross(56)}<span style="font:600 44px/1.15 var(--sans);letter-spacing:-.02em">The order records hold two confirmed orders for one portion.</span></div>`;
    const card = S.mk(html, 'left:260px;top:280px;width:1400px;height:560px', S.main, 'card');
    S.rv(card, tSay - .1, { tilt: true, out: tComp - .3, d: .8 });
    K.show(S, card.querySelector('#a'), tSilent, { dy: 12 }); K.show(S, card.querySelector('#a2'), tSilent + 1.8, { dy: 10 }); K.show(S, card.querySelector('#b'), tDbl - .1, { dy: 12 });
  }

  // ============================================ compensate
  S.fig('cap-recovery', { dup: true, in: tComp - .1, out: tRec - .3, maxH: 780, cy: 525, od: .5, anchors: [[tComp - .1, 2], [tRule - .15, 3]] });

  // ============================================ the record, then the question
  {
    const html = `
      ${K.kick('THE RECORD OF EACH CONFLICT', 'left:44px;top:34px')}
      <div id="rec" style="position:absolute;left:44px;top:100px;width:1312px;height:150px;border-radius:22px;background:var(--sunken);display:flex;flex-direction:column;justify-content:center;gap:12px;padding:0 34px">
        <span style="font:500 34px/1.2 var(--mono);color:var(--ink-2)">order 9214 · rule: the till sale stands</span>
        <span style="font:500 34px/1.2 var(--mono);color:var(--ok)">refund $18.40 + a voucher and an apology</span></div>
      <div id="why" style="position:absolute;left:44px;top:290px;font:500 38px/1.3 var(--sans);color:var(--ink-2);width:1312px">Support can explain it to Priya. The team can count how often it happens.</div>`;
    const card = S.mk(html, 'left:260px;top:300px;width:1400px;height:400px', S.main, 'card');
    S.rv(card, tRec - .1, { tilt: true, out: tQ - .3, d: .8 });
    K.show(S, card.querySelector('#rec'), tRec, { dy: 12 }); K.show(S, card.querySelector('#why'), tRec + 1.4, { dy: 12 });
    const q = S.mk(`<div style="font:500 32px/1 var(--mono);color:var(--acc-edge);letter-spacing:.14em;margin-bottom:30px">THE QUESTION FOR EVERY FEATURE</div>
      <div style="font:600 84px/1.1 var(--sans);letter-spacing:-.035em">If the regions can't talk, should this <span id="qa" style="color:var(--lilac-edge)">refuse or accept?</span></div>`, 'left:230px;top:290px;width:1460px;padding:50px 64px 56px', S.main, 'card');
    S.rv(q, tQ - .1, { tilt: true, out: tipAt - .3, d: .9 });
  }

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['In order: detect, partition mode, then exchange, merge, compensate', C('describe it in order')],
    ['The merge rules are chosen in advance, per kind of data', C('Say the rules are chosen in advance')],
    ['Close with the question: refuse or accept?', C('And close with that question')],
  ]);
};
