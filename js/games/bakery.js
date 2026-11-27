// =====================================================================
//  ミニゲーム1:こねこベーカリー
//  じょうごから生地が「ぽよん」と落ちる → 2拍後にスタンプ!
//  ピンクのふわふわ生地は「ぷるるん」→ ぴょんぴょん跳ねて 3拍後
// =====================================================================
'use strict';
function Bakery() {
  const HX = 250, NOZ = 330, BELT = 498, SX = 760, ENDX = 1085, BASKX = 1165, BASKY = 640;
  const SPEED = (SX - HX) / 1.75;  // 生地が流れる速さ(px/拍)
  const G = {
    id: 'bakery', title: 'こねこベーカリー', keys: 'A',
    color: '#ffb35c',
    images: ['bg_bakery', 'kitten_up', 'kitten_down', 'kitten_miss', 'dough', 'dough_pink', 'bread', 'bread_heart', 'dough_splat', 'hopper', 'basket'],
    song: songBakery, practiceSong: practiceBakery,
    desc: ['じょうごから 生地が落ちてきたら', '2拍あとに スタンプ!', 'ピンクの生地は ふわふわ 3拍あと!'],
    comments: {
      normal: ['白い生地のタイミングが ずれていたよ。', '白い生地は ぴったりだったね!'],
      double: ['つづけて落ちる生地に あわてちゃったね。', 'つづけて来る生地も ばっちり!'],
      triple: ['3つつづきの生地が むずかしかったね。', '3つつづきも かんぺき!'],
      pink: ['ピンク生地は 3拍あとだよ。', 'ふわふわピンク生地も じょうず!'],
    },
  };
  let S;
  G.reset = (play) => {
    S = { items: [], stampAt: -99, stampRes: 'just', missAt: -99, hopperAt: -99, basket: 0, splats: [] };
    G.S = S;
  };
  // ---- パターン ----
  function drop(play, d, kind, tag) {
    const delay = kind === 'pink' ? 3 : 2;
    const it = { kind, d, h: d + delay, res: null, rb: 0, tag };
    S.items.push(it);
    play.sfx(d, kind === 'pink' ? 'dough_pink' : 'dough_drop', kind === 'pink' ? { n: 0 } : {});
    play.at(d, () => { S.hopperAt = d; });
    play.expect(d + delay, 'A', tag, it);
  }
  const PAT = {
    o: (p, b) => drop(p, b, 'white', 'normal'),
    t: (p, b) => { drop(p, b, 'white', 'double'); drop(p, b + 0.5, 'white', 'double'); },
    T: (p, b) => { drop(p, b, 'white', 'triple'); drop(p, b + 0.5, 'white', 'triple'); drop(p, b + 1, 'white', 'triple'); },
    p: (p, b) => drop(p, b, 'pink', 'pink'),
    P: (p, b) => { drop(p, b, 'pink', 'pink'); drop(p, b + 1, 'pink', 'pink'); },
  };
  // 'o' 'o.5' のように 1小節の中の位置と種類を書く: "0o 2t" → 0拍目に o、2拍目に t
  function bar(play, barNo, spec) {
    for (const tok of spec.split(/\s+/).filter(Boolean)) {
      const m = /^([\d.]+)([otTpP])$/.exec(tok);
      PAT[m[2]](play, barNo * 4 + parseFloat(m[1]));
    }
  }
  G.chart = (play) => {
    const C = {
      4: '0o', 5: '0o 2o', 6: '0o', 7: '0o 2o',
      8: '0o 2o', 9: '0o 2o', 10: '0o 2o', 11: '0o 2t',
      12: '0o 2t', 13: '0o 2o', 14: '0t 2o', 15: '0o 2t',
      16: '0t 2t', 17: '0o 2o', 18: '0t 2o', 19: '0T',
      20: '0p', 21: '1o', 22: '0p', 23: '1o 3o',
      24: '0p 3o', 25: '1o', 26: '0p 3o', 27: '1t',
      28: '0o 2t', 29: '0o 2p', 30: '1o 3t', 31: '1o',
      32: '0T 3o', 33: '1o 2p', 34: '1o 3o', 35: '1t',
      36: '0P', 38: '0P', 40: '0p 2p', 42: '0P 3o', 43: '1o',
      44: '0o 2t', 45: '0t 2o', 46: '0p 3t', 47: '1o 3o',
      48: '0T 3o', 49: '1o 2p', 50: '1t 3o', 51: '2o',
    };
    for (const k in C) bar(play, +k, C[k]);
  };
  G.practice = [
    { text: '生地が落ちたら 2拍あとにスタンプ!', sub: '「ぽよん」…1、2で ペタン!(スペース/タップ)', pat: (p, b) => PAT.o(p, b), need: 3, bars: 1, gap: 1 },
    { text: 'つづけて 2つ!', sub: '「ぽよぽよん」…ペタ ペタン!', pat: (p, b) => PAT.t(p, b), need: 2, bars: 1, gap: 1 },
    { text: 'ピンク生地は 3拍あと!', sub: '「ぷるるん」…1、2、3で ペタン!', pat: (p, b) => PAT.p(p, b), need: 2, bars: 1, gap: 1 },
    { text: 'まぜても できるかな?', sub: '白は2拍、ピンクは3拍', pat: (p, b) => { PAT.p(p, b); PAT.o(p, b + 1); }, need: 2, bars: 1, gap: 1 },
  ];
  // リミックス用:a〜z小節を埋める
  G.remix = (play, a, z) => {
    const plans = ['0o 2o', '0t 2o', '0o 2p', '1o 3t', '0T', '1o 2o'];
    for (let b = a; b < z - 1; b++) {
      const spec = (z - a <= 2) ? '0t 2o' : plans[(b - a) % plans.length];
      // 最後の小節をこえる音は入れない
      const toks = spec.split(' ').filter(t => { const m = /^([\d.]+)([otTpP])$/.exec(t); const st = b * 4 + parseFloat(m[1]); const len = { o: 2, t: 2.5, T: 3, p: 3, P: 4 }[m[2]]; return st + len <= z * 4 - 0.5; });
      if (toks.length) bar(play, b, toks.join(' '));
    }
  };

  // ---- 判定のあと ----
  G.onHit = (play, h, res) => {
    const it = h.obj;
    it.res = res; it.rb = play.beat;
    S.stampAt = play.beat; S.stampRes = res;
    if (res === 'just') {
      AU.play('stamp_hit', 0, { good: true });
      play.parts.burst(SX, BELT - 10, 16, { colors: ['#fff', '#fff6e0', '#ffe9b8'], g: 300, speedMin: 120, speedMax: 380, sizeMin: 6, sizeMax: 14, angle: -Math.PI / 2, spread: Math.PI * 1.2 });
      play.parts.burst(SX, BELT - 30, 6, { colors: ['#ffd84a', '#fff'], kind: 'star', g: 200, speedMin: 200, speedMax: 420, angle: -Math.PI / 2, spread: Math.PI });
      play.parts.ring(SX, BELT - 20, { size: 110, color: '#fff' });
      play.shake = Math.max(play.shake, 0.18);
    } else {
      AU.play('stamp_barely');
      play.parts.burst(SX, BELT - 10, 8, { colors: ['#ddd', '#fff'], g: 300, speedMax: 250, angle: -Math.PI / 2, spread: Math.PI });
    }
  };
  G.onMiss = (play, h) => {
    h.obj.res = 'miss'; h.obj.rb = play.beat;
    S.missAt = play.beat;
    AU.play('meow', 0, { happy: false });
    play.parts.burst(SX + 30, 210, 4, { kind: 'sweat', colors: ['#7fd3ff'], g: 500, speedMin: 100, speedMax: 220, angle: -Math.PI / 2, spread: 2 });
  };
  G.onEmpty = (play, key, b) => {
    S.stampAt = play.beat; S.stampRes = 'empty';
    AU.play('stamp_whiff');
  };
  G.update = (play, dt) => {
    S.items = S.items.filter(it => play.beat < it.h + 6);
  };

  // ---- 位置の計算 ----
  function itemPos(it, beat) {
    const land = it.d + 0.25;
    if (beat < it.d) return null;
    if (beat < land) { const k = (beat - it.d) / 0.25; return { x: HX, y: lerp(NOZ + 20, BELT, E.inQ(k)), sq: 1 }; }
    let x, y = BELT, sq = 1;
    const after = it.res && it.res !== 'miss' ? it.rb : null;
    if (beat < it.h || (!it.res && beat < it.h + 0.2)) {
      if (it.kind === 'pink') {
        const span = it.h - land, k = (beat - land) / span;
        x = HX + (SX - HX) * Math.min(k, 1.2);
        const hop = Math.abs(Math.sin(Math.PI * 3 * k));
        y = BELT - hop * 70;
        sq = 1 + (hop < 0.15 ? (0.15 - hop) * 1.5 : -hop * 0.08);
      } else {
        x = HX + (beat - land) * SPEED;
        const lk = beat - land; if (lk < 0.3) sq = 1 + Math.sin(lk / 0.3 * Math.PI) * 0.25;
      }
    } else {
      // スタンプの位置からベルトで右へ
      x = SX + (beat - it.h) * SPEED;
    }
    if (x > ENDX) {
      // かごへ落ちる
      const tt = (x - ENDX) / SPEED / 0.6;
      if (tt > 1) return { x: BASKX, y: BASKY, sq: 1, inBasket: true };
      const p = arc(ENDX, BELT, BASKX, BASKY - 20, 80, tt);
      return { x: p[0], y: p[1], sq: 1, rot: tt * 2, falling: true };
    }
    return { x, y, sq };
  }

  // ---- 描画 ----
  function drawConveyor(g, beat) {
    const top = BELT, x0 = -30, x1 = ENDX + 20;
    // 脚
    g.fillStyle = '#7a2c2c'; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
    for (const lx of [120, 480, 900]) { g.fillRect(lx, top + 30, 18, 70); g.strokeRect(lx, top + 30, 18, 70); }
    // ベルト面
    g.fillStyle = '#fff4dc'; rrect(g, x0, top - 4, x1 - x0, 22, 10); g.fill(); g.lineWidth = 5; g.stroke();
    g.save(); rrect(g, x0, top - 4, x1 - x0, 22, 10); g.clip();
    g.fillStyle = 'rgba(160,120,80,0.35)';
    const off = (beat * SPEED) % 46;
    for (let x = x0 - 46 + off; x < x1; x += 46) g.fillRect(x, top - 4, 6, 22);
    g.restore();
    // 前の枠
    g.fillStyle = '#d9473f'; rrect(g, x0, top + 12, x1 - x0, 30, 12); g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x0 + 10, top + 16, x1 - x0 - 20, 5);
    // ローラー
    for (let x = 30; x < x1; x += 90) {
      g.fillStyle = '#f2c46d'; g.beginPath(); g.arc(x, top + 27, 9, 0, 7); g.fill(); g.lineWidth = 3; g.stroke();
      const a = beat * SPEED / 9;
      g.beginPath(); g.moveTo(x - Math.cos(a) * 7, top + 27 - Math.sin(a) * 7); g.lineTo(x + Math.cos(a) * 7, top + 27 + Math.sin(a) * 7); g.stroke();
    }
    // スタンプの的
    g.fillStyle = 'rgba(255,216,74,0.35)'; g.beginPath(); g.ellipse(SX, top + 4, 62, 9, 0, 0, 7); g.fill();
  }
  function drawItem(g, it, beat, front) {
    const p = itemPos(it, beat); if (!p || p.inBasket) return;
    const done = it.res && it.res !== 'miss' && beat >= it.rb;
    let name = it.kind === 'pink' ? 'dough_pink' : 'dough';
    if (done) name = it.kind === 'pink' ? 'bread_heart' : 'bread';
    let sc = it.kind === 'pink' ? 0.42 : 0.4;
    let sx = 1 / p.sq, sy = p.sq, rot = p.rot || 0;
    if (done) {
      const k = clamp((beat - it.rb) / 0.4);
      const pop = 1 + Math.sin(k * Math.PI) * 0.35;
      sc = 0.45 * (it.res === 'barely' ? 0.85 : 1);
      sx *= pop; sy *= 1 / pop * (k < 0.15 ? 0.6 : 1);
      if (it.res === 'barely') rot += 0.35;
    }
    // ペタンと押される瞬間
    if (it.res && Math.abs(beat - it.rb) < 0.12) { sy *= 0.55; sx *= 1.35; }
    if (it.res === 'miss' && beat > it.h + 0.1) rot += Math.sin(beat * 20) * 0.05;
    spr(g, name, p.x, p.y + 6, { scale: sc, sx, sy, rot });
    // 湯気
    if (done && it.res === 'just') {
      g.save(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; g.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        const ph = beat * 3 + i;
        g.beginPath(); g.moveTo(p.x + i * 16, p.y - 70);
        g.quadraticCurveTo(p.x + i * 16 + Math.sin(ph) * 10, p.y - 95, p.x + i * 16, p.y - 120 - (ph % 1) * 10);
        g.globalAlpha = 0.5 + 0.3 * Math.sin(ph * 2); g.stroke();
      }
      g.restore();
    }
  }
  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_bakery');
    if (bg) g.drawImage(bg, 0, 0, W, H);
    // 窓の光のゆらぎ
    g.save(); g.globalAlpha = 0.12 + 0.05 * Math.sin(beat * Math.PI / 2); g.fillStyle = '#fff4c4';
    g.beginPath(); g.arc(640, 160, 140, 0, 7); g.fill(); g.restore();

    // かご(奥側)
    spr(g, 'basket', BASKX, BASKY + 40, { scale: 0.62 });
    // かごの中のパン
    let n = 0;
    for (const it of S.items) { const p = itemPos(it, beat); if (p && p.inBasket && it.res && it.res !== 'miss') n++; }
    const total = Math.min(6, S.basket + n);
    for (let i = 0; i < total; i++) spr(g, i % 3 === 2 ? 'bread_heart' : 'bread', BASKX - 60 + (i % 3) * 55, BASKY - 30 - Math.floor(i / 3) * 18, { scale: 0.26 });

    // ネコ
    const since = beat - S.stampAt, msince = beat - S.missAt;
    let pose = 'kitten_up', ky = BELT + 10, ksx = 1, ksy = 1, krot = 0;
    const bob = Math.abs(Math.sin(beat * Math.PI));
    if (msince >= 0 && msince < 0.8) { pose = 'kitten_miss'; krot = Math.sin(msince * 30) * 0.03; }
    else if (since >= 0 && since < 0.32) {
      pose = 'kitten_down';
      const k = since / 0.32; ksy = 1 - 0.12 * Math.sin(k * Math.PI); ksx = 1 + 0.08 * Math.sin(k * Math.PI);
    } else {
      ksy = 1 - bob * 0.03; ksx = 1 + bob * 0.015; ky -= (1 - bob) * 6;
      if (since >= 0.32 && since < 0.6) { const k = (since - 0.32) / 0.28; ksy = 1 + 0.08 * Math.sin(k * Math.PI); }
    }
    const kscale = pose === 'kitten_down' ? 0.78 : pose === 'kitten_up' ? 0.72 : 0.72;
    const kx = pose === 'kitten_down' ? SX : pose === 'kitten_up' ? SX + 40 : SX + 10;
    // 生地(ベルトの上・ネコの奥にならないように、ネコの前に描く)
    spr(g, pose, kx, ky + 10, { scale: kscale, sx: ksx, sy: ksy, rot: krot });
    drawConveyor(g, beat);
    for (const it of S.items) drawItem(g, it, beat);
    // スタンプが下りている時は道具の先を前に描きなおす(生地を押しつぶして見えるように)
    if (pose === 'kitten_down') {
      const im = IMG.get('kitten_down');
      if (im) {
        g.save(); g.translate(kx, ky + 10); g.scale(kscale * ksx, kscale * ksy);
        const cy = im.height * 0.82;
        g.drawImage(im, 0, cy, im.width, im.height - cy, -im.width / 2, -im.height + cy, im.width, im.height - cy);
        g.restore();
      }
    }
    // じょうご(上から)
    const hs = beat - S.hopperAt;
    const hsq = hs >= 0 && hs < 0.3 ? 1 - Math.sin(hs / 0.3 * Math.PI) * 0.08 : 1;
    // 落ちる直前の生地(ノズルの中)
    for (const it of S.items) {
      if (beat >= it.d - 0.5 && beat < it.d) {
        const k = (beat - (it.d - 0.5)) / 0.5;
        spr(g, it.kind === 'pink' ? 'dough_pink' : 'dough', HX, NOZ + 10 + k * 18, { scale: 0.3, sy: 0.7 + k * 0.3 });
      }
    }
    spr(g, 'hopper', HX, NOZ + 12, { scale: 0.62, sx: 1 / hsq, sy: hsq });
  };
  return G;
}
