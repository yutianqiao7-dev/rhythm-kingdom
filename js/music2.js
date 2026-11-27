// =====================================================================
//  曲その2:宇宙ラリー / ニワトリ合唱団 / にんにん道場 / リミックス / タイトル / 結果
// =====================================================================
'use strict';

// 全曲で使う楽器トラックをまとめて登録(リミックスでも混ぜられるように)
function registerAll(S) {
  // ベーカリー
  S.track('bass', 'upright', { vol: 1.0 });
  S.track('ep', 'ep', { vol: 0.8, pan: -0.15, rev: 0.25 });
  S.track('pad', 'pad', { vol: 0.8, rev: 0.4 });
  S.track('mel', 'marimba', { vol: 1.0, pan: 0.1, rev: 0.25, dly: 0.12 });
  S.track('mel2', 'marimba', { vol: 0.55, pan: -0.35, rev: 0.25 });
  S.track('glock', 'bell', { vol: 0.6, pan: 0.35, rev: 0.35, dly: 0.2 });
  S.track('flute', 'flute', { vol: 0.75, pan: 0.15, rev: 0.4, dly: 0.15 });
  S.track('brass', 'brass', { vol: 0.65, pan: 0.2, rev: 0.25 });
  // ラリー
  S.track('r_bass', 'bass', { vol: 0.85 });
  S.track('r_pad', 'pad', { vol: 1.1, rev: 0.45, duck: 0.6 });
  S.track('r_arp', 'pluck', { vol: 0.75, pan: 0.3, rev: 0.3, dly: 0.25, duck: 0.4 });
  S.track('r_lead', 'lead', { vol: 0.95, pan: -0.05, rev: 0.3, dly: 0.2 });
  S.track('r_lead2', 'lead', { vol: 0.55, pan: 0.35, rev: 0.3, arg: 'sawtooth' });
  S.track('r_bell', 'bell', { vol: 0.7, pan: -0.3, rev: 0.5, dly: 0.3 });
  // 合唱団
  S.track('c_bass', 'upright', { vol: 1.0 });
  S.track('c_organ', 'organ', { vol: 0.75, pan: -0.2, rev: 0.35 });
  S.track('c_ep', 'ep', { vol: 0.7, pan: 0.25, rev: 0.25 });
  S.track('c_pad', 'pad', { vol: 0.9, rev: 0.5 });
  S.track('c_brass', 'brass', { vol: 0.7, pan: 0.1, rev: 0.3 });
  S.track('c_bell', 'bell', { vol: 0.5, pan: 0.4, rev: 0.4 });
  // 忍者
  S.track('n_bass', 'bass', { vol: 0.85, arg: 0.6 });
  S.track('n_koto', 'pizz', { vol: 1.0, pan: -0.3, rev: 0.3, dly: 0.1 });
  S.track('n_steel', 'steel', { vol: 0.7, pan: 0.35, rev: 0.35, dly: 0.2 });
  S.track('n_flute', 'flute', { vol: 0.9, pan: 0.05, rev: 0.5, dly: 0.2 });
  S.track('n_pad', 'pad', { vol: 0.9, rev: 0.5, duck: 0.3 });
  S.track('n_brass', 'brass', { vol: 0.65, rev: 0.3 });
  // ドラム
  S.drum('kick', 'kick', { vol: 0.85 });
  S.drum('snare', 'snare', { vol: 0.6, rev: 0.15 });
  S.drum('rim', 'rim', { vol: 0.6, pan: -0.1 });
  S.drum('clap', 'clap', { vol: 0.6, rev: 0.3 });
  S.drum('hat', 'hat', { vol: 0.45, pan: 0.25 });
  S.drum('ohat', 'hat', { vol: 0.35, pan: 0.25, arg: 1 });
  S.drum('shaker', 'shaker', { vol: 0.5, pan: -0.3 });
  S.drum('crash', 'crash', { vol: 0.5, pan: 0.2, rev: 0.2 });
  S.drum('tom', 'tom', { vol: 0.6, pan: 0.1 });
  S.drum('taiko', 'taiko', { vol: 0.8, rev: 0.25 });
  S.drum('wood', 'woodblock', { vol: 0.6, pan: -0.2, rev: 0.3 });
  S.drum('conga', 'conga', { vol: 0.6, pan: 0.3 });
}

// =====================================================================
//  2) 宇宙ラリー   BPM 132 / Eマイナー(スペースディスコ)
//     0-3 イントロ / 4-11 A / 12-19 A' / 20-27 B / 28-35 C(ゆっくり球) / 36-43 A'' / 44-51 D(速い球) / 52-55 エンド
// =====================================================================
const RALLY = { bpm: 132, bars: 56 };
const RL_A = ['Em9', 'Cmaj7', 'Am9', 'B7sus4', 'Em9', 'Cmaj7', 'Am9', 'B7'];
const RL_B = ['Cmaj7', 'D6', 'Bm7', 'Em9', 'Am9', 'D6', 'Gmaj7', 'B7'];
const RL_C = ['Cmaj9', 'Bm7', 'Am9', 'B7sus4'];
const RL_MEL_A = 'E5 - G5 - B5 - A5 G5 | E5 - - - D5 - E5 - | C5 - E5 - A5 - G5 E5 | F#5 - - - D#5 - B4 - | E5 - G5 - B5 - D6 - | E6 - - - D6 - B5 - | C6 - B5 - A5 - G5 - | F#5 - G5 - A5 - B5 -';
const RL_MEL_B = 'G5 - - - E5 - G5 - | A5 - - - F#5 - D5 - | F#5 - - - D5 - B4 - | E5 - - - - - . . | C6 - - - B5 - A5 - | F#5 - - - A5 - D6 - | B5 - - - G5 - D5 - | D#5 - - - F#5 - B5 -';

function rallyBars(S, from, to, chords, { tr = 0, mel = null, mel2 = false, drums = 'disco', bass = 'oct16', arpOn = true, pad = true } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], nx = chords[(i + 1) % chords.length], b = bar * 4;
    walkBass(S, 'r_bass', bar, ch, nx, { tr, style: bass, lo: 28 });
    if (pad) comp(S, 'r_pad', bar, ch, [[0, 3.9, 1]], { tr, lo: 59, rootless: false });
    if (arpOn) arp(S, 'r_arp', bar, ch, [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4, 2, 1, 2], 0.25, { tr, lo: 64, vel: 0.8 });
    if (drums === 'disco') {
      S.d('kick', hits('x...x...x...x...', 0.25, b));
      S.d('clap', hits('....x.......x...', 0.25, b, 0.8));
      S.d('hat', hits('x.xxx.xxx.xxx.xx', 0.25, b, 0.55));
      S.d('ohat', hits('..x...x...x...x.', 0.25, b, 0.6));
    } else if (drums === 'half') {
      S.d('kick', hits('x.........x.....', 0.25, b));
      S.d('snare', hits('........x.......', 0.25, b, 0.8));
      S.d('hat', hits('x...x...x...x...', 0.25, b, 0.5));
    } else if (drums === 'drive') {
      S.d('kick', hits('x...x...x...x.x.', 0.25, b));
      S.d('clap', hits('....x.......x...', 0.25, b, 0.9));
      S.d('snare', hits('.......o......o.', 0.25, b, 0.5));
      S.d('hat', hits('xxxxxxxxxxxxxxxx', 0.25, b, 0.5));
      S.d('ohat', hits('..x...x...x...x.', 0.25, b, 0.6));
      S.d('conga', hits('..x..x....x..x.x', 0.25, b, 0.6).map(h => [h[0], h[1], 300 + (h[0] % 1) * 200]));
    } else if (drums === 'light') {
      S.d('kick', hits('x.......x.......', 0.25, b, 0.8));
      S.d('hat', hits('..x...x...x...x.', 0.25, b, 0.5));
    }
  }
  if (mel) {
    S.n('r_lead', seq(mel, 0.5, from * 4, 1, tr));
    if (mel2) S.n('r_lead2', seq(mel, 0.5, from * 4, 0.8, tr - 12));
  }
}
function songRally() {
  const S = new SongBuilder(RALLY.bpm, RALLY.bars);
  registerAll(S);
  rallyBars(S, 0, 4, RL_A, { drums: 'light', arpOn: true, bass: 'whole' });
  S.n('r_bell', seq('B5 . . E6 . . G6 . | . . . . . . . . | A5 . . C6 . . E6 . | . . . . D#6 . F#6 .', 0.5, 0, 0.7));
  S.d('snare', hits('........x.x.xxxx', 0.25, 12, 0.6)); S.d('crash', [[16, 1]]);
  rallyBars(S, 4, 12, RL_A, { mel: RL_MEL_A });
  rallyBars(S, 12, 20, RL_A, { mel: RL_MEL_A, mel2: true });
  S.d('crash', [[48, 0.8], [80, 1]]); S.d('snare', hits('....x.x.xxxxXXXX', 0.25, 76, 0.6));
  rallyBars(S, 20, 28, RL_B, { mel: RL_MEL_B, mel2: true, bass: 'funk' });
  S.d('crash', [[112, 1]]);
  // C:ゆっくり
  rallyBars(S, 28, 36, RL_C, { drums: 'half', bass: 'half', arpOn: false });
  S.n('r_bell', seq('E6 - - - B5 - - - | D6 - - - A5 - - - | C6 - - - G5 - E5 - | F#5 - - - - - - - | E6 - - - G6 - - - | F#6 - - - D6 - - - | E6 - - - C6 - A5 - | B5 - - - - - - -', 0.5, 112, 0.9));
  S.d('snare', hits('x.x.x.x.xxxxxxxx', 0.25, 140, 0.6).map((h, i) => [h[0], h[1] * (0.5 + i / 24)])); S.d('crash', [[144, 1.1]]);
  rallyBars(S, 36, 44, RL_A, { mel: RL_MEL_A, mel2: true });
  S.d('crash', [[176, 1]]);
  rallyBars(S, 44, 52, RL_B, { drums: 'drive', bass: 'funk', mel: RL_MEL_B, mel2: true });
  S.n('r_bell', seq('. . B6 . . . G6 . | . . A6 . . . F#6 . | . . F#6 . . . D6 . | . . G6 . . . B6 . | . . E7 . . . C7 . | . . A6 . . . F#6 . | . . G6 . . . D6 . | . . F#6 . . . D#6 .', 0.5, 176, 0.5));
  // エンド
  S.n('r_bass', [[208, 28, 0.3, 1], [208.5, 28, 0.3, 0.9], [209, 40, 0.3, 1], [212, 28, 3, 1]]);
  comp(S, 'r_pad', 53, 'Em9', [[0, 3.5, 1.2]], { lo: 59, rootless: false });
  comp(S, 'brass', 52, 'Em7', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 59, rootless: false });
  comp(S, 'brass', 53, 'Em9', [[0, 2.5, 1.1]], { lo: 59, rootless: false });
  S.n('r_lead', seq('B5 D6 E6 . E6! - - -', 0.5, 208, 1));
  S.d('kick', [[208, 1], [208.5, 0.8], [209, 1], [212, 1.2]]); S.d('clap', [[208, 0.8], [208.5, 0.6], [209, 0.9]]); S.d('crash', [[212, 1.2]]);
  return S.build();
}
function practiceRally() {
  const S = new SongBuilder(RALLY.bpm, 4); registerAll(S);
  rallyBars(S, 0, 4, ['Em9', 'Cmaj7', 'Am9', 'B7sus4'], { drums: 'light', arpOn: false, bass: 'oct16' });
  return S.build();
}

// =====================================================================
//  3) ニワトリ合唱団   BPM 100 / Cメジャー(ドゥーワップ)
//     0-3 イントロ / 4-43 よびかけ(1小節)とこたえ(1小節)×20 / 44-47 エンド
//     2小節ごとにコードが変わる: C → Am → F → G
// =====================================================================
const CHORUS = { bpm: 100, bars: 48 };
const CH_CYCLE = ['C', 'Am', 'F', 'G'];
function chorusChord(bar) { if (bar < 4) return 'C'; return CH_CYCLE[Math.floor((bar - 4) / 2) % 4]; }
function chorusBars(S, from, to, { style = 'full', chordFn = chorusChord, tr = 0 } = {}) {
  for (let bar = from; bar < to; bar++) {
    const ch = chordFn(bar), nx = chordFn(bar + 1), b = bar * 4;
    const ch7 = { C: 'Cmaj7', Am: 'Am7', F: 'Fmaj7', G: 'G7' }[ch] || ch;
    walkBass(S, 'c_bass', bar, ch, nx, { style: style === 'break' ? 'half' : 'bounce', lo: 36, tr });
    if (style !== 'break') comp(S, 'c_organ', bar, ch7, [[0, 3.9, 0.9]], { lo: 55, rootless: false, tr });
    comp(S, 'c_ep', bar, ch7, [[0.5, 0.4, 0.7], [1.5, 0.4, 0.6], [2.5, 0.4, 0.7], [3.5, 0.4, 0.6]], { lo: 60, tr });
    if (style === 'big') { comp(S, 'c_pad', bar, ch7, [[0, 3.9, 1]], { lo: 64, rootless: false, tr }); if (bar % 2 === 1) comp(S, 'c_brass', bar, ch7, [[3, 0.3, 1], [3.5, 0.45, 1]], { lo: 62, tr }); }
    if (style === 'break') {
      S.d('kick', hits('x.......x.......', 0.25, b, 0.8)); S.d('clap', hits('....x.......x...', 0.25, b, 0.8));
    } else {
      S.d('kick', hits('x.....x.x.......', 0.25, b, 0.9));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.6));
      S.d('clap', hits('....x.......x...', 0.25, b, 0.5));
      S.d('hat', hits('x.x.x.x.x.x.x.xo', 0.25, b, 0.5));
      S.d('rim', hits('....x.......x...', 0.25, b, 0.4));
    }
  }
}
function songChorus() {
  const S = new SongBuilder(CHORUS.bpm, CHORUS.bars);
  registerAll(S);
  chorusBars(S, 0, 4, {});
  S.n('c_bell', seq('C6 E6 G6 C7 . . . . | . . . . . . . . | E6 G6 C7 E7 . . . . | . . . . G6 . F6 .', 0.5, 0, 0.6));
  S.d('crash', [[16, 1]]);
  chorusBars(S, 4, 20, {});
  chorusBars(S, 20, 28, { style: 'big' }); S.d('crash', [[80, 1]]);
  chorusBars(S, 28, 36, { style: 'break' }); S.d('crash', [[112, 0.8]]);
  chorusBars(S, 36, 44, { style: 'big' }); S.d('crash', [[144, 1.1]]);
  S.d('snare', hits('....x.x.xxxxxxxx', 0.25, 140, 0.5));
  // エンド
  comp(S, 'c_brass', 44, 'C6', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 3, 1.1]], { lo: 60, rootless: false });
  comp(S, 'c_organ', 44, 'Cmaj9', [[1, 6, 1]], { lo: 55, rootless: false });
  S.n('c_bass', [[176, 36, 0.3, 1], [176.5, 36, 0.3, 1], [177, 36, 4, 1]]);
  S.n('c_bell', seq('. . G6 C7 E7 G7 C8 .', 0.25, 177, 0.6));
  S.d('kick', [[176, 1], [176.5, 0.9], [177, 1.1]]); S.d('snare', [[176, 0.8], [176.5, 0.7], [177, 0.9]]); S.d('crash', [[177, 1.2]]);
  return S.build();
}
function practiceChorus() {
  const S = new SongBuilder(CHORUS.bpm, 8); registerAll(S);
  chorusBars(S, 4, 12, {});
  for (const t of Object.values(S.tr)) t.notes = t.notes.map(n => [n[0] - 16, n[1], n[2], n[3]]);
  for (const d of Object.values(S.dr)) d.hits = d.hits.map(h => [h[0] - 16, h[1], h[2]]);
  S.kickBeats = S.kickBeats.map(k => k - 16);
  return S.build();
}

// =====================================================================
//  4) にんにん道場   BPM 126 / Dマイナー(和風ファンク)
//     0-3 イントロ / 4-11 A / 12-19 A' / 20-27 B / 28-35 C(太鼓ブレイク) / 36-43 A'' / 44-51 D / 52-55 エンド
// =====================================================================
const NINJA = { bpm: 126, bars: 56 };
const NJ_A = ['Dm', 'Bbmaj7', 'C', 'Dm', 'Dm', 'Bbmaj7', 'Gm7', 'A7sus4'];
const NJ_B = ['Gm7', 'Am7', 'Bbmaj7', 'C', 'Gm7', 'Am7', 'Bbmaj7', 'A7sus4'];
const NJ_MEL_A = 'D5 - - - Eb5 D5 A4 - | Bb4 - - - A4 - G4 - | A4 - C5 - D5 - Eb5 - | D5 - - - - - . . | A5 - - - G5 A5 Bb5 - | A5 - - - G5 - D5 - | F5 - - - G5 - A5 - | A5 - - - - - . .';
const NJ_MEL_B = 'G5 - - - F5 - D5 - | E5 - - - C5 - A4 - | D5 - - - F5 - Bb5 - | A5 - G5 - E5 - C5 - | G5 - - - F5 - D5 - | E5 - - - G5 - C6 - | D6 - - - C6 - Bb5 - | A5 - - - E5 - A5 -';
// 琴のリフ(根音からの音程で書く: 0=根音)
const NJ_KOTO = [0, -5, 0, 1, 0, -5, -7, -5];
function ninjaBars(S, from, to, chords, { tr = 0, mel = null, drums = 'full', koto = true, pad = true, bass = 'funk', steel = false } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], nx = chords[(i + 1) % chords.length], b = bar * 4;
    walkBass(S, 'n_bass', bar, ch, nx, { tr, style: bass, lo: 31 });
    if (pad) comp(S, 'n_pad', bar, ch, [[0, 3.9, 1]], { tr, lo: 57, rootless: false });
    if (koto) {
      const r = rootOf(ch, 67, tr);
      const isMin = parseChord(ch).minor;
      for (let k = 0; k < 16; k++) {
        if (i % 2 === 1 && k >= 8 && k % 2 === 1) continue;
        let iv = NJ_KOTO[k % 8];
        if (iv === 1 && !isMin) iv = 2;
        S.n('n_koto', [[b + k * 0.25, r + iv, 0.22, k % 4 === 0 ? 0.9 : 0.6]]);
      }
    }
    if (steel) arp(S, 'n_steel', bar, ch, [0, null, 2, null, 1, null, 3, null], 0.5, { tr, lo: 74, vel: 0.7 });
    if (drums === 'full') {
      S.d('kick', hits('x.....x...x.....', 0.25, b));
      S.d('snare', hits('....x.......x..o', 0.25, b, 0.7));
      S.d('hat', hits('x.x.x.xxx.x.x.x.', 0.25, b, 0.5));
      S.d('taiko', hits('x.........x.....', 0.25, b, 0.6));
    } else if (drums === 'taiko') {
      S.d('taiko', hits('x..x..x.x.x.x..x', 0.25, b, 0.8));
      S.d('wood', hits('....x.......x...', 0.25, b, 0.6).map(h => [h[0], h[1], 1200]));
    } else if (drums === 'light') {
      S.d('taiko', hits('x.......x.......', 0.25, b, 0.7));
      S.d('hat', hits('..x...x...x...x.', 0.25, b, 0.4));
    } else if (drums === 'big') {
      S.d('kick', hits('x...x.x...x.x...', 0.25, b));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.8));
      S.d('clap', hits('....x.......x...', 0.25, b, 0.5));
      S.d('hat', hits('xxxxxxxxxxxxxxxx', 0.25, b, 0.45));
      S.d('taiko', hits('x.....x...x...x.', 0.25, b, 0.7));
    }
  }
  if (mel) S.n('n_flute', seq(mel, 0.5, from * 4, 1, tr));
}
function songNinja() {
  const S = new SongBuilder(NINJA.bpm, NINJA.bars);
  registerAll(S);
  S.d('wood', [[0, 1, 1300], [1, 1, 1300], [2, 1, 1300], [2.5, 0.9, 1300], [2.75, 0.9, 1300], [3, 1.1, 1300]]);
  S.d('taiko', hits('x.......x.......x...x...x.x.xxxx', 0.25, 4, 0.8));
  S.n('n_flute', seq('D5 - - - - - Eb5 - | D5 - - - A4 - - -', 0.5, 4, 0.9));
  ninjaBars(S, 2, 4, NJ_A, { drums: 'light', koto: true });
  S.d('crash', [[16, 1]]);
  ninjaBars(S, 4, 12, NJ_A, { mel: NJ_MEL_A });
  ninjaBars(S, 12, 20, NJ_A, { mel: NJ_MEL_A, steel: true });
  S.d('crash', [[48, 0.8], [80, 1]]); S.d('taiko', hits('x.x.x.x.xxxxxxxx', 0.25, 76, 0.7));
  ninjaBars(S, 20, 28, NJ_B, { mel: NJ_MEL_B, steel: true, bass: 'oct16' });
  S.d('crash', [[112, 1]]);
  ninjaBars(S, 28, 36, NJ_A, { drums: 'taiko', koto: false, pad: true, bass: 'half' });
  S.n('n_koto', seq('D5 . A5 . D6 . A5 . | Bb5 . F5 . D5 . F5 . | C6 . G5 . E5 . G5 . | D6 . A5 . F5 . A5 . | D5 . A5 . D6 . A5 . | Bb5 . F5 . D5 . F5 . | G5 . Bb5 . D6 . Bb5 . | A5 . E5 . C#6 . E6 .', 0.5, 112, 0.7));
  S.d('taiko', hits('xxxxxxxxxxxxxxxx', 0.25, 140, 0.9).map((h, i) => [h[0], 0.4 + i / 20])); S.d('crash', [[144, 1.1]]);
  ninjaBars(S, 36, 44, NJ_A, { mel: NJ_MEL_A, steel: true, drums: 'big' });
  S.d('crash', [[176, 1]]);
  ninjaBars(S, 44, 52, NJ_B, { mel: NJ_MEL_B, steel: true, drums: 'big', bass: 'oct16' });
  for (const k of [0, 2, 4, 6]) S.n('n_brass', seq('. . . . . . D5+F5+A5 D5+F5+A5', 0.5, 176 + k * 4, 0.8));
  // エンド
  S.n('n_bass', [[208, 38, 0.3, 1], [208.5, 38, 0.3, 0.9], [209, 38, 0.3, 1], [212, 26, 3, 1]]);
  comp(S, 'n_brass', 52, 'Dm', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 62, rootless: false });
  comp(S, 'n_pad', 53, 'Dm', [[0, 3.5, 1.2]], { lo: 57, rootless: false });
  S.n('n_flute', seq('A5 C6 D6 . D6! - - -', 0.5, 208, 1));
  S.d('taiko', [[208, 1], [208.5, 0.9], [209, 1], [212, 1.3]]); S.d('kick', [[208, 1], [208.5, 0.8], [209, 1]]); S.d('crash', [[212, 1.2]]);
  S.d('wood', [[213, 1, 1300], [213.5, 1, 1300]]);
  return S.build();
}
function practiceNinja() {
  const S = new SongBuilder(NINJA.bpm, 4); registerAll(S);
  ninjaBars(S, 0, 4, ['Dm', 'Bbmaj7', 'C', 'Dm'], { drums: 'light', koto: true, pad: false, bass: 'half' });
  return S.build();
}

// =====================================================================
//  5) リズム王国リミックス   BPM 124
// =====================================================================
const REMIX = { bpm: 124, bars: 64 };
const REMIX_SEGMENTS = [
  [4, 12, 'bakery'], [12, 20, 'rally'], [20, 28, 'chorus'], [28, 36, 'ninja'],
  [36, 40, 'bakery'], [40, 44, 'rally'], [44, 48, 'chorus'], [48, 52, 'ninja'],
  [52, 54, 'bakery'], [54, 56, 'rally'], [56, 58, 'ninja'], [58, 60, 'chorus'],
];
function remixChorusChord(bar) {
  const seg = REMIX_SEGMENTS.find(s => s[2] === 'chorus' && bar >= s[0] && bar < s[1]);
  const st = seg ? seg[0] : 20;
  return ['C', 'Am', 'F', 'G'][Math.floor((bar - st) / 2) % 4];
}
function songRemix() {
  const S = new SongBuilder(REMIX.bpm, REMIX.bars);
  registerAll(S);
  S.n('mel', seq('A5 - C6 - A5 G5 F5 -', 0.5, 0, 0.9));
  S.n('r_lead', seq('E5 - G5 - B5 - A5 G5', 0.5, 4, 0.9));
  S.n('c_bell', seq('C6 E6 G6 C7 . . . .', 0.5, 8, 0.8));
  S.n('n_flute', seq('D5 - - - Eb5 D5 A4 -', 0.5, 12, 0.9));
  S.n('bass', [[0, 41, 1.8, 1], [2, 41, 1.8, 0.9]]); S.n('r_bass', [[4, 28, 3.8, 1]]); S.n('c_bass', [[8, 36, 3.8, 1]]); S.n('n_bass', [[12, 38, 3.8, 1]]);
  for (let b = 0; b < 16; b++) S.d('kick', [[b, b < 12 ? 0.7 : 0.9]]);
  S.d('snare', hits('....x...x.x.xxxx', 0.25, 12, 0.6)); S.d('crash', [[16, 1]]);
  for (const [a, z, g] of REMIX_SEGMENTS) {
    if (g === 'bakery') bakeryBars(S, a, z, BK_A, { mel: BK_MEL_A, glock: true, brass: a >= 36 });
    if (g === 'rally') rallyBars(S, a, z, RL_A, { mel: RL_MEL_A, mel2: a >= 36 });
    if (g === 'chorus') chorusBars(S, a, z, { style: a >= 44 ? 'big' : 'full', chordFn: remixChorusChord });
    if (g === 'ninja') ninjaBars(S, a, z, NJ_A, { mel: NJ_MEL_A, steel: a >= 48, drums: a >= 48 ? 'big' : 'full' });
    if (a > 4) S.d('crash', [[a * 4, 0.8]]);
    S.d('tom', [[z * 4 - 1, 0.6, 200], [z * 4 - 0.5, 0.7, 140]]);
  }
  S.n('c_bass', [[240, 36, 0.3, 1], [240.5, 36, 0.3, 1], [241, 36, 0.3, 1], [244, 36, 3, 1.1]]);
  comp(S, 'brass', 60, 'C6', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 60, rootless: false });
  comp(S, 'brass', 61, 'Cmaj9', [[0, 2.8, 1.1]], { lo: 60, rootless: false });
  comp(S, 'c_organ', 61, 'Cmaj9', [[0, 3, 1]], { lo: 55, rootless: false });
  S.n('mel', seq('E6 G6 C7 . C7! - - -', 0.5, 240, 1));
  S.n('glock', seq('. . . . C7 E7 G7 C8', 0.25, 244, 0.8));
  S.d('kick', [[240, 1], [240.5, 0.8], [241, 1], [244, 1.2]]); S.d('snare', [[240, 0.8], [240.5, 0.6], [241, 0.9]]); S.d('crash', [[244, 1.3]]);
  S.d('taiko', [[244, 1]]);
  return S.build();
}

// タイトル画面の曲(ループ、8小節)
function songTitle() {
  const S = new SongBuilder(112, 8); registerAll(S);
  const prog = ['Cmaj7', 'Am7', 'Fmaj7', 'G7sus4', 'Cmaj7', 'Am7', 'Dm7', 'G7'];
  for (let bar = 0; bar < 8; bar++) {
    const ch = prog[bar], nx = prog[(bar + 1) % 8], b = bar * 4;
    walkBass(S, 'bass', bar, ch, nx, { style: 'bounce' });
    comp(S, 'ep', bar, ch, [[0, 1.3, 0.8], [1.5, 0.4, 0.5], [2.5, 0.9, 0.7], [3.5, 0.4, 0.5]], { lo: 57 });
    S.d('kick', hits('x.......x.x.....', 0.25, b, 0.8));
    S.d('clap', hits('....x.......x...', 0.25, b, 0.6));
    S.d('shaker', hits('x.o.x.o.x.o.x.o.', 0.25, b, 0.6));
  }
  S.n('mel', seq('E5 - G5 - C6 - B5 G5 | A5 - - - E5 - . . | F5 - A5 - C6 - D6 - | D6 - C6 - B5 - G5 - | E5 - G5 - C6 - E6 - | E6 - D6 - C6 - A5 - | F5 - A5 - D6 - C6 - | B5 - - - G5 - D6 -', 0.5, 0, 0.9));
  S.n('glock', seq('. . . . . . . . | . . . . C7 . A6 . | . . . . . . . . | . . . . G6 . D7 . | . . . . . . . . | . . . . C7 . A6 . | . . . . . . . . | . . . . . . . .', 0.5, 0, 0.5));
  return S.build();
}
// 結果画面の曲(ループ、4小節)
function songResult() {
  const S = new SongBuilder(96, 4); registerAll(S);
  const prog = ['Fmaj7', 'Em7', 'Dm7', 'G7sus4'];
  for (let bar = 0; bar < 4; bar++) {
    const ch = prog[bar], b = bar * 4;
    walkBass(S, 'bass', bar, ch, prog[(bar + 1) % 4], { style: 'half' });
    comp(S, 'ep', bar, ch, [[0, 1.8, 0.7], [2.5, 1.3, 0.6]], { lo: 57 });
    S.d('kick', hits('x.......x.......', 0.25, b, 0.6)); S.d('rim', hits('....x.......x...', 0.25, b, 0.4)); S.d('shaker', hits('..x...x...x...x.', 0.25, b, 0.4));
  }
  S.n('glock', seq('A6 . . . C7 . . . | G6 . . . E6 . . . | F6 . . . A6 . . . | G6 . . . D6 . . .', 0.5, 0, 0.4));
  return S.build();
}
