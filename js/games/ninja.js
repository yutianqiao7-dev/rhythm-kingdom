// =====================================================================
//  ミニゲーム4:にんにん道場
//  「ハッ!」は左から → 1拍後に ←  /  「ホッ!」は右から → 1拍後に →
//  「ハイヤッ!」は両方から(←→同時)/「ソイヤッ!」は 左・右・左 の3連
// =====================================================================
'use strict';
function Ninja() {
  const NX = 640, NY = 670, LX = 500, RX = 780, HY = 470;
  const FRUITS = {
    L: ['peach', 'daikon'],
    R: ['pumpkin', 'daikon'],
    B: ['watermelon'],
  };
  const JUICE = { peach: ['#ffb3c1', '#ff8fa8', '#fff'], pumpkin: ['#ffb347', '#ff8c1a', '#fff3c4'], daikon: ['#f4fff0', '#c9f2b0', '#fff'], watermelon: ['#ff5a6b', '#ff8f9b', '#7ad66b'] };
  const G = {
    id: 'ninja', title: 'にんにん道場', keys: 'LR', color: '#5b6cff',
    images: ['bg_ninja', 'ninja_idle', 'ninja_left', 'ninja_right', 'ninja_both', 'ninja_miss', 'peach', 'pumpkin', 'daikon', 'watermelon'],
    song: songNinja, practiceSong: practiceNinja,
    desc: ['「ハッ!」は左から → ←で斬る', '「ホッ!」は右から → →で斬る', '飛んできて 1拍あとに斬ろう!'],
    comments: {
      side: ['左右の切りかえで まよっちゃったね。', '左右の見きわめは ばっちり!'],
      both: ['「ハイヤッ!」は 左右いっしょに!', '両方いっぺんに 斬れたね!'],
      triple: ['「ソイヤッ!」の3連が むずかしかったね。', '3連斬りも みごと!'],
      finale: ['さいごの一太刀、おしい!', 'さいごの一太刀 決まった!'],
    },
  };
  let S, seed = 1;
  const pick = (arr) => { seed = (seed * 16807) % 2147483647; return arr[seed % arr.length]; };
  G.reset = (play) => {
    S = { items: [], slashL: -99, slashR: -99, slashRes: 'just', missAt: -99, finAt: -99, petals: [] };
    seed = 7;
    for (let i = 0; i < 26; i++) S.petals.push([Math.random() * W, Math.random() * H, rnd(0.6, 1.4), Math.random() * 6]);
    G.S = S;
  };
  function throwOne(play, c, side, hitBeat, tag, kind, extra = {}) {
    const fruit = kind || pick(FRUITS[side]);
    const it = { side, c, h: hitBeat, fruit, res: null, rb: 0 };
    S.items.push(it);
    play.expect(hitBeat, side, tag, it, extra);
    return it;
  }
  const PAT = {
    l: (p, c) => { p.sfx(c, 'throw_left', { pan: -0.5 }); throwOne(p, c, 'L', c + 1, 'side'); },
    r: (p, c) => { p.sfx(c, 'throw_right', { pan: 0.5 }); throwOne(p, c, 'R', c + 1, 'side'); },
    b: (p, c, tag = 'both') => {
      p.sfx(c, 'throw_both');
      throwOne(p, c, 'L', c + 1, tag, 'watermelon', { both: true }); throwOne(p, c, 'R', c + 1, tag, 'watermelon', { both: true });
    },
    x: (p, c) => {
      p.sfx(c, 'throw_triple');
      throwOne(p, c, 'L', c + 1, 'triple'); throwOne(p, c + 0.5, 'R', c + 1.5, 'triple'); throwOne(p, c + 1, 'L', c + 2, 'triple');
    },
  };
  function bar(play, barNo, spec) {
    for (const tok of spec.split(/\s+/).filter(Boolean)) {
      const m = /^([\d.]+)([lrbx])$/.exec(tok);
      PAT[m[2]](play, barNo * 4 + parseFloat(m[1]));
    }
  }
  G.chart = (play) => {
    const C = {
      4: '0l 2l', 5: '0r 2r', 6: '0l 2r', 7: '0r 2l',
      8: '0l 1r 2l', 9: '0r 2r 3l', 10: '0l 1l 2r', 11: '0r 2b',
      12: '0l 1.5r 2.5l', 13: '0b 2l 3r', 14: '0r 1r 2.5l', 15: '0b',
      16: '0l 1r 2l 3r', 17: '0b 2b', 18: '0l 1.5r 2.5l', 19: '0b',
      20: '0x', 21: '2l 3r', 22: '0x', 23: '2b',
      24: '0x 3l', 25: '1r 2l', 26: '0x', 27: '2b',
      28: '0l', 29: '0r', 30: '0l 2r', 31: '0b',
      32: '0r', 33: '0l', 34: '0r 2l', 35: '0b',
      36: '0l 1r 2l 3r', 37: '0b 2x', 38: '1r 2l 3b', 39: '0l 1.5r 2.5l',
      40: '0x 3b', 41: '1l 2r 3l', 42: '0b 2x', 43: '1l 2r',
      44: '0x 2x', 45: '0b 1b 2b', 46: '0l 0.5r 1l 2b', 47: '0x 3b',
      48: '0l 1r 2l 3r', 49: '0x 2x', 50: '0b 1b 2b 3b', 51: '1l 2r',
    };
    for (const k in C) bar(play, +k, C[k]);
    PAT.b(play, 207, 'finale');
    play.at(208, () => { S.finAt = 208; });
  };
  G.practice = [
    { text: '「ハッ!」は左から!  ←キー(左をタップ)', sub: '飛んできて 1拍あとに スパッ!', pat: (p, b) => { PAT.l(p, b); PAT.l(p, b + 2); }, need: 2, bars: 1, gap: 1 },
    { text: '「ホッ!」は右から!  →キー(右をタップ)', sub: '飛んできて 1拍あとに スパッ!', pat: (p, b) => { PAT.r(p, b); PAT.r(p, b + 2); }, need: 2, bars: 1, gap: 1 },
    { text: '「ハイヤッ!」は両方から! ←→ 同時', sub: '左右いっしょに おして スパパッ!', pat: (p, b) => PAT.b(p, b), need: 2, bars: 1, gap: 1 },
    { text: '「ソイヤッ!」は 左・右・左 の3連!', sub: 'タン・タ・タン と斬る', pat: (p, b) => PAT.x(p, b), need: 2, bars: 1, gap: 1 },
  ];
  G.remix = (play, a, z) => {
    const plans = ['0l 2r', '0r 1l 2b', '0x', '0l 1r 2l', '0b 2x', '1r 2l'];
    for (let b = a; b < z; b++) {
      const spec = plans[(b - a) % plans.length];
      const toks = spec.split(' ').filter(t => { const m = /^([\d.]+)([lrbx])$/.exec(t); const st = b * 4 + parseFloat(m[1]); return st + (m[2] === 'x' ? 2 : 1) <= z * 4 - 0.5; });
      if (toks.length) bar(play, b, toks.join(' '));
    }
  };

  G.onHit = (play, h, res) => {
    const it = h.obj; it.res = res; it.rb = play.beat;
    if (h.key === 'L') S.slashL = play.beat; else S.slashR = play.beat;
    S.slashRes = res;
    const x = h.key === 'L' ? LX : RX;
    if (res === 'just') {
      AU.play('slash', 0, { good: true, pan: h.key === 'L' ? -0.4 : 0.4 });
      play.parts.burst(x, HY, 14, { colors: JUICE[it.fruit], g: 700, speedMin: 150, speedMax: 480 });
      play.parts.ring(x, HY, { size: 90, color: '#fff', w: 6 });
      play.shake = Math.max(play.shake, h.tag === 'finale' ? 0.6 : 0.12);
      if (h.tag === 'finale') { play.flash = 1; play.flashColor = '#fff'; AU.play('gong', AU.ctx.currentTime + 0.05); }
    } else {
      AU.play('slash', 0, { good: false, pan: h.key === 'L' ? -0.4 : 0.4 }); AU.play('chop_veg');
      play.parts.burst(x, HY, 5, { colors: JUICE[it.fruit], g: 700, speedMax: 250 });
    }
  };
  G.onMiss = (play, h) => {
    const it = h.obj; it.res = 'miss'; it.rb = play.beat;
    if (play.beat - S.missAt > 0.2) AU.play('bonk');
    S.missAt = play.beat;
    play.parts.burst(NX, 320, 5, { kind: 'star', colors: ['#ffd84a'], g: 0, speedMin: 60, speedMax: 120, drag: 1 });
  };
  G.onEmpty = (play, key) => {
    if (key === 'L') S.slashL = play.beat; else S.slashR = play.beat;
    S.slashRes = 'empty';
    AU.play('slash', 0, { good: false, pan: key === 'L' ? -0.4 : 0.4 });
  };
  G.update = (play) => { S.items = S.items.filter(it => play.beat < it.h + 3); };

  function itemPos(it, beat) {
    const k = (beat - it.c) / (it.h - it.c);
    const sx = it.side === 'L' ? -90 : W + 90, tx = it.side === 'L' ? LX : RX;
    if (k < 0) return null;
    if (k <= 1 || !it.res) {
      if (k > 1 && !it.res) { const p = arc(sx, 420, tx, HY, 230, 1); return { x: p[0] + (k - 1) * (it.side === 'L' ? 300 : -300), y: p[1] - (k - 1) * 50, rot: k * 8 }; }
      const p = arc(sx, 420, tx, HY, 230, k); return { x: p[0], y: p[1], rot: k * 8 * (it.side === 'L' ? 1 : -1) };
    }
    return null;
  }

  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_ninja'); if (bg) g.drawImage(bg, 0, 0, W, H);
    // 舞う花びら
    for (const p of S.petals) {
      const x = (p[0] + beat * 30 * p[2] + Math.sin(beat + p[3]) * 30) % (W + 40) - 20;
      const y = (p[1] + beat * 40 * p[2]) % (H + 40) - 20;
      g.save(); g.translate(x, y); g.rotate(beat * p[2] + p[3]);
      g.fillStyle = 'rgba(255,190,215,0.85)'; g.beginPath(); g.ellipse(0, 0, 7, 4, 0, 0, 7); g.fill(); g.restore();
    }
    // 拍で光る月明かり
    const pulse = Math.pow(1 - (((beat % 1) + 1) % 1), 4);
    g.fillStyle = `rgba(200,220,255,${0.06 * pulse})`; g.fillRect(0, 0, W, H);

    // 忍者
    const sl = beat - S.slashL, sr = beat - S.slashR, ms = beat - S.missAt, fin = beat - S.finAt;
    let pose = 'ninja_idle', sy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI)), rot = 0, nx = NX;
    const LEN = 0.3;
    if (ms >= 0 && ms < 0.8) { pose = 'ninja_miss'; rot = Math.sin(ms * 28) * 0.05; }
    else if (sl >= 0 && sl < LEN && sr >= 0 && sr < LEN) pose = 'ninja_both';
    else if (sl >= 0 && sl < LEN && (sr < 0 || sr >= LEN || sl < sr)) { pose = 'ninja_left'; nx -= 20; }
    else if (sr >= 0 && sr < LEN) { pose = 'ninja_right'; nx += 20; }
    if (fin >= 0 && fin < 3 && pose !== 'ninja_miss') pose = 'ninja_both';
    spr(g, pose, nx, NY, { scale: 1.2, sy, rot });
    // 斬った軌跡
    const arcFx = (x, s, dir) => {
      if (s < 0 || s > 0.22) return;
      const k = s / 0.22;
      g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#fff'; g.lineWidth = 14 * (1 - k) + 2; g.lineCap = 'round';
      g.shadowColor = '#9fd8ff'; g.shadowBlur = 20;
      g.beginPath(); g.arc(x + dir * 40, HY, 110, dir > 0 ? Math.PI * 0.8 : -Math.PI * 0.2, dir > 0 ? Math.PI * 1.5 : Math.PI * 0.5, dir < 0); g.stroke();
      g.restore();
    };
    if (S.slashRes !== 'empty' || true) { arcFx(LX, sl, 1); arcFx(RX, sr, -1); }

    // 飛んでくる物
    for (const it of S.items) {
      const p = itemPos(it, beat);
      const sc = it.fruit === 'watermelon' ? 0.4 : 0.36;
      if (p) { spr(g, it.fruit, p.x, p.y, { scale: sc, ay: 0.5, rot: p.rot }); continue; }
      if (it.res === 'miss') {
        // 頭にゴン→落ちる
        const t = beat - it.rb;
        const x = lerp(it.side === 'L' ? LX : RX, NX + (it.side === 'L' ? -40 : 40), Math.min(1, t * 4)) + (it.side === 'L' ? -1 : 1) * t * 150;
        const y = 330 + t * t * 900 - t * 200;
        if (y < H + 100) spr(g, it.fruit, x, y, { scale: sc, ay: 0.5, rot: t * 6 });
        continue;
      }
      if (it.res) {
        // 半分に切れて飛ぶ
        const t = beat - it.rb, x = it.side === 'L' ? LX : RX;
        if (t > 2) continue;
        const spread = (it.res === 'just' ? 160 : 70) * t;
        const yy = HY + t * t * 700 - t * 150;
        sprHalf(g, it.fruit, x - spread, yy, { scale: sc, rot: -t * 4 }, 'L');
        sprHalf(g, it.fruit, x + spread, yy + 10, { scale: sc, rot: t * 4 }, 'R');
      }
    }
    // フィナーレ:斬った字が浮かぶ
    if (fin >= 0 && fin < 3) {
      const k = E.outBack(clamp(fin * 3));
      txt(g, '斬!', W / 2, 200, { size: 120 * k, color: '#fff', stroke: '#2b2350', sw: 16, font: FONT2, alpha: clamp(3 - fin) });
    }
  };
  return G;
}
