SCENES['s00-open'] = S => {
  const { P, ease, lerp, clamp } = S;
  S.chapterHold = 0.9;
  const T = n => n + S.LEAD;
  const tap = S.cue('Track', 0, 0.12), cooking = S.cue('cooking'), slow = S.cue('request travelled'), srv = S.cue('server'), back = S.cue('and back');
  const outro = S.cue('This video follows');
  S.hideChapter = S.cue('and shows you what to say', 0, 0.3);

  // ---------------------------------------------------------------- phone
  const phone = S.mk(`
    <div style="position:absolute;inset:0;border-radius:64px;background:#0B0B11;border:2px solid rgba(255,255,255,.13);box-shadow:var(--shadow-lg)"></div>
    <div id="scr" style="position:absolute;inset:16px;border-radius:50px;background:#17161F;overflow:hidden">
      <div id="idle" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--ink-3)">${K.icon('wifi', 64, 'currentColor', 1.5)}</div>
      <div id="app" style="position:absolute;inset:0;padding:30px 26px">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:34px"><div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 40px/1 var(--sans);letter-spacing:-.03em">Uber Eats</div></div>
        <div id="ocard" style="background:#221F2C;border-radius:28px;padding:26px 24px;border:1px solid rgba(255,255,255,.06)">
          <div style="font:500 26px/1 var(--mono);color:var(--ink-3);margin-bottom:12px">ORDER</div>
          <div style="font:600 46px/1 var(--sans);letter-spacing:-.03em;margin-bottom:10px">#9101</div>
          <div style="font:500 30px/1.2 var(--mono);color:var(--ink-2);margin-bottom:26px">$24.90</div>
          <div id="chip" style="display:inline-flex;align-items:center;gap:12px;padding:10px 20px;border-radius:999px;font:500 28px/1 var(--mono);background:rgba(61,181,255,.16);color:var(--sky-edge)"><span id="chipdot" style="width:12px;height:12px;border-radius:50%;background:var(--sky)"></span><span id="chiptxt">Placed</span></div>
          <div style="height:10px;border-radius:6px;background:rgba(255,255,255,.08);margin-top:28px;overflow:hidden"><div id="bar" style="height:100%;width:0;border-radius:6px;background:var(--warn)"></div></div>
        </div>
        <div id="btn" style="margin-top:30px;height:84px;border-radius:24px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 34px/1 var(--sans);position:relative;overflow:hidden">Track order<div id="rip" style="position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.55);left:50%;top:50%;margin:-15px;opacity:0"></div></div>
        <div id="touch" style="position:absolute;width:64px;height:64px;border-radius:50%;border:3px solid rgba(255,255,255,.8);background:rgba(255,255,255,.18);left:150px;top:620px;opacity:0"></div>
      </div>
    </div>`, 'left:250px;top:160px;width:360px;height:740px');
  S.rv(phone, T(0.9), { tilt: true, dy: 60, d: .9 });
  const $ = id => phone.querySelector('#' + id);
  const app = $('app'), idle = $('idle'), btn = $('btn'), rip = $('rip'), touch = $('touch'), chip = $('chip'), chiptxt = $('chiptxt'), chipdot = $('chipdot'), bar = $('bar'), ocard = $('ocard');
  const openAt = S.cue('opens'), cardAt = S.cue('Track'), tapT = tap;
  S.each(t => {
    const a = P(t, openAt - .1, .5, ease.o3);
    app.style.opacity = a; idle.style.opacity = 1 - a; app.style.transform = `scale(${lerp(.94, 1, a)})`;
    ocard.style.opacity = P(t, openAt + .35, .6); ocard.style.transform = `translateY(${(1 - P(t, openAt + .35, .6)) * 20}px)`;
    btn.style.opacity = P(t, openAt + .6, .6);
    // tap
    const tk = P(t, tapT - .35, .35, ease.io2), pr = P(t, tapT, .12, ease.lin) * (1 - P(t, tapT + .12, .3, ease.o2));
    touch.style.opacity = tk * (1 - P(t, tapT + .5, .3));
    touch.style.transform = `translate(${lerp(40, 0, tk)}px,${lerp(70, 0, tk)}px) scale(${1 - .18 * pr})`;
    btn.style.transform = `scale(${1 - .035 * pr})`;
    const rk = P(t, tapT, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 11})`;
    // status
    const spin = t > tapT && t < cooking;
    if (t < tapT) { chiptxt.textContent = 'Placed'; chip.style.background = 'rgba(61,181,255,.16)'; chip.style.color = 'var(--sky-edge)'; chipdot.style.background = 'var(--sky)'; chipdot.style.opacity = 1; }
    else if (spin) { chiptxt.textContent = 'Checking…'; chip.style.background = 'rgba(255,255,255,.08)'; chip.style.color = 'var(--ink-2)'; chipdot.style.background = 'var(--ink-2)'; chipdot.style.opacity = .5 + .5 * Math.sin(t * 9); }
    else { chiptxt.textContent = 'Cooking'; chip.style.background = 'rgba(255,170,92,.16)'; chip.style.color = 'var(--warn)'; chipdot.style.background = 'var(--warn)'; chipdot.style.opacity = 1; }
    const flip = P(t, cooking, .45, ease.o3); chip.style.transform = `scale(${1 + .08 * Math.sin(flip * Math.PI)})`;
    bar.style.width = (flip * 38 + (t > cooking ? P(t, cooking + .5, 3, ease.lin) * 6 : 0)) + '%';
  });

  // ---------------------------------------------------------------- map
  const W = 1100, H = 640, NY = [150, 470], SV = [905, 190], C = [470, 110];
  const map = S.mk(`
    <div style="position:absolute;inset:0;border-radius:28px;background:radial-gradient(rgba(237,234,245,.14) 1.6px, transparent 2px) 0 0/34px 34px"></div>
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">
      <path d="M${NY[0]} ${NY[1]} Q ${C[0]} ${C[1]} ${SV[0]} ${SV[1]}" fill="none" stroke="rgba(233,214,255,.45)" stroke-width="3" stroke-dasharray="3 13" stroke-linecap="round"/>
      <g id="trail"></g><circle id="dot" r="14" fill="#fff"/><circle id="halo" r="30" fill="rgba(201,139,255,.35)"/>
    </svg>
    <div style="position:absolute;left:${NY[0] - 56}px;top:${NY[1] - 56}px;width:112px;height:112px;border-radius:50%;background:rgba(61,181,255,.14);border:2px solid var(--sky);display:flex;align-items:center;justify-content:center;color:var(--sky-edge)">${K.icon('phone', 54)}</div>
    <div id="nylbl" style="position:absolute;left:${NY[0] - 130}px;top:${NY[1] + 70}px;width:260px;text-align:center;font:500 30px/1.2 var(--mono);color:var(--ink-2)">New York</div>
    <div id="sv" style="position:absolute;left:${SV[0] - 150}px;top:${SV[1] - 85}px;width:300px;height:170px;border-radius:26px;background:#2A2538;border:2px solid var(--lilac);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--lilac-edge);box-shadow:0 0 0 0 rgba(201,139,255,.0)">${K.icon('server', 58)}<div style="font:600 36px/1 var(--sans);color:#fff">Virginia</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3)">US East</div></div>
    <div id="lab" style="position:absolute;left:0;top:0;white-space:nowrap">${K.pill('request', 'var(--lilac-edge)', 'rgba(24,20,34,.92)', 'border:1.5px solid rgba(201,139,255,.5)')}</div>
    <div id="slowchip" style="position:absolute;left:40px;top:34px">${K.pill('that second, slowed down', 'var(--warn)', 'rgba(255,170,92,.12)')}</div>
    <div id="clk" style="position:absolute;right:40px;bottom:36px;font:500 34px/1 var(--mono);color:var(--ink-2);display:flex;align-items:center;gap:14px">${K.icon('clock', 40, 'var(--ink-3)')}<span id="clkt">0.00 s</span></div>`,
    `left:720px;top:210px;width:${W}px;height:${H}px`, S.main, 'card');
  S.rv(map, T(1.1), { tilt: true, dy: 50, d: .9 });
  const dot = map.querySelector('#dot'), halo = map.querySelector('#halo'), trail = map.querySelector('#trail'), lab = map.querySelector('#lab'), sv = map.querySelector('#sv'), labTxt = lab.firstChild;
  const slowchip = map.querySelector('#slowchip'), clk = map.querySelector('#clk'), clkt = map.querySelector('#clkt'), nylbl = map.querySelector('#nylbl');
  for (let i = 0; i < 7; i++) trail.insertAdjacentHTML('beforeend', `<circle r="${12 - i * 1.4}" fill="rgba(233,214,255,${.5 - i * .06})"/>`);
  const trailEls = [...trail.children];
  const leg = (t0, t1, from, to) => ({ t0, t1, from, to });
  const legs = [
    { ...leg(tap + .25, tap + .8, 0, 1), lab: 'request', q: 0 }, { ...leg(tap + .95, tap + 1.5, 1, 0), lab: 'reply', q: 0 },
    { ...leg(slow, srv + .05, 0, 1), lab: 'request', q: 1 }, { ...leg(back - .05, back + .75, 1, 0), lab: 'reply', q: 1 },
  ];
  const srvAt = srv + .05;
  S.each(t => {
    let k = null, l = null;
    for (const g of legs) if (t >= g.t0 && t <= g.t1) { const u = ease.io2((t - g.t0) / (g.t1 - g.t0)); k = lerp(g.from, g.to, u); l = g; }
    // slow replay shown only for the second pair
    const on = k !== null; const vis = on ? 1 : 0;
    dot.style.opacity = vis; halo.style.opacity = vis; trailEls.forEach(e => e.style.opacity = vis);
    if (on) {
      const p = K.bez(NY, C, SV, k); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); halo.setAttribute('cx', p[0]); halo.setAttribute('cy', p[1]);
      const dir = l.to > l.from ? -1 : 1;
      trailEls.forEach((e, i) => { const q = K.bez(NY, C, SV, clamp(k + dir * (i + 1) * .02)); e.setAttribute('cx', q[0]); e.setAttribute('cy', q[1]); });
      labTxt.textContent = l.lab; lab.style.left = (p[0] + 32) + 'px'; lab.style.top = (p[1] - 70) + 'px'; lab.style.opacity = l.q ? 1 : 0;
    } else lab.style.opacity = 0;
    const hit = P(t, srvAt, .35, ease.o3) * (1 - P(t, srvAt + .5, .5)) + (t > legs[0].t1 - .05 ? 0 : 0);
    const hit1 = P(t, tap + .8, .3, ease.o3) * (1 - P(t, tap + .95, .4));
    sv.style.boxShadow = `0 0 0 ${((hit + hit1) * 14).toFixed(1)}px rgba(201,139,255,${((hit + hit1) * .22).toFixed(3)})`;
    slowchip.style.opacity = P(t, slow - 1.1, .5) * (1 - P(t, back + 1.2, .5));
    // stopwatch for the quick trip, then it rests at 0.42 s
    const sw = clamp((t - (tap + .25)) / 1.25) * .42; clkt.textContent = (t < tap ? 0 : sw).toFixed(2) + ' s';
    clk.style.opacity = P(t, tap - .2, .4) * (1 - P(t, slow - .6, .4));
  });
  S.rv(map, T(1.1), { out: T(16.5), od: .7, oy: -30, d: .9, tilt: true });
  S.rv(phone, T(0.9), { out: T(16.5), od: .7, oy: -30, d: .9, tilt: true });

  // ---------------------------------------------------------------- title
  const ttl = S.mk('', 'left:0;width:1920px;top:365px;display:flex;justify-content:center;gap:40px');
  const words = ['Networking', 'for', 'system', 'design'];
  const cues = [S.cue('networking'), S.cue('in a', 0, .1), S.cue('system'), S.cue('design')];
  words.forEach((w, i) => { const sp = document.createElement('span'); sp.textContent = w; sp.style.cssText = 'font:600 128px/1.05 var(--sans);letter-spacing:-.045em;display:inline-block'; ttl.appendChild(sp); S.rv(sp, cues[i] - .05, { d: .9, dy: 44, s: .98 }); });
  const sub = S.mk('one request, there and back', 'left:0;width:1920px;top:560px;text-align:center;font:500 44px/1 var(--mono);color:var(--acc-edge);letter-spacing:.02em');
  S.rv(sub, S.cue('interview') - .15, { d: .9, dy: 24 });
  const mark = S.mk(`<div style="width:46px;height:46px;border-radius:15px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 46px/1 var(--sans);letter-spacing:-.03em">Tech Katta</span>`, 'left:0;width:1920px;top:700px;display:flex;justify-content:center;align-items:center;gap:20px');
  S.rv(mark, S.cue('interview') + .5, { d: 1, dy: 20 });
  // slow accent line under the title
  const line = S.mk('', 'left:660px;width:600px;top:520px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--lilac),transparent);transform-origin:50% 50%');
  S.each(t => { const a = P(t, cues[3] + .2, 1.1, ease.o4); line.style.opacity = a; line.style.transform = `scaleX(${a})`; });
};
