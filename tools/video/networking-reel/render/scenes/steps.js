/* The reel in the step format: a progress bar on top, a big two-line headline per step, one recognisable mock-up,
   and a two-line sentence caption lit as it is spoken. Every time is a word cue from audio/reel.words.json. */
SCENES.steps = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const ACC = 'var(--lilac)', ALERT = 'var(--alert)', OK = 'var(--ok)';
  K.ICON.bookmark = '<path d="M6 3h12v18l-6-4.5L6 21z"/>';
  S.ownCaptions = true;

  // ---------------------------------------------------------------- the sections, each from a word cue
  const T = {
    hook: 0, tap: cue('Priya') - .3, dns: cue('DNS') - .25, tcp: cue('TCP') - .25, tls: cue('TLS') - .25, req: cue('Then') - .25,
    cost: cue('On 4G') - .25, fix: cue('The fix') - .2, tip: cue('In a system') - .25, end: cue('Learn it free') - .25, total: S.TOTAL + 1,
  };
  const ORDER = ['hook', 'tap', 'dns', 'tcp', 'tls', 'req', 'cost', 'fix', 'tip', 'end'];
  const next = k => T[ORDER[ORDER.indexOf(k) + 1] || 'total'];
  const RTT = 62;

  // a section: its own layer, faded and lifted in at its cue and out just before the next one
  const section = (k, headline) => {
    const g = S.mk('', 'inset:0');
    const h = S.mk(`<div style="font:600 96px/1.04 ${sans};letter-spacing:-.035em">${headline}</div>`, 'left:60px;top:372px;width:960px', g);
    const line = h.firstChild; let fs = 96; while (line.scrollWidth > 960 && fs > 60) { fs -= 2; line.style.fontSize = fs + 'px'; }
    const first = k === 'hook';
    S.vis(g, first ? -1 : T[k], { out: next(k) - .12, od: .22, d: .4, dy: 40, oy: -30, s: 1 });
    return g;
  };
  const card = (g, style, html = '') => S.mk(html, `background:var(--card);border-radius:36px;border:1px solid rgba(237,234,245,.08);box-shadow:var(--shadow-lg);${style}`, g);
  const chip = (txt, col = ACC, bg = 'rgba(201,139,255,.16)') => `<span style="display:inline-flex;align-items:center;gap:12px;padding:10px 26px 12px;border-radius:999px;background:${bg};color:${col};font:500 40px/1.1 ${mono}">${txt}</span>`;
  const acc = s => `<span style="color:${ACC}">${s}</span>`;

  // ---------------------------------------------------------------- the progress header (persistent)
  const STEP_KEYS = ['dns', 'tcp', 'tls', 'req'];
  const LABEL = { hook: 'NETWORKING · SYSTEM DESIGN', tap: '4 ROUND TRIPS', cost: 'THE COST', fix: 'THE FIX', tip: 'INTERVIEW TIP', end: 'SAVE THIS' };
  const head = S.mk(`<div style="display:flex;justify-content:space-between;align-items:baseline"><span id="lab" style="font:500 40px/1 ${mono};letter-spacing:.06em;color:var(--ink-2)"></span><span id="ms" style="font:600 40px/1 ${mono};color:var(--ink-3)"></span></div>
    <div style="display:flex;gap:14px;margin-top:22px">${STEP_KEYS.map(() => '<div style="flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.1);overflow:hidden"><div class="fill" style="height:100%;width:0;border-radius:7px"></div></div>').join('')}</div>`, 'left:60px;top:262px;width:960px');
  const lab = head.querySelector('#lab'), ms = head.querySelector('#ms'), segs = [...head.querySelectorAll('.fill')];
  let lastLab = '';
  S.each(t => {
    const k = [...ORDER].reverse().find(x => t >= T[x]) || 'hook', si = STEP_KEYS.indexOf(k);
    const txt = si >= 0 ? `STEP 0${si + 1} OF 04` : LABEL[k];
    if (txt !== lastLab) { lab.textContent = txt; lastLab = txt; }
    lab.style.color = si >= 0 ? 'var(--lilac-edge)' : 'var(--ink-2)';
    // each step's segment fills while it is on screen; the "4 round trips" line pulses all four
    const pulse = k === 'tap' && t > cue('four') - .1 ? .55 + .45 * Math.sin((t - cue('four')) * 9) : 0;
    segs.forEach((s, i) => {
      const t0 = T[STEP_KEYS[i]], f = P(t, t0, Math.max(.05, Math.min(1.1, next(STEP_KEYS[i]) - t0 - .2)), ease.io2);
      const fixed = t >= T.fix && i > 0;           // after the fix only the first trip is paid
      s.style.width = (pulse ? 100 : f * 100) + '%';
      s.style.background = pulse ? `rgba(255,138,138,${pulse.toFixed(2)})` : t >= T.cost && t < T.fix ? ALERT : fixed ? 'rgba(255,255,255,.12)' : ACC;
    });
    // the running cost of the trips so far
    const paid = STEP_KEYS.reduce((a, s) => a + (t >= T[s] + .5 ? 1 : 0), 0);
    ms.textContent = t >= T.fix ? `${RTT} ms` : paid ? `+${paid * RTT} ms` : '';
    ms.style.color = t >= T.fix ? OK : paid ? 'var(--alert)' : 'var(--ink-3)';
  });

  // ================================================================ 0. hook (frame 1 already shows it)
  {
    const g = section('hook', `Your app is slow<br>${acc('before the server')}<br>even starts.`);
    const c = card(g, 'left:140px;top:820px;width:800px;height:380px;padding:44px 48px', `
      <div style="display:flex;align-items:center;gap:20px;margin-bottom:40px"><div style="width:64px;height:64px;border-radius:20px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 56px/1 ${sans};letter-spacing:-.03em">Uber Eats</div></div>
      <div style="display:flex;align-items:center;gap:26px"><svg id="spin" width="84" height="84" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="5"/><path d="M24 5a19 19 0 0119 19" fill="none" stroke="var(--lilac)" stroke-width="5" stroke-linecap="round"/></svg><div style="font:500 48px/1.1 ${mono};color:var(--ink-2)">Loading<span id="dots"></span></div></div>
      <div style="height:14px;border-radius:7px;background:rgba(255,255,255,.08);margin-top:46px;overflow:hidden"><div id="lb" style="height:100%;width:12%;border-radius:7px;background:var(--lilac)"></div></div>`);
    const spin = c.querySelector('#spin'), dots = c.querySelector('#dots'), lb = c.querySelector('#lb');
    S.each(t => { spin.style.transform = `rotate(${t * 400}deg)`; dots.textContent = '.'.repeat(1 + Math.floor(t * 3) % 3); lb.style.width = (12 + 6 * Math.sin(t * 1.6) ** 2) + '%'; });
  }

  // ================================================================ 1. Priya taps Track: four round trips before the request
  {
    const g = section('tap', `${acc('4 round trips')}<br>before your request`);
    const cTrack = cue('Track');
    const c = card(g, 'left:190px;top:660px;width:700px;height:560px;padding:44px 48px', `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:34px"><div style="display:flex;align-items:center;gap:18px"><div style="width:56px;height:56px;border-radius:18px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 50px/1 ${sans};letter-spacing:-.03em">Uber Eats</div></div>
        <div style="display:flex;align-items:center;gap:10px;font:500 40px/1 ${mono};color:var(--sky-edge)">${K.icon('pin', 40, 'var(--sky-edge)')}New York</div></div>
      <div style="font:500 40px/1 ${mono};color:var(--ink-3);margin-bottom:12px">ORDER #9101</div>
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:40px"><span id="dot" style="width:18px;height:18px;border-radius:50%"></span><span id="st" style="font:600 56px/1.1 ${sans};letter-spacing:-.02em"></span></div>
      <div id="btn" style="height:120px;border-radius:32px;background:var(--lilac);color:#1A1226;display:flex;align-items:center;justify-content:center;font:600 52px/1 ${sans};position:relative;overflow:hidden">Track order<div id="rip" style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.6);left:50%;top:50%;margin:-20px;opacity:0"></div></div>
      <div id="touch" style="position:absolute;width:90px;height:90px;border-radius:50%;border:4px solid rgba(255,255,255,.85);background:rgba(255,255,255,.2);opacity:0"></div>`);
    c.style.position = 'absolute';
    const $ = id => c.querySelector('#' + id), btn = $('btn'), rip = $('rip'), touch = $('touch'), st = $('st'), dot = $('dot');
    const bx = btn.offsetLeft + btn.offsetWidth / 2 - 45, by = btn.offsetTop + btn.offsetHeight / 2 - 10;
    S.each(t => {
      const tk = P(t, cTrack - .45, .4, ease.io2), pr = P(t, cTrack - .02, .12, ease.lin) * (1 - P(t, cTrack + .12, .3, ease.o2));
      touch.style.opacity = tk * (1 - P(t, cTrack + .55, .3));
      touch.style.left = (bx + lerp(80, 0, tk)) + 'px'; touch.style.top = (by + lerp(100, 0, tk)) + 'px'; touch.style.transform = `scale(${1 - .2 * pr})`;
      btn.style.transform = `scale(${1 - .04 * pr})`;
      const rk = P(t, cTrack, .55, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? (1 - rk) * .9 : 0; rip.style.transform = `scale(${1 + rk * 14})`;
      const waiting = t >= cTrack;
      st.textContent = waiting ? 'Waiting…' : 'Placed'; st.style.color = waiting ? 'var(--ink-2)' : 'var(--sky-edge)';
      dot.style.background = waiting ? 'var(--ink-2)' : 'var(--sky)'; dot.style.opacity = waiting ? (.55 + .45 * Math.sin(t * 11)).toFixed(2) : 1;
    });
  }

  // a round-trip strip under each step's mock-up: the packet goes out and comes back once
  const trip = (g, top, t0, label) => {
    const el = S.mk(`<div style="display:flex;justify-content:space-between;font:500 40px/1 ${mono};color:var(--ink-3);margin-bottom:22px"><span>Phone</span><span style="color:var(--ink-2)">${label}</span></div>
      <div style="position:relative;height:16px;border-radius:8px;background:rgba(255,255,255,.08)"><div style="position:absolute;top:-10px;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:var(--lilac);box-shadow:0 0 30px var(--lilac)"></div></div>`, `left:60px;top:${top}px;width:960px`, g);
    const pk = el.lastElementChild.firstElementChild;
    S.each(t => { const k = P(t, t0 + .25, 1.2, ease.lin), x = k < .5 ? ease.io2(k * 2) : 1 - ease.io2(k * 2 - 1); pk.style.left = (x * 100).toFixed(2) + '%'; pk.style.opacity = k > 0 && k < 1 ? 1 : .35; });
  };

  // ================================================================ 2. DNS: a terminal finds the address
  {
    const g = section('dns', `${acc('DNS')} finds<br>the server`);
    const c = card(g, 'left:60px;top:660px;width:960px;height:360px;padding:40px 48px;font:500 46px/1.6 var(--mono)', `
      <div style="display:flex;gap:14px;margin-bottom:30px"><i style="width:22px;height:22px;border-radius:50%;background:#FF8A8A"></i><i style="width:22px;height:22px;border-radius:50%;background:#FFC46B"></i><i style="width:22px;height:22px;border-radius:50%;background:#75D079"></i></div>
      <div><span style="color:var(--ink-3)">$ </span><span id="cmd"></span><span id="caret" style="color:var(--lilac)">▍</span></div>
      <div id="ans" style="color:var(--ok)">→ 52.4.18.7</div>
      <div id="dt" style="color:var(--ink-3)">;; ${RTT} ms</div>`);
    const cmd = c.querySelector('#cmd'), caret = c.querySelector('#caret'), ans = c.querySelector('#ans'), dt = c.querySelector('#dt'), CMD = 'dig api.ubereats.example';
    S.each(t => {
      const n = Math.round(P(t, T.dns + .2, .8, ease.lin) * CMD.length); cmd.textContent = CMD.slice(0, n);
      caret.style.opacity = n < CMD.length || Math.floor(t * 3) % 2 ? 1 : 0;
      ans.style.opacity = P(t, T.dns + 1.45, .2); dt.style.opacity = P(t, T.dns + 1.6, .2);
    });
    trip(g, 1080, T.dns, 'DNS resolver');
  }

  // ================================================================ 3. TCP: the three-way handshake
  {
    const g = section('tcp', `${acc('TCP')} opens<br>a connection`);
    const c = card(g, 'left:60px;top:660px;width:960px;height:560px');
    S.mk(`<div style="display:flex;justify-content:space-between;font:600 44px/1 ${sans}"><span>Phone</span><span>Server</span></div>`, 'left:60px;top:44px;width:840px', c);
    const W = 960, H = 560, XL = 150, XR = 810;
    const svg = S.mk(`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0">
      <line x1="${XL}" y1="120" x2="${XL}" y2="520" stroke="rgba(255,255,255,.16)" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
      <line x1="${XR}" y1="120" x2="${XR}" y2="520" stroke="rgba(255,255,255,.16)" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/></svg>`, 'inset:0', c);
    const s = svg.firstChild, NS = 'http://www.w3.org/2000/svg';
    const msgs = [['SYN', 1], ['SYN-ACK', -1], ['ACK', 1]];
    const rows = msgs.map(([name, dir], i) => {
      const y0 = 170 + i * 130, y1 = y0 + 60, xa = dir > 0 ? XL : XR, xb = dir > 0 ? XR : XL;
      const ln = document.createElementNS(NS, 'line'); ln.setAttribute('stroke', 'var(--lilac)'); ln.setAttribute('stroke-width', '6'); ln.setAttribute('stroke-linecap', 'round'); s.appendChild(ln);
      const hd = document.createElementNS(NS, 'path'); hd.setAttribute('fill', 'var(--lilac)'); s.appendChild(hd);
      const lb = S.mk(name, `left:${(XL + XR) / 2 - 200}px;top:${(y0 + y1) / 2 - 72}px;width:400px;text-align:center;font:600 42px/1 ${mono};color:var(--lilac-edge)`, c);
      return { y0, y1, xa, xb, ln, hd, lb, at: T.tcp + .3 + i * .55 };
    });
    S.each(t => rows.forEach(r => {
      const k = P(t, r.at, .5, ease.io2), x = lerp(r.xa, r.xb, k), y = lerp(r.y0, r.y1, k);
      r.ln.setAttribute('x1', r.xa); r.ln.setAttribute('y1', r.y0); r.ln.setAttribute('x2', x); r.ln.setAttribute('y2', y);
      const a = Math.atan2(r.y1 - r.y0, r.xb - r.xa), L = 26, Wd = 15;
      const p = (dx, dy) => `${(x + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(1)},${(y + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)}`;
      r.hd.setAttribute('d', `M${p(6, 0)}L${p(-L, -Wd)}L${p(-L, Wd)}Z`);
      r.ln.style.opacity = r.hd.style.opacity = k > 0 ? 1 : 0; r.lb.style.opacity = P(t, r.at + .1, .25);
    }));
  }

  // ================================================================ 4. TLS: a certificate and agreed keys
  {
    const g = section('tls', `${acc('TLS')} agrees<br>on keys`);
    const c = card(g, 'left:60px;top:660px;width:960px;height:360px;padding:44px 48px');
    c.innerHTML = `<div style="display:flex;align-items:center;gap:30px;margin-bottom:34px"><div id="lk" style="width:120px;height:120px;border-radius:34px;background:rgba(117,208,121,.14);border:2px solid var(--ok);display:flex;align-items:center;justify-content:center;color:var(--ok)">${K.icon('lock', 64)}</div>
      <div><div style="font:600 52px/1.1 ${sans};letter-spacing:-.02em">api.ubereats.example</div><div style="font:500 40px/1.3 ${mono};color:var(--ink-3)">Certificate valid</div></div></div>
      <div style="display:flex;gap:18px"><span id="k1">${chip('TLS 1.3')}</span><span id="k2">${chip(`${K.icon('key', 38)}keys agreed`, 'var(--ok)', 'rgba(117,208,121,.14)')}</span></div>`;
    const lk = c.querySelector('#lk'), k1 = c.querySelector('#k1'), k2 = c.querySelector('#k2');
    S.each(t => { const a = P(t, T.tls + .3, .5, ease.o4); lk.style.transform = `scale(${lerp(.6, 1, a)})`; lk.style.opacity = a; k1.style.opacity = P(t, cue('agree') - .2, .25); k2.style.opacity = P(t, cue('keys') - .1, .25); });
    trip(g, 1080, T.tls, 'Server');
  }

  // ================================================================ 5. Then, the request
  {
    const g = section('req', `Then, finally,<br>${acc('the request')}`);
    const c = card(g, 'left:60px;top:660px;width:960px;height:360px;padding:44px 48px;font:500 48px/1.55 var(--mono)', `
      <div><span style="color:var(--lilac-edge)">GET</span> /orders/9101</div>
      <div id="ok" style="color:var(--ok)">← 200 OK</div>
      <div id="ofd" style="margin-top:24px;font:600 52px/1.1 var(--sans);display:flex;align-items:center;gap:16px">${K.icon('route', 52, 'var(--sky)')}Out for delivery</div>`);
    const okE = c.querySelector('#ok'), ofd = c.querySelector('#ofd');
    S.each(t => { okE.style.opacity = P(t, T.req + .75, .2); ofd.style.opacity = P(t, T.req + .95, .25); });
    trip(g, 1080, T.req, 'Server');
  }

  // ================================================================ 6. the cost: a quarter of a second
  {
    const g = section('cost', `${acc(4 * RTT + ' ms')} gone<br>before any data`);
    const num = S.mk('', `left:60px;top:650px;width:960px;text-align:center;font:600 190px/1 ${sans};letter-spacing:-.05em;color:var(--alert)`, g);
    const NAMES = ['DNS', 'TCP', 'TLS', 'REQ'];
    const bar = S.mk(`<div style="display:flex;gap:10px">${NAMES.map(n => `<div style="flex:1;height:96px;border-radius:22px;background:rgba(255,138,138,.16);border:2px solid var(--alert);display:flex;align-items:center;justify-content:center;font:600 40px/1 ${mono};color:#FFD0D0">${n}</div>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;font:500 40px/1 ${mono};color:var(--ink-3);margin-top:22px"><span>4G · ~${RTT} ms each</span><span>¼ second</span></div>`, 'left:60px;top:920px;width:960px', g);
    const blocks = [...bar.firstChild.children];
    S.each(t => {
      const k = P(t, cue('quarter') - .4, 1.1, ease.o3); num.textContent = Math.round(k * 4 * RTT) + ' ms';
      blocks.forEach((b, i) => { const a = P(t, cue('4G') - .1 + i * .18, .3, ease.o4); b.style.opacity = a; b.style.transform = `translateY(${(1 - a) * 24}px)`; });
    });
  }

  // ================================================================ 7. the fix: keep the connection open
  {
    const g = section('fix', `Keep the<br>${acc('connection open')}`);
    const row = (top, name, n, col, msTxt, at) => {
      const el = card(g, `left:60px;top:${top}px;width:960px;height:250px;padding:36px 44px`, `
        <div style="display:flex;justify-content:space-between;font:600 46px/1 ${sans};margin-bottom:34px"><span>${name}</span><span style="font:600 44px/1 ${mono};color:${col}">${msTxt}</span></div>
        <div style="display:flex;gap:10px">${Array.from({ length: 4 }, (_, i) => `<div style="flex:1;height:84px;border-radius:20px;${i < n ? `background:${col === OK ? 'rgba(117,208,121,.18)' : 'rgba(255,138,138,.16)'};border:2px solid ${col}` : 'border:2px dashed rgba(255,255,255,.14)'}"></div>`).join('')}</div>`);
      S.vis(el, at, { dy: 40 }); return el;
    };
    const a = row(660, 'Every request, new', 4, ALERT, `${4 * RTT} ms`, T.fix + .15);
    const b = row(950, 'Connection kept open', 1, OK, `${RTT} ms`, cue('Keep') - .1);
    S.each(t => { const d = P(t, cue('Keep') + .2, .4); a.style.opacity = Math.min(+a.style.opacity || 0, 1 - .5 * d).toFixed(3);
      const pop = P(t, cue('one round trip') - .1, .2) * (1 - P(t, cue('one round trip') + .3, .4)); b.style.transform = `scale(${1 + .03 * pop})`; });
  }

  // ================================================================ 8. interview tip
  {
    const g = section('tip', `In the interview,<br>${acc('count round trips')}`);
    const c = card(g, 'left:60px;top:660px;width:960px;height:470px;padding:44px 48px;font:500 48px/1.7 var(--mono)', `
      <div style="color:var(--ink-3)">latency ≈ trips × RTT</div>
      <div id="l1">new: <span style="color:var(--alert)">4 × ${RTT} = ${4 * RTT} ms</span></div>
      <div id="l2">open: <span style="color:var(--ok)">1 × ${RTT} = ${String(RTT).padStart(String(4 * RTT).length)} ms</span></div>
      <div id="l3" style="margin-top:14px;font:600 48px/1.2 var(--sans);color:var(--lilac-edge)">Say it first. Then scale.</div>`);
    const ls = ['l1', 'l2', 'l3'].map(i => c.querySelector('#' + i));
    S.each(t => ls.forEach((l, i) => { l.style.opacity = P(t, cue('count') - .2 + i * .35, .25); }));
  }

  // ================================================================ 9. end card: save it
  {
    const g = section('end', `Save this for<br>your ${acc('interview')}`);
    const bm = S.mk(`<div style="width:220px;height:220px;margin:0 auto;border-radius:60px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);display:flex;align-items:center;justify-content:center;color:var(--lilac-edge)">${K.icon('bookmark', 120)}</div>`, 'left:0;width:1080px;top:680px', g);
    S.mk(`<div style="display:flex;justify-content:center;align-items:center;gap:20px"><div style="width:64px;height:64px;border-radius:20px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 56px/1 ${sans};letter-spacing:-.03em">Tech Katta</span></div>
      <div style="text-align:center;margin-top:26px;font:500 44px/1 ${mono};color:var(--ink-2)">Learn it free · tech.katta.cc</div>`, 'left:0;width:1080px;top:960px', g);
    S.each(t => { const k = P(t, T.end + .2, .5, ease.o4), wob = Math.sin(Math.max(0, t - T.end - .6) * 4) * Math.exp(-Math.max(0, t - T.end - .6) * 2); bm.style.transform = `scale(${lerp(.7, 1, k)}) rotate(${(wob * 6).toFixed(2)}deg)`; });
  }

  // ---------------------------------------------------------------- the caption: the whole sentence on two lines, lit as spoken
  const words = S.D.caps.flatMap(c => c.words);
  const sents = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0), nx = words[i + 1];
    if (/[.?]$/.test(w.text) && !(nx && nx.glue) || (/,$/.test(w.text) && len > 40 && nx && len + nx.text.length > 50)) { sents.push(cur); cur = []; }
  });
  if (cur.length) sents.push(cur);
  const capEl = S.mk('', `left:60px;top:1290px;width:960px;height:180px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 58px/1.2 ${sans};letter-spacing:-.015em`);
  let lastS = -1, spans = [];
  S.each(t => {
    if (COVER) { capEl.style.display = 'none'; return; }
    let si = -1; for (let i = 0; i < sents.length; i++) if (t >= sents[i][0].start - .08) si = i;
    if (si < 0) { capEl.style.opacity = 0; return; }
    if (si !== lastS) {
      capEl.innerHTML = `<div>${sents[si].map((w, i) => (i && !w.glue ? ' ' : '') + `<b style="font-weight:700">${w.text}</b>`).join('')}</div>`;
      let fs = 58; capEl.style.fontSize = fs + 'px'; while (capEl.firstChild.offsetHeight > 150 && fs > 44) { fs -= 2; capEl.style.fontSize = fs + 'px'; }
      spans = [...capEl.querySelectorAll('b')]; lastS = si;
    }
    const sw = sents[si];
    spans.forEach((s, i) => { const on = t >= sw[i].start - .02, now = on && (i + 1 >= sw.length || t < sw[i + 1].start - .02); s.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.34)'; });
    const a = clamp((t - (sw[0].start - .08)) / .12); capEl.style.opacity = a.toFixed(3);
  });
};
