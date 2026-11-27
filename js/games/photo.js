// =====================================================================
//  ミニゲーム6:ペンギン写真館
//  写真屋さんの「いち、に、の」の次の拍(さん!)でシャッター
//  数える速さが変わる/くしゃみのひっかけに注意
// =====================================================================
'use strict';
function Photo() {
  const PENG = [560, 720, 880];
  const BEAR = [130, 625], CAM = [300, 628];
  const G = {
    id: 'photo', title: 'ペンギン写真館', keys: 'A', color: '#5cb8ff',
    images: ['bg_photo', 'penguin_idle', 'penguin_pose', 'penguin_blink', 'bear_count', 'bear_hai', 'bear_sneeze', 'camera'],
    song: songPhoto, practiceSong: practicePhoto,
    desc: ['「いち、に、の」の つぎの拍で', 'シャッターを押そう!(さん!)', '「の」じゃなく「ハ…」なら くしゃみ。押さないで!'],
    comments: {
      normal: ['ふつうの速さで ずれちゃったね。', 'ふつうの速さは ばっちり!'],
      slow: ['ゆっくりのときは あわてずに!', 'ゆっくりも 落ちついて撮れたね!'],
      quick: ['はやい「いちにの」に 遅れがちだったよ。', 'はやいのも かんぺき!'],
    },
  };
  const TAG = { 1: 'normal', 2: 'slow', 0.5: 'quick' };
  let S;
  G.reset = () => {
    S = { countAt: -99, countN: 0, sneezeAt: -99, itchAt: -99, shotAt: -99, shotRes: null, blinkAt: -99, photos: [], bubbles: [], readyAt: -99, haiAt: -99 };
    G.S = S;
  };
  // b から d 拍おきに「いち、に、の」→ b+3d でシャッター(fake ならくしゃみ)
  function count(play, b, d, fake = false) {
    // ひっかけ:3つめが「の」ではなく「ハ…」(くしゃみが出そう)→ 押さない
    const words = fake ? [['bear_ichi', 'いち'], ['bear_ni', 'に'], ['bear_ha', 'ハ…ハ…']] : [['bear_ichi', 'いち'], ['bear_ni', 'に'], ['bear_no', 'の…']];
    words.forEach(([snd, s], i) => {
      const t = b + i * d;
      play.sfx(t, snd);
      play.at(t, () => {
        S.countAt = t; S.countN = i + 1; S.countEnd = b + 3 * d + 0.5; S.bubbles.push({ t, s, who: 'B', ha: fake && i === 2 });
        if (i === 2) { if (fake) S.itchAt = t; else S.readyAt = t; }
      });
    });
    const t3 = b + 3 * d;
    if (fake) {
      play.sfx(t3, 'bear_sneeze_end');
      play.at(t3, () => { S.sneezeAt = t3; S.bubbles.push({ t: t3, s: 'ハックション!', who: 'B', big: true }); });
    } else {
      play.expect(t3, 'A', TAG[d], null, {});
      play.at(t3, () => { S.haiAt = t3; });
    }
  }
  function bar(play, barNo, spec) {
    for (const tok of spec.split(/\s+/).filter(Boolean)) {
      const m = /^([\d.]+)([nsqf])$/.exec(tok);
      const b = barNo * 4 + parseFloat(m[1]);
      if (m[2] === 'n') count(play, b, 1);
      if (m[2] === 's') count(play, b, 2);
      if (m[2] === 'q') count(play, b, 0.5);
      if (m[2] === 'f') count(play, b, 1, true);
    }
  }
  G.chart = (play) => {
    const C = {
      4: '0n', 5: '0n', 6: '0n', 7: '0q 2q', 8: '0n', 9: '0n', 10: '0s', 12: '0n', 13: '0n', 14: '0s',
      16: '0q 2q', 17: '0n', 18: '0q 2q', 19: '0n', 20: '0f', 21: '0n', 22: '0n', 23: '0f',
      24: '0s', 26: '0q 2q', 27: '0n', 28: '0f', 29: '0s', 31: '0q 2q',
      32: '0q 2q', 33: '0f', 34: '0n', 35: '0q 2q', 36: '0s', 38: '0n', 39: '0f',
      40: '0q 2q', 41: '0q 2q', 42: '0n', 43: '0s', 45: '0f', 46: '0q 2q', 47: '0n',
      48: '0q 2q', 49: '0f', 50: '0s',
    };
    for (const k in C) bar(play, +k, C[k]);
  };
  G.practice = [
    { text: '「いち、に、の」の つぎで パシャッ!', sub: 'いち・に・の・(パシャッ)', pat: (p, b) => count(p, b, 1), need: 2, bars: 1, gap: 1 },
    { text: 'ゆっくり数えるときも あるよ', sub: 'いち…に…の…(パシャッ)', pat: (p, b) => count(p, b, 2), need: 2, bars: 2, gap: 0 },
    { text: 'はやい「いちにの」!', sub: 'いちにの(パシャッ)', pat: (p, b) => { count(p, b, 0.5); count(p, b + 2, 0.5); }, need: 2, bars: 1, gap: 1 },
    { text: '「の」のかわりに「ハ…」なら くしゃみ!押さないで', sub: 'いち・に・ハ…・ハックション!(がまん)→ いち・に・の・(パシャッ)', pat: (p, b) => { count(p, b, 1, true); count(p, b + 4, 1); }, need: 2, bars: 2, gap: 0 },
  ];
  G.remix = (play, a, z) => {
    const plan = ['0n', '0q 2q', '0n', '0f', '0n', '0q 2q', '0f', '0n'];
    for (let b = a, k = 0; b < z; b++, k++) {
      let spec = plan[k % plan.length];
      if (spec === '0q 2q' && b === z - 1) spec = '0q';
      bar(play, b, spec);
    }
  };
  function addPhoto(play, kind) {
    S.photos.push({ t: play.beat, kind, rot: rnd(-0.12, 0.12) });
    if (S.photos.length > 7) S.photos.shift();
  }
  G.onHit = (play, h, res) => {
    S.shotAt = play.beat; S.shotRes = res;
    AU.play('shutter', 0, { good: res === 'just' });
    if (res === 'just') AU.play('penguin_yay', AU.ctx.currentTime + 0.12);
    play.flash = res === 'just' ? 1 : 0.6; play.flashColor = '#ffffff';
    addPhoto(play, res === 'just' ? 'good' : 'blur');
    if (res === 'just') play.parts.burst(720, 420, 12, { colors: ['#ffd84a', '#fff', '#9be8ff'], kind: 'star', g: 80, speedMax: 340 });
  };
  G.onMiss = (play) => { S.blinkAt = play.beat; AU.play('penguin_oops'); S.bubbles.push({ t: play.beat, s: 'あれれ?', who: 'B' }); };
  G.onEmpty = (play) => {
    S.shotAt = play.beat; S.shotRes = 'empty'; S.blinkAt = play.beat;
    AU.play('shutter', 0, { good: false }); AU.play('penguin_oops', AU.ctx.currentTime + 0.1);
    play.flash = 0.5; play.flashColor = '#ffffff';
    addPhoto(play, 'blink');
  };
  G.update = (play) => { S.bubbles = S.bubbles.filter(b => play.beat - b.t < 1.0); };

  function drawPhoto(g, x, y, sc, kind, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-58, -66, 124, 146);
    g.fillStyle = '#fffdf6'; g.strokeStyle = '#2b2350'; g.lineWidth = 3;
    g.fillRect(-62, -70, 124, 146); g.strokeRect(-62, -70, 124, 146);
    g.save(); g.beginPath(); g.rect(-52, -60, 104, 104); g.clip();
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#9fd8ff'; g.fillRect(-52, -60 + i * 13, 104, 13); }
    const pose = kind === 'good' ? 'penguin_pose' : kind === 'blink' ? 'penguin_blink' : 'penguin_idle';
    if (kind === 'blur') g.globalAlpha = 0.55;
    [-30, 0, 30].forEach((px, i) => spr(g, pose, px + (kind === 'blur' ? 4 : 0), 44, { scale: 0.22 }));
    if (kind === 'blur') { g.globalAlpha = 0.45; [-30, 0, 30].forEach(px => spr(g, pose, px - 4, 44, { scale: 0.22 })); }
    g.restore();
    g.globalAlpha = 1;
    if (kind === 'good') star(g, 44, 62, 9, '#ffd84a');
    g.restore();
  }

  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_photo'); if (bg) g.drawImage(bg, 0, 0, W, H);
    // 写真を干すひも
    g.strokeStyle = '#6b4a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(420, 60); g.quadraticCurveTo(840, 110, 1270, 60); g.stroke();
    S.photos.forEach((p, i) => {
      const k = clamp((beat - p.t) / 1.0);
      const slot = S.photos.length - 1 - i;
      const tx = 1180 - slot * 120, ty = 150 + Math.sin(slot) * 6;
      const x = lerp(CAM[0] + 40, tx, E.outQ(k)), y = lerp(CAM[1] - 160, ty, E.outQ(k)) - Math.sin(k * Math.PI) * 120;
      drawPhoto(g, x, y, lerp(0.4, 0.75, k), p.kind, p.rot + (1 - k) * 2);
      if (k >= 1) { g.fillStyle = '#c9a063'; g.fillRect(tx - 6, ty - 82, 12, 18); }
    });
    // ペンギンたち
    const ss = beat - S.shotAt, bl = beat - S.blinkAt, rd = beat - S.readyAt;
    PENG.forEach((x, i) => {
      let pose = 'penguin_idle', sy = 1 - 0.035 * Math.abs(Math.sin(beat * Math.PI + i * 0.4)), rot = Math.sin(beat * Math.PI / 2 + i) * 0.03, yo = 0;
      if (bl >= 0 && bl < 0.8) { pose = 'penguin_blink'; rot = Math.sin(bl * 30) * 0.05; }
      else if (ss >= 0 && ss < 0.8 && S.shotRes !== 'empty') { pose = S.shotRes === 'just' ? 'penguin_pose' : 'penguin_idle'; sy = 1.04; yo = -Math.sin(clamp(ss / 0.4) * Math.PI) * 18; }
      else if (rd >= 0 && rd < 1.2) { sy = 0.95; rot = 0; }  // 「の」で身がまえる
      spr(g, pose, x, 610 + yo, { scale: 0.78, sy, rot });
    });
    // シロクマの写真屋さんとカメラ
    const cs = beat - S.countAt, sn = beat - S.sneezeAt, hs = beat - S.haiAt;
    let bp = 'bear_count', bsy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI));
    const it = beat - S.itchAt;
    if (sn >= 0 && sn < 1.0) { bp = 'bear_sneeze'; bsy = 1 + 0.05 * Math.sin(sn * 25); }
    else if (it >= 0 && it < 1.6) { bp = 'bear_sneeze'; bsy = 1 + 0.03 * Math.sin(it * 40); }
    else if (hs >= 0 && hs < 0.6) bp = 'bear_hai';
    else if (cs >= 0 && cs < 0.3) bsy = 1.04;
    spr(g, bp, BEAR[0], BEAR[1], { scale: 1.0, sy: bsy });
    spr(g, 'camera', CAM[0], CAM[1], { scale: 1.0 });
    // フラッシュの光
    if (ss >= 0 && ss < 0.3) { g.save(); g.globalCompositeOperation = 'lighter'; const a = 1 - ss / 0.3; const gr = g.createRadialGradient(CAM[0] + 50, CAM[1] - 150, 0, CAM[0] + 50, CAM[1] - 150, 160); gr.addColorStop(0, `rgba(255,255,230,${a})`); gr.addColorStop(1, 'rgba(255,255,230,0)'); g.fillStyle = gr; g.fillRect(CAM[0] - 120, CAM[1] - 320, 340, 340); g.restore(); }
    // 数のランプ(いち・に・の・さん)
    for (let i = 0; i < 4; i++) {
      const on = beat < (S.countEnd || 0) && !(sn >= 0 && sn < 1.2) && (i < S.countN || (i === 3 && hs >= 0));
      const x = CAM[0] - 45 + i * 30, y = CAM[1] - 228;
      g.fillStyle = on ? (i === 3 ? '#ff5c5c' : '#ffd84a') : 'rgba(40,30,60,0.5)';
      g.strokeStyle = '#2b2350'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.stroke();
    }
    // ふきだし
    for (const b of S.bubbles) {
      const k = (beat - b.t) / 1.0;
      const sc = E.outBack(clamp(k * 5)) * (1 - E.inQ(clamp((k - 0.6) * 2.5)));
      if (sc <= 0) continue;
      g.save(); g.translate(BEAR[0] + 60, 330 - k * 24); g.scale(sc, sc);
      const w = b.big ? 230 : b.ha ? 170 : 120;
      g.fillStyle = b.big || b.ha ? '#ffc8dc' : '#fff'; g.strokeStyle = b.ha ? '#d0306a' : '#2b2350'; g.lineWidth = 4;
      rrect(g, -w / 2, -28, w, 56, 24); g.fill(); g.stroke();
      txt(g, b.s, 0, 1, { size: b.big ? 28 : 30, color: '#2b2350' });
      g.restore();
    }
  };
  return G;
}
