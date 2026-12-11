SCENES['s08-databases'] = S => {
  const { P, ease, lerp } = S, C = S.cue;
  const tipAt = C('In the interview');
  const t0 = Math.max(C('A quorum system keeps') - .2, S.docked());
  const tW = C('A write must reach'), tR = C('and a read asks R'), tZ = C('Uber Eats has N three'), tSo = C('so the read always includes'), tStrict = C('That holds for a strict quorum'),
    tCass = C('Cassandra lets each query'), tDyn = C('DynamoDB reads'), tSpan = C('Spanner is strong'), tPg = C('PostgreSQL copies');

  S.fig('cap-quorum', { in: t0, out: tCass - .3, maxH: 700, cy: 470, od: .5,
    anchors: [[t0, 0], [tW - .1, 1], [tR - .1, 2], [tSo - .2, 3]] });
  const cav = S.mk(K.pill(K.icon('shield', 30, 'currentColor', 2) + " strict quorums only · Dynamo's is looser: no full linearisability", 'var(--lilac-edge)', 'rgba(201,139,255,.14)', 'font-size:32px;padding:10px 26px'), 'left:0;width:1920px;top:850px;display:flex;justify-content:center');
  K.show(S, cav, tStrict - .1, { dy: 12, out: tCass - .3 });

  // ============================================ the settings
  {
    const rows = [['Cassandra', 'a level per query, from ONE up to ALL', 'LOCAL_QUORUM: about 2 ms. EACH_QUORUM: at least 80 ms, and it fails while the link is down', tCass],
                  ['DynamoDB', 'ConsistentRead on a read; MREC or MRSC on a global table', 'strong reads cost latency; MRSC needs three regions', tDyn],
                  ['Spanner', 'strong by design, with TrueTime', 'external consistency', tSpan],
                  ['PostgreSQL', 'synchronous_standby_names and synchronous_commit', 'commits wait for a standby: slower, safer', tPg]];
    const html = `<div style="position:absolute;left:44px;top:26px;width:1412px;display:flex;font:500 28px/1 var(--mono);color:var(--ink-3);letter-spacing:.06em"><span style="width:250px">DATABASE</span><span style="width:560px">THE SETTING</span><span>WHAT IT TRADES</span></div>` +
      rows.map((r, i) => `<div id="r${i}" style="position:absolute;left:44px;top:${76 + i * 168}px;width:1412px;height:152px;border-radius:22px;background:var(--sunken);border:2px solid transparent;display:flex;align-items:center;gap:0;padding:0 28px">
        <span style="width:222px;font:600 38px/1 var(--sans);letter-spacing:-.02em;flex:none">${r[0]}</span><span style="width:560px;font:500 29px/1.25 var(--mono);color:var(--lilac-edge);flex:none;padding-right:24px">${r[1]}</span><span style="font:500 32px/1.25 var(--sans);color:var(--ink-2)">${r[2]}</span></div>`).join('');
    const card = S.mk(html, 'left:210px;top:150px;width:1500px;height:760px', S.main, 'card');
    S.rv(card, tCass - .1, { tilt: true, out: tipAt - .3, d: .8 });
    rows.forEach((r, i) => { const e = card.querySelector('#r' + i); K.show(S, e, r[3] - .1, { dy: 14 }); K.lit(S, e, r[3], i < 3 ? rows[i + 1][3] - .1 : tipAt - .5, 'lilac'); });
  }

  S.dimMain(tipAt);
  K.tipList(S, tipAt, [
    ['R + W > N, with real numbers: N = 3, W = 2, R = 2', C('explain R plus W more than N')],
    ['Add the caveat: strict quorums only', C('Add the caveat')],
    ['Name the knob you would use', C('And name the knob')],
  ]);
};
