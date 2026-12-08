SCENES['s00-open'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  S.chapterHold = 0.9;
  const tType = C('types') - .3, tSend = C('send'), tThousands = C('thousands'), tOpen = C('open the same channel'), tAsk = C('ask the database'),
    tSame = C('same messages'), t2022 = C('In twenty twenty-two'), tPage = C('paging'), tFollow = C('This video follows');
  const tC1 = C('a service in front'), tC2 = C('a new database'), tC3 = C('and a copy'), tTitle = C('trillions') + .3;
  S.hideChapter = tFollow - .2;

  // ============================================================ A: the chat, an @everyone ping
  {
    const tIn = 1.6, tOut = tThousands - .35;
    const W = 1180, H = 700;
    let feed = '';
    const rows = [[.62, .38], [.48, .0], [.7, .44]];
    rows.forEach((r, i) => {
      feed += `<div style="display:flex;gap:22px;align-items:flex-start;margin-bottom:34px"><div style="width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,${.1 + i * .03});flex:none"></div><div style="flex:1;padding-top:6px"><div style="width:${160 + i * 40}px;height:20px;border-radius:10px;background:rgba(255,255,255,.22);margin-bottom:14px"></div><div style="width:${r[0] * 100}%;height:18px;border-radius:9px;background:rgba(255,255,255,.1);margin-bottom:10px"></div>${r[1] ? `<div style="width:${r[1] * 100}%;height:18px;border-radius:9px;background:rgba(255,255,255,.1)"></div>` : ''}</div></div>`;
    });
    const card = S.mk(`
      <div style="position:absolute;left:0;top:0;right:0;height:96px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:18px;padding:0 40px">
        <span style="font:600 44px/1 var(--mono);color:var(--ink-3)">#</span><span style="font:600 40px/1 var(--sans);letter-spacing:-.02em">channel 42</span>
        <span style="margin-left:auto;font:500 28px/1 var(--mono);color:var(--ink-3)">a huge Discord server</span></div>
      <div id="feed" style="position:absolute;left:40px;right:40px;top:130px">${feed}
        <div id="msg" style="display:flex;gap:22px;align-items:flex-start"><div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--acc),var(--acc-edge));flex:none"></div><div style="padding-top:2px"><div style="font:600 30px/1 var(--sans);color:var(--ink-2);margin-bottom:12px">someone</div><div style="font:500 38px/1.2 var(--sans)"><span style="background:rgba(255,122,198,.22);color:var(--acc-edge);border-radius:10px;padding:2px 10px">@everyone</span>&nbsp; New season starts now</div></div></div>
      </div>
      <div style="position:absolute;left:40px;right:40px;bottom:36px;height:96px;border-radius:24px;background:var(--sunken);display:flex;align-items:center;padding:0 16px 0 32px;gap:20px">
        <div id="typed" style="flex:1;font:500 38px/1 var(--sans);white-space:pre;color:var(--ink)"></div>
        <div id="btn" style="width:72px;height:72px;border-radius:20px;background:var(--acc);color:#2A0F20;display:flex;align-items:center;justify-content:center;position:relative">${K.icon('send', 38, 'currentColor', 2.2)}<div id="rip" style="position:absolute;inset:0;border-radius:20px;border:3px solid var(--acc)"></div></div>
      </div>`, `left:${(1920 - W) / 2}px;top:170px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const typed = $('typed'), btn = $('btn'), rip = $('rip'), msg = $('msg'), feedEl = $('feed');
    const full = '@everyone  New season starts now';
    S.each(t => {
      const k = clamp((t - tType) / (tSend - .25 - tType));
      const n = Math.round(k * full.length);
      const sent = t >= tSend + .05;
      const s = sent ? '' : full.slice(0, n);
      const caret = !sent && (Math.floor(t * 2.4) % 2 === 0 || (k > 0 && k < 1)) ? '<span style="color:var(--acc)">|</span>' : '';
      typed.innerHTML = (s.startsWith('@') ? `<span style="color:var(--acc-edge)">${s.slice(0, Math.min(9, s.length))}</span>${s.slice(9)}` : s) + caret;
      const pr = P(t, tSend - .1, .12, ease.lin) * (1 - P(t, tSend + .05, .3));
      btn.style.transform = `scale(${1 - .12 * pr})`;
      const rk = P(t, tSend, .8, ease.o3); rip.style.opacity = rk > 0 && rk < 1 ? 1 - rk : 0; rip.style.transform = `scale(${1 + rk * .9})`;
      const m = P(t, tSend + .05, .5, ease.o4);
      msg.style.opacity = m; msg.style.transform = `translateY(${(1 - m) * 40}px)`;
      feedEl.style.transform = `translateY(${-m * 30}px)`;
    });
  }

  // ============================================================ B: thousands of readers, one database
  {
    const tIn = tThousands - .3;
    const W = 1640, H = 790, cx = W / 2, chY = 190, dbY = 600;
    const N = 46;
    let dots = '';
    for (let i = 0; i < N; i++) dots += `<circle class="u" r="9" fill="#ECE8F6"/>`;
    let arr = '';
    const AX = [-300, -200, -100, 0, 100, 200, 300];
    AX.forEach((dx, i) => arr += `<line class="ar" x1="${cx + dx}" y1="${chY + 80}" x2="${cx + dx * .25}" y2="${dbY - 110}" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" marker-end="url(#o_a)"/><circle class="pk" r="8" fill="var(--acc-edge)"/>`);
    const card = S.mk(`
      <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('o_a', 'var(--acc)')}</defs>${arr}${dots}</svg>
      <div id="ch" style="position:absolute;left:${cx - 210}px;top:${chY - 70}px;width:420px;height:140px;border-radius:28px;background:#2A2433;border:3px solid var(--acc);display:flex;align-items:center;justify-content:center;gap:14px"><span style="font:600 50px/1 var(--mono);color:var(--acc-edge)">#</span><span style="font:600 50px/1 var(--sans);letter-spacing:-.03em">channel 42</span></div>
      <div id="rd" style="position:absolute;left:${cx + 250}px;top:${chY - 26}px;display:flex;flex-direction:column;gap:12px;width:400px">
        <div style="font:500 28px/1 var(--mono);color:var(--ink-3)">readers</div>
        <div style="height:16px;border-radius:8px;background:rgba(255,255,255,.08);overflow:hidden"><div id="rbar" style="height:100%;width:0;border-radius:8px;background:var(--acc)"></div></div>
        <div id="rtxt" style="font:600 36px/1 var(--sans);color:var(--acc-edge)">thousands of readers</div></div>
      <div id="same" style="position:absolute;left:${cx + 250}px;top:${(chY + dbY) / 2 - 40}px">${K.chip('same messages', 'mute')}</div>
      <div id="db" style="position:absolute;left:${cx - 170}px;top:${dbY - 110}px;width:340px;text-align:center;color:var(--acc-edge)">
        <div id="dbi" style="display:inline-block">${K.icon('db', 170, 'currentColor', 1.4)}</div>
        <div style="font:600 40px/1 var(--sans);letter-spacing:-.02em;color:#fff;margin-top:10px">messages database</div></div>
      <div id="yr" style="position:absolute;left:${cx - 560}px;top:${dbY - 30}px">${K.chip('2022', 'mute', 'font-size:34px')}</div>
      <div id="pg" style="position:absolute;left:${cx + 220}px;top:${dbY - 30}px">${K.chip(K.icon('bell', 34, 'currentColor', 2) + 'on-call paged', 'alert', 'font-size:34px')}</div>`,
      `left:${(1920 - W) / 2}px;top:140px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tFollow - .3, d: .8 });
    const $ = id => card.querySelector('#' + id);
    const us = [...card.querySelectorAll('.u')], ars = [...card.querySelectorAll('.ar')], pks = [...card.querySelectorAll('.pk')];
    const src = us.map((_, i) => { const side = i % 2 ? 1 : -1, h = K.hash(i), h2 = K.hash(i + 99); return { x0: side > 0 ? W + 10 + h2 * 50 : -10 - h2 * 50, y0: 40 + h * (H - 80), t0: tThousands - .1 + (i / N) * 2.4 + h2 * .4, d: .9 + h * .5 }; });
    const dbi = $('dbi'), db = $('db'), pg = $('pg'), rbar = $('rbar'), rtxt = $('rtxt'), rd = $('rd'), same = $('same'), yr = $('yr'), ch = $('ch');
    S.each(t => {
      us.forEach((u, i) => {
        const s = src[i], k = clamp((t - s.t0) / s.d), e = ease.io2(k);
        const tx = cx + (K.hash(i + 7) - .5) * 300, ty = chY + (K.hash(i + 3) - .5) * 80;
        u.setAttribute('cx', lerp(s.x0, tx, e).toFixed(1)); u.setAttribute('cy', lerp(s.y0, ty, e).toFixed(1));
        u.style.opacity = k <= 0 || k >= 1 ? 0 : Math.min(1, k * 5, (1 - k) * 4);
      });
      const r = P(t, tThousands, 3.2, ease.o2); rbar.style.width = (r * 100) + '%';
      K.fx(rd, P(t, tThousands - .1, .5)); rtxt.style.opacity = P(t, tOpen, .6);
      ch.style.boxShadow = `0 0 0 ${(r * 10 + Math.sin(t * 5) * 3 * r).toFixed(1)}px rgba(255,122,198,.18)`;
      // queries converge on the database
      const dbA = P(t, tAsk - .35, .6);
      K.fx(db, dbA, 24);
      ars.forEach((a, i) => {
        const k = P(t, tAsk - .2 + i * .06, .6, ease.io2);
        const x1 = +a.getAttribute('x1'), y1 = +a.getAttribute('y1'), x2 = cx + (x1 - cx) * .25, y2 = dbY - 110;
        a.setAttribute('x2', lerp(x1, x2, k)); a.setAttribute('y2', lerp(y1, y2, k)); a.style.opacity = k > .02 ? .75 : 0;
        const ph = ((t - tAsk) * .9 + i * .37) % 1, on = t > tAsk + .5;
        pks[i].setAttribute('cx', lerp(x1, x2, ph)); pks[i].setAttribute('cy', lerp(y1, y2, ph)); pks[i].style.opacity = on ? Math.min(1, ph * 6, (1 - ph) * 6) : 0;
      });
      K.fx(same, P(t, tSame - .2, .5), 12);
      K.fx(yr, P(t, t2022 - .2, .5), 12);
      // paged
      const al = P(t, tPage - .25, .4);
      const flash = al * (.7 + .3 * Math.sin((t - tPage) * 9));
      dbi.style.color = al > .5 ? 'var(--alert)' : 'var(--acc-edge)';
      dbi.style.filter = `drop-shadow(0 0 ${(flash * 26).toFixed(1)}px rgba(255,138,138,${(flash * .7).toFixed(2)}))`;
      ars.forEach(a => a.setAttribute('stroke', al > .5 ? 'var(--alert)' : 'var(--acc)'));
      K.fx(pg, al, 0, -20, .9);
      pg.style.transform += ` rotate(${(al * Math.sin((t - tPage) * 14) * 3).toFixed(2)}deg)`;
    });
  }

  // ============================================================ C: three steps, then the title
  {
    const steps = [['1', 'a service in front', tC1], ['2', 'a new database', tC2], ['3', 'one fast copy', tC3]];
    const wrap = S.mk('', 'left:0;top:0;width:1920px;height:1080px');
    S.rv(wrap, tFollow - .1, { panel: true, d: .5, dy: 0, s: 1 });
    const els = steps.map((s, i) => {
      const e = S.mk(`<div style="width:84px;height:84px;border-radius:50%;background:rgba(255,122,198,.16);border:2px solid var(--acc);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--mono);color:var(--acc-edge);flex:none">${s[0]}</div><div style="font:600 46px/1.1 var(--sans);letter-spacing:-.02em;white-space:nowrap">${s[1]}</div>`,
        `left:${150 + i * 560}px;top:0;width:500px;height:150px;border-radius:30px;background:var(--card);box-shadow:var(--shadow);display:flex;align-items:center;gap:26px;padding:0 34px`, wrap);
      return e;
    });
    const title = S.mk(`<div style="font:600 116px/1.04 var(--sans);letter-spacing:-.045em">Discord's message store</div><div style="font:500 44px/1.2 var(--mono);color:var(--acc-edge);margin-top:30px">trillions of messages, from Cassandra to ScyllaDB</div>`,
      'left:0;width:1920px;top:250px;text-align:center', wrap);
    const line = S.mk('', 'left:610px;width:700px;top:520px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent)', wrap);
    const mark = S.mk(K.mark(40), 'left:0;width:1920px;top:150px;display:flex;justify-content:center;align-items:center;gap:18px', wrap);
    S.each(t => {
      const down = P(t, tTitle - .3, .9, ease.io3);
      els.forEach((e, i) => {
        const a = P(t, steps[i][2] - .25, .55, ease.o4);
        const nxt = steps[i + 1], cur = !nxt || t < nxt[2] - .25;
        const dim = lerp(nxt ? lerp(1, .45, P(t, nxt[2] - .25, .4)) : 1, .6, down);
        e.style.opacity = (a * dim).toFixed(3);
        e.style.top = lerp(450, 700, down) + 'px';
        e.style.transform = `translateY(${(1 - a) * 40}px) scale(${lerp(1, .92, down)})`;
        e.style.boxShadow = cur && down < .5 ? `0 0 0 ${(2 * a).toFixed(1)}px var(--acc), var(--shadow)` : 'var(--shadow)';
      });
      const ta = P(t, tTitle - .1, .9, ease.o4);
      K.fx(title, ta, 36, 0, .98);
      const la = P(t, tTitle + .5, 1.0, ease.o4); line.style.opacity = la; line.style.transform = `scaleX(${la})`;
      K.fx(mark, P(t, tTitle + .9, .8), 14);
    });
  }
};
