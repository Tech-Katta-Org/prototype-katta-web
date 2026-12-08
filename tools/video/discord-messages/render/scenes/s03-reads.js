SCENES['s03-reads'] = S => {
  const { P, ease, lerp, clamp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const tCheap = C('makes writes cheap'), tLog = C('appended'), tMem = C('added to a sorted'), tMemt = C('the memtable'), tDone = C("That's it"),
    tFill = C('When the memtable'), tFile = C('written out'), tSST = C('an SSTable'), tNever = C('never changes');
  const tReads = C('Reads have more'), tRows = C('The rows a read'), tSev = C('several SSTables'), tCheck = C('checks them all'), tMerge = C('merges the results'),
    tComp = C('compaction'), tMergeF = C('merges those files'), tKeep = C('keep reads cheap'), tDel = C('Deletes leave'), tTomb = C('tombstones'),
    tStep = C('step over'), tRem = C('removes them'), tBehind = C('falls behind'), tSlow = C('every read gets slower');

  // ============================================================ A: the write path
  {
    const tIn = 2.2, tOut = tReads - .3;
    const W = 1640, H = 760;
    const SX = 640, SY = 540, SW = 220, SG = 40;
    let html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 60px/1 var(--sans);letter-spacing:-.03em">A write in Cassandra: <span style="color:var(--acc-edge)">cheap</span></div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${K.arrowDefs('s3a', 'rgba(255,255,255,.5)')}</defs>
        <path id="p1" d="M300 330 C 420 330 440 230 600 230" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" marker-end="url(#s3a)"/>
        <path id="p2" d="M300 350 C 420 350 440 420 600 420" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" marker-end="url(#s3a)"/>
        <circle id="pk1" r="14" fill="var(--acc-edge)"/><circle id="pk2" r="14" fill="var(--acc-edge)"/></svg>
      <div id="wr" style="position:absolute;left:70px;top:280px;width:230px;height:120px;border-radius:24px;background:rgba(255,122,198,.16);border:2px solid var(--acc);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--sans);color:var(--acc-edge)">write</div>
      <div id="cl" style="position:absolute;left:620px;top:170px;width:560px;height:120px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;gap:22px;padding:0 30px">${K.icon('doc', 52, 'var(--ink-2)')}<div><div style="font:600 40px/1 var(--sans)">commit log</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-top:10px">on disk · appended</div></div></div>
      <div id="mt" style="position:absolute;left:620px;top:360px;width:560px;height:120px;border-radius:24px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;gap:22px;padding:0 30px">${K.icon('layers', 52, 'var(--ink-2)')}<div style="flex:1"><div style="font:600 40px/1 var(--sans)">memtable</div><div style="font:500 28px/1 var(--mono);color:var(--ink-3);margin-top:10px">in memory · sorted</div></div><div style="width:34px;height:84px;border-radius:10px;background:rgba(255,255,255,.08);position:relative;overflow:hidden"><div id="lvl" style="position:absolute;left:0;right:0;bottom:0;height:20%;background:var(--acc)"></div></div></div>
      <div id="done" style="position:absolute;left:1240px;top:270px;display:flex;align-items:center;gap:18px;color:var(--ok)"><div style="width:84px;height:84px;border-radius:50%;background:rgba(117,208,121,.15);border:2px solid var(--ok);display:flex;align-items:center;justify-content:center">${K.icon('check', 50, 'currentColor', 2.6)}</div><span style="font:600 46px/1 var(--sans)">done</span></div>
      <div id="sl" style="position:absolute;left:70px;top:${SY + 40}px;font:500 30px/1.25 var(--mono);color:var(--ink-3)">SSTables<br>on disk</div>`;
    for (let i = 0; i < 4; i++) html += `<div id="ss${i}" style="position:absolute;left:${SX - 280 + i * (SW + SG)}px;top:${SY}px;width:${SW}px;height:150px;border-radius:20px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">${K.icon('file', 46, 'var(--ink-2)')}<div style="font:600 34px/1 var(--sans)">SSTable ${i + 1}</div></div>`;
    html += `<div id="nv" style="position:absolute;left:${SX - 280 + 3 * (SW + SG) + 40}px;top:${SY - 66}px">${K.chip(K.icon('lock', 30, 'currentColor', 2) + 'never changes', 'acc')}</div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, out: tOut, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const p1 = $('p1'), p2 = $('p2'), L1 = p1.getTotalLength(), L2 = p2.getTotalLength();
    S.each(t => {
      K.fx($('hd'), P(t, tCheap - .5, .5));
      K.fx($('wr'), P(t, tLog - .7, .5), 0, -30);
      K.fx($('cl'), P(t, tLog - .2, .5), 16); K.fx($('mt'), P(t, tMem - .2, .5), 16);
      const a1 = P(t, tLog - .1, .9, ease.io2), a2 = P(t, tMem - .1, .9, ease.io2);
      [[p1, L1, a1, 'pk1', t > tLog - .1 && t < tLog + .9], [p2, L2, a2, 'pk2', t > tMem - .1 && t < tMem + .9]].forEach(([p, L, a, id, mv]) => {
        p.style.strokeDasharray = L; p.style.strokeDashoffset = L * (1 - a); p.style.opacity = a > .01 ? 1 : 0;
        const pt = p.getPointAtLength(L * a), pk = $(id); pk.setAttribute('cx', pt.x); pk.setAttribute('cy', pt.y); pk.style.opacity = mv ? 1 : 0;
      });
      K.tint($('cl'), 'acc', P(t, tLog + .7, .3) * (1 - P(t, tLog + 1.5, .6)));
      K.tint($('mt'), 'acc', P(t, tMem + .7, .3) * (1 - P(t, tMem + 1.5, .6)) + P(t, tFill - .2, .4) * (1 - P(t, tFile + .3, .5)));
      K.fx($('done'), P(t, tDone - .2, .4) * (1 - P(t, tFill - .5, .4)), 0, -20, .8);
      // memtable fills, then flushes to SSTable 4
      const lv = t < tFile ? lerp(.2, .35, P(t, tMem + .6, .5)) + .65 * P(t, tFill - .2, 1.2, ease.io2) : lerp(1, .08, P(t, tFile, .4));
      $('lvl').style.height = (lv * 100) + '%';
      $('sl').style.opacity = P(t, tFill - .3, .5);
      for (let i = 0; i < 3; i++) K.fx($('ss' + i), P(t, tFill - .4 + i * .1, .5), 16);
      const f = P(t, tFile + .1, .8, ease.o3), s4 = $('ss3');
      s4.style.opacity = f; s4.style.transform = `translate(${lerp(180, 0, f)}px,${lerp(-200, 0, f)}px) scale(${lerp(.6, 1, f)})`;
      K.tint(s4, 'acc', P(t, tSST - .2, .4));
      K.fx($('nv'), P(t, tNever - .3, .5), 0, -20);
    });
  }

  // ============================================================ B: the read path, compaction, tombstones
  {
    const tIn = tReads - .1;
    const W = 1640, H = 770;
    const FX = 430, FY = 330, FW = 250, FG = 40, FH = 300;
    const fx = i => FX + i * (FW + FG);
    let lines = '';
    for (let i = 0; i < 5; i++) lines += `<path class="ln" d="M0 0" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle class="rp" r="11" fill="var(--acc-edge)"/>`;
    let html = `<div id="hd" style="position:absolute;left:70px;top:50px;font:600 60px/1 var(--sans);letter-spacing:-.03em">A read: <span style="color:var(--acc-edge)">more to do</span></div>
      <svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${lines}</svg>
      <div id="rd" style="position:absolute;left:70px;top:370px;width:220px;height:120px;border-radius:24px;background:rgba(255,122,198,.16);border:2px solid var(--acc);display:flex;align-items:center;justify-content:center;font:600 42px/1 var(--sans);color:var(--acc-edge)">read</div>
      <div id="mt" style="position:absolute;left:${FX}px;top:160px;width:${FW * 2 + FG}px;height:110px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;gap:18px">${K.icon('layers', 44, 'var(--ink-2)')}<span style="font:600 38px/1 var(--sans)">memtable</span></div>
      <div id="cnt" style="position:absolute;left:${FX + FW * 2 + FG + 50}px;top:150px;width:520px;height:130px;border-radius:24px;display:flex;flex-direction:column;justify-content:center;padding:0 30px;border:2px solid var(--alert);background:rgba(255,138,138,.12)"><div id="cn" style="font:600 54px/1 var(--mono);color:var(--alert)">5 places</div><div style="font:500 28px/1 var(--mono);color:var(--ink-2);margin-top:10px">to look, for one read</div></div>
      <div id="cj" style="position:absolute;left:${FX}px;top:${FY + FH + 26}px;font:500 32px/1.2 var(--mono);color:var(--ink-2)"></div>`;
    for (let i = 0; i < 4; i++) {
      let rows = '';
      for (let r = 0; r < 5; r++) rows += `<div class="rw" style="height:30px;border-radius:8px;background:rgba(255,255,255,.12);margin-bottom:12px;position:relative"><div class="tb" style="position:absolute;inset:0;border-radius:8px;background:rgba(255,138,138,.2);border:2px solid var(--alert);display:flex;align-items:center;justify-content:center;color:var(--alert);opacity:0">${K.icon('cross', 24, 'currentColor', 2.6)}</div></div>`;
      html += `<div id="f${i}" style="position:absolute;left:${fx(i)}px;top:${FY}px;width:${FW}px;height:${FH}px;border-radius:22px;background:var(--sunken);border:2px solid rgba(255,255,255,.2);padding:22px 24px"><div class="ft" style="font:600 34px/1 var(--sans);margin-bottom:22px">SSTable ${i + 1}</div>${rows}</div>`;
    }
    html += `<div id="tbl" style="position:absolute;left:${fx(1) + 20}px;top:${FY + 60}px">${K.chip(K.icon('cross', 28, 'currentColor', 2.6) + 'tombstones: deleted rows', 'alert')}</div>`;
    const card = S.mk(html, `left:140px;top:150px;width:${W}px;height:${H}px`, S.main, 'card');
    S.rv(card, tIn, { tilt: true, d: .9 });
    const $ = id => card.querySelector('#' + id);
    const lns = [...card.querySelectorAll('.ln')], rps = [...card.querySelectorAll('.rp')];
    const fs = [0, 1, 2, 3].map(i => $('f' + i));
    const targets = [[FX + FW, 270], ...[0, 1, 2, 3].map(i => [fx(i) + FW / 2, FY])];
    const tbRows = [[0, 1], [0, 3]]; // [file, row] tombstones in the merged file
    S.each(t => {
      K.fx($('hd'), P(t, tReads - .1, .5));
      K.fx($('rd'), P(t, tRows - .3, .5), 0, -30);
      K.fx($('mt'), P(t, C('in the memtable') - .3, .5), 16);
      const merged = P(t, tMergeF - .2, 1.0, ease.io3), back = P(t, tBehind - .2, 1.0, ease.io3);
      fs.forEach((f, i) => {
        const a = P(t, tSev - .5 + i * .12, .5);
        let x = fx(i), o = a;
        if (i > 0) { x = lerp(fx(i), fx(0), merged * (1 - back)); o = a * (1 - merged * (1 - back) * .999) + 0; o = Math.max(o, a * back); }
        f.style.left = x + 'px'; f.style.opacity = o.toFixed(3);
        f.style.transform = `translateY(${(1 - a) * 18}px)`;
        const ft = f.querySelector('.ft');
        if (i === 0) ft.textContent = merged > .5 && back < .5 ? 'merged' : 'SSTable 1';
        else ft.textContent = back > .3 ? `SSTable ${i + 4}` : `SSTable ${i + 1}`;
        K.tint(f, i > 0 && back > .3 ? 'alert' : 'mute', back * (i > 0 ? 1 : 0));
      });
      K.tint(fs[0], merged > .5 && back < .5 ? 'ok' : 'mute', merged * (1 - back));
      // read lines fan out
      const places = merged > .5 && back < .5 ? 2 : 5;
      lns.forEach((l, i) => {
        const k = P(t, tCheck - .4 + i * .08, .6, ease.io2);
        const tx = i === 0 ? FX : lerp(targets[i][0], fx(0) + FW / 2, merged * (1 - back));
        const d = i === 0 ? `M290 430 L360 430 L360 215 L${FX} 215` : `M290 430 L360 430 L360 302 L${tx.toFixed(1)} 302 L${tx.toFixed(1)} ${FY}`;
        l.setAttribute('d', d);
        const L = l.getTotalLength();
        l.style.strokeDasharray = L; l.style.strokeDashoffset = (L * (1 - k)).toFixed(1);
        const vis = i > 1 ? 1 - merged * (1 - back) : 1;
        l.style.opacity = (k > .02 ? .85 : 0) * vis;
        const ph = ((t - tCheck) * .7 + i * .21) % 1, pt = l.getPointAtLength(L * ph);
        rps[i].setAttribute('cx', pt.x); rps[i].setAttribute('cy', pt.y);
        rps[i].style.opacity = t > tCheck + .3 && t < tipAt ? Math.min(1, ph * 6, (1 - ph) * 6) * vis : 0;
        l.setAttribute('stroke', places === 5 ? 'var(--alert)' : 'var(--ok)');
      });
      const cn = $('cnt');
      K.fx(cn, P(t, tCheck - .2, .5), 0, 30);
      $('cn').textContent = places + ' places';
      const good = places === 2;
      cn.style.borderColor = good ? 'var(--ok)' : 'var(--alert)'; cn.style.background = good ? 'rgba(117,208,121,.12)' : 'rgba(255,138,138,.12)';
      $('cn').style.color = good ? 'var(--ok)' : 'var(--alert)';
      const pop = P(t, tKeep - .3, .3) * (1 - P(t, tKeep, .4)) + P(t, tBehind + .5, .3) * (1 - P(t, tBehind + .8, .4));
      cn.style.transform += ` scale(${1 + .08 * pop})`;
      // caption line under the files
      const cj = $('cj');
      const cap = t < tMerge - .2 ? '' : t < tComp - .2 ? 'then merge the results' : t < tDel - .2 ? 'compaction: merge the files in the background' : t < tBehind - .2 ? 'reads step over tombstones until compaction removes them' : 'compaction behind: files pile up, every read gets slower';
      cj.textContent = cap; cj.style.opacity = cap ? 1 : 0;
      cj.style.color = t > tBehind - .2 ? 'var(--alert)' : 'var(--ink-2)';
      // tombstones in the merged file
      const tb = P(t, tTomb - .3, .4) * (1 - P(t, tRem - .1, .5));
      const rowsEl = fs[0].querySelectorAll('.rw');
      [1, 3].forEach(r => { rowsEl[r].querySelector('.tb').style.opacity = tb; rowsEl[r].style.height = (30 * (1 - P(t, tRem + .2, .5))) + 'px'; rowsEl[r].style.marginBottom = (12 * (1 - P(t, tRem + .2, .5))) + 'px'; });
      K.fx($('tbl'), tb, 0, -20);
      // the read steps over the tombstones
      const sc = rowsEl[0].parentNode;
      if (t > tStep - .2 && t < tRem) { const k = ((t - tStep) * 1.4) % 1; rowsEl.forEach((r, i) => r.style.boxShadow = Math.floor(k * 5) === i ? '0 0 0 3px var(--acc)' : 'none'); }
      else rowsEl.forEach(r => r.style.boxShadow = 'none');
      $('tbl').style.left = (fx(0) + FW + 30) + 'px';
    });
  }
  S.dimMain(tipAt);
  S.tip(tipAt, 'Say what reads pay for cheap writes.');
};
