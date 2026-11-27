// =====================================================================
//  ミニゲーム8:カニのタップダンス
//  先生が1小節ぶん左右のステップを踏む → つぎの小節で同じように ←→
// =====================================================================
'use strict';
function Crab() {
  const T = [370, 640], M = [910, 640];
  const PATS = {
    c1: [[0, 'L'], [1, 'R'], [2, 'L'], [3, 'R']],
    c2: [[0, 'L'], [1, 'L'], [2, 'R']],
    c3: [[0, 'R'], [1, 'L'], [2, 'R'], [2.5, 'R']],
    c4: [[0, 'L'], [1.5, 'R'], [2, 'L'], [3, 'R']],
    c5: [[0, 'L'], [0.5, 'R'], [1, 'L'], [2, 'R'], [3, 'L']],
    c6: [[0, 'R'], [1, 'R'], [1.5, 'L'], [2, 'L'], [3, 'R']],
    c7: [[0, 'L'], [0.5, 'L'], [1, 'R'], [1.5, 'R'], [2, 'L'], [3, 'R']],
    c8: [[0.5, 'L'], [1.5, 'R'], [2.5, 'L'], [3, 'R']],
  };
  const TAG = { c1: 'basic', c2: 'basic', c3: 'quick', c4: 'off', c5: 'quick', c6: 'quick', c7: 'quick', c8: 'off' };
  const G = {
    id: 'crab', title: 'カニのタップダンス', keys: 'LR', color: '#ff7a5c',
    images: ['bg_crab', 'teacher_idle', 'teacher_step', 'teacher_glare', 'student_idle', 'student_step', 'student_miss'],
    song: songCrab, practiceSong: practiceCrab,
    desc: ['先生が踏んだ 左右のステップを', 'つぎの小節で 同じように ← → で!', '音の高さでも 左右がわかるよ'],
    comments: {
      basic: ['かんたんなステップで まちがえたね。', '基本のステップは かんぺき!'],
      quick: ['こまかいステップが むずかしかったね。', 'こまかいステップも きまったね!'],
      off: ['うら拍のステップに 気をつけて!', 'うら拍のステップも ばっちり!'],
    },
  };
  let S;
  G.reset = () => {
    S = { tAt: -99, tSide: 'L', mAt: -99, mSide: 'L', mRes: 'just', missAt: -99, glareAt: -99, phase: [], arrows: [] };
    G.S = S;
  };
  function pair(play, bar, name) {
    const b0 = bar * 4, b1 = b0 + 4;
    S.phase.push({ call: b0, resp: b1 });
    for (const [o, side] of PATS[name]) {
      play.sfx(b0 + o, 'crab_tap', { side });
      play.at(b0 + o, () => { S.tAt = b0 + o; S.tSide = side; S.arrows.push({ who: 'T', t: b0 + o, side }); });
      play.expect(b1 + o, side, TAG[name], null, { side });
    }
  }
  G.chart = (play) => {
    const list = ['c1', 'c1', 'c2', 'c1', 'c2', 'c3', 'c1', 'c4', 'c3', 'c5', 'c2', 'c4', 'c6', 'c8', 'c5', 'c3', 'c7', 'c4', 'c6', 'c8', 'c5', 'c7', 'c6', 'c7'];
    list.forEach((n, k) => pair(play, 4 + k * 2, n));
  };
  G.practice = [
    { text: '先生のステップを まねしよう!', sub: '← → ← → (先生)… ← → ← → (あなた)', pat: (p, b) => pair(p, b / 4, 'c1'), need: 2, bars: 2, gap: 0, align: 2 },
    { text: 'つづけて同じ足も あるよ', sub: '← ← → … ← ← →', pat: (p, b) => pair(p, b / 4, 'c2'), need: 2, bars: 2, gap: 0, align: 2 },
    { text: 'こまかいステップ!', sub: '← → ← ・ → ・ ←', pat: (p, b) => pair(p, b / 4, 'c5'), need: 2, bars: 2, gap: 0, align: 2 },
    { text: 'うら拍のステップ!', sub: 'ン ← ン → ン ← →', pat: (p, b) => pair(p, b / 4, 'c8'), need: 2, bars: 2, gap: 0, align: 2 },
  ];
  G.remix = (play, a, z) => {
    const list = ['c1', 'c2', 'c4', 'c5', 'c3', 'c8'];
    for (let b = a, k = 0; b + 1 < z; b += 2, k++) pair(play, b, list[k % list.length]);
  };
  G.onHit = (play, h, res) => {
    S.mAt = play.beat; S.mSide = h.side; S.mRes = res;
    AU.play('crab_tap', 0, { side: h.side, me: true, good: res === 'just' });
    S.arrows.push({ who: 'M', t: play.beat, side: h.side, good: res === 'just' });
    if (res === 'just') play.parts.burst(M[0] + (h.side === 'L' ? -50 : 50), M[1] - 10, 6, { colors: ['#ffd84a', '#fff', '#ff9a7a'], kind: 'star', g: 200, speedMax: 240 });
  };
  G.onMiss = (play) => { S.missAt = play.beat; S.glareAt = play.beat; AU.play('crab_trip'); AU.play('crab_glare', AU.ctx.currentTime + 0.2); };
  G.onEmpty = (play, key) => {
    S.mAt = play.beat; S.mSide = key === 'R' ? 'R' : 'L'; S.mRes = 'empty';
    AU.play('crab_tap', 0, { side: S.mSide, me: true, good: false });
    S.arrows.push({ who: 'M', t: play.beat, side: S.mSide, good: false });
  };
  G.update = (play) => { S.arrows = S.arrows.filter(a => play.beat - a.t < 0.8); };

  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_crab'); if (bg) g.drawImage(bg, 0, 0, W, H);
    const cur = S.phase.find(p => beat >= p.call - 0.2 && beat < p.resp + 4 - 0.2);
    const callSide = cur && beat < cur.resp - 0.1, respSide = cur && beat >= cur.resp - 0.1;
    g.save(); g.fillStyle = 'rgba(30,10,40,0.22)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const spot = (x, a) => {
      const gr = g.createRadialGradient(x, 600, 20, x, 600, 260);
      gr.addColorStop(0, `rgba(255,235,200,${0.38 * a})`); gr.addColorStop(1, 'rgba(255,235,200,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 50, 0); g.lineTo(x + 50, 0); g.lineTo(x + 220, 690); g.lineTo(x - 220, 690); g.closePath(); g.fill();
    };
    spot(T[0], callSide ? 1 : 0.25); spot(M[0], respSide ? 1 : 0.25);
    g.restore();
    // 先生
    const ts = beat - S.tAt, gl = beat - S.glareAt;
    let tp = 'teacher_idle', tflip = false, tsy = 1 - 0.035 * Math.abs(Math.sin(beat * Math.PI)), tx = T[0];
    if (gl >= 0 && gl < 1.0) tp = 'teacher_glare';
    else if (ts >= 0 && ts < 0.25) { tp = 'teacher_step'; tflip = S.tSide === 'R'; tsy = 1.03; tx += S.tSide === 'L' ? -12 : 12; }
    spr(g, tp, tx, T[1], { scale: 1.25, sy: tsy, flip: tflip });
    // あなた
    const ms = beat - S.mAt, mi = beat - S.missAt;
    let mp = 'student_idle', mflip = false, msy = 1 - 0.035 * Math.abs(Math.sin(beat * Math.PI + 0.4)), mx = M[0], mrot = 0;
    if (mi >= 0 && mi < 0.9) { mp = 'student_miss'; mrot = Math.sin(mi * 20) * 0.06; }
    else if (ms >= 0 && ms < 0.25) { mp = 'student_step'; mflip = S.mSide === 'L'; msy = 1.04; mx += S.mSide === 'L' ? -12 : 12; }
    spr(g, mp, mx, M[1], { scale: 0.9, sy: msy, flip: mflip, rot: mrot });
    // 「あなた」
    const by = 380 + Math.sin(beat * Math.PI) * 6;
    g.fillStyle = '#ffd84a'; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(M[0] - 14, by); g.lineTo(M[0] + 14, by); g.lineTo(M[0], by + 18); g.closePath(); g.fill(); g.stroke();
    txt(g, 'あなた', M[0], by - 22, { size: 24, color: '#fff', stroke: '#2b2350', sw: 6 });
    // 矢印のふきだし
    for (const a of S.arrows) {
      const k = (beat - a.t) / 0.8;
      const cx = (a.who === 'T' ? T[0] : M[0]) + (a.side === 'L' ? -95 : 95), cy = 400 - k * 40;
      const sc = E.outBack(clamp(k * 6)) * (1 - E.inQ(clamp((k - 0.6) * 2.5)));
      if (sc <= 0) continue;
      g.save(); g.translate(cx, cy); g.scale(sc * (a.side === 'L' ? -1 : 1), sc);
      g.fillStyle = a.who === 'M' ? (a.good === false ? '#cfcfcf' : '#ffe46a') : (a.side === 'L' ? '#7ad0ff' : '#ff9a7a');
      g.strokeStyle = '#2b2350'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(-26, -12); g.lineTo(4, -12); g.lineTo(4, -26); g.lineTo(30, 0); g.lineTo(4, 26); g.lineTo(4, 12); g.lineTo(-26, 12); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
  };
  return G;
}
