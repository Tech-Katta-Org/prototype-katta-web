SCENES['s08-decide'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tB = C('For Uber Eats') - .35, tC = C('Over-building') - .35, tD = C('Last, the nines') - .3;
  const rise = (el, a, d = .5, dy = 18) => { const k = P(S.t, a, d, ease.o4); el.style.opacity = k; el.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px)`; return k; };

  // ============================================================ A: estimate, compare, decide
  {
    const steps = [
      ['1', 'Estimate', 'a rate and a size', C('estimate,') - .2, C('Estimate a rate') - .1],
      ['2', 'Compare', 'with one part, room to spare', C('compare,') - .2, C('Compare with') - .1],
      ['3', 'Decide', 'the simplest thing that fits', C('decide.') - .2, C('Decide on') - .1],
    ];
    let html = `<div style="position:absolute;left:40px;top:24px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">THE METHOD</div>`;
    steps.forEach((s, i) => {
      html += `<div class="st" style="position:absolute;left:${40 + i * 500}px;top:120px;width:460px;height:420px;border-radius:30px;background:var(--sunken);border:3px solid rgba(255,255,255,.14)">
        <div class="nm" style="position:absolute;left:36px;top:34px;width:76px;height:76px;border-radius:50%;border:3px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;font:600 44px/1 var(--mono)">${s[0]}</div>
        <div class="tt" style="position:absolute;left:36px;top:150px;font:600 72px/1 var(--sans);letter-spacing:-.04em;white-space:nowrap">${s[1]}</div>
        <div class="sb" style="position:absolute;left:36px;top:250px;width:390px;font:500 38px/1.25 var(--sans);color:var(--ink-2)">${s[2]}</div></div>`;
      if (i < 2) html += `<div class="ar" style="position:absolute;left:${500 + i * 500 - 6}px;top:290px;width:40px;display:flex;justify-content:center;font:600 56px/1 var(--mono);color:var(--ink-3)">›</div>`;
    });
    html += `<div id="nt" style="position:absolute;left:40px;top:590px;width:1480px;text-align:center"></div>`;
    const card = S.mk(html, 'left:180px;top:220px;width:1560px;height:620px', S.main, 'card');
    S.rv(card, 2.0, { tilt: true, d: .8, out: tB - .3, od: .4 });
    const st = [...card.querySelectorAll('.st')], nm = [...card.querySelectorAll('.nm')], tt = [...card.querySelectorAll('.tt')], sb = [...card.querySelectorAll('.sb')], ar = [...card.querySelectorAll('.ar')];
    S.each(t => {
      st.forEach((e, i) => {
        const a = P(t, steps[i][3], .5, ease.o4), d = P(t, steps[i][4], .5), nx = steps[i + 1] ? P(t, steps[i + 1][4], .5) : 0;
        const act = d * (1 - nx);
        e.style.opacity = lerp(.35, 1, a); e.style.transform = `translateY(${(1 - a) * 24}px)`;
        e.style.borderColor = `rgba(201,139,255,${(.2 + .8 * act).toFixed(2)})`; e.style.boxShadow = `0 0 ${(40 * act).toFixed(0)}px rgba(201,139,255,${(.35 * act).toFixed(2)})`;
        nm[i].style.borderColor = act > .5 ? 'var(--acc)' : 'rgba(255,255,255,.3)'; nm[i].style.color = act > .5 ? 'var(--acc-edge)' : '#fff';
        tt[i].style.color = act > .5 ? 'var(--acc-edge)' : '#fff';
        sb[i].style.opacity = lerp(.35, 1, d);
      });
      ar.forEach((e, i) => { e.style.opacity = P(t, steps[i + 1][3], .4); });
    });
  }

  // ============================================================ B: verdict rows
  {
    const rows = [
      ['Orders', '1,000 writes · 5,000 reads a second · 365 GB a year', 'PostgreSQL primary + replica', C('orders get') - .3],
      ['Menu pages', '30,000 a second', 'Redis in front', C('Menu pages') - .3],
      ["Leo's pings", '12,500 a second · 1 to 2 MB/s', 'Cassandra, kept separate', C("Leo's pings") - .3],
      ['Link opens', '350,000 a second · about 3,500 misses a second', 'cache node + replica', C('Link opens') - .3],
    ];
    const RH = 148;
    let html = `<div style="position:absolute;left:40px;top:22px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">UBER EATS, RUN THROUGH THE THREE STEPS</div>`;
    rows.forEach((r, i) => {
      html += `<div class="rw" style="position:absolute;left:30px;top:${70 + i * RH}px;width:1500px;height:${RH - 16}px;border-radius:22px;background:var(--sunken);border-left:6px solid var(--acc)">
        <div style="position:absolute;left:36px;top:18px;font:600 46px/1 var(--sans);letter-spacing:-.03em;white-space:nowrap">${r[0]}</div>
        <div class="vd" style="position:absolute;left:520px;top:18px;font:600 46px/1 var(--sans);letter-spacing:-.03em;color:var(--acc-edge);white-space:nowrap">→ ${r[2]}</div>
        <div style="position:absolute;left:36px;top:84px;font:500 30px/1 var(--mono);color:var(--ink-3);white-space:nowrap">${r[1]}</div></div>`;
    });
    const card = S.mk(html, 'left:180px;top:200px;width:1560px;height:' + (70 + rows.length * RH + 14) + 'px', S.main, 'card');
    S.rv(card, tB, { tilt: true, d: .8, out: tC - .3, od: .4 });
    const rw = [...card.querySelectorAll('.rw')], vd = [...card.querySelectorAll('.vd')];
    S.each(t => {
      rw.forEach((e, i) => {
        const a = P(t, rows[i][3], .5, ease.o4), v = P(t, rows[i][3] + .55, .5, ease.o4);
        e.style.opacity = a; e.style.transform = `translateX(${(1 - a) * 40}px)`;
        vd[i].style.opacity = v; vd[i].style.transform = `translateX(${(1 - v) * 24}px)`;
      });
    });
  }

  // ============================================================ C: over-building
  {
    const items = [
      ['shard at 1,000 writes a second', C('sharding') - .25],
      ['a Kafka cluster for 2 MB/s', C('Kafka cluster') - .3],
      ['numbers ten years old', C('Kafka cluster') + .9],
    ];
    const RH = 130;
    let html = `<div style="position:absolute;left:40px;top:22px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">OVER-BUILDING</div>`;
    items.forEach((it, i) => {
      html += `<div class="ob" style="position:absolute;left:30px;top:${80 + i * RH}px;width:1500px;height:${RH - 18}px;display:flex;align-items:center;gap:30px;border-radius:22px;background:var(--sunken);padding:0 34px">
        <span style="display:flex;flex:none">${K.icon('cross', 56, 'var(--alert)', 3)}</span>
        <span class="tx" style="position:relative;font:600 52px/1.1 var(--sans);letter-spacing:-.03em;white-space:nowrap">${it[0]}<span class="sk" style="position:absolute;left:0;top:52%;height:5px;background:var(--alert);border-radius:3px;width:0"></span></span></div>`;
    });
    html += `<div id="nt" style="position:absolute;left:30px;top:${80 + 3 * RH + 20}px;width:1500px;text-align:center"><span style="display:inline-block;padding:14px 36px;border-radius:24px;background:rgba(255,255,255,.06);font:500 40px/1 var(--sans);color:var(--ink-2)">plan on about half of a tested peak</span></div>`;
    const card = S.mk(html, 'left:180px;top:240px;width:1560px;height:620px', S.main, 'card');
    S.rv(card, tC, { tilt: true, d: .8, out: tD - .3, od: .4 });
    const ob = [...card.querySelectorAll('.ob')], sk = [...card.querySelectorAll('.sk')], nt = card.querySelector('#nt');
    S.each(t => {
      ob.forEach((e, i) => {
        const a = P(t, items[i][1], .45, ease.o4); e.style.opacity = a; e.style.transform = `translateY(${(1 - a) * 20}px)`;
        sk[i].style.width = (100 * P(t, items[i][1] + .55, .5, ease.o3)).toFixed(1) + '%';
      });
      rise(nt, C('Kafka cluster') + 1.5, .5);
    });
  }

  // ============================================================ D: the nines
  {
    const sec = [25920, 2592, 259.2, 25.92], BW = 640, X0 = 300;
    const rows = [
      ['99%', '7.2 hours', C('Ninety-nine point') - .15, false],
      ['99.9%', '43.2 minutes', C('Ninety-nine point') + .55, true],
      ['99.99%', '4.3 minutes', C('each extra nine') - .3, false],
      ['99.999%', '26 seconds', C('each extra nine') + .3, false],
    ];
    const RH = 100;
    let html = `<div style="position:absolute;left:40px;top:22px;font:500 30px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em">DOWNTIME IN A 30-DAY MONTH · EACH ROW 10× LESS</div>`;
    rows.forEach((r, i) => {
      const w = BW * (Math.log10(sec[i]) + .6) / 5.01;
      html += `<div class="rw" style="position:absolute;left:0;top:${76 + i * RH}px;width:1560px;height:90px">
        <div class="lb" style="position:absolute;left:40px;top:0;height:90px;width:240px;display:flex;align-items:center;font:600 44px/1 var(--mono);letter-spacing:-.03em">${r[0]}</div>
        <div class="br" style="position:absolute;left:${X0}px;top:6px;width:${w.toFixed(0)}px;height:78px;border-radius:14px;background:${r[3] ? 'var(--acc)' : 'rgba(255,255,255,.26)'};transform-origin:0 50%;${r[3] ? 'box-shadow:0 0 30px rgba(201,139,255,.5)' : ''}"></div>
        <div class="vl" style="position:absolute;left:${X0 + w + 24}px;top:0;height:90px;display:flex;align-items:center;font:600 ${r[3] ? 56 : 44}px/1 var(--mono);letter-spacing:-.03em;color:${r[3] ? 'var(--acc-edge)' : '#fff'};white-space:nowrap">${r[1]}</div></div>`;
    });
    html += `<div id="ch" style="position:absolute;left:40px;top:500px;display:flex;gap:26px;align-items:center;white-space:nowrap">${K.chip('two 99.9% parts in a row: 0.999 × 0.999 ≈ 99.8%', 'mute', 34)}</div>
      <div id="dn" style="position:absolute;left:40px;top:590px;display:flex;gap:26px;align-items:center;white-space:nowrap">${K.chip('7 to 9 pm outage: costs far more', 'alert', 36)}${K.chip('4 am: far less', 'mute', 36)}</div>`;
    const card = S.mk(html, 'left:180px;top:190px;width:1560px;height:700px', S.main, 'card');
    S.rv(card, tD, { tilt: true, d: .8, out: tipAt - .5, od: .4 });
    const $ = id => card.querySelector('#' + id), rw = [...card.querySelectorAll('.rw')];
    S.each(t => {
      rw.forEach((e, i) => {
        const a = P(t, rows[i][2], .4, ease.o4);
        e.style.opacity = a;
        e.querySelector('.br').style.transform = `scaleX(${P(t, rows[i][2] + .1, .8, ease.o3)})`;
        e.querySelector('.vl').style.opacity = P(t, rows[i][2] + .6, .4) * (i === 1 ? 1 : 1);
      });
      rise($('ch'), C('times less') + .1, .5); rise($('dn'), C('An outage') - .2, .5);
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say availability<br>as downtime.');
};
