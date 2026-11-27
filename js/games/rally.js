// =====================================================================
//  ミニゲーム2:宇宙ラリー
//  宇宙人が「ポコン」と打つ → 1拍後に打ち返す
//  「ピュイッ!」は速い球(半拍後)/「ふわ〜ん」はゆっくり球(2拍後)
// =====================================================================
'use strict';
function Rally() {
  const AX = 370, AY = 455, RX = 935, RY = 455;   // ラケットで打つ位置
  const TRAVEL = { n: 1, f: 0.5, l: 2 };
  const G = {
    id: 'rally', title: '宇宙ラリー', keys: 'A', color: '#9b7bff',
    images: ['bg_rally', 'robot_ready', 'robot_swing', 'robot_miss', 'alien_ready', 'alien_swing', 'alien_cheer', 'rock1', 'rock2', 'ball', 'ball_star'],
    song: songRally, practiceSong: practiceRally,
    desc: ['宇宙人が打ったら 1拍あとに打ち返そう', '赤く光って「キュイーン」→ 速い球!半拍あと', '「ふわ〜ん」はゆっくり球、2拍あと'],
    comments: {
      n: ['ふつうの球で リズムがくずれたね。', 'ふつうの球は もう完ぺき!'],
      f: ['「ピュイッ!」の速い球に 遅れがちだったよ。', '速い球も ばっちり返せたね!'],
      l: ['ゆっくり球は 2拍まってから!', 'ゆっくり球も 落ちついて返せたね!'],
      smash: ['さいごのスマッシュ、おしかった!', 'さいごのスマッシュ 決まった!'],
    },
  };
  let S;
  G.reset = (play) => {
    S = { shots: [], alienHits: [], swingAt: -99, missAt: -99, alienSwing: -99, cheerAt: -99, stars: [], smashAt: -99, charge: [], warns: [], fastAt: -99, last: null };
    for (let i = 0; i < 90; i++) S.stars.push([Math.random() * W, Math.random() * H * 0.9, Math.random() * 2 + 0.5, Math.random() * 6]);
    G.S = S;
  };
  function serve(play, a, type, tag, extra = {}) {
    const T = TRAVEL[type];
    const sh = { from: 'A', start: a, end: a + T, type, res: null };
    S.shots.push(sh);
    S.alienHits.push(a); S.alienHits.sort((x, y) => x - y);
    // 速い球の予告:1拍前に「キュイーン」+宇宙人が赤く光る(速い球が続く間は光ったまま)
    if (type === 'f') {
      const prev = S.last;
      if (prev && prev.type === 'f' && a - prev.a <= 2.01 && S.charge.length) S.charge[S.charge.length - 1][1] = a;
      else {
        S.charge.push([a - 1, a]); S.warns.push(a - 1);
        play.sfx(a - 1, 'rally_charge');
      }
    }
    S.last = { type, a };
    play.sfx(a, type === 'f' ? 'rally_fast' : type === 'l' ? 'rally_lob' : 'rally_opp');
    play.at(a, () => { S.alienSwing = a; if (type === 'f') S.fastAt = a; });
    play.expect(a + T, 'A', tag || type, sh, extra);
  }
  // "0n 2f" = 0拍目に普通の球、2拍目に速い球
  function bar(play, barNo, spec) {
    for (const tok of spec.split(/\s+/).filter(Boolean)) {
      const m = /^([\d.]+)([nfl])$/.exec(tok);
      serve(play, barNo * 4 + parseFloat(m[1]), m[2]);
    }
  }
  G.chart = (play) => {
    const C = {
      4: '0n 2n', 5: '0n 2n', 6: '0n 2n', 7: '0n',
      8: '0n 2n', 9: '0n 2n', 10: '0n 2n', 11: '0n 2n',
      12: '0n 2f', 13: '0n 2n', 14: '0n 2f', 15: '0n',
      16: '0n 2f', 17: '0n 2f', 18: '0n 2n', 19: '0f 2f',
      20: '0n 2n', 21: '0f 1.5n 3n', 23: '0n 2f',
      24: '0n 2n', 25: '0f 1.5n 3n', 27: '0f 2f',
      28: '0l', 29: '0l', 30: '0l', 31: '0n 2n',
      32: '0l', 33: '0n 2l', 34: '1n 3n', 35: '0n',
      36: '0n 2n', 37: '0f 1.5f 3n', 38: '1n 3f', 39: '0.5n 2.5n',
      40: '0n 2f', 41: '3n', 42: '1l', 43: '0n 2n',
      44: '0f 1f 2f 3f', 45: '0n 2n', 46: '0f 1f 2f 3f', 47: '0n 2l',
      48: '1f 2f 3n', 49: '1f 2f 3n', 50: '1f 2f 3f', 51: '0n',
    };
    for (const k in C) bar(play, +k, C[k]);
    serve(play, 207, 'n', 'smash', { smash: true });   // さいごのスマッシュ
  };
  G.practice = [
    { text: '宇宙人が打ったら 1拍あとに打ち返そう!', sub: '「ポコン」…カキーン!', pat: (p, b) => { serve(p, b, 'n'); serve(p, b + 2, 'n'); }, need: 2, bars: 1, gap: 1 },
    { text: '赤く光って「キュイーン」→ 速い球!', sub: 'キュイーン… ピュイッ・カン!(半拍あと)', pat: (p, b) => { serve(p, b, 'f'); serve(p, b + 2, 'n'); }, need: 2, bars: 1, gap: 1 },
    { text: '「ふわ〜ん」はゆっくり球。2拍あと!', sub: 'ふわ〜ん…1、2で カキーン!', pat: (p, b) => serve(p, b, 'l'), need: 2, bars: 1, gap: 1 },
    { text: 'まぜても 打ち返せるかな?', sub: 'ポコン・ピュイッ・ふわ〜ん', pat: (p, b) => { serve(p, b, 'n'); serve(p, b + 1.5, 'f'); serve(p, b + 2.5, 'l'); }, need: 2, bars: 2, gap: 0 },
  ];
  G.remix = (play, a, z) => {
    const plans = ['0n 2n', '0n 2f', '0f 1.5n', '0n 2n', '0l', '0f 1f 2n'];
    for (let b = a; b < z; b++) {
      const spec = plans[(b - a) % plans.length];
      for (const tok of spec.split(' ')) {
        const m = /^([\d.]+)([nfl])$/.exec(tok);
        const st = b * 4 + parseFloat(m[1]);
        if (st + TRAVEL[m[2]] <= z * 4 - 0.75) serve(play, st, m[2]);
      }
    }
  };
  function nextAlien(after) { for (const a of S.alienHits) if (a > after + 0.3) return a; return null; }

  G.onHit = (play, h, res) => {
    const sh = h.obj; sh.res = res;
    S.swingAt = play.beat;
    const na = nextAlien(h.beat);
    const smash = !!h.smash;
    const ret = { from: 'R', start: play.beat, end: smash ? play.beat + 0.6 : (na !== null && na - h.beat <= 3.5 ? na : h.beat + 1.2), res, smash, wobble: res === 'barely', fly: na === null || na - h.beat > 3.5 };
    S.shots.push(ret);
    if (res === 'just') {
      AU.play('rally_hit', 0, { power: smash ? 2 : 1 });
      play.parts.burst(RX - 20, RY, smash ? 30 : 10, { colors: ['#7be3ff', '#fff', '#ffd84a'], kind: 'star', g: 0, speedMin: 120, speedMax: smash ? 700 : 380, drag: 2 });
      play.parts.ring(RX - 20, RY, { size: smash ? 220 : 90, color: '#7be3ff', w: 8 });
      if (smash) { play.flash = 1; play.flashColor = '#bff3ff'; play.shake = 0.6; S.smashAt = play.beat; }
    } else {
      AU.play('rally_barely');
      play.parts.burst(RX - 10, RY, 5, { colors: ['#aaa', '#fff'], g: 200, speedMax: 200 });
    }
  };
  G.onMiss = (play, h) => {
    h.obj.res = 'miss'; S.missAt = play.beat; S.cheerAt = play.beat;
    AU.play('rally_lose'); AU.play('alien_cheer', AU.ctx.currentTime + 0.15);
  };
  G.onEmpty = (play) => { S.swingAt = play.beat; AU.play('rally_whiff'); };
  G.update = (play) => { S.shots = S.shots.filter(s => play.beat < s.end + 3); S.charge = S.charge.filter(c => play.beat < c[1] + 2); S.warns = S.warns.filter(w => play.beat < w + 2); };

  // 球の位置
  function ballPos(sh, beat) {
    const dur = sh.end - sh.start;
    let k = (beat - sh.start) / dur;
    const hgt = sh.type === 'l' ? 260 : sh.type === 'f' ? 30 : sh.smash ? -40 : sh.wobble ? 40 : 110;
    if (sh.from === 'A') {
      if (sh.res === 'miss' || (!sh.res && k > 1)) {
        // 通りすぎる
        const p = arc(AX, AY, RX, RY, hgt, Math.min(k, 1));
        if (k <= 1) return p;
        const ex = (k - 1) * dur;
        return [RX + ex * 600, RY + ex * ex * 900 + ex * 100];
      }
      return k <= 1 ? arc(AX, AY, RX, RY, hgt, k) : null;
    } else {
      if (sh.smash) {
        const p = [lerp(RX, -200, E.inQ(Math.min(k, 1.5))), RY - 60 * Math.sin(Math.min(k, 1) * Math.PI) + k * 80];
        return p;
      }
      if (sh.fly) {
        // 相手がいない時は、宇宙のかなたへ
        return [lerp(RX, -150, k * 0.8), RY - 160 * Math.sin(Math.min(k, 1) * Math.PI * 0.6) - k * 60];
      }
      return k <= 1.02 ? arc(RX, RY, AX, AY, hgt, k) : null;
    }
  }

  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_rally'); if (bg) g.drawImage(bg, 0, 0, W, H);
    // またたく星
    for (const s of S.stars) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(beat * 0.8 + s[3]));
      g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc((s[0] - beat * 6 * s[2] + W * 10) % W, s[1], s[2], 0, 7); g.fill();
    }
    // 拍に合わせて背景がほんのり光る
    const pulse = Math.pow(1 - (((beat % 1) + 1) % 1), 3);
    g.fillStyle = `rgba(155,123,255,${0.08 * pulse})`; g.fillRect(0, 0, W, H);

    const bobA = Math.sin(beat * Math.PI / 2) * 8, bobR = Math.sin(beat * Math.PI / 2 + 1.5) * 8;
    // 足場
    spr(g, 'rock2', 250, 600 + bobA, { scale: 1.15, ay: 0.3 });
    spr(g, 'rock1', 1030, 600 + bobR, { scale: 1.15, ay: 0.3 });
    // 宇宙人
    const as = beat - S.alienSwing, ch = beat - S.cheerAt;
    let ap = 'alien_ready', asy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI));
    if (ch >= 0 && ch < 1.2) { ap = 'alien_cheer'; asy = 1 + 0.05 * Math.sin(ch * 12); }
    else if (as >= 0 && as < 0.3) ap = 'alien_swing';
    const smashK = beat - S.smashAt;
    let arot = 0, ax = 250, ay = 598 + bobA;
    if (smashK >= 0.3 && smashK < 3) { arot = (smashK - 0.3) * 8; ay -= Math.sin(Math.min(1, (smashK - 0.3) / 1.2) * Math.PI) * 120; ax -= (smashK - 0.3) * 60; }
    // 速い球の前:赤いオーラ
    const chg = S.charge.find(c => beat >= c[0] && beat < c[1] + 0.25);
    if (chg) {
      const k = clamp((beat - chg[0]) * 4) * (1 - clamp((beat - chg[1]) * 4));
      const r = 210 + 18 * Math.sin(beat * Math.PI * 8);
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(ax, ay - 130, 30, ax, ay - 130, r);
      gr.addColorStop(0, `rgba(255,70,40,${0.95 * k})`); gr.addColorStop(0.55, `rgba(255,40,30,${0.5 * k})`); gr.addColorStop(1, 'rgba(255,40,30,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(ax, ay - 130, r, 0, 7); g.fill();
      // 立ちのぼる炎のつぶ
      for (let i = 0; i < 14; i++) {
        const ph = ((beat * 2.2 + i * 0.37) % 1);
        const fx = ax + Math.sin(i * 2.3) * 110 + Math.sin(beat * 6 + i) * 10, fy = ay - 30 - ph * 300;
        g.fillStyle = `rgba(255,${120 + (i % 3) * 50},40,${(1 - ph) * 0.8 * k})`;
        g.beginPath(); g.arc(fx, fy, 14 * (1 - ph) + 3, 0, 7); g.fill();
      }
      g.restore();
    }
    // ready/cheer の絵はラケットが外側なので反転して相手に向ける
    spr(g, ap, ax, ay, { scale: 0.72, sy: asy, rot: arot, flip: ap !== 'alien_swing' });
    // 「!」の予告ふきだし
    for (const w of S.warns) {
      const k = beat - w; if (k < 0 || k > 1.1) continue;
      const sc = E.outBack(clamp(k * 6)) * (1 - clamp((k - 0.9) * 5));
      if (sc <= 0) continue;
      g.save(); g.translate(ax + 95, ay - 300 + Math.sin(k * 20) * 3); g.scale(sc, sc);
      g.fillStyle = '#ff4a3d'; g.strokeStyle = '#fff'; g.lineWidth = 6;
      g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-14, 40); g.lineTo(-30, 66); g.lineTo(6, 44); g.closePath(); g.fill();
      txt(g, '!', 0, 4, { size: 64, color: '#fff', stroke: '#7a1010', sw: 6 });
      g.restore();
      txt(g, 'はやいぞ!', ax + 95, ay - 218, { size: 36 * sc, color: '#ffe14a', stroke: '#7a1010', sw: 7 });
    }
    // ロボット
    const rs = beat - S.swingAt, ms = beat - S.missAt;
    let rp = 'robot_ready', rsy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI + 0.5)), rrot = 0;
    if (ms >= 0 && ms < 0.9) { rp = 'robot_miss'; rrot = Math.sin(ms * 25) * 0.04 * (1 - ms); }
    else if (rs >= 0 && rs < 0.28) rp = 'robot_swing';
    // swing の絵はラケットが外側なので反転して宇宙人側で打つ
    spr(g, rp, 1035, 598 + bobR, { scale: 0.72, sy: rsy, rot: rrot, flip: rp === 'robot_swing' });

    // 球
    for (const sh of S.shots) {
      if (beat < sh.start) continue;
      const p = ballPos(sh, beat); if (!p) continue;
      const big = sh.type === 'l' && sh.from === 'A';
      const fast = sh.type === 'f' && sh.from === 'A';
      const name = big ? 'ball_star' : 'ball';
      if (fast) {
        // 速い球:赤い炎の尾
        for (let i = 10; i >= 1; i--) {
          const q = ballPos(sh, beat - i * 0.02); if (!q) continue;
          g.globalAlpha = 0.5 * (11 - i) / 10;
          g.fillStyle = i < 4 ? '#ffe14a' : i < 7 ? '#ff8a2a' : '#ff3d2a';
          g.beginPath(); g.arc(q[0], q[1] + Math.sin(i * 2 + beat * 30) * 4, 26 * (1 - i * 0.06), 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        g.save(); g.globalCompositeOperation = 'lighter';
        const gr = g.createRadialGradient(p[0], p[1], 4, p[0], p[1], 50);
        gr.addColorStop(0, 'rgba(255,120,60,0.9)'); gr.addColorStop(1, 'rgba(255,60,40,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], 50, 0, 7); g.fill(); g.restore();
        spr(g, name, p[0], p[1], { scale: 0.26, ay: 0.5 });
        continue;
      }
      // 光の尾
      for (let i = 6; i >= 1; i--) {
        const q = ballPos(sh, beat - i * 0.025); if (!q) continue;
        g.globalAlpha = 0.12 * (7 - i) / 6 * (sh.res === 'just' || sh.from === 'A' ? 1.6 : 1);
        g.fillStyle = big ? '#ff7aa8' : sh.smash ? '#ffd84a' : '#7be3ff';
        g.beginPath(); g.arc(q[0], q[1], (big ? 34 : 22) * (1 - i * 0.08), 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      const spin = big ? beat * 4 : 0;
      spr(g, name, p[0], p[1], { scale: big ? 0.36 : sh.smash ? 0.36 : 0.24, ay: 0.5, rot: spin });
    }
    // スマッシュの後の星の雨
    if (smashK > 0 && smashK < 4) {
      for (let i = 0; i < 12; i++) {
        const t = smashK - i * 0.12; if (t < 0) continue;
        star(g, (i * 113) % W, -20 + t * 260 + (i % 3) * 40, 10 + (i % 3) * 4, ['#ffd84a', '#ff7aa8', '#7be3ff'][i % 3]);
      }
    }
  };
  return G;
}
