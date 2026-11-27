// =====================================================================
//  曲(すべてオリジナル)。拍(beat)単位で書き、audio.js の renderSong で音にする。
// =====================================================================
'use strict';

// ---- 書くための道具 ----
const CHORD_IV = {
  '': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
  'm9': [0, 3, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14], '9': [0, 4, 7, 10, 14], 'add9': [0, 4, 7, 14],
  'sus4': [0, 5, 7], '7sus4': [0, 5, 7, 10], 'dim': [0, 3, 6], 'm6': [0, 3, 7, 9], '6': [0, 4, 7, 9],
  'm7b5': [0, 3, 6, 10], 'aug': [0, 4, 8], '69': [0, 4, 7, 9, 14], 'mM7': [0, 3, 7, 11],
};
function parseChord(name) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  const root = NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const iv = CHORD_IV[m[3]];
  if (!iv) throw new Error('chord ' + name);
  return { root: (root + 12) % 12, iv, minor: m[3].startsWith('m') && !m[3].startsWith('maj') };
}
// 和音の音(lo 以上に並べる)。rootless=true で根音を抜く
function chordNotes(name, lo = 53, { rootless = false, tr = 0 } = {}) {
  const c = parseChord(name);
  let ivs = c.iv.slice();
  if (rootless && ivs.length >= 4) ivs = ivs.slice(1);
  let base = c.root + tr;
  while (base + ivs[0] < lo) base += 12;
  while (base + ivs[0] >= lo + 12) base -= 12;
  // 密集配置にする(1オクターブ半に収める)
  const out = ivs.map(i => base + i);
  return out.map(n => { while (n > lo + 17) n -= 12; return n; }).sort((a, b) => a - b);
}
function rootOf(name, lo = 36, tr = 0) { let r = parseChord(name).root + tr; while (r < lo) r += 12; while (r >= lo + 12) r -= 12; return r; }
function thirdOf(name) { return parseChord(name).iv[1]; }

// 'C5 - E5 . G5+B5 -' を音符にする(1語=step拍。'-'=のばす '.'=休み '|'=小節線)
function seq(str, step = 0.5, start = 0, vel = 1, tr = 0) {
  const out = [];
  const toks = str.split(/\s+/).filter(t => t && t !== '|');
  let b = start, cur = null;
  for (const t of toks) {
    if (t === '-') { if (cur) for (const n of cur) n[2] += step; }
    else if (t === '.') cur = null;
    else {
      let v = vel, tt = t;
      if (tt.endsWith('!')) { v = vel * 1.25; tt = tt.slice(0, -1); }
      if (tt.endsWith('?')) { v = vel * 0.6; tt = tt.slice(0, -1); }
      cur = tt.split('+').map(n => [b, midi(n) + tr, step, v]);
      out.push(...cur);
    }
    b += step;
  }
  return out;
}
// 'x..x o.x.' をドラムの打点にする(x=1 X=強 o=弱)
function hits(str, step = 0.25, start = 0, vel = 1) {
  const out = [];
  const toks = str.replace(/[|\s]/g, '').split('');
  toks.forEach((ch, i) => {
    const v = ch === 'X' ? 1.25 : ch === 'x' ? 1 : ch === 'o' ? 0.5 : ch === 'g' ? 0.3 : 0;
    if (v) out.push([start + i * step, v * vel]);
  });
  return out;
}
function transposeNotes(notes, tr) { return notes.map(n => [n[0], n[1] + tr, n[2], n[3]]); }

class SongBuilder {
  constructor(bpm, bars, offset = 0.05) {
    this.bpm = bpm; this.bars = bars; this.offset = offset;
    this.tr = {}; this.dr = {}; this.kickBeats = [];
  }
  track(name, inst, opt = {}) { if (!this.tr[name]) this.tr[name] = Object.assign({ inst, notes: [] }, opt); return this.tr[name]; }
  drum(name, type, opt = {}) { if (!this.dr[name]) this.dr[name] = Object.assign({ type, hits: [] }, opt); return this.dr[name]; }
  n(name, notes) { this.tr[name].notes.push(...notes); }
  d(name, hs) { this.dr[name].hits.push(...hs); if (this.dr[name].type === 'kick') this.kickBeats.push(...hs.map(h => h[0])); }
  build(extraBeats = 0) {
    return { bpm: this.bpm, beats: this.bars * 4 + extraBeats, offset: this.offset, tracks: Object.values(this.tr), drums: Object.values(this.dr), kickBeats: this.kickBeats };
  }
}

// ループ用に書き出し(最後の残響を頭に重ねて、つなぎ目をなくす)
async function renderLoop(song) {
  const buf = await renderSong(song);
  const sr = buf.sampleRate;
  const loopLen = Math.round((song.offset + song.beats * 60 / song.bpm) * sr);
  const startOff = Math.round(song.offset * sr);
  const L = loopLen - startOff;
  const c = new OfflineAudioContext(2, L, sr);
  const out = c.createBuffer(2, L, sr);
  for (let ch = 0; ch < 2; ch++) {
    const src = buf.getChannelData(ch), dst = out.getChannelData(ch);
    for (let i = 0; i < L; i++) dst[i] = src[startOff + i];
    for (let i = startOff + L, j = 0; i < src.length && j < L; i++, j++) dst[j] += src[i];
  }
  return out;
}

// =====================================================================
//  共通の伴奏の書き方
// =====================================================================
// ウォーキング風ベース(1小節ごと)
function walkBass(S, name, bar, chord, nextChord, { tr = 0, lo = 36, style = 'walk', vel = 1 } = {}) {
  const b = bar * 4;
  const r = rootOf(chord, lo, tr), th = thirdOf(chord), nr = rootOf(nextChord || chord, lo, tr);
  if (style === 'walk') {
    const appr = nr > r ? nr - 1 : nr + 1;
    S.n(name, [[b, r, 0.9, vel], [b + 1, r + th, 0.9, vel * 0.85], [b + 2, r + 7, 0.9, vel * 0.9], [b + 3, appr, 0.9, vel * 0.8]]);
  } else if (style === 'bounce') {
    S.n(name, [[b, r, 0.45, vel], [b + 1, r + 7, 0.4, vel * 0.8], [b + 1.5, r + 12, 0.3, vel * 0.6], [b + 2, r, 0.45, vel * 0.9], [b + 3, r + 7, 0.4, vel * 0.8], [b + 3.5, r + 5, 0.3, vel * 0.6]]);
  } else if (style === 'whole') {
    S.n(name, [[b, r, 3.8, vel]]);
  } else if (style === 'oct16') {
    for (let k = 0; k < 8; k++) S.n(name, [[b + k * 0.5, r + (k % 2 ? 12 : 0), 0.4, k % 2 ? vel * 0.7 : vel]]);
  } else if (style === 'funk') {
    S.n(name, [[b, r, 0.4, vel], [b + 0.75, r, 0.2, vel * 0.6], [b + 1.5, r + 12, 0.3, vel * 0.8], [b + 2, r + 10, 0.3, vel * 0.7], [b + 2.5, r, 0.4, vel], [b + 3.25, r + 7, 0.3, vel * 0.7], [b + 3.5, r + 12, 0.3, vel * 0.8]]);
  } else if (style === 'half') {
    S.n(name, [[b, r, 1.8, vel], [b + 2, r + 7, 0.9, vel * 0.8], [b + 3, r + 12, 0.9, vel * 0.7]]);
  }
}
// コード伴奏(rhythm:[[拍, 長さ, 強さ]])
function comp(S, name, bar, chord, rhythm, { tr = 0, lo = 55, rootless = true } = {}) {
  const ns = chordNotes(chord, lo, { rootless, tr });
  for (const [o, d, v] of rhythm) for (const n of ns) S.n(name, [[bar * 4 + o, n, d, v ?? 1]]);
}
function arp(S, name, bar, chord, pattern, step = 0.25, { tr = 0, lo = 67, vel = 1 } = {}) {
  const ns = chordNotes(chord, lo, { tr });
  const all = [...ns, ...ns.map(n => n + 12)];
  pattern.forEach((idx, k) => { if (idx !== null && idx !== undefined) S.n(name, [[bar * 4 + k * step, all[idx % all.length], step * 0.9, vel]]); });
}

// =====================================================================
//  1) こねこベーカリー   BPM 116 / Fメジャー → 最後はGへ転調
//     0-3 イントロ / 4-11 A / 12-19 A' / 20-27 B / 28-35 A / 36-43 C(ブレイク) / 44-51 A(転調) / 52-55 エンディング
// =====================================================================
const BAKERY = { bpm: 116, bars: 56 };
const BK_A = ['Fmaj7', 'Dm7', 'Bbmaj7', 'C7', 'Am7', 'Dm7', 'Gm7', 'C7'];
const BK_B = ['Bbmaj7', 'C7', 'Am7', 'Dm7', 'Gm7', 'Bbm6', 'Fmaj7', 'C7sus4'];
const BK_C = ['Bbmaj7', 'Am7', 'Gm7', 'C7sus4', 'Bbmaj7', 'Am7', 'Gm7', 'C7'];
const BK_MEL_A = 'A5 - C6 - A5 G5 F5 - | D5 - F5 - A5 - G5 - | F5 - D5 . F5 - Bb5 - | A5 - G5 - C5 - . . | E5 - A5 - C6 - Bb5 A5 | A5 - F5 - D5 - F5 - | G5 - Bb5 - D6 - C6 Bb5 | A5 - G5 - E5 - C5 -';
const BK_MEL_A2 = 'A5 - C6 - A5 G5 F5 - | D5 - F5 - A5 - G5 - | F5 - D5 . F5 - Bb5 - | A5 - G5 - C5 - . . | E5 - A5 - C6 - Bb5 A5 | A5 - F5 - D5 - F5 - | G5 - Bb5 - D6 - E6 - | F6 - - - . . . .';
const BK_MEL_B = 'D6 - C6 - Bb5 - A5 - | G5 - - - E5 - C5 - | C6 - A5 - E5 - A5 - | F5 - - - - - E5 F5 | G5 - Bb5 - D6 - C6 - | Db6 - C6 - Bb5 - G5 - | A5 - - - C6 - A5 - | G5 - - - . . . .';

function bakeryBars(S, from, to, chords, { tr = 0, mel = null, melInst = 'mel', drums = 'full', bass = 'walk', ep = true, glock = false, flute = null, brass = false, pad = false } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], nx = chords[(i + 1) % chords.length];
    const b = bar * 4;
    walkBass(S, 'bass', bar, ch, nx, { tr, style: bass });
    if (ep) comp(S, 'ep', bar, ch, [[0, 1.3, 0.9], [1.5, 0.4, 0.6], [2.5, 0.9, 0.75], [3.5, 0.4, 0.5]], { tr, lo: 57 });
    if (pad) comp(S, 'pad', bar, ch, [[0, 3.9, 1]], { tr, lo: 60, rootless: false });
    if (glock) arp(S, 'glock', bar, ch, [null, null, 2, null, null, null, 3, null, null, null, 4, null, null, 1, null, null], 0.25, { tr, lo: 79, vel: 0.7 });
    if (brass && i % 2 === 1) comp(S, 'brass', bar, ch, [[2.5, 0.25, 1], [3.5, 0.4, 1]], { tr, lo: 62, rootless: true });
    if (drums === 'full') {
      S.d('kick', hits('x.......x.x.....', 0.25, b));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.6));
      S.d('hat', hits('x.o.x.o.x.o.x.oo', 0.25, b, 0.7));
      S.d('shaker', hits('.x.x.x.x.x.x.x.x', 0.25, b, 0.6));
    } else if (drums === 'light') {
      S.d('kick', hits('x.......x.......', 0.25, b, 0.8));
      S.d('rim', hits('....x.......x...', 0.25, b, 0.5));
      S.d('shaker', hits('x.o.x.o.x.o.x.o.', 0.25, b, 0.6));
    } else if (drums === 'break') {
      S.d('kick', hits('x...............', 0.25, b, 0.9));
      S.d('clap', hits('....x.......x...', 0.25, b, 0.7));
      S.d('shaker', hits('..x...x...x...x.', 0.25, b, 0.6));
    }
  }
  if (mel) S.n(melInst, seq(mel, 0.5, from * 4, 1, tr));
  if (flute) S.n('flute', seq(flute, 0.5, from * 4, 0.9, tr));
}

function songBakery() {
  const S = new SongBuilder(BAKERY.bpm, BAKERY.bars);
  S.track('bass', 'upright', { vol: 1.0 });
  S.track('ep', 'ep', { vol: 0.8, pan: -0.15, rev: 0.25 });
  S.track('pad', 'pad', { vol: 0.8, rev: 0.4 });
  S.track('mel', 'marimba', { vol: 1.0, pan: 0.1, rev: 0.25, dly: 0.12 });
  S.track('mel2', 'marimba', { vol: 0.55, pan: -0.35, rev: 0.25 });
  S.track('glock', 'bell', { vol: 0.6, pan: 0.35, rev: 0.35, dly: 0.2 });
  S.track('flute', 'flute', { vol: 0.75, pan: 0.15, rev: 0.4, dly: 0.15 });
  S.track('brass', 'brass', { vol: 0.65, pan: 0.2, rev: 0.25 });
  S.drum('kick', 'kick', { vol: 0.85 });
  S.drum('snare', 'snare', { vol: 0.6, rev: 0.15 });
  S.drum('rim', 'rim', { vol: 0.6, pan: -0.1 });
  S.drum('clap', 'clap', { vol: 0.6, rev: 0.3 });
  S.drum('hat', 'hat', { vol: 0.45, pan: 0.25 });
  S.drum('shaker', 'shaker', { vol: 0.5, pan: -0.3 });
  S.drum('crash', 'crash', { vol: 0.5, pan: 0.2, rev: 0.2 });
  S.drum('tom', 'tom', { vol: 0.6, pan: 0.1 });

  // イントロ
  bakeryBars(S, 0, 4, BK_A, { drums: 'light' });
  S.n('glock', seq('F6 . A6 . C7 . . . | . . . . . . . . | D6 . F6 . A6 . . . | . . . . G6 . E6 .', 0.5, 0, 0.6));
  S.d('snare', hits('....x...x.x.xxxx', 0.25, 12, 0.5));
  S.d('crash', [[16, 1]]);
  // A
  bakeryBars(S, 4, 12, BK_A, { mel: BK_MEL_A });
  // A'
  bakeryBars(S, 12, 20, BK_A, { mel: BK_MEL_A2, glock: true });
  S.n('mel2', seq('F5 - A5 - F5 E5 D5 - | A4 - D5 - F5 - E5 - | D5 - Bb4 . D5 - F5 - | F5 - E5 - G4 - . . | C5 - E5 - A5 - G5 F5 | F5 - D5 - A4 - D5 - | D5 - G5 - Bb5 - C6 - | A5 - - - . . . .', 0.5, 48, 0.8));
  S.d('crash', [[48, 0.8], [80, 1]]);
  S.d('tom', [[78, 0.7, 200], [78.5, 0.7, 160], [79, 0.8, 130], [79.5, 0.9, 100]]);
  // B
  bakeryBars(S, 20, 28, BK_B, { flute: BK_MEL_B, pad: true, glock: false });
  S.n('mel', seq('. . F5? . . . D5? . | . . E5? . . . G5? . | . . E5? . . . C5? . | . . F5? . . . A5? . | . . D5? . . . Bb4? . | . . Db5? . . . F5? . | . . C5? . . . A4? . | . . . . . . . .', 0.5, 80, 0.7));
  S.d('snare', hits('....x...x.x.x.xx', 0.25, 108, 0.6));
  S.d('crash', [[112, 1]]);
  // A(にぎやか)
  bakeryBars(S, 28, 36, BK_A, { mel: BK_MEL_A, glock: true, brass: true });
  S.n('flute', seq('C6 - - - . . . . | A5 - - - . . . . | D6 - - - . . . . | C6 - Bb5 - G5 - . . | C6 - - - . . . . | A5 - - - . . . . | D6 - - - E6 - - - | F6 - - - . . . .', 0.5, 112, 0.6));
  // C ブレイク
  bakeryBars(S, 36, 44, BK_C, { drums: 'break', bass: 'whole', ep: true, pad: true });
  S.n('mel', seq('D6 . F6 . A6 . F6 . | C6 . E6 . A6 . E6 . | Bb5 . D6 . F6 . D6 . | C6 . F6 . G6 . Bb6 . | D6 . F6 . A6 . F6 . | C6 . E6 . A6 . E6 . | Bb5 . D6 . G6 . D6 . | E6 . G6 . Bb6 . C7 .', 0.5, 144, 0.55));
  S.d('snare', hits('x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx', 0.25, 168, 0.5).map((h, i) => [h[0], h[1] * (0.4 + i / 40)]));
  S.d('crash', [[176, 1.1]]);
  // A 転調(G)
  bakeryBars(S, 44, 52, BK_A, { tr: 2, mel: BK_MEL_A2, glock: true, brass: true, pad: false });
  S.n('mel2', transposeNotes(seq('F5 - A5 - F5 E5 D5 - | A4 - D5 - F5 - E5 - | D5 - Bb4 . D5 - F5 - | F5 - E5 - G4 - . . | C5 - E5 - A5 - G5 F5 | F5 - D5 - A4 - D5 - | D5 - G5 - Bb5 - C6 - | A5 - - - . . . .', 0.5, 176, 0.8), 2));
  // エンディング
  S.n('bass', [[208, 31, 0.4, 1], [208.5, 31, 0.4, 0.8], [209, 43, 0.4, 1], [212, 31, 3, 1]]);
  comp(S, 'ep', 52, 'Gmaj9', [[0, 0.4, 1], [0.5, 0.4, 0.8], [1, 0.4, 1]], { lo: 57, rootless: false });
  comp(S, 'brass', 53, 'G6', [[0, 2.5, 1.1]], { lo: 62, rootless: false });
  comp(S, 'pad', 53, 'Gmaj9', [[0, 3, 1]], { lo: 60, rootless: false });
  S.n('mel', seq('G5 B5 D6 . G6! - - -', 0.5, 208, 1));
  S.n('glock', seq('. . . . G6 B6 D7 G7', 0.25, 212, 0.8));
  S.d('kick', [[208, 1], [208.5, 0.8], [209, 1], [212, 1.2]]);
  S.d('snare', [[208, 0.8], [208.5, 0.6], [209, 0.9]]);
  S.d('crash', [[212, 1.2]]);
  return S.build();
}
function practiceBakery() {
  const S = new SongBuilder(BAKERY.bpm, 4);
  S.track('bass', 'upright', { vol: 0.9 });
  S.track('ep', 'ep', { vol: 0.6, rev: 0.25 });
  S.drum('kick', 'kick', { vol: 0.75 }); S.drum('rim', 'rim', { vol: 0.5 }); S.drum('shaker', 'shaker', { vol: 0.5 });
  bakeryBars(S, 0, 4, ['Fmaj7', 'Dm7', 'Gm7', 'C7'], { drums: 'light' });
  return S.build();
}
