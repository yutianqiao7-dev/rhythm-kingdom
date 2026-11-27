// =====================================================================
//  ミニゲーム3:ニワトリ合唱団
//  指揮者のオンドリが1小節歌う → つぎの小節でみんなと同じリズムで歌いかえす
// =====================================================================
'use strict';
function Chorus() {
  const TONES = { C: [72, 76, 79, 84], Am: [69, 72, 76, 81], F: [69, 72, 77, 81], G: [67, 71, 74, 79] };
  // [拍の位置, 和音の何番目の音, 長い音か]
  const PATS = {
    p1: [[0, 0], [1, 1], [2, 2, 1]],
    p2: [[0, 0], [1, 1], [2, 2], [3, 3, 1]],
    p3: [[0, 0], [0.5, 0], [1, 1], [2, 2, 1]],
    p4: [[0, 2], [1, 1], [1.5, 1], [2, 0, 1]],
    p5: [[0, 0], [2, 2], [2.5, 3, 1]],
    p6: [[0.5, 1], [1.5, 2], [2.5, 3, 1]],
    p7: [[0, 0], [0.5, 1], [1, 2], [1.5, 1], [2, 3, 1]],
    p8: [[0, 3], [1.5, 2], [3, 0, 1]],
    p9: [[0, 0], [0.75, 1], [1.5, 2], [2.5, 3, 1]],
    p10: [[0, 0], [1, 1], [2, 2], [2.5, 2], [3, 3, 1]],
  };
  const G = {
    id: 'chorus', title: 'ニワトリ合唱団', keys: 'A', color: '#ff7a7a',
    images: ['bg_chorus', 'hen_idle', 'hen_sing', 'hen_oops', 'rooster_idle', 'rooster_sing', 'rooster_glare'],
    song: songChorus, practiceSong: practiceChorus,
    desc: ['指揮者のオンドリが歌ったら', 'つぎの小節で 同じリズムで歌いかえそう', 'みんなの声にあわせてね'],
    comments: {
      easy: ['ゆっくりのリズムで ずれちゃったね。', 'ゆったりしたリズムは ばっちり!'],
      quick: ['こまかいリズムが むずかしかったね。', 'こまかいリズムも きれいにそろったね!'],
      off: ['うら拍のリズムに 気をつけて!', 'うら拍のリズムも かんぺき!'],
    },
  };
  const TAG = { p1: 'easy', p2: 'easy', p3: 'quick', p4: 'quick', p5: 'easy', p6: 'off', p7: 'quick', p8: 'off', p9: 'off', p10: 'quick' };
  let S;
  G.reset = (play) => {
    S = { leadAt: -99, leadLong: false, meAt: -99, meRes: 'just', oopsAt: -99, glareAt: -99, npcAt: -99, bubbles: [], phase: [], leadBar: -99 };
    G.S = S;
  };
  function pair(play, bar, name, chordFn) {
    const pat = PATS[name], ch = chordFn(bar), tones = TONES[ch] || TONES.C;
    const b0 = bar * 4, b1 = (bar + 1) * 4;
    S.phase.push({ call: b0, resp: b1 });
    pat.forEach(([o, deg, long], i) => {
      const m = tones[deg], len = long ? 0.32 : 0.12, vowel = long ? 'e' : 'o';
      play.sfx(b0 + o, 'hen_lead', { m: m - 12, len, vowel });
      play.at(b0 + o, () => { S.leadAt = b0 + o; S.leadLong = !!long; S.bubbles.push({ who: 'R', t: b0 + o, s: long ? 'コケー!' : 'コッ' }); });
      play.sfx(b1 + o, 'hen_choir', { m, len: long ? 0.35 : 0.13 });
      play.at(b1 + o, () => { S.npcAt = b1 + o; S.bubbles.push({ who: 'N', t: b1 + o, s: long ? 'コケー!' : 'コッ' }); });
      play.expect(b1 + o, 'A', TAG[name], null, { m, len, vowel, long });
    });
  }
  const practiceChord = bar => ['C', 'Am', 'F', 'G'][Math.floor((((bar % 8) + 8) % 8) / 2)];
  G.chart = (play) => {
    const list = ['p1', 'p1', 'p2', 'p2', 'p3', 'p4', 'p3', 'p5', 'p7', 'p6', 'p4', 'p8', 'p1', 'p5', 'p6', 'p3', 'p8', 'p7', 'p9', 'p10'];
    list.forEach((n, k) => pair(play, 4 + k * 2, n, chorusChord));
  };
  G.practice = [
    { text: 'オンドリのまねをして 歌いかえそう!', sub: '「コッ コッ コケー!」→ つぎの小節で 同じリズム', pat: (p, b) => pair(p, b / 4, 'p1', practiceChord), need: 2, bars: 2, gap: 0, align: 2 },
    { text: 'こまかいリズムも!', sub: '「ココッ コッ コケー!」', pat: (p, b) => pair(p, b / 4, 'p3', practiceChord), need: 2, bars: 2, gap: 0, align: 2 },
    { text: 'うら拍で 歌うよ!', sub: '「ン コッ ン コッ ン コケー!」', pat: (p, b) => pair(p, b / 4, 'p6', practiceChord), need: 2, bars: 2, gap: 0, align: 2 },
  ];
  G.remix = (play, a, z) => {
    const list = ['p2', 'p3', 'p6', 'p7'];
    for (let b = a, k = 0; b + 1 < z; b += 2, k++) pair(play, b, list[k % list.length], remixChorusChord);
  };
  G.onHit = (play, h, res) => {
    S.meAt = play.beat; S.meRes = res;
    AU.play('hen_me', 0, { m: h.m, len: h.len, vowel: h.vowel, good: res === 'just' });
    S.bubbles.push({ who: 'M', t: play.beat, s: h.long ? 'コケー!' : 'コッ', good: res === 'just' });
    play.parts.add({ x: 1010 + rnd(-30, 30), y: 300, vx: rnd(-40, 40), vy: -160, kind: 'note', size: 20, color: res === 'just' ? '#ffd84a' : '#cfcfcf', life: 1.1, g: -20 });
    if (res === 'just' && h.long) play.parts.burst(1010, 330, 8, { colors: ['#ffd84a', '#fff', '#ff7aa8'], kind: 'star', g: 100, speedMax: 300 });
  };
  G.onMiss = (play, h) => {
    S.oopsAt = play.beat; S.glareAt = play.beat;
    AU.play('rooster_tsk', AU.ctx.currentTime + 0.05);
  };
  G.onEmpty = (play) => {
    S.oopsAt = play.beat; S.meAt = play.beat; S.meRes = 'empty';
    AU.play('hen_squawk');
    S.bubbles.push({ who: 'M', t: play.beat, s: 'ケッ?', good: false });
  };
  G.update = (play) => {
    S.bubbles = S.bubbles.filter(b => play.beat - b.t < 0.8);
  };
  G.draw = (g, play) => {
    const beat = play.beat;
    const bg = IMG.get('bg_chorus'); if (bg) g.drawImage(bg, 0, 0, W, H);
    // いま歌っている側にスポットライト
    const cur = S.phase.find(p => beat >= p.call - 0.2 && beat < p.resp + 4 - 0.2);
    const callSide = cur && beat < cur.resp - 0.1;
    const respSide = cur && beat >= cur.resp - 0.1;
    g.save();
    g.fillStyle = 'rgba(20,10,40,0.28)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const spot = (x, a) => {
      const gr = g.createRadialGradient(x, 560, 20, x, 560, 260);
      gr.addColorStop(0, `rgba(255,240,190,${0.35 * a})`); gr.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 60, 0); g.lineTo(x + 60, 0); g.lineTo(x + 230, 640); g.lineTo(x - 230, 640); g.closePath(); g.fill();
    };
    spot(240, callSide ? 1 : 0.25);
    spot(790, respSide ? 1 : 0.25);
    g.restore();

    // オンドリ(指揮者)
    const ls = beat - S.leadAt, gl = beat - S.glareAt;
    let rp = 'rooster_idle', rsy = 1 - 0.03 * Math.abs(Math.sin(beat * Math.PI)), rrot = Math.sin(beat * Math.PI / 2) * 0.03;
    if (gl >= 0 && gl < 1.0) { rp = 'rooster_glare'; rrot = 0; }
    else if (ls >= 0 && ls < (S.leadLong ? 0.6 : 0.3)) { rp = 'rooster_sing'; rsy = 1.04; }
    // 台
    g.fillStyle = '#8a4b2a'; g.strokeStyle = '#2b2350'; g.lineWidth = 5;
    rrect(g, 140, 590, 200, 60, 10); g.fill(); g.stroke();
    g.fillStyle = '#b8683e'; rrect(g, 130, 578, 220, 22, 8); g.fill(); g.stroke();
    spr(g, rp, 240, 588, { scale: 0.68, sy: rsy, rot: rrot });

    // メンドリたち(2羽はお手本、右はあなた)
    const hens = [[580, 'N'], [790, 'N'], [1010, 'M']];
    hens.forEach(([x, who], i) => {
      let pose = 'hen_idle', sy = 1 - 0.035 * Math.abs(Math.sin(beat * Math.PI + i * 0.3)), rot = 0, yoff = 0;
      if (who === 'N') {
        const ns = beat - S.npcAt;
        if (ns >= 0 && ns < 0.28) { pose = 'hen_sing'; sy = 1.05; }
      } else {
        const ms = beat - S.meAt, os = beat - S.oopsAt;
        if (os >= 0 && os < 0.7) { pose = 'hen_oops'; rot = Math.sin(os * 30) * 0.04; }
        else if (ms >= 0 && ms < 0.28) { pose = 'hen_sing'; sy = 1.06; yoff = -6; }
      }
      spr(g, pose, x, 620 + yoff, { scale: 0.62, sy, rot });
      if (who === 'M') {
        // 「あなた」の目印
        const by = 338 + Math.sin(beat * Math.PI) * 6;
        g.fillStyle = '#ffd84a'; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(x - 14, by); g.lineTo(x + 14, by); g.lineTo(x, by + 18); g.closePath(); g.fill(); g.stroke();
        txt(g, 'あなた', x, by - 22, { size: 24, color: '#fff', stroke: '#2b2350', sw: 6 });
      }
    });
    // ふきだし
    for (const b of S.bubbles) {
      const k = (beat - b.t) / 0.8;
      const x = b.who === 'R' ? 330 : b.who === 'M' ? 1080 : 690, y = b.who === 'R' ? 300 : 330;
      const sc = E.outBack(clamp(k * 5)) * (1 - E.inQ(clamp((k - 0.6) * 2.5)));
      if (sc <= 0) continue;
      g.save(); g.translate(x, y - k * 30); g.scale(sc, sc);
      const col = b.who === 'M' ? (b.good === false ? '#d8d8d8' : '#fff6a8') : '#fff';
      g.fillStyle = col; g.strokeStyle = '#2b2350'; g.lineWidth = 4;
      rrect(g, -58, -26, 116, 52, 22); g.fill(); g.stroke();
      txt(g, b.s, 0, 1, { size: 26, color: '#2b2350' });
      g.restore();
    }
  };
  return G;
}
