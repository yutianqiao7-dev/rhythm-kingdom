// =====================================================================
//  ゲームの心臓部:時間合わせ・入力・判定・画面の切り替え
// =====================================================================
'use strict';

const SAVE_KEY = 'rhythm-kingdom-v1';
// テスト用: ?play=bakery&mode=main&auto=1 で直接遊ぶ/自動でたたく
const DEBUG = Object.fromEntries(new URLSearchParams(location.search));
const Save = {
  data: { offset: 0, best: {}, musicVol: 0.9, sfxVol: 1.0, showJudge: false },
  load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {} },
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) {} },
};

const JUST = 0.050;   // ジャスト(秒)
const OK = 0.110;     // ギリギリ(秒)

const App = {
  cv: null, g: null, scene: null, next: null, fade: 0, fadeDir: 0, fadeCb: null,
  time: 0, keysDown: new Set(), mouse: { x: 0, y: 0 },
  buffers: {},   // 書き出した曲のキャッシュ
  init() {
    this.cv = document.getElementById('game');
    this.g = this.cv.getContext('2d');
    Save.load();
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const s = Math.min(window.innerWidth / W, window.innerHeight / H);
      this.cv.style.width = (W * s) + 'px'; this.cv.style.height = (H * s) + 'px';
      this.cv.width = Math.round(W * s * dpr); this.cv.height = Math.round(H * s * dpr);
      this.scale = s * dpr;
    };
    window.addEventListener('resize', resize); resize();
    this.bindInput();
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.time += dt;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
  frame(dt) {
    const g = this.g;
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (this.scene) { this.scene.update && this.scene.update(dt); this.scene.draw && this.scene.draw(g); }
    // 画面切り替えの丸ワイプ
    if (this.fadeDir) {
      this.fade = clamp(this.fade + this.fadeDir * dt * 2.6);
      if (this.fadeDir > 0 && this.fade >= 1) { this.fadeDir = 0; const cb = this.fadeCb; this.fadeCb = null; cb && cb(); this.fadeDir = -1; }
      else if (this.fadeDir < 0 && this.fade <= 0) this.fadeDir = 0;
    }
    if (this.fade > 0) {
      const r = (1 - E.ioQ(this.fade)) * Math.hypot(W, H) * 0.55;
      g.save(); g.fillStyle = '#2b2350'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(W / 2 + Math.max(0, r), H / 2); g.arc(W / 2, H / 2, Math.max(0, r), 0, Math.PI * 2, true); g.fill(); g.restore();
      if (this.fade > 0.97) { for (let i = 0; i < 3; i++) star(g, W / 2 - 50 + i * 50, H / 2 + Math.sin(this.time * 10 + i) * 8, 14, ['#ffd84a', '#ff7aa8', '#7be3ff'][i]); }
    }
  },
  go(scene) {
    if (this.fadeDir > 0) return;
    this.fadeDir = 1; this.fadeCb = () => { this.scene && this.scene.leave && this.scene.leave(); this.scene = scene; scene.enter && scene.enter(); };
  },
  set(scene) { this.scene && this.scene.leave && this.scene.leave(); this.scene = scene; scene.enter && scene.enter(); },
  // ---- 入力 ----
  keyMap(code) {
    if (['Space', 'Enter', 'KeyJ', 'KeyK', 'KeyZ', 'KeyX', 'NumpadEnter'].includes(code)) return 'A';
    if (['ArrowLeft', 'KeyA', 'KeyF', 'KeyS'].includes(code)) return 'L';
    if (['ArrowRight', 'KeyD', 'KeyL', 'Semicolon'].includes(code)) return 'R';
    if (['ArrowUp', 'KeyW'].includes(code)) return 'U';
    if (['ArrowDown'].includes(code)) return 'D';
    if (code === 'Escape' || code === 'KeyP' || code === 'Backspace') return 'ESC';
    return null;
  },
  bindInput() {
    window.addEventListener('keydown', e => {
      if (e.repeat) { e.preventDefault(); return; }
      const k = this.keyMap(e.code);
      if (!k) return;
      e.preventDefault();
      AU.init(); AU.resume();
      this.scene && this.scene.input && this.scene.input(k, e.timeStamp, { kind: 'key', code: e.code });
    });
    const toXY = (cx, cy) => { const r = this.cv.getBoundingClientRect(); return { x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H }; };
    this.cv.addEventListener('pointerdown', e => {
      e.preventDefault();
      AU.init(); AU.resume();
      const p = toXY(e.clientX, e.clientY); this.mouse = p;
      this.scene && this.scene.input && this.scene.input('TAP', e.timeStamp, { kind: 'pointer', x: p.x, y: p.y, button: e.button });
    });
    this.cv.addEventListener('pointermove', e => { this.mouse = toXY(e.clientX, e.clientY); });
    this.cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.scene && this.scene.pause) this.scene.pause(); });
  },
  // 書き出し中のものは同じ Promise を返す(二重に作らない)
  getBuffer(key, songFn, loop = false) {
    if (!this.buffers[key]) {
      this.buffers[key] = (async () => {
        const s = songFn();
        const buf = loop ? await renderLoop(s) : await renderSong(s);
        return { buf, song: s };
      })();
    }
    return this.buffers[key];
  },
  // タイトル画面のあいだに、裏で曲を書き出しておく
  async prefetch() {
    if (this.prefetching) return; this.prefetching = true;
    const list = [['bakery_practice', practiceBakery, true], ['bakery_main', songBakery], ['rally_practice', practiceRally, true], ['rally_main', songRally],
      ['chorus_practice', practiceChorus, true], ['chorus_main', songChorus], ['ninja_practice', practiceNinja, true], ['ninja_main', songNinja], ['result', songResult, true], ['remix_main', songRemix],
      ['frog_practice', practiceFrog, true], ['frog_main', songFrog], ['photo_practice', practicePhoto, true], ['photo_main', songPhoto],
      ['mochi_practice', practiceMochi, true], ['mochi_main', songMochi], ['crab_practice', practiceCrab, true], ['crab_main', songCrab], ['remix2_main', songRemix2]];
    for (const [k, f, loop] of list) { try { await this.getBuffer(k, f, !!loop); } catch (e) { console.warn(e); } }
  },
};

// 音楽の時間割(曲の頭の ctx 時刻と、拍との対応)
class Clock {
  constructor(bpm, t0, offset = 0) { this.bpm = bpm; this.spb = 60 / bpm; this.t0 = t0; this.offset = offset; }
  // ctx 時刻 → 拍
  beatAt(ctxTime) { return (ctxTime - this.t0 - this.offset) / this.spb; }
  timeAt(beat) { return this.t0 + this.offset + beat * this.spb; }
}

// =====================================================================
//  プレイ画面
//  game: ゲーム定義(games/*.js のファクトリが返すもの)
//  mode: 'practice' | 'main'
// =====================================================================
class PlayScene {
  constructor(game, mode = 'main') {
    this.game = game; this.mode = mode;
    this.loading = true; this.paused = false; this.finished = false;
    this.parts = new Particles();
    this.shake = 0; this.flash = 0; this.flashColor = '#fff';
    this.pauseSel = 0;
    this.judgeTexts = [];
  }
  async enter() {
    AU.init(); AU.resume();
    this.loading = true;
    this.loadT = 0;
    await IMG.load(this.game.images);
    const g = this.game;
    if (this.mode === 'practice') {
      this.track = await App.getBuffer(g.id + '_practice', g.practiceSong, true);
    } else {
      this.track = await App.getBuffer(g.id + '_main', g.song, false);
    }
    this.begin();
  }
  begin() {
    const g = this.game;
    this.sounds = []; this.hits = []; this.timed = [];
    this.stats = { just: 0, barely: 0, miss: 0, empty: 0, tags: {} };
    this.beat = -8; this.lastBeat = -8;
    const song = this.track.song;
    const t0 = AU.ctx.currentTime + 0.6;
    this.clock = new Clock(song.bpm, t0, this.mode === 'practice' ? 0 : song.offset);
    this.calib = (Save.data.offset || 0) / 1000;
    if (this.mode === 'practice') {
      this.player = AU.playBuffer(this.track.buf, t0, { loop: true });
      this.prac = { step: -1, ok: 0, nextBar: 2, state: 'intro', cardT: 0, inst: [] };
    } else {
      this.player = AU.playBuffer(this.track.buf, t0);
      this.endBeat = song.beats;
    }
    g.reset(this);
    if (this.mode === 'main') g.chart(this);
    else this.nextPracticeStep();
    this.loading = false;
  }
  leave() { if (this.player) this.player.stop(); }

  // ---- 譜面づくりの道具(ゲーム側から呼ぶ) ----
  sfx(beat, name, opt = {}) { this.sounds.push({ beat, name, opt, done: false }); }
  expect(beat, key, tag, obj, extra = {}) {
    const h = Object.assign({ beat, key, tag, obj, res: null, done: false }, extra);
    this.hits.push(h);
    if (!this.stats.tags[tag]) this.stats.tags[tag] = { n: 0, ok: 0 };
    return h;
  }
  at(beat, fn) { this.timed.push({ beat, fn, done: false }); }

  // ---- 練習の進め方 ----
  nextPracticeStep() {
    const P = this.prac, steps = this.game.practice;
    P.step++; P.ok = 0;
    if (P.step >= steps.length) { P.state = 'done'; P.cardT = 0; AU.play('ui_ok'); return; }
    P.state = 'card'; P.cardT = 0;
    // 説明カードを2小節見せてから始める
    const nowBar = Math.ceil((this.beat + 0.01) / 4);
    P.nextBar = Math.max(P.nextBar, nowBar + 2);
    const al = steps[P.step].align || 1; P.nextBar = Math.ceil(P.nextBar / al) * al;
    this.at(P.nextBar * 4 - 0.01, () => { P.state = 'try'; });
    this.schedulePractice();
  }
  schedulePractice() {
    const P = this.prac, st = this.game.practice[P.step];
    if (!st) return;
    const al = st.align || 1; P.nextBar = Math.ceil(P.nextBar / al) * al;
    const b0 = P.nextBar * 4;
    const before = this.hits.length;
    st.pat(this, b0);
    const mine = this.hits.slice(before);
    const lenBars = st.bars || 1;
    P.nextBar += lenBars + (st.gap ?? 1);
    const endBeat = mine.length ? Math.max(...mine.map(h => h.beat)) + 0.6 : b0 + lenBars * 4;
    const step = P.step;
    this.at(endBeat, () => {
      if (P.step !== step || P.state === 'done') return;
      const good = mine.every(h => h.res === 'just' || h.res === 'barely');
      if (good) { P.ok++; AU.play('ui_pop'); this.parts.text(W / 2, 345, P.ok >= st.need ? 'OK!' : 'いいね!', { color: '#ffd84a', size: 48 }); }
      else this.parts.text(W / 2, 345, 'もういちど!', { color: '#ff7aa8', size: 44 });
      if (P.ok >= st.need) this.nextPracticeStep();
      else this.schedulePractice();
    });
  }
  skipPractice() {
    if (this.player) this.player.stop();
    App.go(new PlayScene(this.game, 'main'));
  }

  // ---- 入力 ----
  input(k, ts, info) {
    if (this.loading) return;
    if (k === 'ESC') { this.paused ? this.resume() : this.pause(); return; }
    if (this.paused) { this.pauseInput(k, info); return; }
    if (this.finished) return;
    if (this.mode === 'practice' && info.kind === 'pointer' && info.x > W - 300 && info.y > H - 90) { this.skipPractice(); return; }
    if (this.mode === 'practice' && this.prac.state === 'done') { if (k === 'A' || k === 'TAP') this.skipPractice(); return; }
    if (k === 'U' || k === 'D') return;
    // タップをボタンに直す
    let key = k;
    if (k === 'TAP') key = this.game.keys === 'LR' ? (info.x < W / 2 ? 'L' : 'R') : 'A';
    if (this.game.keys !== 'LR' && (key === 'L' || key === 'R')) key = 'A';
    if (this.game.keys === 'LR' && key === 'A') return;
    // perfToAudio は「その瞬間に聞こえていた音」の ctx 時刻。画面の拍(AU.now)と同じ基準
    const b = this.clock.beatAt(AU.perfToAudio(ts) - this.calib);
    this.judgeInput(key, b);
  }
  judgeInput(key, b) {
    const spb = this.clock.spb;
    let best = null, bd = 1e9;
    for (const h of this.hits) {
      if (h.done || h.key !== key) continue;
      const d = (b - h.beat) * spb;
      if (Math.abs(d) <= OK && Math.abs(d) < bd) { best = h; bd = Math.abs(d); best._d = d; }
    }
    if (best) {
      best.done = true;
      best.res = bd <= JUST ? 'just' : 'barely';
      best.dt = best._d;
      this.stats[best.res]++;
      const tg = this.stats.tags[best.tag]; tg.n++; if (best.res === 'just') tg.ok++; else tg.ok += 0.5;
      this.game.onHit(this, best, best.res);
      if (this.mode === 'practice' || Save.data.showJudge) this.showJudge(best.res, best.dt);
    } else {
      // 近くにお手本がない空打ち
      this.stats.empty++;
      this.game.onEmpty(this, key, b);
    }
  }
  showJudge(res, dt) {
    const label = res === 'just' ? 'ジャスト!' : res === 'barely' ? (dt < 0 ? 'ちょっとはやい' : 'ちょっとおそい') : 'ミス';
    const color = res === 'just' ? '#ffd84a' : res === 'barely' ? '#9be8ff' : '#ff7aa8';
    this.parts.text(W / 2, H - 120, label, { color, size: res === 'just' ? 38 : 30, life: 0.6 });
  }
  pause() {
    if (this.paused || this.loading || this.finished) return;
    this.paused = true; this.pauseSel = 0; AU.ctx.suspend();
  }
  resume() { if (!this.paused) return; this.paused = false; AU.ctx.resume(); }
  pauseInput(k, info) {
    const items = this.pauseItems();
    if (k === 'U' || k === 'L') { this.pauseSel = (this.pauseSel + items.length - 1) % items.length; }
    if (k === 'D' || k === 'R') { this.pauseSel = (this.pauseSel + 1) % items.length; }
    if (k === 'TAP') {
      items.forEach((it, i) => { const y = 330 + i * 86; if (info.x > W / 2 - 200 && info.x < W / 2 + 200 && info.y > y - 34 && info.y < y + 34) { this.pauseSel = i; k = 'A'; } });
    }
    if (k === 'A') items[this.pauseSel].fn();
  }
  pauseItems() {
    const list = [{ label: 'つづける', fn: () => this.resume() },
      { label: 'さいしょから', fn: () => { this.paused = false; AU.ctx.resume(); this.player.stop(); App.go(new PlayScene(this.game, this.mode)); } }];
    if (this.mode === 'practice') list.push({ label: '練習をとばす', fn: () => { this.paused = false; AU.ctx.resume(); this.skipPractice(); } });
    list.push({ label: 'やめる', fn: () => { this.paused = false; AU.ctx.resume(); this.player.stop(); App.go(new SelectScene(this.game.id)); } });
    return list;
  }

  // ---- 毎フレーム ----
  update(dt) {
    if (this.loading) { this.loadT += dt; return; }
    if (this.paused) return;
    const ctxNow = AU.ctx.currentTime;
    this.beat = this.clock.beatAt(AU.now());
    const spb = this.clock.spb;
    // 音の予約(少し先まで)
    const horizon = this.clock.beatAt(ctxNow + 0.25);
    for (const s of this.sounds) {
      if (s.done || s.beat > horizon) continue;
      s.done = true;
      const t = this.clock.timeAt(s.beat);
      if (t < ctxNow - 0.05) continue;
      AU.play(s.name, t, s.opt);
    }
    this.sounds = this.sounds.filter(s => !s.done);
    if (DEBUG.auto) for (const h of this.hits) if (!h.done && this.beat >= h.beat + (+DEBUG.auto - 1) * 0.06 / spb) this.judgeInput(h.key, Math.min(this.beat, h.beat + (+DEBUG.auto - 1) * 0.06 / spb));
    // 見逃し
    for (const h of this.hits) {
      if (!h.done && (this.beat - h.beat) * spb > OK) {
        h.done = true; h.res = 'miss'; this.stats.miss++;
        this.stats.tags[h.tag].n++;
        this.game.onMiss(this, h);
        if (this.mode === 'practice' || Save.data.showJudge) this.showJudge('miss', 0);
      }
    }
    // 時刻つきの処理(判定のあとに行う)
    for (const e of this.timed) if (!e.done && this.beat >= e.beat) { e.done = true; e.fn(this); }
    this.timed = this.timed.filter(e => !e.done);
    if (this.hits.length > 400) this.hits = this.hits.filter(h => !h.done || this.beat - h.beat < 16);
    this.game.update(this, dt);
    this.parts.update(dt);
    this.shake = Math.max(0, this.shake - dt * 3);
    this.flash = Math.max(0, this.flash - dt * 3);
    if (this.mode === 'practice') this.prac.cardT += dt;
    // 曲の終わり
    if (this.mode === 'main' && !this.finished && this.beat > this.endBeat + 0.5) {
      this.finished = true;
      setTimeout(() => App.go(new ResultScene(this.game, this.stats)), 300);
    }
    this.lastBeat = this.beat;
  }
  draw(g) {
    if (this.loading) { drawLoading(g, this.loadT, this.game); return; }
    g.save();
    if (this.shake > 0) g.translate(rnd(-1, 1) * this.shake * 14, rnd(-1, 1) * this.shake * 10);
    this.game.draw(g, this);
    this.parts.draw(g);
    g.restore();
    if (this.flash > 0) { g.fillStyle = this.flashColor; g.globalAlpha = this.flash * 0.5; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (this.mode === 'practice') this.drawPractice(g);
    if (this.paused) this.drawPause(g);
  }
  drawPractice(g) {
    const P = this.prac, st = this.game.practice[P.step];
    // 上の帯
    g.save();
    g.fillStyle = 'rgba(43,35,80,0.82)'; g.fillRect(0, 0, W, 64);
    txt(g, 'れんしゅう', 90, 32, { size: 26, color: '#ffd84a' });
    if (st) {
      txt(g, st.text, W / 2 + 40, 32, { size: 26, color: '#fff' });
      for (let i = 0; i < st.need; i++) star(g, W - 60 - i * 40, 32, 15, i < P.ok ? '#ffd84a' : 'rgba(255,255,255,0.25)');
    }
    g.restore();
    // 説明カード
    if (P.state === 'card' && st) {
      const k = clamp(P.cardT * 3), out = 1;
      const y = lerp(-200, 210, E.outBack(k));
      panel(g, W / 2 - 360, y - 90, 720, 180, { fill: '#fff6e5' });
      txt(g, st.text, W / 2, y - 30, { size: 40, color: '#2b2350' });
      if (st.sub) txt(g, st.sub, W / 2, y + 36, { size: 26, color: '#7a5a3a', weight: 800 });
    }
    if (P.state === 'done') {
      g.fillStyle = 'rgba(43,35,80,0.55)'; g.fillRect(0, 0, W, H);
      const k = E.outBack(clamp(P.cardT * 2.5));
      g.save(); g.translate(W / 2, H / 2 - 30); g.scale(k, k);
      panel(g, -380, -120, 760, 240, { fill: '#fff6e5' });
      txt(g, 'れんしゅう おわり!', 0, -50, { size: 52, color: '#ff7a3d', stroke: '#2b2350', sw: 10 });
      txt(g, 'スペース / タップで 本番スタート', 0, 40, { size: 30, color: '#2b2350' });
      g.restore();
    }
    // スキップボタン
    const hov = App.mouse.x > W - 300 && App.mouse.y > H - 90;
    panel(g, W - 290, H - 80, 270, 58, { fill: hov ? '#ffd84a' : '#fff6e5', r: 18, lw: 4 });
    txt(g, '練習をとばす ▶▶', W - 155, H - 51, { size: 24, color: '#2b2350' });
  }
  drawPause(g) {
    g.fillStyle = 'rgba(43,35,80,0.7)'; g.fillRect(0, 0, W, H);
    txt(g, 'ちょっと休けい', W / 2, 200, { size: 60, color: '#ffd84a', stroke: '#2b2350', sw: 12 });
    this.pauseItems().forEach((it, i) => {
      const y = 330 + i * 86, sel = i === this.pauseSel;
      panel(g, W / 2 - 200, y - 34, 400, 68, { fill: sel ? '#ffd84a' : '#fff6e5', r: 20, lw: 5 });
      txt(g, (sel ? '▶ ' : '') + it.label, W / 2, y, { size: 32, color: '#2b2350' });
    });
    txt(g, '↑↓ でえらんで スペースで決定 / Esc でもどる', W / 2, H - 50, { size: 22, color: '#fff' });
  }
}

function drawLoading(g, t, game) {
  stripes(g, t, '#ffcf5c', '#ffc23a', -0.4, 50);
  const by = H / 2 + 10;
  for (let i = 0; i < 3; i++) {
    const y = by - Math.abs(Math.sin(t * 6 + i * 0.7)) * 40;
    g.fillStyle = ['#ff7aa8', '#7be3ff', '#8be38a'][i];
    g.beginPath(); g.arc(W / 2 - 70 + i * 70, y, 20, 0, 7); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#2b2350'; g.stroke();
  }
  txt(g, game ? game.title : '', W / 2, H / 2 - 110, { size: 54, color: '#fff', stroke: '#2b2350', sw: 12 });
  txt(g, 'じゅんびちゅう…', W / 2, H / 2 + 90, { size: 30, color: '#2b2350' });
}

// =====================================================================
//  結果画面
// =====================================================================
const RANKS = [
  { id: 'low', label: 'またチャレンジ!', color: '#7fb2ff', sfx: 'rank_low' },
  { id: 'mid', label: 'いいかんじ!', color: '#8be38a', sfx: 'rank_mid' },
  { id: 'high', label: 'すばらしい!', color: '#ff7a3d', sfx: 'rank_high' },
];
function calcScore(stats) {
  const n = stats.just + stats.barely + stats.miss;
  if (!n) return 0;
  const pts = stats.just + stats.barely * 0.6 - Math.max(0, stats.empty - 3) * 0.3;
  return Math.round(clamp(pts / n) * 100);
}
class ResultScene {
  constructor(game, stats) {
    this.game = game; this.stats = stats; this.t = 0;
    this.score = calcScore(stats);
    this.rank = this.score >= 80 ? 2 : this.score >= 60 ? 1 : 0;
    this.perfect = stats.miss === 0 && stats.barely <= 2 && stats.just > 0;
    this.lines = this.makeComments();
    this.stage = 0;
  }
  makeComments() {
    const tags = this.stats.tags, C = this.game.comments || {};
    const arr = Object.entries(tags).filter(([, v]) => v.n > 0).map(([k, v]) => [k, v.ok / v.n]);
    arr.sort((a, b) => a[1] - b[1]);
    const lines = [];
    const weak = arr.filter(a => a[1] < 0.85);
    if (weak.length) {
      for (const [k] of weak.slice(0, 2)) if (C[k]) lines.push(C[k][0]);
    }
    const strong = arr.filter(a => a[1] >= 0.9).reverse();
    if (lines.length < 2) for (const [k] of strong) { if (C[k] && lines.length < 2) lines.push(C[k][1]); }
    if (!lines.length) lines.push(this.rank === 2 ? 'リズムがからだにしみこんでるね!' : this.rank === 1 ? 'ノリはばっちり。あとすこし!' : 'まずは音をよく聞いてみよう!');
    return lines;
  }
  async enter() {
    AU.init();
    const best = Save.data.best[this.game.id] || { score: 0, rank: -1, medal: false };
    this.newBest = this.score > best.score;
    Save.data.best[this.game.id] = { score: Math.max(best.score, this.score), rank: Math.max(best.rank, this.rank), medal: best.medal || this.rank === 2, perfect: best.perfect || this.perfect };
    Save.save();
    this.bgm = null;
    const r = await App.getBuffer('result', songResult, true);
    this.bgm = AU.playBuffer(r.buf, AU.ctx.currentTime + 0.1, { loop: true, gain: 0.55 });
    this.parts = new Particles();
    AU.play('drumroll', AU.ctx.currentTime + 1.0, { dur: 1.4 });
  }
  leave() { if (this.bgm) this.bgm.stop(); }
  update(dt) {
    this.t += dt;
    if (this.stage === 0 && this.t > 2.5) {
      this.stage = 1;
      AU.play(RANKS[this.rank].sfx);
      AU.play('stamp');
      if (this.rank === 2) { this.parts.burst(W / 2 + 300, 470, 40, { colors: ['#ffd84a', '#ff7aa8', '#7be3ff', '#8be38a'], kind: 'star', g: 400, speedMax: 600 }); setTimeout(() => AU.play('medal'), 900); }
    }
    this.parts && this.parts.update(dt);
  }
  input(k, ts, info) {
    if (this.t < 1.2) return;
    if (this.stage === 0) { this.t = 2.5; return; }
    if (k === 'A' || k === 'TAP' || k === 'ESC') { AU.play('ui_ok'); App.go(new SelectScene(this.game.id)); }
  }
  draw(g) {
    const t = this.t;
    stripes(g, t * 0.5, '#fff1d6', '#ffe6bd', -0.35, 70);
    // ヘッダー
    g.fillStyle = '#2b2350'; g.fillRect(0, 0, W, 110);
    txt(g, this.game.title, W / 2, 56, { size: 46, color: '#fff' });
    // コメント
    // キャラクターの反応
    const RE = { bakery: ['kitten_miss', 'kitten_up', 'kitten_up'], rally: ['robot_miss', 'robot_ready', 'robot_swing'], chorus: ['hen_oops', 'hen_idle', 'hen_sing'], ninja: ['ninja_miss', 'ninja_idle', 'ninja_both'], remix: ['hen_oops', 'kitten_up', 'ninja_both'], frog: ['frog_miss', 'frog_idle', 'frog_jump'], photo: ['penguin_blink', 'penguin_idle', 'penguin_pose'], mochi: ['rabbit_miss', 'rabbit_up', 'rabbit_down'], crab: ['student_miss', 'student_idle', 'student_step'], remix2: ['frog_miss', 'penguin_idle', 'frog_jump'] }[this.game.id];
    if (RE && this.stage >= 1) {
      const k = E.outBack(clamp((t - 2.6) * 3));
      const hop = this.rank > 0 ? Math.abs(Math.sin(t * Math.PI * 1.6)) * 18 : 0;
      const nm = RE[this.rank], im = IMG.get(nm);
      if (im) { const sc = 230 / im.height; spr(g, nm, 1050, 712 - hop, { scale: sc * k, rot: this.rank === 0 ? Math.sin(t * 3) * 0.05 : 0 }); }
    }
    panel(g, 90, 160, 760, 380, { fill: '#fff' });
    txt(g, 'ひょうか', 160, 205, { size: 28, color: '#ff7a3d', align: 'left' });
    this.lines.forEach((ln, i) => {
      const a = clamp((t - 0.4 - i * 0.5) * 3);
      txt(g, ln, 140, 280 + i * 80, { size: 32, color: '#2b2350', align: 'left', alpha: a, weight: 800 });
    });
    // 数字
    const s = this.stats;
    const a2 = clamp((t - 1.5) * 3);
    txt(g, `ジャスト ${s.just}   ちょっとずれ ${s.barely}   ミス ${s.miss}`, 470, 480, { size: 24, color: '#7a5a3a', alpha: a2, weight: 800 });
    // ランクのスタンプ
    if (this.stage >= 1) {
      const k = clamp((t - 2.5) * 4);
      const sc = lerp(2.4, 1, E.outBack(k));
      const R = RANKS[this.rank];
      g.save(); g.translate(1050, 300); g.rotate(-0.12); g.scale(sc * 0.9, sc * 0.9); g.globalAlpha = k;
      g.fillStyle = R.color; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.fill();
      g.lineWidth = 10; g.strokeStyle = '#2b2350'; g.stroke();
      g.setLineDash([12, 10]); g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.stroke(); g.setLineDash([]);
      txt(g, R.label, 0, -10, { size: R.label.length > 6 ? 38 : 44, color: '#fff', stroke: '#2b2350', sw: 10 });
      txt(g, this.score + ' てん', 0, 60, { size: 30, color: '#2b2350', weight: 900 });
      g.restore();
      if (this.rank === 2 && t > 3.3) {
        const m = E.outBack(clamp((t - 3.3) * 3));
        g.save(); g.translate(1170, 200); g.scale(m, m); g.rotate(Math.sin(t * 3) * 0.1);
        g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(0, 0, 48, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b2350'; g.stroke();
        star(g, 0, 0, 30, '#fff', '#2b2350');
        g.restore();
        txt(g, 'メダルゲット!', 1170, 270, { size: 24, color: '#ff7a3d', stroke: '#fff', sw: 6, alpha: m });
      }
      if (this.perfect && t > 3.6) txt(g, '★ パーフェクト ★', 470, 600, { size: 30, color: '#ff7aa8', stroke: '#2b2350', sw: 8 });
      if (this.newBest && t > 3.0) txt(g, 'じこベスト!', 1050, 130, { size: 26, color: '#2b2350' });
    }
    this.parts && this.parts.draw(g);
    if (t > 3) txt(g, 'スペース / タップで もどる', 470, H - 50, { size: 26, color: '#2b2350', alpha: 0.6 + 0.4 * Math.sin(t * 4) });
  }
}
