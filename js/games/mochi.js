// =====================================================================
//  ミニゲーム7:もちつきうさぎ
//  相方の「はい」→ いつも1拍あとにペッタン(「はい」の位置でリズムが変わる)
//  「よいしょー」→ 2拍あとに大きくペッタン/「まって!」のときはつかない
// =====================================================================
'use strict';
function Mochi() {
  const USU = [640, 716], PART = [528, 594], ME = [744, 592];
  const DELAY = { n: 1, b: 2 };
  const PAT = {
    N: [[0, 'n'], [2, 'n']], D: [[0, 'n'], [1.5, 'n']], E: [[0.5, 'n'], [2.5, 'n']],
    W: [[0, 'n'], [2, 'w']], V: [[0, 'w'], [2, 'n']], B: [[0, 'b']], R: [],
  };
  const CODE_TAG = { N: 'hai', W: 'hai', V: 'hai', D: 'sync', E: 'sync', B: 'yoisho' };
  const G = {
    id: 'mochi', title: 'もちつきうさぎ', keys: 'A', color: '#ffb35c',
    images: ['bg_mochi', 'rabbit_up', 'rabbit_down', 'rabbit_miss', 'partner_idle', 'partner_knead', 'partner_ouch', 'usu', 'mochi'],
    song: songMochi, practiceSong: practiceMochi,
    desc: ['相方の「はい」の 1拍あとにペッタン', '「よいしょー」は 2拍あとに 大ペッタン', '「まって!」のときは つかないで!'],
    comments: {
      hai: ['「はい」のペッタンが ずれちゃったね。', '「はい」のペッタンは ばっちり!'],
      sync: ['「はい」の間かくが変わると ずれたね。', '間かくが変わっても ばっちり!'],
      yoisho: ['「よいしょー」は 2拍まってから!', '「よいしょー」も 力いっぱい!'],
    },
  };
  let S;
  G.reset = () => {
    S = { pounds: [], cueAt: -99, cueKind: 'n', handFrom: -99, handTo: -99, poundAt: -99, poundRes: 'just', big: false, missAt: -99, ouchAt: -99, good: 0, bubbles: [], squash: -99 };
    G.S = S;
  };
  function cue(play, t, kind, tag) {
    const snd = { n: 'mochi_hai', b: 'mochi_yoisho', w: 'mochi_matte' }[kind];
    play.sfx(t, snd);
    const word = { n: 'はい', b: 'よいしょー!', w: 'まって!' }[kind];
    const hold = kind === 'w' ? 1.5 : 0.4;
    play.at(t, () => { S.cueAt = t; S.cueKind = kind; S.handFrom = t; S.handTo = t + hold; S.bubbles.push({ t, s: word, kind }); });
    if (kind !== 'w') {
      play.expect(t + DELAY[kind], 'A', kind === 'b' ? 'yoisho' : tag, null, { big: kind === 'b' });
      S.pounds.push({ cue: t, at: t + DELAY[kind] });
    }
  }
  function bar(play, barNo, code) { for (const [o, k] of PAT[code]) cue(play, barNo * 4 + o, k, CODE_TAG[code]); }
  G.chart = (play) => {
    const C = {
      4: 'N', 5: 'N', 6: 'N', 7: 'B', 8: 'N', 9: 'N', 10: 'W', 11: 'N',
      12: 'N', 13: 'W', 14: 'N', 15: 'B', 16: 'D', 17: 'N', 18: 'D', 19: 'B',
      20: 'E', 21: 'N', 22: 'E', 23: 'B', 24: 'D', 25: 'W', 26: 'E', 27: 'V',
      28: 'N', 29: 'W', 30: 'N', 31: 'B', 32: 'N', 33: 'V', 34: 'N', 35: 'B',
      36: 'D', 37: 'E', 38: 'D', 39: 'W', 40: 'E', 41: 'V', 42: 'D', 43: 'B',
      44: 'D', 45: 'E', 46: 'N', 47: 'V', 48: 'E', 49: 'D', 50: 'W', 51: 'B',
    };
    for (const k in C) bar(play, +k, C[k]);
  };
  G.practice = [
    { text: '「はい」の 1拍あとに ペッタン!', sub: 'はい・(ペッタン)・はい・(ペッタン)', pat: (p, b) => bar(p, b / 4, 'N'), need: 2, bars: 1, gap: 1 },
    { text: '「はい」の間かくが 変わっても 1拍あと!', sub: 'はい・(ペッタン)はい・(ペッタン)', pat: (p, b) => bar(p, b / 4, 'D'), need: 2, bars: 1, gap: 1 },
    { text: '「まって!」のときは つかないで', sub: 'はい・(ペッタン)・まって!…(がまん)', pat: (p, b) => bar(p, b / 4, 'W'), need: 2, bars: 1, gap: 1 },
    { text: '「よいしょー」は 2拍あとに 大ペッタン!', sub: 'よいしょー… 1、2で ペッタン!', pat: (p, b) => bar(p, b / 4, 'B'), need: 2, bars: 1, gap: 1 },
  ];
  G.remix = (play, a, z) => {
    const plan = ['N', 'D', 'N', 'E', 'W', 'N', 'B', 'V'];
    for (let b = a, k = 0; b < z; b++, k++) {
      let code = plan[k % plan.length];
      const last = Math.max(-9, ...PAT[code].filter(c => c[1] !== 'w').map(c => c[0] + DELAY[c[1]]));
      if (b * 4 + last > z * 4 - 0.75) code = 'W';
      bar(play, b, code);
    }
  };
  G.onHit = (play, h, res) => {
    S.poundAt = play.beat; S.poundRes = res; S.big = !!h.big; S.squash = play.beat;
    if (res === 'just') S.good++;
    AU.play('mochi_pound', 0, { good: res === 'just', big: !!h.big });
    play.parts.burst(USU[0], 575, h.big ? 18 : 7, { colors: ['#ffffff', '#fff6e0', '#ffe0ea'], g: 700, speedMin: 120, speedMax: h.big ? 520 : 320 });
    if (h.big && res === 'just') { play.shake = 0.5; play.parts.ring(USU[0], 575, { size: 200, color: '#ffd84a', w: 8 }); }
  };
  G.onMiss = (play) => { S.missAt = play.beat; AU.play('mochi_whiff'); };
  G.onEmpty = (play, key, b) => {
    S.poundAt = play.beat; S.poundRes = 'empty'; S.big = false;
    if (b >= S.handFrom - 0.05 && b <= S.handTo + 0.1) { S.ouchAt = play.beat; AU.play('mochi_ouch'); play.shake = 0.4; play.parts.burst(PART[0] + 80, 520, 8, { colors: ['#ffd84a'], kind: 'star', g: 200, speedMax: 260 }); }
    else AU.play('mochi_pound', 0, { good: false });
  };
  G.update = (play) => { S.bubbles = S.bubbles.filter(b => play.beat - b.t < 1.0); S.pounds = S.pounds.filter(q => play.beat < q.at + 1); };

  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_mochi'); if (bg) g.drawImage(bg, 0, 0, W, H);
    // 相方
    const os = beat - S.ouchAt, handIn = beat >= S.handFrom && beat < S.handTo;
    let pp = 'partner_idle', psy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI)), pyo = 0;
    if (os >= 0 && os < 1.0) { pp = 'partner_ouch'; pyo = -Math.sin(clamp(os / 0.5) * Math.PI) * 50; }
    else if (handIn) { pp = 'partner_knead'; psy = 0.97; }
    spr(g, pp, PART[0], PART[1] + pyo, { scale: 1.3, sy: psy });
    // 臼とおもち(手前に置く)
    const ui = IMG.get('usu'), us = ui ? 150 / ui.width : 1, utop = USU[1] - (ui ? ui.height * us : 150);
    spr(g, 'usu', USU[0], USU[1], { scale: us });
    const sq = beat - S.squash, sqk = sq >= 0 && sq < 0.35 ? Math.sin(sq / 0.35 * Math.PI) : 0;
    const shine = Math.min(1, S.good / 60);
    const uh = USU[1] - utop;
    spr(g, 'mochi', USU[0], utop + uh * 0.36, { scale: 0.68, sx: 1 + sqk * 0.35, sy: 1 - sqk * 0.3 });
    if (shine > 0.1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = shine * (0.4 + 0.3 * Math.sin(beat * 4)); star(g, USU[0] + 26, utop - 10, 8, '#ffffff'); star(g, USU[0] - 22, utop + 2, 6, '#ffffff'); g.restore(); }
    // あなた(白うさぎ)
    const ps = beat - S.poundAt, ms = beat - S.missAt;
    let mp = 'rabbit_up', msy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI)), mrot = 0, mx = ME[0], myo = 0;
    // つく時に向けて、きねを少しずつ振りかぶる(タイミングの目安)
    const pend = S.pounds.find(q => beat >= q.cue && beat < q.at + 0.05);
    if (pend) { const k = clamp((beat - pend.cue) / (pend.at - pend.cue)); mrot = 0.16 * E.inQ(k); myo = -14 * E.inQ(k); }
    if (ms >= 0 && ms < 1.0) { mp = 'rabbit_miss'; mrot = Math.sin(ms * 20) * 0.04; }
    else if (ps >= 0 && ps < (S.big ? 0.45 : 0.25)) { mp = 'rabbit_down'; msy = 1; mx = ME[0] + 20; mrot = 0; }
    spr(g, mp, mx, ME[1] + (mp === 'rabbit_up' ? myo : 0), { scale: mp === 'rabbit_up' ? 0.92 : 1.0, sy: msy, rot: mrot, alpha: mp === 'rabbit_down' && S.poundRes === 'empty' ? 0.85 : 1 });
    // 「あなた」の目印
    const by = 262 + Math.sin(beat * Math.PI) * 6;
    g.fillStyle = '#ffd84a'; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(ME[0] - 14 + 30, by); g.lineTo(ME[0] + 14 + 30, by); g.lineTo(ME[0] + 30, by + 18); g.closePath(); g.fill(); g.stroke();
    txt(g, 'あなた', ME[0] + 30, by - 22, { size: 24, color: '#fff', stroke: '#2b2350', sw: 6 });
    // ふきだし
    for (const b of S.bubbles) {
      const k = (beat - b.t) / 1.0;
      const sc = E.outBack(clamp(k * 5)) * (1 - E.inQ(clamp((k - 0.6) * 2.5)));
      if (sc <= 0) continue;
      g.save(); g.translate(PART[0] - 30, 400 - k * 26); g.scale(sc, sc);
      const w = b.kind === 'b' ? 220 : b.kind === 'w' ? 170 : 110;
      g.fillStyle = b.kind === 'w' ? '#ffd0d0' : b.kind === 'q' ? '#d8f4ff' : b.kind === 'b' ? '#ffe46a' : '#fff';
      g.strokeStyle = '#2b2350'; g.lineWidth = 4; rrect(g, -w / 2, -28, w, 56, 24); g.fill(); g.stroke();
      txt(g, b.s, 0, 1, { size: 30, color: '#2b2350' });
      g.restore();
    }
  };
  return G;
}
