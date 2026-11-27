// =====================================================================
//  タイトル・ゲーム選択・タイミング調整の画面
// =====================================================================
'use strict';
const GAME_LIST = [Bakery, Rally, Chorus, Ninja, Remix, Frog, Photo, Mochi, Crab, Remix2];
const THUMB = {
  bakery: { bg: 'bg_bakery', ch: 'kitten_up', s: 0.42, y: 300 },
  rally: { bg: 'bg_rally', ch: 'robot_swing', s: 0.42, y: 290 },
  chorus: { bg: 'bg_chorus', ch: 'hen_sing', s: 0.45, y: 300 },
  ninja: { bg: 'bg_ninja', ch: 'ninja_both', s: 0.68, y: 300 },
  remix: { bg: null, ch: null },
  frog: { bg: 'bg_frog', ch: 'frog_jump', s: 0.8, y: 300 },
  photo: { bg: 'bg_photo', ch: 'penguin_pose', s: 0.82, y: 300 },
  mochi: { bg: 'bg_mochi', ch: 'rabbit_down', s: 0.62, y: 300 },
  crab: { bg: 'bg_crab', ch: 'student_step', s: 0.95, y: 300 },
  remix2: { bg: null, ch: null, group: ['frog_jump', 'penguin_pose', 'rabbit_up', 'student_step'], gs: [0.42, 0.4, 0.3, 0.5] },
};
const MENU_IMAGES = ['bg_bakery', 'bg_rally', 'bg_chorus', 'bg_ninja', 'kitten_up', 'robot_swing', 'robot_ready', 'hen_sing', 'hen_idle', 'ninja_both', 'ninja_idle', 'alien_cheer', 'rooster_sing', 'bread', 'ball_star', 'bg_frog', 'bg_photo', 'bg_mochi', 'bg_crab', 'frog_jump', 'frog_idle', 'penguin_pose', 'penguin_idle', 'rabbit_down', 'rabbit_up', 'student_step', 'student_idle', 'teacher_idle', 'bear_hai'];

// タイトル曲(タイトルと選択画面で流しっぱなし)
const TitleMusic = {
  player: null, clock: null,
  async start() {
    if (this.player) return;
    const r = await App.getBuffer('title', songTitle, true);
    if (this.player) return;
    const t0 = AU.ctx.currentTime + 0.1;
    this.player = AU.playBuffer(r.buf, t0, { loop: true, gain: 0.8 });
    this.clock = new Clock(112, t0, 0);
    setTimeout(() => App.prefetch(), 1500);
  },
  stop() { if (this.player) { this.player.stop(); this.player = null; } },
  beat() { if (!this.clock) return App.time * 112 / 60; const b = this.clock.beatAt(AU.now()); return b < 0 ? 0 : b; },
};

// ---------------------------------------------------------------------
class TitleScene {
  constructor() { this.t = 0; this.started = false; this.parts = new Particles(); }
  async enter() { await IMG.load(MENU_IMAGES); this.ready = true; if (AU.ctx && AU.ctx.state === 'running') this.startMusic(); }
  startMusic() { if (this.started) return; this.started = true; TitleMusic.start(); }
  input(k) {
    if (DEBUG.play) { const f = GAME_LIST.find(f => f().id === DEBUG.play); App.go(new PlayScene(f(), DEBUG.mode || 'main')); return; }
    if (!this.started) { this.startMusic(); AU.play('ui_ok'); return; }
    if (k === 'A' || k === 'TAP') { AU.play('ui_ok'); App.go(new SelectScene()); }
  }
  update(dt) {
    this.t += dt; this.parts.update(dt);
    const b = TitleMusic.beat();
    if (this.started && Math.floor(b) !== Math.floor(this.lb ?? b)) {
      if (Math.floor(b) % 2 === 0) this.parts.add({ x: rnd(100, W - 100), y: H + 20, vy: -rnd(120, 220), vx: rnd(-30, 30), kind: 'note', size: rnd(14, 24), color: ['#ff7aa8', '#7be3ff', '#ffd84a', '#8be38a'][Math.floor(rnd(0, 4))], life: 4, g: 0, drag: 0 });
    }
    this.lb = b;
  }
  draw(g) {
    const b = TitleMusic.beat(), t = this.t;
    drawSunburst(g, t, '#ffe28a', '#ffd25e');
    this.parts.draw(g);
    // パレード
    const chars = [['kitten_up', 0.4], ['robot_ready', 0.4], ['hen_idle', 0.42], ['ninja_idle', 0.62], ['frog_idle', 0.5], ['penguin_idle', 0.5], ['rabbit_up', 0.52], ['student_idle', 0.6], ['alien_cheer', 0.36], ['rooster_sing', 0.34]];
    g.fillStyle = '#8be38a'; g.fillRect(0, 610, W, 110);
    g.fillStyle = '#6cc96b'; for (let x = -((t * 40) % 80); x < W; x += 80) { g.beginPath(); g.arc(x, 612, 42, Math.PI, 0); g.fill(); }
    g.strokeStyle = '#2b2350'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 612); g.lineTo(W, 612); g.stroke();
    chars.forEach(([n, s], i) => {
      const x = 70 + i * 126;
      const hop = Math.abs(Math.sin((b + i * 0.5) * Math.PI));
      spr(g, n, x, 640 - hop * 26, { scale: s * 0.8, sy: 1 - (1 - hop) * 0.06 });
    });
    // ロゴ
    drawLogo(g, W / 2, 230, b, 1);
    const a = this.started ? 0.55 + 0.45 * Math.sin(t * 5) : 1;
    txt(g, this.started ? 'スペース / クリックで スタート' : 'クリック または スペースキーで はじめる', W / 2, 470, { size: 34, color: '#fff', stroke: '#2b2350', sw: 10, alpha: a });
    txt(g, '音が出ます。音量に気をつけてね', W / 2, 530, { size: 20, color: '#7a4a20', weight: 800 });
  }
}
function drawSunburst(g, t, c1, c2) {
  g.fillStyle = c1; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, 260); g.rotate(t * 0.08); g.fillStyle = c2;
  for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1400, i * Math.PI / 8, i * Math.PI / 8 + Math.PI / 16); g.closePath(); g.fill(); }
  g.restore();
}
function drawLogo(g, x, y, beat, scale) {
  const chars = ['リ', 'ズ', 'ム', '王', '国'];
  const cols = ['#ff5c8a', '#ff9b3d', '#3dc2ff', '#ffd84a', '#7ad66b'];
  g.save(); g.translate(x, y); g.scale(scale, scale);
  // 王冠
  const cb = Math.abs(Math.sin(beat * Math.PI)) * 8;
  g.save(); g.translate(150, -120 - cb); g.rotate(0.15);
  g.fillStyle = '#ffd84a'; g.strokeStyle = '#2b2350'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(-50, 30); g.lineTo(-55, -20); g.lineTo(-25, 5); g.lineTo(0, -32); g.lineTo(25, 5); g.lineTo(55, -20); g.lineTo(50, 30); g.closePath(); g.fill(); g.stroke();
  for (const [cx, col] of [[-28, '#ff5c8a'], [0, '#3dc2ff'], [28, '#7ad66b']]) { g.fillStyle = col; g.beginPath(); g.arc(cx, 16, 7, 0, 7); g.fill(); g.stroke(); }
  g.restore();
  chars.forEach((c, i) => {
    const ph = beat - i * 0.12;
    const hop = Math.pow(Math.abs(Math.sin(ph * Math.PI)), 2);
    const cx = (i - 2) * 132, cy = -hop * 18;
    g.save(); g.translate(cx, cy); g.rotate(Math.sin(ph * Math.PI) * 0.06);
    txt(g, c, 0, 0, { size: 132, color: cols[i], stroke: '#2b2350', sw: 22, font: FONT2, weight: 400, shadow: 'rgba(43,35,80,0.35)', shOff: 8 });
    g.restore();
  });
  txt(g, 'RHYTHM KINGDOM', 0, 108, { size: 34, color: '#fff', stroke: '#2b2350', sw: 9, font: FONT2, weight: 400 });
  g.restore();
}

// ---------------------------------------------------------------------
class SelectScene {
  constructor(focusId) {
    this.games = GAME_LIST.map(f => f());
    this.sel = Math.max(0, this.games.findIndex(g => g.id === focusId));
    this.view = this.sel; this.t = 0; this.menu = null; this.menuSel = 0; this.row = 0;
  }
  async enter() { await IMG.load(MENU_IMAGES); TitleMusic.start(); }
  input(k, ts, info) {
    if (this.menu) return this.menuInput(k, info);
    if (k === 'TAP') {
      // カードをタップ
      if (info.y > H - 92 && info.x > W - 320) { this.openSettings(); return; }
      for (let i = 0; i < this.games.length; i++) {
        const c = this.cardRect(i);
        if (info.x > c.x && info.x < c.x + c.w && info.y > c.y && info.y < c.y + c.h) {
          if (i === this.sel) this.choose(); else { this.sel = i; AU.play('ui_move'); }
          return;
        }
      }
      return;
    }
    if (k === 'L') { this.sel = (this.sel + this.games.length - 1) % this.games.length; AU.play('ui_move'); }
    if (k === 'R') { this.sel = (this.sel + 1) % this.games.length; AU.play('ui_move'); }
    if (k === 'D') { this.row = 1; AU.play('ui_move'); }
    if (k === 'U') { this.row = 0; AU.play('ui_move'); }
    if (k === 'A') { if (this.row === 1) this.openSettings(); else this.choose(); }
    if (k === 'ESC') { AU.play('ui_back'); App.go(new TitleScene()); }
  }
  openSettings() { AU.play('ui_ok'); App.go(new SettingsScene()); }
  choose() {
    AU.play('ui_ok');
    const g = this.games[this.sel];
    this.menu = g.noPractice ? [{ label: 'スタート!', fn: () => this.start(g, 'main') }]
      : [{ label: 'れんしゅうから', fn: () => this.start(g, 'practice') }, { label: 'いきなり本番', fn: () => this.start(g, 'main') }];
    this.menu.push({ label: 'もどる', fn: () => { this.menu = null; AU.play('ui_back'); } });
    this.menuSel = 0; this.menuT = 0;
  }
  menuInput(k, info) {
    if (k === 'U' || k === 'L') { this.menuSel = (this.menuSel + this.menu.length - 1) % this.menu.length; AU.play('ui_move'); }
    if (k === 'D' || k === 'R') { this.menuSel = (this.menuSel + 1) % this.menu.length; AU.play('ui_move'); }
    if (k === 'ESC') { this.menu = null; AU.play('ui_back'); return; }
    if (k === 'TAP') {
      let hit = -1;
      this.menu.forEach((m, i) => { const y = 330 + i * 92; if (info.x > W / 2 - 220 && info.x < W / 2 + 220 && info.y > y - 36 && info.y < y + 36) hit = i; });
      if (hit < 0) { this.menu = null; AU.play('ui_back'); return; }
      this.menuSel = hit; k = 'A';
    }
    if (k === 'A') this.menu[this.menuSel].fn();
  }
  start(g, mode) {
    AU.play('ui_ok');
    TitleMusic.stop();
    App.go(new PlayScene(GAME_LIST[this.sel](), mode));
  }
  cardRect(i) {
    const d = i - this.view;
    const cx = W / 2 + d * 410, sc = 1 - Math.min(1, Math.abs(d)) * 0.2;
    const w = 380 * sc, h = 400 * sc;
    return { x: cx - w / 2, y: 330 - h / 2, w, h, sc, d };
  }
  update(dt) {
    this.t += dt;
    this.view = lerp(this.view, this.sel, 1 - Math.exp(-dt * 12));
    if (this.menu) this.menuT += dt;
  }
  draw(g) {
    const b = TitleMusic.beat();
    stripes(g, this.t * 0.6, '#ffefd0', '#ffe3b0', -0.35, 60);
    g.fillStyle = '#2b2350'; g.fillRect(0, 0, W, 96);
    txt(g, 'あそぶゲームをえらんでね', W / 2, 50, { size: 40, color: '#fff' });
    const order = this.games.map((_, i) => i).sort((a, b2) => Math.abs(b2 - this.view) - Math.abs(a - this.view));
    // えらんでいるカードの後ろの光
    if (this.row === 0) { const c = this.cardRect(this.sel); g.save(); g.translate(c.x + c.w / 2, c.y + c.h / 2); g.rotate(this.t * 0.6); g.fillStyle = 'rgba(255,255,255,0.55)'; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 330, k * Math.PI / 6, k * Math.PI / 6 + 0.18); g.fill(); } g.restore(); }
    for (const i of order) this.drawCard(g, i, b);
    // 下の案内
    const sel = this.row === 1;
    panel(g, W - 310, H - 84, 290, 62, { fill: sel ? '#ffd84a' : '#fff6e5', r: 18, lw: 4 });
    txt(g, '⚙ タイミング調整', W - 165, H - 53, { size: 26, color: '#2b2350' });
    txt(g, '← → でえらぶ   スペースで決定   ↓ 設定', 420, H - 50, { size: 24, color: '#7a4a20', weight: 800 });
    if (this.menu) this.drawMenu(g);
  }
  drawCard(g, i, beat) {
    const gm = this.games[i], c = this.cardRect(i), isSel = i === this.sel && this.row === 0;
    const bob = isSel ? Math.sin(this.t * 4) * 6 : 0;
    g.save(); g.translate(c.x + c.w / 2, c.y + c.h / 2 + bob); g.scale(c.sc, c.sc);
    const w = 380, h = 400;
    panel(g, -w / 2, -h / 2, w, h, { fill: gm.color, lw: 7 });
    // サムネイル
    g.save(); rrect(g, -w / 2 + 16, -h / 2 + 16, w - 32, 220, 16); g.clip();
    const th = THUMB[gm.id];
    if (th.bg && IMG.get(th.bg)) g.drawImage(IMG.get(th.bg), -w / 2 + 16 - 60, -h / 2 + 16, 470, 264);
    else { stripes(g, this.t, '#ff7aa8', '#ff9bbd', -0.4, 30); }
    if (th.ch) { const hop = Math.abs(Math.sin(beat * Math.PI)); spr(g, th.ch, 0, -h / 2 + 236 - hop * (isSel ? 14 : 0), { scale: th.s }); }
    else {
      const grp = th.group || ['kitten_up', 'robot_swing', 'hen_sing', 'ninja_both'];
      grp.forEach((n, k) => { const hop = Math.abs(Math.sin((beat + k * 0.25) * Math.PI)); spr(g, n, -120 + k * 80, -h / 2 + 236 - hop * 12, { scale: th.gs ? th.gs[k] : 0.24 }); });
    }
    g.restore();
    g.lineWidth = 5; g.strokeStyle = '#2b2350'; rrect(g, -w / 2 + 16, -h / 2 + 16, w - 32, 220, 16); g.stroke();
    txt(g, gm.title, 0, 80, { size: gm.title.length > 8 ? 30 : 38, color: '#fff', stroke: '#2b2350', sw: 9 });
    // ベスト
    const best = Save.data.best[gm.id];
    if (best) {
      const R = RANKS[best.rank] || RANKS[0];
      txt(g, `ベスト ${best.score}てん`, -40, 140, { size: 24, color: '#2b2350', weight: 900 });
      g.fillStyle = R.color; g.strokeStyle = '#2b2350'; g.lineWidth = 4; rrect(g, 50, 122, 120, 36, 18); g.fill(); g.stroke();
      txt(g, R.label.replace('!', ''), 110, 141, { size: 17, color: '#fff', stroke: '#2b2350', sw: 4 });
      if (best.medal) { g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(150, -150, 30, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); star(g, 150, -150, 18, '#fff', '#2b2350'); }
    } else txt(g, 'まだあそんでいない', 0, 140, { size: 22, color: '#2b2350', weight: 800, alpha: 0.7 });
    g.restore();
  }
  drawMenu(g) {
    const gm = this.games[this.sel];
    g.fillStyle = 'rgba(43,35,80,0.6)'; g.fillRect(0, 0, W, H);
    const k = E.outBack(clamp(this.menuT * 4));
    g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2, -H / 2);
    panel(g, W / 2 - 330, 110, 660, 520, { fill: '#fff6e5' });
    txt(g, gm.title, W / 2, 160, { size: 40, color: '#2b2350' });
    gm.desc.forEach((d, i) => txt(g, d, W / 2, 210 + i * 30, { size: 22, color: '#7a4a20', weight: 800 }));
    this.menu.forEach((m, i) => {
      const y = 330 + i * 92 + (gm.desc.length > 2 ? 10 : 0), sel = i === this.menuSel;
      panel(g, W / 2 - 220, y - 36, 440, 72, { fill: sel ? '#ffd84a' : '#fff', r: 22, lw: 5 });
      txt(g, (sel ? '▶ ' : '') + m.label, W / 2, y, { size: 32, color: '#2b2350' });
    });
    txt(g, gm.id === 'remix' ? 'そうさ:スペース(忍者のところだけ ← →)' : gm.id === 'remix2' ? 'そうさ:スペース(カニのところだけ ← →)' : gm.keys === 'LR' ? 'そうさ:← → キー(画面の左右タップ)' : 'そうさ:スペースキー(画面タップ)', W / 2, 600, { size: 20, color: '#2b2350', weight: 800 });
    g.restore();
  }
}

// ---------------------------------------------------------------------
//  タイミング調整:メトロノームに合わせてたたくと、ずれを測って直す
// ---------------------------------------------------------------------
class SettingsScene {
  constructor() { this.t = 0; this.taps = []; this.sel = 0; this.parts = new Particles(); }
  enter() {
    TitleMusic.stop();
    AU.init();
    this.bpm = 100; this.spb = 0.6;
    this.t0 = AU.ctx.currentTime + 0.5;
    this.scheduled = 0;
    this.offset = Save.data.offset || 0;
  }
  leave() { this.stopped = true; }
  update(dt) {
    this.t += dt; this.parts.update(dt);
    if (this.stopped) return;
    const now = AU.ctx.currentTime;
    while (this.t0 + this.scheduled * this.spb < now + 0.3) {
      const k = this.scheduled;
      AU.play('metro', this.t0 + k * this.spb, { hi: k % 4 === 0 });
      this.scheduled++;
    }
  }
  input(k, ts, info) {
    if (k === 'ESC') { this.finish(); return; }
    if (k === 'U') { this.sel = (this.sel + 2) % 3; AU.play('ui_move'); return; }
    if (k === 'D') { this.sel = (this.sel + 1) % 3; AU.play('ui_move'); return; }
    if (k === 'TAP') {
      if (info.y > 470 && info.y < 540) { this.sel = 1; if (info.x < W / 2) k = 'L'; else k = 'R'; }
      else if (info.y > 560 && info.y < 630) { this.sel = 2; k = 'A'; }
      else if (info.y < 120) { this.finish(); return; }
      else { this.sel = 0; k = 'A'; }
    }
    if (this.sel === 0 && (k === 'A')) {
      const heard = AU.perfToAudio(ts);
      const n = Math.round((heard - this.t0) / this.spb);
      const d = (heard - (this.t0 + n * this.spb)) * 1000;
      if (Math.abs(d) < 250) { this.taps.push(d); if (this.taps.length > 16) this.taps.shift(); }
      this.parts.ring(W / 2, 300, { size: 100, color: '#ff7a3d' });
      if (this.taps.length >= 6) {
        const s = this.taps.slice().sort((a, b) => a - b);
        const mid = s.slice(Math.floor(s.length * 0.2), Math.ceil(s.length * 0.8));
        this.offset = Math.round(mid.reduce((a, b) => a + b, 0) / mid.length);
      }
      return;
    }
    if (this.sel === 1) {
      if (k === 'L') { this.offset -= 5; AU.play('ui_move'); }
      if (k === 'R') { this.offset += 5; AU.play('ui_move'); }
      if (k === 'A') { this.offset = 0; this.taps = []; AU.play('ui_back'); }
      return;
    }
    if (this.sel === 2 && k === 'A') { Save.data.showJudge = !Save.data.showJudge; Save.save(); AU.play('ui_ok'); }
  }
  finish() {
    Save.data.offset = this.offset; Save.save();
    AU.play('ui_ok'); App.go(new SelectScene());
  }
  draw(g) {
    stripes(g, this.t * 0.5, '#e6f4ff', '#d4ecff', -0.35, 60);
    g.fillStyle = '#2b2350'; g.fillRect(0, 0, W, 96);
    txt(g, 'タイミング調整', W / 2, 50, { size: 40, color: '#fff' });
    // メトロノーム
    const now = AU.now();
    const ph = ((now - this.t0) / this.spb);
    const k = ((ph % 1) + 1) % 1;
    const beatN = Math.floor(ph);
    panel(g, W / 2 - 360, 130, 720, 300, { fill: this.sel === 0 ? '#fff' : '#f4f4f4' });
    const pulse = Math.pow(1 - k, 3);
    g.fillStyle = beatN % 4 === 0 ? '#ff7a3d' : '#3dc2ff';
    g.beginPath(); g.arc(W / 2, 300, 50 + pulse * 22, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b2350'; g.stroke();
    for (let i = 0; i < 4; i++) { g.fillStyle = i === ((beatN % 4) + 4) % 4 ? '#ffd84a' : '#ddd'; g.beginPath(); g.arc(W / 2 - 90 + i * 60, 390, 14, 0, 7); g.fill(); g.stroke(); }
    this.parts.draw(g);
    txt(g, 'カチッという音に あわせて スペース(タップ)を何回かおしてね', W / 2, 170, { size: 24, color: '#2b2350', weight: 800 });
    txt(g, this.taps.length < 6 ? `あと ${6 - this.taps.length} 回…` : '測れたよ!', W / 2, 215, { size: 26, color: '#ff7a3d' });
    // ずれの値
    const s1 = this.sel === 1;
    panel(g, W / 2 - 360, 470, 720, 70, { fill: s1 ? '#ffd84a' : '#fff6e5', r: 20, lw: 5 });
    txt(g, `◀  ずれのほせい: ${this.offset > 0 ? '+' : ''}${this.offset} ミリ秒  ▶`, W / 2, 505, { size: 28, color: '#2b2350' });
    const s2 = this.sel === 2;
    panel(g, W / 2 - 360, 560, 720, 70, { fill: s2 ? '#ffd84a' : '#fff6e5', r: 20, lw: 5 });
    txt(g, `本番でも判定を表示: ${Save.data.showJudge ? 'する' : 'しない'}`, W / 2, 595, { size: 28, color: '#2b2350' });
    txt(g, '↑↓ でえらぶ / ←→ で ずれを手直し / Esc で保存してもどる', W / 2, H - 40, { size: 22, color: '#2b2350', weight: 800 });
    txt(g, '(+ はおくれぎみ、− ははやめ。ゲームの判定にそのまま使います)', W / 2, 450, { size: 18, color: '#555', weight: 700 });
  }
}
