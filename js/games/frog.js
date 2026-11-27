// =====================================================================
//  ミニゲーム5:カエル池のうら拍ジャンプ
//  おやぶんガエルが「ゲコ」と鳴いたら、半拍あと(うら拍)にジャンプ
//  「ゲロゲーロ!」は 1拍半あとに大ジャンプ
// =====================================================================
'use strict';
function Frog() {
  const PADS = [[540, 'N'], [780, 'N'], [1030, 'M']];
  const BOSS = [190, 600];
  const PAT = { A: [0, 1, 2, 3], H: [0, 2], T: [0, 1, 2], S: [0, 1.5, 3], R: [], B: [2, 3], b: [] };
  const TAG = { A: 'basic', H: 'basic', T: 'basic', S: 'sync', B: 'basic', b: 'basic' };
  const G = {
    id: 'frog', title: 'カエル池', keys: 'A', color: '#3fbf7f',
    images: ['bg_frog', 'frog_idle', 'frog_jump', 'frog_miss', 'boss_idle', 'boss_croak', 'lily', 'lotus'],
    song: songFrog, practiceSong: practiceFrog,
    desc: ['おやぶんが「ゲコ」と鳴いたら', '半拍あと(うら拍)にジャンプ!', '「ゲロゲーロ!」は 1拍半あとに大ジャンプ'],
    comments: {
      basic: ['うら拍のジャンプが ずれちゃったね。', 'うら拍のジャンプは ばっちり!'],
      sync: ['ずれた「ゲコ」に まどわされたね。', 'ずれた「ゲコ」にも ついていけたね!'],
      big: ['大ジャンプは 1拍半まってから!', '大ジャンプも 決まったね!'],
    },
  };
  let S;
  G.reset = () => {
    S = { croakAt: -99, bigAt: -99, npc: [{ t: -99, k: 'n' }, { t: -99, k: 'n' }], me: { t: -99, k: 'n', res: 'just' }, missAt: -99, bubbles: [], flies: [] };
    for (let i = 0; i < 26; i++) S.flies.push([Math.random() * W, 120 + Math.random() * 360, Math.random() * 6, 0.5 + Math.random()]);
    G.S = S;
  };
  function bar(play, barNo, code) {
    const b = barNo * 4;
    if (code === 'B' || code === 'b') {
      play.sfx(b, 'frog_big');
      play.at(b, () => { S.bigAt = b; S.bubbles.push({ t: b, s: 'ゲロゲーロ!', big: true }); });
      play.expect(b + 1.5, 'A', 'big', null, { big: true });
      play.sfx(b + 1.5, 'frog_hop', { npc: true });
      play.at(b + 1.5, () => npcJump(b + 1.5, 'b'));
    }
    for (const o of PAT[code]) {
      const c = b + o;
      play.sfx(c, 'frog_croak');
      play.at(c, () => { S.croakAt = c; S.bubbles.push({ t: c, s: 'ゲコ', big: false }); });
      play.expect(c + 0.5, 'A', TAG[code] || 'basic', null, {});
      play.sfx(c + 0.5, 'frog_hop', { npc: true });
      play.at(c + 0.5, () => npcJump(c + 0.5, 'n'));
    }
  }
  function npcJump(t, k) { S.npc.forEach(n => { n.t = t; n.k = k; }); }
  G.chart = (play) => {
    const C = {
      4: 'H', 5: 'H', 6: 'H', 7: 'R', 8: 'H', 9: 'T', 10: 'H', 11: 'R',
      12: 'H', 13: 'T', 14: 'H', 15: 'b', 16: 'T', 17: 'H', 18: 'T', 19: 'b',
      20: 'A', 21: 'H', 22: 'A', 23: 'R', 24: 'T', 25: 'H', 26: 'S', 27: 'b',
      28: 'H', 29: 'R', 30: 'H', 31: 'R', 32: 'b', 33: 'R', 34: 'b', 35: 'R',
      36: 'T', 37: 'A', 38: 'H', 39: 'b', 40: 'S', 41: 'H', 42: 'T', 43: 'b',
      44: 'A', 45: 'H', 46: 'A', 47: 'R', 48: 'T', 49: 'S', 50: 'A', 51: 'b',
    };
    for (const k in C) bar(play, +k, C[k]);
  };
  G.practice = [
    { text: '「ゲコ」の半拍あとに ジャンプ!', sub: 'ゲコ(ピョン)… ゲコ(ピョン)', pat: (p, b) => bar(p, b / 4, 'H'), need: 2, bars: 1, gap: 1 },
    { text: '4回つづけて うら拍ジャンプ!', sub: 'ゲコ ピョン ゲコ ピョン…', pat: (p, b) => bar(p, b / 4, 'A'), need: 2, bars: 1, gap: 1 },
    { text: 'ずれた「ゲコ」にも ついていこう', sub: 'ゲコ(ピョン)… ゲコ(ピョン) ゲコ(ピョン)', pat: (p, b) => bar(p, b / 4, 'S'), need: 2, bars: 1, gap: 1 },
    { text: '「ゲロゲーロ!」は 大ジャンプ!', sub: '1拍半まって… ピョーン!', pat: (p, b) => bar(p, b / 4, 'b'), need: 2, bars: 1, gap: 1 },
  ];
  G.remix = (play, a, z) => {
    const plan = ['H', 'T', 'H', 'A', 'b', 'H', 'T', 'R'];
    for (let b = a, k = 0; b < z; b++, k++) {
      let code = plan[k % plan.length];
      if (b === z - 1 && code === 'b') code = 'H';
      const last = code === 'b' ? 1.5 : Math.max(-1, ...PAT[code]) + 0.5;
      if (b * 4 + last > z * 4 - 0.75) code = 'H';
      bar(play, b, code);
    }
  };
  const DUR = { n: 0.42, b: 0.95, w: 0.3 };
  G.onHit = (play, h, res) => {
    const k = h.big ? 'b' : 'n';
    S.me = { t: play.beat, k, res };
    AU.play(h.big ? 'frog_bighop' : 'frog_hop', 0, { good: res === 'just' });
    AU.play('frog_land', AU.ctx.currentTime + DUR[k] * play.clock.spb, { v: 0.7 });
    if (res === 'just') {
      play.parts.burst(PADS[2][0], 520, h.big ? 22 : 8, { colors: ['#ffe87a', '#bfffcf', '#fff'], kind: 'star', g: 120, speedMax: h.big ? 420 : 260 });
      if (h.big) { play.flash = 0.6; play.flashColor = '#e9ffd8'; }
    }
  };
  G.onMiss = (play) => { S.missAt = play.beat; AU.play('frog_splash'); play.parts.burst(PADS[2][0], 610, 14, { colors: ['#bfe8ff', '#fff'], g: 600, speedMax: 320 }); };
  G.onEmpty = (play) => { S.me = { t: play.beat, k: 'w', res: 'empty' }; AU.play('frog_hop', 0, { good: false }); };
  G.update = (play) => { S.bubbles = S.bubbles.filter(b => play.beat - b.t < 0.9); };

  function frogAt(g, x, beat, st, i, isMe) {
    const k = beat - st.t, d = DUR[st.k];
    let y = 612, pose = 'frog_idle', rot = 0, sy = 1 - 0.04 * Math.abs(Math.sin(beat * Math.PI + i));
    if (k >= 0 && k < d) {
      const hgt = st.k === 'b' ? 230 : st.k === 'w' ? 40 : 95;
      y -= Math.sin(k / d * Math.PI) * hgt; pose = 'frog_jump'; sy = 1.05;
      if (st.k === 'b') rot = (k / d) * Math.PI * 2;
    } else if (k >= d && k < d + 0.12) { sy = 0.85; }
    if (isMe) {
      const ms = beat - S.missAt;
      if (ms >= 0 && ms < 1.3) { pose = 'frog_miss'; y = 640 + Math.sin(ms * 10) * 3; rot = 0; sy = 1; }
    }
    spr(g, pose, x, y + (pose === 'frog_jump' && st.k === 'b' ? 0 : 0), { scale: 0.82, sy, rot, ay: rot ? 0.6 : 1 });
  }

  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_frog'); if (bg) g.drawImage(bg, 0, 0, W, H);
    // ホタル
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const f of S.flies) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(beat * 0.9 + f[2]));
      const x = (f[0] + Math.sin(beat * 0.3 * f[3] + f[2]) * 40 + W) % W, y = f[1] + Math.cos(beat * 0.4 * f[3] + f[2]) * 20;
      const gr = g.createRadialGradient(x, y, 0, x, y, 14); gr.addColorStop(0, `rgba(230,255,140,${a})`); gr.addColorStop(1, 'rgba(230,255,140,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
    }
    g.restore();
    // 水面の波紋(拍に合わせて広がる)
    const ph = ((beat % 1) + 1) % 1;
    g.save(); g.strokeStyle = `rgba(255,255,255,${0.35 * (1 - ph)})`; g.lineWidth = 3;
    for (const [x] of PADS.concat([[BOSS[0]]])) { g.beginPath(); g.ellipse(x, 630, 90 + ph * 70, 18 + ph * 12, 0, 0, 7); g.stroke(); }
    g.restore();
    spr(g, 'lotus', 380, 668, { scale: 0.55 }); spr(g, 'lotus', 1210, 690, { scale: 0.45 });
    // おやぶん
    spr(g, 'lily', BOSS[0], 640, { scale: 1.25, ay: 0.5 });
    const cs = beat - S.croakAt, bs = beat - S.bigAt;
    let bp = 'boss_idle', bsy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI)), bsc = 1.05;
    if (bs >= 0 && bs < 1.0) { bp = 'boss_croak'; bsy = 1 + 0.08 * Math.sin(bs * 20); bsc = 1.15; }
    else if (cs >= 0 && cs < 0.22) { bp = 'boss_croak'; bsy = 1.04; }
    spr(g, bp, BOSS[0], BOSS[1] + 12, { scale: bsc, sy: bsy });
    // カエルたち
    PADS.forEach(([x, who], i) => {
      spr(g, 'lily', x, 640, { scale: 0.95, ay: 0.5 });
      frogAt(g, x, beat, who === 'M' ? S.me : S.npc[i], i, who === 'M');
      if (who === 'M') {
        const by = 338 + Math.sin(beat * Math.PI) * 6;
        g.fillStyle = '#ffd84a'; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(x - 14, by); g.lineTo(x + 14, by); g.lineTo(x, by + 18); g.closePath(); g.fill(); g.stroke();
        txt(g, 'あなた', x, by - 22, { size: 24, color: '#fff', stroke: '#2b2350', sw: 6 });
      }
    });
    // ふきだし
    for (const b of S.bubbles) {
      const k = (beat - b.t) / 0.9;
      const sc = E.outBack(clamp(k * 5)) * (1 - E.inQ(clamp((k - 0.6) * 2.5)));
      if (sc <= 0) continue;
      g.save(); g.translate(BOSS[0] + 70, 345 - k * 30); g.scale(sc, sc);
      const w = b.big ? 230 : 110;
      g.fillStyle = b.big ? '#ffe46a' : '#fff'; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
      rrect(g, -w / 2, -28, w, 56, 24); g.fill(); g.stroke();
      txt(g, b.s, 0, 1, { size: b.big ? 32 : 28, color: '#2b2350' });
      g.restore();
    }
  };
  return G;
}
