/* Database indexing reel, step format: a progress header, a big two-line headline per section, one recognisable
   mock-up, a running "rows read" number and a two-line sentence caption lit as it is spoken. Every time is a word cue
   from audio/reel.words.json (spoken forms are shown as digits by prep_data.js: 20, 7 pm, 400, tech.katta.cc). */
SCENES.steps = S => {
  const { P, ease, lerp, clamp } = S;
  const cue = (p, o = 0, dt = 0) => S.cue(p, o, dt);
  const COVER = new URLSearchParams(location.search).has('cover');
  const mono = 'var(--mono)', sans = 'var(--sans)';
  const ACC = 'var(--lilac)', ALERT = 'var(--alert)', OK = 'var(--ok)';
  S.ownCaptions = true;
  if (COVER) S.main.style.transform = 'translateY(120px)';   // the hook sits in the middle of the profile grid's crop

  // ---------------------------------------------------------------- the sections, each from a word cue
  const T = {
    hook: 0, tap: cue('Priya') - .3, s1: cue('Uber') - .25, s2: cue('So her') - .25, s3: cue('Now') - .25,
    fix: cue('The fix') - .2, tip: cue('In a system') - .25, end: cue('The full') - .25, total: S.TOTAL + 1,
  };
  const ORDER = ['hook', 'tap', 's1', 's2', 's3', 'fix', 'tip', 'end'];
  const next = k => T[ORDER[ORDER.indexOf(k) + 1] || 'total'];
  // the moments inside steps 2 and 3
  const L0 = cue('and'), L1 = cue('steps') + .2;               // 20 entries light backwards, "and twenty steps"
  const S0 = cue('reads') - .05, S1 = cue('million') + .25;    // the whole-table sweep, "reads the whole table: 400 million"

  const section = (k, headline, o = {}) => {
    const g = S.mk('', 'inset:0');
    const h = S.mk(`<div style="font:600 ${o.size || 96}px/1.04 ${sans};letter-spacing:-.035em">${headline}</div>`, `left:60px;top:372px;width:960px`, g);
    const line = h.firstChild; let fs = o.size || 96; while (line.scrollWidth > 960 && fs > 60) { fs -= 2; line.style.fontSize = fs + 'px'; }
    S.vis(g, k === 'hook' ? -1 : T[k], { out: next(k) - .12, od: .22, d: .4, dy: 40, oy: -30, s: 1 });
    return g;
  };
  const card = (g, style, html = '') => S.mk(html, `background:var(--card);border-radius:36px;border:1px solid rgba(237,234,245,.08);box-shadow:var(--shadow-lg);${style}`, g);
  const acc = s => `<span style="color:${ACC}">${s}</span>`;
  const commas = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const wordmark = (size = 56) => `<div style="display:flex;align-items:center;gap:${size * .35}px"><div style="width:${size}px;height:${size}px;border-radius:${size * .3}px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><span style="font:600 ${size}px/1 ${sans};letter-spacing:-.03em">Tech Katta</span></div>`;

  // ---------------------------------------------------------------- the progress header (persistent)
  const STEPS = ['s1', 's2', 's3'];
  const LABEL = { hook: 'DATABASE INDEXING', tap: 'THE SETUP', fix: 'THE FIX', tip: 'IN THE INTERVIEW' };
  const head = S.mk(`<div style="display:flex;justify-content:space-between;align-items:baseline"><span id="lab" style="font:500 40px/1 ${mono};letter-spacing:.06em;color:var(--ink-2)"></span><span><span id="num" style="font:600 40px/1 ${mono}"></span><span id="unit" style="font:500 40px/1 ${mono};color:var(--ink-3)"> rows</span></span></div>
    <div style="display:flex;gap:14px;margin-top:22px">${STEPS.map(() => '<div style="flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.1);overflow:hidden"><div class="fill" style="height:100%;width:0;border-radius:7px"></div></div>').join('')}</div>`, 'left:60px;top:262px;width:960px');
  const lab = head.querySelector('#lab'), num = head.querySelector('#num'), unit = head.querySelector('#unit'), segs = [...head.querySelectorAll('.fill')];
  let lastLab = '';
  S.each(t => {
    const k = [...ORDER].reverse().find(x => t >= T[x]) || 'hook', si = STEPS.indexOf(k);
    const txt = si >= 0 ? `STEP 0${si + 1} OF 03` : LABEL[k] || '';
    if (txt !== lastLab) { lab.textContent = txt; lastLab = txt; }
    lab.style.color = si >= 0 ? 'var(--lilac-edge)' : k === 'fix' ? OK : 'var(--ink-2)';
    head.style.opacity = (1 - P(t, T.end - .15, .2)).toFixed(3);
    segs.forEach((s, i) => {
      const t0 = T[STEPS[i]], f = P(t, t0, Math.max(.05, Math.min(1.1, next(STEPS[i]) - t0 - .2)), ease.io2);
      s.style.width = (t >= T.fix ? 100 : f * 100) + '%';
      s.style.background = t >= T.fix && t < T.tip ? OK : i === 2 && t >= S0 && t < T.fix ? ALERT : ACC;
    });
    // the running number: rows the database reads. 20 in step 2, up to 400,000,000 in step 3 (red), back to 20 at the fix (green)
    let v = null, col = 'var(--ink)';
    if (t >= L0 && t < T.s3) v = 20 * P(t, L0, L1 - L0, ease.lin);
    else if (t >= T.s3 && t < S0) v = 20;
    else if (t >= S0 && t < T.fix) { v = 20 + (4e8 - 20) * P(t, S0, S1 - S0, ease.o2); col = ALERT; }
    else if (t >= T.fix && t < T.tip) { v = 20; col = OK; }
    num.textContent = v === null ? '' : commas(v); num.style.color = col; unit.style.opacity = v === null ? 0 : 1;
    if (v !== null && t >= T.tip - .3) { num.style.opacity = unit.style.opacity = clamp((T.tip - t) / .3); } else num.style.opacity = 1;
  });

  // ================================================================ 0. hook (frame 1 already shows it)
  {
    const g = S.mk('', 'inset:0');
    const glow = S.mk('', 'left:-60px;top:380px;width:1200px;height:1000px', g);
    const inner = S.mk('', 'inset:0', g); inner.style.transformOrigin = '540px 700px';
    S.mk(`<div style="font:600 104px/1.04 ${sans};letter-spacing:-.035em">Your index<br>is there.<br>The database<br>${acc("isn't using it.")}</div>`, 'left:80px;top:372px;width:940px', inner);
    const c = card(inner, 'left:80px;top:900px;width:920px;height:300px;padding:40px 48px', `
      <div style="font:500 40px/1 ${mono};color:var(--ink-3);margin-bottom:34px">orders (customer_id, created_at)</div>
      <div style="display:flex;align-items:center;gap:20px;font:600 56px/1.1 ${sans};letter-spacing:-.02em;margin-bottom:14px"><span style="color:${OK}">${K.icon('check', 56, OK, 2.6)}</span>Index exists</div>
      <div id="nu" style="display:flex;align-items:center;gap:20px;font:600 56px/1.1 ${sans};letter-spacing:-.02em;color:${ALERT}">${K.icon('cross', 56, ALERT, 2.6)}Not used</div>`);
    const nu = c.querySelector('#nu');
    S.mk(wordmark(56), 'left:80px;top:1290px', inner).style.opacity = .95;
    S.each(t => {
      const o = 1 - P(t, T.tap - .12, .22, ease.io2);
      g.style.opacity = o.toFixed(3); g.style.visibility = o < .004 ? 'hidden' : 'visible';
      inner.style.transform = `scale(${(1.04 - .04 * P(t, 0, 3.0, ease.io2)).toFixed(4)})`;
      glow.style.background = `radial-gradient(closest-side, rgba(201,139,255,${(.30 + .10 * Math.sin(t * 2.6)).toFixed(3)}), transparent 72%)`;
      
    });
  }

  // ================================================================ 1. Priya opens My orders: a phone in New York at 7:30 pm
  {
    const g = section('tap', `Priya opens<br>${acc('My orders')}`);
    const cMy = cue('My');
    const row = (id, txt) => `<div id="${id}" style="height:92px;border-radius:26px;border:2px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);display:flex;align-items:center;padding:0 30px;font:600 46px/1 ${sans};letter-spacing:-.02em;color:var(--ink-3);margin-top:14px;position:relative">${txt}</div>`;
    const c = card(g, 'left:280px;top:650px;width:520px;height:610px;padding:28px 30px;border:6px solid var(--sky);border-radius:60px;background:#1A1822', `
      <div style="display:flex;justify-content:space-between;align-items:center"><span style="font:600 40px/1 ${mono};color:var(--ink-2)">7:30 pm</span>${K.icon('wifi', 40, 'var(--ink-3)')}</div>
      <div style="display:inline-flex;align-items:center;gap:10px;margin-top:20px;padding:8px 22px;border-radius:999px;background:rgba(61,181,255,.14);font:500 40px/1.1 ${mono};color:var(--sky-edge)">${K.icon('pin', 40, 'var(--sky-edge)')}New York</div>
      <div style="margin-top:22px;display:flex;align-items:center;gap:16px"><div style="width:52px;height:52px;border-radius:16px;background:linear-gradient(135deg,var(--lilac),var(--sky))"></div><div style="font:600 50px/1 ${sans};letter-spacing:-.03em">Uber Eats</div></div>
      <div style="margin-top:10px">${row('r1', 'Home')}${row('r2', 'My orders')}${row('r3', 'Account')}</div>
      <div id="touch" style="position:absolute;width:90px;height:90px;border-radius:50%;border:4px solid rgba(255,255,255,.85);background:rgba(255,255,255,.2);opacity:0"></div>`);
    const r2 = c.querySelector('#r2'), touch = c.querySelector('#touch');
    const bx = r2.offsetLeft + r2.offsetWidth * .72 - 45, by = r2.offsetTop + r2.offsetHeight / 2 - 45;
    S.each(t => {
      const tk = P(t, cMy - .5, .4, ease.io2), pr = P(t, cMy - .05, .12, ease.lin) * (1 - P(t, cMy + .1, .3, ease.o2)), on = P(t, cMy, .2);
      touch.style.opacity = tk * (1 - P(t, cMy + .6, .3)); touch.style.left = (bx + lerp(70, 0, tk)) + 'px'; touch.style.top = (by + lerp(90, 0, tk)) + 'px';
      touch.style.transform = `scale(${1 - .2 * pr})`;
      r2.style.background = `rgba(61,181,255,${(.04 + .2 * on).toFixed(3)})`; r2.style.borderColor = `rgba(61,181,255,${(.1 + .9 * on).toFixed(3)})`;
      r2.style.color = on > .5 ? '#fff' : 'var(--ink-3)'; r2.style.transform = `scale(${1 - .03 * pr})`;
    });
  }

  // ================================================================ 2. STEP 01: one index, two columns
  {
    const g = section('s1', `One index,<br>${acc('two columns')}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:450px;padding:44px 48px', `
      <div style="font:500 46px/1.55 ${mono};color:var(--ink-3)"><span style="color:var(--ink-2)">CREATE INDEX ON orders</span><br>&nbsp;&nbsp;(<span id="c1">customer_id</span>, <span id="c2">created_at</span>);</div>
      <div style="display:flex;align-items:center;gap:22px;margin-top:56px">
        <span id="p1" style="display:inline-flex;align-items:center;gap:14px;padding:12px 28px 14px;border-radius:999px;border:2px solid rgba(255,255,255,.14);font:500 40px/1.1 ${mono}"><b style="font-weight:600">1</b>customer_id</span>
        <span id="ar" style="font:500 44px/1 ${mono};color:var(--ink-3)">→</span>
        <span id="p2" style="display:inline-flex;align-items:center;gap:14px;padding:12px 28px 14px;border-radius:999px;border:2px solid rgba(255,255,255,.14);font:500 40px/1.1 ${mono}"><b style="font-weight:600">2</b>created_at</span>
      </div>
      <div id="srt" style="margin-top:36px;font:500 40px/1.2 ${mono};color:var(--ink-3)">sorted by 1, then by 2</div>`);
    const $ = id => c.querySelector('#' + id), c1 = cue('customer'), c2 = cue('created');
    S.each(t => {
      const a = P(t, c1 - .05, .2), b = P(t, c2 - .05, .2);
      const paint = (code, pill, on, done) => {
        const col = on ? 'var(--lilac)' : done ? '#fff' : 'rgba(255,255,255,.3)';
        code.style.color = col; pill.style.color = on ? 'var(--lilac-edge)' : done ? '#fff' : 'rgba(255,255,255,.3)';
        pill.style.borderColor = on ? 'var(--lilac)' : done ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.14)';
        pill.style.background = on ? 'rgba(201,139,255,.16)' : 'transparent';
      };
      paint($('c1'), $('p1'), a > 0 && b === 0, b > 0);
      paint($('c2'), $('p2'), b > 0, false);
      $('ar').style.opacity = .3 + .7 * b; $('srt').style.opacity = P(t, cue('then') - .1, .3);
    });
  }

  // ---------------------------------------------------------------- the index, shared by steps 2 and 3: customers 75-78, entries oldest to newest
  const CUST = [75, 76, 77, 78], NC = 22, X0 = 130, PITCH = 36, RY0 = 130, RP = 108, RH = 58;
  const REDS = [[4, 11, 18], [2, 9, 16], [6, 13, 20], [3, 12, 19]];   // the orders since 7 pm, spread through every block
  const indexList = (g, headerHtml) => {
    const c = card(g, 'left:60px;top:650px;width:960px;height:590px');
    const header = S.mk(headerHtml, 'left:36px;top:30px;width:888px;display:flex;justify-content:space-between;align-items:center;height:64px', c);
    const rows = CUST.map((id, r) => {
      const y = RY0 + r * RP;
      const lbl = S.mk(String(id), `left:30px;top:${y}px;width:84px;height:${RH}px;display:flex;align-items:center;font:600 44px/1 ${mono};color:var(--ink-3)`, c);
      const cells = Array.from({ length: NC }, (_, i) => S.mk('', `left:${X0 + i * PITCH}px;top:${y}px;width:30px;height:${RH}px;border-radius:9px;background:rgba(255,255,255,.1)`, c));
      return { lbl, cells, y };
    });
    return { c, header, rows };
  };
  const paintCell = (el, bg, glow) => { el.style.background = bg; el.style.boxShadow = glow || 'none'; };

  // ================================================================ 3. STEP 02: her orders sit together
  {
    const g = section('s2', `Her orders<br>${acc('sit together')}`);
    const { c, rows } = indexList(g, `<span style="font:500 40px/1 ${mono};color:var(--ink-3)">(customer_id, created_at)</span>`);
    const NS = 'http://www.w3.org/2000/svg', r77 = rows[2];
    const svg = S.mk(`<svg width="960" height="590" viewBox="0 0 960 590" style="position:absolute;inset:0;overflow:visible"><path id="arc" pathLength="1" d="M${X0 + 30},${r77.y - 6} Q${(X0 + X0 + (NC - 1) * PITCH + 30) / 2},${r77.y - 78} ${X0 + (NC - 1) * PITCH + 15},${r77.y - 14}" fill="none" stroke="var(--lilac)" stroke-width="6" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="1"/><path id="hd" d="M${X0 + (NC - 1) * PITCH + 15},${r77.y - 2} l-14,-26 l28,0 z" fill="var(--lilac)" opacity="0"/></svg>`, 'inset:0', c);
    const arc = svg.querySelector('#arc'), hd = svg.querySelector('#hd');
    const cLatest = cue('latest'), cJump = cue('one jump');
    rows.forEach((r, i) => { r.lbl.style.opacity = 0; r.cells.forEach(e => e.style.opacity = 0); });
    S.each(t => {
      const lit = P(t, cLatest - .1, .3);
      rows.forEach((r, i) => {
        const ap = P(t, T.s2 + .15 + i * .08, .3, ease.o3), mine = i === 2, dim = mine ? 1 : 1 - .55 * lit;
        r.lbl.style.opacity = (ap * dim).toFixed(3); r.lbl.style.color = mine && lit > .5 ? 'var(--lilac-edge)' : 'var(--ink-3)';
        r.cells.forEach((e, j) => {
          e.style.opacity = (ap * dim).toFixed(3);
          if (!mine) { paintCell(e, 'rgba(255,255,255,.1)'); return; }
          // 77's block lilac-tinted; the 20 newest entries light from the end backwards
          const idx = NC - 1 - j, k = clamp((t - L0) / (L1 - L0)) * 20, on = idx < k;
          if (on) paintCell(e, 'var(--lilac)', '0 0 22px rgba(201,139,255,.55)');
          else paintCell(e, `rgba(201,139,255,${(.10 + .22 * lit).toFixed(3)})`);
        });
      });
      const k = P(t, cJump - .05, .55, ease.io2); arc.style.strokeDashoffset = (1 - k).toFixed(3); hd.style.opacity = k > .96 ? 1 : 0;
    });
  }

  // ================================================================ 4. STEP 03: since 7 pm? useless
  {
    const g = section('s3', `Since 7 pm?<br><span style="color:${ALERT}">Useless.</span>`);
    const { c, rows } = indexList(g, `<span id="hq" style="font:500 40px/1 ${mono};color:var(--ink-2)">orders since 7 pm</span><span id="t15" style="font:600 64px/1 ${sans};letter-spacing:-.03em;color:${ALERT}">≈ 15 s</span>`);
    const hq = c.querySelector('#hq'), t15 = c.querySelector('#t15');
    const cSpread = cue('spread'), cFour = cue('400');
    const total = CUST.length * NC;
    S.each(t => {
      hq.style.opacity = P(t, cue('every order') - .1, .3); t15.style.opacity = P(t, cFour - .1, .25);
      t15.style.transform = `scale(${lerp(.85, 1, P(t, cFour - .1, .3, ease.o4))})`;
      const sweep = clamp((t - S0) / (S1 - S0)) * total;
      rows.forEach((r, i) => {
        const ap = P(t, T.s3 + .1 + i * .08, .3, ease.o3);
        r.lbl.style.opacity = ap.toFixed(3); r.lbl.style.color = 'var(--ink-3)';
        r.cells.forEach((e, j) => {
          e.style.opacity = ap.toFixed(3);
          const red = REDS[i].indexOf(j) >= 0, shown = P(t, cSpread - .05 + (i * 3 + REDS[i].indexOf(j)) * .06, .25), swept = i * NC + j < sweep;
          if (red && shown > .01 && (!swept || true)) { paintCell(e, `rgba(255,138,138,${(.12 + .88 * shown).toFixed(3)})`, `0 0 ${Math.round(22 * shown)}px rgba(255,138,138,${(.6 * shown).toFixed(2)})`); }
          else if (swept) paintCell(e, 'rgba(255,138,138,.34)');
          else paintCell(e, 'rgba(255,255,255,.1)');
        });
      });
    });
  }

  // ================================================================ 5. THE FIX: equality columns first, the sort or range column last
  {
    const g = section('fix', `${acc('= first,')}<br>range last`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:520px');
    const SW = 410, X = [48, 502], Y = 190;   // two slots
    const slot = (x, name) => S.mk(`<div style="font:500 40px/1 ${mono};color:var(--ink-3);text-align:center;margin-bottom:18px;letter-spacing:.06em">${name}</div><div style="width:${SW}px;height:220px;border-radius:30px;border:3px dashed rgba(255,255,255,.16)"></div>`, `left:${x}px;top:${Y - 58}px;width:${SW}px`, c);
    slot(X[0], 'FIRST'); slot(X[1], 'LAST');
    const chip = (title, sub) => S.mk(`<div style="font:600 54px/1.05 ${sans};letter-spacing:-.03em">${title}</div><div style="font:500 40px/1.2 ${mono};margin-top:16px;opacity:.85">${sub}</div>`, `left:0;top:${Y}px;width:${SW}px;height:220px;border-radius:30px;border:3px solid;padding:38px 0 0;text-align:center`, c);
    const eq = chip('= columns', 'customer_id'), rg = chip('sort / range', 'created_at');
    const cEq = cue('equality'), cSort = cue('sort'), cFirst = cue('first'), cLast = cue('last');
    const paint = (el, on, done) => { el.style.borderColor = done ? OK : on ? 'var(--lilac)' : 'rgba(255,255,255,.3)'; el.style.color = done ? '#E6F7E7' : on ? 'var(--lilac-edge)' : '#fff'; el.style.background = done ? 'rgba(117,208,121,.14)' : on ? 'rgba(201,139,255,.16)' : 'rgba(255,255,255,.05)'; };
    const mark = S.mk(`${K.icon('check', 56, OK, 2.6)}`, `left:0;top:${Y + 262}px;width:960px;display:flex;justify-content:center`, c);
    S.each(t => {
      const sw = P(t, cEq - .1, .55, ease.io3), pop = P(t, cSort - .05, .3);
      // the chips start in the wrong order, then trade places
      const xe = lerp(X[1], X[0], sw), xr = lerp(X[0], X[1], sw), arc = Math.sin(sw * Math.PI) * 46;
      eq.style.left = xe + 'px'; eq.style.top = (Y - arc) + 'px'; rg.style.left = xr + 'px'; rg.style.top = (Y + arc) + 'px';
      const eqDone = t >= cFirst + .1, rgDone = t >= cLast + .1;
      paint(eq, t >= cEq - .05 && !eqDone, eqDone); paint(rg, t >= cSort - .05 && !rgDone, rgDone);
      const a = P(t, cFirst + .1, .3, ease.o4) * P(t, cLast + .1, .01, ease.lin);
      mark.style.opacity = rgDone ? P(t, cLast + .1, .25) : 0; mark.style.transform = `scale(${lerp(.6, 1, P(t, cLast + .1, .3, ease.o4))})`;
      const al = 1 - P(t, cEq - .1, .01, ease.lin); // chips stay visible throughout
      eq.style.opacity = rg.style.opacity = 1;
    });
  }

  // ================================================================ 6. in the interview: say which queries the index can't serve
  {
    const g = section('tip', `Say what your<br>index ${acc("can't serve")}`);
    const c = card(g, 'left:60px;top:650px;width:960px;height:400px;padding:44px 48px;border:2px solid var(--lilac);box-shadow:0 0 0 1px rgba(201,139,255,.25),0 0 60px -14px rgba(201,139,255,.45)', `
      <div style="font:500 44px/1.2 ${mono};color:var(--ink-2)">(customer_id, created_at)</div>
      <div id="l1" style="display:flex;align-items:center;gap:20px;margin-top:40px;font:600 52px/1.15 ${sans};letter-spacing:-.02em"><span style="color:${OK}">${K.icon('check', 52, OK, 2.6)}</span>one customer's orders</div>
      <div id="l2" style="display:flex;align-items:center;gap:20px;margin-top:26px;font:600 52px/1.15 ${sans};letter-spacing:-.02em"><span style="color:${ALERT}">${K.icon('cross', 52, ALERT, 2.6)}</span>every order since 7 pm</div>`);
    const l1 = c.querySelector('#l1'), l2 = c.querySelector('#l2'), cQ = cue('queries'), cServe = cue("can't", 1);
    S.each(t => { l1.style.opacity = P(t, cue('which') - .1, .3); l2.style.opacity = P(t, cServe - .15, .3); });
  }

  // ================================================================ 7. end card: the full lesson
  {
    const g = S.mk('', 'inset:0'); S.vis(g, T.end, { d: .4, dy: 30, s: 1 });
    S.mk(`<div style="display:flex;justify-content:center">${wordmark(64)}</div>`, 'left:0;width:1080px;top:340px', g);
    const dom = S.mk(`<span id="d1">tech</span><span id="d2">.katta</span><span id="d3">.cc</span>`, `left:0;width:1080px;top:520px;text-align:center;white-space:nowrap;font:600 150px/1 ${sans};letter-spacing:-.04em`, g);
    // fit tech.katta.cc to 940 px
    { const w = dom.getBoundingClientRect().width / (COVER ? 1 : 1); let fs = 150; const probe = S.mk('tech.katta.cc', `visibility:hidden;white-space:nowrap;font:600 150px/1 ${sans};letter-spacing:-.04em`, g); const pw = probe.getBoundingClientRect().width; fs = Math.floor(150 * 940 / pw); dom.style.fontSize = fs + 'px'; probe.remove(); }
    const parts = ['d1', 'd2', 'd3'].map(id => dom.querySelector('#' + id));
    const cs = [cue('tech'), cue('katta') - .15, cue('cc') - .1];
    S.mk(`<div style="display:flex;justify-content:center"><div style="width:360px;height:8px;border-radius:4px;background:var(--lilac)"></div></div>`, 'left:0;width:1080px;top:700px', g);
    S.mk(`<div style="font:500 40px/1 ${mono};letter-spacing:.08em;color:var(--lilac-edge)">THE FULL LESSON</div><div style="font:600 84px/1.05 ${sans};letter-spacing:-.035em;margin-top:26px">Database indexing</div>`, 'left:0;width:1080px;top:790px;text-align:center', g);
    S.mk(`<span style="display:inline-flex;align-items:center;gap:14px;padding:14px 38px 16px;border-radius:999px;background:rgba(201,139,255,.16);border:2px solid var(--lilac);color:var(--lilac-edge);font:600 48px/1.1 ${sans}">${K.icon('link', 48, 'var(--lilac-edge)', 2)}link in bio</span>`, 'left:0;width:1080px;top:1050px;text-align:center', g);
    S.each(t => parts.forEach((p, i) => { const on = t >= cs[i], now = on && (i === 2 || t < cs[i + 1]); p.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.28)'; }));
  }

  // ---------------------------------------------------------------- the caption: the whole sentence on two lines, lit as spoken (none during the hook)
  const words = S.D.caps.flatMap(c => c.words);
  const sents = []; let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0), nx = words[i + 1];
    if (/[.?]$/.test(w.text) && !(nx && nx.glue) || (/,$/.test(w.text) && len >= 28 && nx)) { sents.push(cur); cur = []; }
  });
  if (cur.length) sents.push(cur);
  const capEl = S.mk('', `left:60px;top:1290px;width:960px;height:180px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 58px/1.2 ${sans};letter-spacing:-.015em`);
  let lastS = -1, spans = [];
  S.each(t => {
    if (COVER) { capEl.style.display = 'none'; return; }
    let si = -1; for (let i = 0; i < sents.length; i++) if (t >= sents[i][0].start - .08) si = i;
    if (si < 0 || sents[si][0].start < T.tap - .2) { capEl.style.opacity = 0; return; }
    if (si !== lastS) {
      capEl.innerHTML = `<div style="text-wrap:balance">${sents[si].map((w, i) => (i && !w.glue ? ' ' : '') + `<b style="font-weight:700">${w.text}</b>`).join('')}</div>`;
      let fs = 58; capEl.style.fontSize = fs + 'px'; while (capEl.firstChild.offsetHeight > 150 && fs > 44) { fs -= 2; capEl.style.fontSize = fs + 'px'; }
      spans = [...capEl.querySelectorAll('b')]; lastS = si;
    }
    const sw = sents[si];
    spans.forEach((s, i) => { const on = t >= sw[i].start - .02, now = on && (i + 1 >= sw.length || t < sw[i + 1].start - .02); s.style.color = now ? 'var(--lilac)' : on ? '#fff' : 'rgba(255,255,255,.34)'; });
    capEl.style.opacity = clamp((t - (sw[0].start - .08)) / .12).toFixed(3);
  });
};
