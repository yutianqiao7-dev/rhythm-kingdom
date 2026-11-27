// =====================================================================
//  曲その3:カエル池 / ペンギン写真館 / もちつきうさぎ / カニのタップダンス / リミックス2
//  (すべてオリジナル)
// =====================================================================
'use strict';
function registerAll2(S) {
  registerAll(S);
  // カエル池
  S.track('f_bass', 'bass', { vol: 0.9, arg: 0.8 });
  S.track('f_organ', 'organ', { vol: 0.6, pan: -0.25, rev: 0.25 });
  S.track('f_clav', 'pluck', { vol: 0.7, pan: 0.3, rev: 0.2, dly: 0.1 });
  S.track('f_lead', 'marimba', { vol: 1.0, pan: 0.05, rev: 0.3, dly: 0.15 });
  S.track('f_flute', 'flute', { vol: 0.7, pan: -0.1, rev: 0.45, dly: 0.2 });
  // ペンギン写真館
  S.track('p_bass', 'upright', { vol: 1.0 });
  S.track('p_pizz', 'pizz', { vol: 0.8, pan: -0.3, rev: 0.3 });
  S.track('p_bell', 'bell', { vol: 0.75, pan: 0.2, rev: 0.4, dly: 0.2 });
  S.track('p_ep', 'ep', { vol: 0.6, pan: 0.3, rev: 0.3 });
  S.track('p_chip', 'chip', { vol: 0.45, pan: -0.1, rev: 0.25, dly: 0.15 });
  // もちつき
  S.track('m_bass', 'bass', { vol: 0.8, arg: 0.5 });
  S.track('m_shami', 'pizz', { vol: 1.0, pan: -0.25, rev: 0.25 });
  S.track('m_koto', 'steel', { vol: 0.7, pan: 0.35, rev: 0.35, dly: 0.15 });
  S.track('m_fue', 'flute', { vol: 0.95, pan: 0.05, rev: 0.45, dly: 0.2 });
  S.track('m_pad', 'pad', { vol: 0.7, rev: 0.5 });
  // カニ
  S.track('k_bass', 'upright', { vol: 1.05 });
  S.track('k_ep', 'ep', { vol: 0.75, pan: -0.2, rev: 0.25 });
  S.track('k_brass', 'brass', { vol: 0.75, pan: 0.15, rev: 0.25 });
  S.track('k_lead', 'lead', { vol: 0.7, pan: 0.05, rev: 0.3, dly: 0.2, arg: 'triangle' });
  S.track('k_bell', 'bell', { vol: 0.5, pan: 0.4, rev: 0.4 });
  S.drum('cowbell', 'cowbell', { vol: 0.45, pan: 0.3 });
}

// ---------------------------------------------------------------------
//  4) カエル池   BPM 108 / Gメジャー(うら拍がはずむスワンプ・ポップ)
// ---------------------------------------------------------------------
const FROG = { bpm: 108, bars: 56 };
const FR_A = ['Gmaj7', 'Em7', 'Cmaj7', 'D7', 'Gmaj7', 'Em7', 'Am7', 'D7'];
const FR_B = ['Cmaj7', 'D6', 'Bm7', 'Em7', 'Am7', 'D7', 'Gmaj7', 'D7sus4'];
const FR_MEL_A = 'G5 - B5 - D6 - B5 G5 | E5 - G5 - B5 - A5 - | E5 - G5 - C6 - B5 A5 | F#5 - - - A5 - D5 - | G5 - B5 - D6 - E6 D6 | B5 - G5 - E5 - G5 - | A5 - C6 - E6 - D6 C6 | B5 - A5 - F#5 - D5 -';
const FR_MEL_B = 'E6 - - - D6 - C6 - | D6 - - - A5 - F#5 - | B5 - - - A5 - G5 - | E5 - - - - - . . | C6 - - - B5 - A5 - | F#5 - - - A5 - D6 - | B5 - - - D6 - G6 - | F#6 - - - . . . .';
function frogBars(S, from, to, chords, { mel = null, melInst = 'f_lead', drums = 'full', flute = false, tr = 0 } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], nx = chords[(i + 1) % chords.length], b = bar * 4;
    walkBass(S, 'f_bass', bar, ch, nx, { tr, style: drums === 'light' ? 'half' : 'bounce', lo: 31 });
    // うら拍のオルガン(カエルが跳ぶところ)
    comp(S, 'f_organ', bar, ch, [[0.5, 0.25, 0.7], [1.5, 0.25, 0.6], [2.5, 0.25, 0.7], [3.5, 0.25, 0.6]], { tr, lo: 59 });
    if (drums !== 'light') arp(S, 'f_clav', bar, ch, [0, null, 2, 1, null, 3, null, 2, 0, null, 2, 1, null, 4, 3, null], 0.25, { tr, lo: 67, vel: 0.6 });
    if (drums === 'full' || drums === 'big') {
      S.d('kick', hits('x.....x.x.......', 0.25, b));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.75));
      S.d('hat', hits('x.x.x.x.x.x.x.x.', 0.25, b, 0.4));
      S.d('ohat', hits('..x...x...x...x.', 0.25, b, 0.35));
      S.d('shaker', hits('xoxoxoxoxoxoxoxo', 0.25, b, 0.4));
      if (drums === 'big') S.d('conga', hits('..x..x.x..x..xx.', 0.25, b, 0.55).map(h => [h[0], h[1], 260 + (h[0] % 1) * 160]));
    } else if (drums === 'light') {
      S.d('kick', hits('x.......x.......', 0.25, b, 0.7));
      S.d('rim', hits('....x.......x...', 0.25, b, 0.5));
      S.d('shaker', hits('..x...x...x...x.', 0.25, b, 0.4));
    }
  }
  if (mel) S.n(melInst, seq(mel, 0.5, from * 4, 1, tr));
  if (flute && mel) S.n('f_flute', seq(mel, 0.5, from * 4, 0.6, tr + 12));
}
function songFrog() {
  const S = new SongBuilder(FROG.bpm, FROG.bars); registerAll2(S);
  frogBars(S, 0, 4, FR_A, { drums: 'light' });
  S.n('f_flute', seq('D6 - - - B5 - - - | C6 - - - A5 - - - | B5 - - - G5 - E5 - | F#5 - - - - - - -', 0.5, 0, 0.8));
  S.d('snare', hits('........x.x.xxxx', 0.25, 12, 0.6)); S.d('crash', [[16, 1]]);
  frogBars(S, 4, 12, FR_A, { mel: FR_MEL_A });
  frogBars(S, 12, 20, FR_A, { mel: FR_MEL_A, flute: true });
  S.d('crash', [[48, 0.8], [80, 1]]);
  frogBars(S, 20, 28, FR_B, { mel: FR_MEL_B, drums: 'big' });
  S.d('crash', [[112, 1]]);
  frogBars(S, 28, 36, FR_B, { drums: 'light' });
  S.n('f_flute', seq('E6 - - - - - D6 - | D6 - - - A5 - - - | B5 - - - - - G5 - | E5 - - - - - - - | C6 - - - - - A5 - | A5 - - - D6 - - - | D6 - - - B5 - G5 - | A5 - - - - - - -', 0.5, 112, 0.9));
  S.d('snare', hits('x.x.x.x.xxxxxxxx', 0.25, 140, 0.6).map((h, i) => [h[0], h[1] * (0.5 + i / 24)])); S.d('crash', [[144, 1.1]]);
  frogBars(S, 36, 44, FR_A, { mel: FR_MEL_A, flute: true, drums: 'big' });
  S.d('crash', [[176, 1]]);
  frogBars(S, 44, 52, FR_A, { mel: FR_MEL_A, flute: true, drums: 'big', tr: 2 });
  // エンド(Aメジャーで終わる)
  S.n('f_bass', [[208, 33, 0.3, 1], [208.5, 33, 0.3, 0.9], [209, 45, 0.3, 1], [212, 33, 3, 1]]);
  comp(S, 'brass', 52, 'A6', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 61, rootless: false });
  comp(S, 'brass', 53, 'Amaj9', [[0, 2.5, 1.1]], { lo: 61, rootless: false });
  comp(S, 'f_organ', 53, 'Amaj9', [[0, 3, 0.9]], { lo: 57, rootless: false });
  S.n('f_lead', seq('E6 F#6 A6 . A6! - - -', 0.5, 208, 1));
  S.d('kick', [[208, 1], [208.5, 0.8], [209, 1], [212, 1.2]]); S.d('snare', [[208, 0.8], [208.5, 0.6], [209, 0.9]]); S.d('crash', [[212, 1.2]]);
  return S.build();
}
function practiceFrog() { const S = new SongBuilder(FROG.bpm, 4); registerAll2(S); frogBars(S, 0, 4, FR_A, { drums: 'light' }); return S.build(); }

// ---------------------------------------------------------------------
//  5) ペンギン写真館   BPM 104 / Cメジャー(ぴょこぴょこポルカ)
// ---------------------------------------------------------------------
const PHOTO = { bpm: 104, bars: 56 };
const PH_A = ['C', 'Am', 'F', 'G7', 'C', 'Am', 'Dm7', 'G7'];
const PH_B = ['F', 'G', 'Em7', 'Am', 'Dm7', 'G7', 'C', 'G7'];
const PH_MEL_A = 'E5 - G5 - C6 - G5 - | A5 - - - E5 - . . | F5 - A5 - C6 - A5 - | G5 - - - . . . . | E5 - G5 - C6 - E6 - | D6 - C6 - A5 - . . | F5 - A5 - D6 - C6 - | B5 - - - G5 - . .';
const PH_MEL_B = 'A5 - - - C6 - A5 - | B5 - - - D6 - B5 - | G5 - - - B5 - G5 - | A5 - - - - - . . | F5 - A5 - D6 - F6 - | E6 - D6 - B5 - G5 - | C6 - - - G5 - E5 - | D5 - - - . . . .';
function photoBars(S, from, to, chords, { mel = null, melInst = 'p_bell', drums = 'full', chip = false, tr = 0 } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], nx = chords[(i + 1) % chords.length], b = bar * 4;
    const r = rootOf(ch, 36, tr);
    S.n('p_bass', [[b, r, 0.45, 1], [b + 1, r + 7, 0.45, 0.8], [b + 2, r, 0.45, 0.9], [b + 3, r + 7, 0.45, 0.8]]);
    comp(S, 'p_pizz', bar, ch, [[0.5, 0.3, 0.8], [1.5, 0.3, 0.7], [2.5, 0.3, 0.8], [3.5, 0.3, 0.7]], { tr, lo: 60 });
    if (drums !== 'light') comp(S, 'p_ep', bar, ch, [[0, 1.5, 0.5], [2, 1.5, 0.45]], { tr, lo: 55 });
    if (drums === 'full' || drums === 'big') {
      S.d('kick', hits('x.......x.......', 0.25, b));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.6));
      S.d('hat', hits('..x...x...x...x.', 0.25, b, 0.45));
      S.d('wood', hits('x...x...x...x..x', 0.25, b, 0.3).map(h => [h[0], h[1], 1100]));
      if (drums === 'big') S.d('clap', hits('....x.......x...', 0.25, b, 0.6));
    } else {
      S.d('kick', hits('x.......x.......', 0.25, b, 0.6));
      S.d('hat', hits('..x...x...x...x.', 0.25, b, 0.35));
    }
  }
  if (mel) S.n(melInst, seq(mel, 0.5, from * 4, 1, tr));
  if (chip && mel) S.n('p_chip', seq(mel, 0.5, from * 4, 0.7, tr - 12));
}
function songPhoto() {
  const S = new SongBuilder(PHOTO.bpm, PHOTO.bars); registerAll2(S);
  photoBars(S, 0, 4, PH_A, { drums: 'light' });
  S.n('p_bell', seq('G5 . C6 . E6 . G6 . | . . . . . . . . | A5 . C6 . F6 . A6 . | G6 - - - . . . .', 0.5, 0, 0.7));
  S.d('snare', hits('........x.x.xxxx', 0.25, 12, 0.5)); S.d('crash', [[16, 0.8]]);
  photoBars(S, 4, 12, PH_A, { mel: PH_MEL_A });
  photoBars(S, 12, 20, PH_A, { mel: PH_MEL_A, chip: true });
  S.d('crash', [[48, 0.7], [80, 0.9]]);
  photoBars(S, 20, 28, PH_B, { mel: PH_MEL_B, drums: 'big' });
  S.d('crash', [[112, 0.9]]);
  photoBars(S, 28, 36, PH_A, { drums: 'light', mel: PH_MEL_A, melInst: 'flute' });
  S.d('crash', [[144, 0.9]]);
  photoBars(S, 36, 44, PH_B, { mel: PH_MEL_B, chip: true, drums: 'big' });
  S.d('crash', [[176, 1]]);
  photoBars(S, 44, 52, PH_A, { mel: PH_MEL_A, chip: true, drums: 'big' });
  S.n('p_bass', [[208, 36, 0.3, 1], [208.5, 36, 0.3, 0.9], [209, 48, 0.3, 1], [212, 36, 3, 1]]);
  comp(S, 'brass', 52, 'C6', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 60, rootless: false });
  comp(S, 'brass', 53, 'Cmaj9', [[0, 2.5, 1.1]], { lo: 60, rootless: false });
  S.n('p_bell', seq('E6 G6 C7 . C7! - - -', 0.5, 208, 1));
  S.n('glock', seq('. . . . C7 E7 G7 C8', 0.25, 212, 0.7));
  S.d('kick', [[208, 1], [208.5, 0.8], [209, 1], [212, 1.2]]); S.d('snare', [[208, 0.8], [208.5, 0.6], [209, 0.9]]); S.d('crash', [[212, 1.1]]);
  return S.build();
}
function practicePhoto() { const S = new SongBuilder(PHOTO.bpm, 4); registerAll2(S); photoBars(S, 0, 4, PH_A, { drums: 'light' }); return S.build(); }

// ---------------------------------------------------------------------
//  6) もちつきうさぎ   BPM 116 / Dマイナー(お祭りばやし)
// ---------------------------------------------------------------------
const MOCHI = { bpm: 116, bars: 56 };
const MC_A = ['Dm', 'Dm', 'C', 'Dm', 'Bbmaj7', 'C', 'Dm', 'Dm'];
const MC_B = ['Bbmaj7', 'C', 'Am7', 'Dm', 'Gm7', 'C', 'Dm', 'Asus4'];
const MC_MEL_A = 'D6 - F6 - G6 - A6 - | G6 - F6 - D6 - - - | C6 - D6 - F6 - G6 - | A6 - - - G6 - . . | D6 - - - F6 - G6 - | A6 - C7 - A6 - G6 - | F6 - G6 - F6 - D6 - | D6 - - - . . . .';
const MC_MEL_B = 'A6 - - - G6 - F6 - | G6 - - - F6 - D6 - | E6 - - - D6 - C6 - | D6 - - - - - . . | Bb5 - D6 - F6 - D6 - | C6 - E6 - G6 - E6 - | D6 - F6 - A6 - G6 - | A6 - - - E6 - . .';
function mochiBars(S, from, to, chords, { mel = null, drums = 'full', koto = false, tr = 0 } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], b = bar * 4;
    const r = rootOf(ch, 38, tr);
    S.n('m_bass', [[b, r, 0.9, 1], [b + 1.5, r, 0.4, 0.7], [b + 2, r + 7, 0.9, 0.85], [b + 3.5, r + 12, 0.4, 0.6]]);
    // 三味線っぽいきざみ
    const ns = chordNotes(ch, 62, { tr });
    [[0, 0], [0.5, 1], [1, 2], [1.5, 1], [2, 0], [2.5, 1], [3, 2], [3.75, 1]].forEach(([o, k], j) => S.n('m_shami', [[b + o, ns[k % ns.length], 0.2, j % 2 ? 0.55 : 0.8]]));
    if (koto) arp(S, 'm_koto', bar, ch, [0, null, null, 2, null, null, 4, null, 3, null, null, 2, null, 1, null, null], 0.25, { tr, lo: 74, vel: 0.55 });
    if (drums === 'full' || drums === 'big') {
      S.d('taiko', hits('x.....x.x.......', 0.25, b, 0.85));
      S.d('rim', hits('x.x.x.x.x.x.x.x.', 0.25, b, 0.4));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.45));
      S.d('wood', hits('..x...x...x...x.', 0.25, b, 0.35).map(h => [h[0], h[1], 1300]));
      if (drums === 'big') { S.d('kick', hits('x...x...x...x...', 0.25, b, 0.7)); S.d('tom', hits('..........x.x...', 0.25, b, 0.45).map(h => [h[0], h[1], 160])); }
    } else {
      S.d('taiko', hits('x.......x.......', 0.25, b, 0.6));
      S.d('rim', hits('....x.......x...', 0.25, b, 0.35));
      comp(S, 'm_pad', bar, ch, [[0, 3.9, 0.8]], { tr, lo: 57, rootless: false });
    }
  }
  if (mel) S.n('m_fue', seq(mel, 0.5, from * 4, 1, tr));
}
function songMochi() {
  const S = new SongBuilder(MOCHI.bpm, MOCHI.bars); registerAll2(S);
  mochiBars(S, 0, 4, MC_A, { drums: 'light' });
  S.n('m_fue', seq('A6 - - - - - G6 - | A6 - - - D7 - - - | C7 - A6 - G6 - F6 - | D6 - - - - - - -', 0.5, 0, 0.8));
  S.d('taiko', hits('x.x.x.x.xxxxXXXX', 0.25, 12, 0.7)); S.d('crash', [[16, 0.9]]);
  mochiBars(S, 4, 12, MC_A, { mel: MC_MEL_A });
  mochiBars(S, 12, 20, MC_A, { mel: MC_MEL_A, koto: true });
  S.d('crash', [[48, 0.7], [80, 1]]);
  mochiBars(S, 20, 28, MC_B, { mel: MC_MEL_B, koto: true, drums: 'big' });
  S.d('crash', [[112, 1]]);
  mochiBars(S, 28, 36, MC_A, { drums: 'light', koto: true });
  S.n('m_fue', seq('D7 - - - - - C7 - | A6 - - - - - - - | G6 - - - A6 - C7 - | A6 - - - - - - - | F6 - - - G6 - A6 - | C7 - - - A6 - G6 - | F6 - - - - - E6 - | D6 - - - - - - -', 0.5, 112, 0.85));
  S.d('taiko', hits('x.x.x.x.xxxxXXXX', 0.25, 140, 0.8)); S.d('crash', [[144, 1.1]]);
  mochiBars(S, 36, 44, MC_B, { mel: MC_MEL_B, koto: true, drums: 'big' });
  S.d('crash', [[176, 1]]);
  mochiBars(S, 44, 52, MC_A, { mel: MC_MEL_A, koto: true, drums: 'big' });
  S.n('m_bass', [[208, 38, 0.3, 1], [208.5, 38, 0.3, 0.9], [209, 50, 0.3, 1], [212, 38, 3, 1]]);
  comp(S, 'brass', 52, 'Dm', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 62, rootless: false });
  comp(S, 'brass', 53, 'D', [[0, 2.5, 1.1]], { lo: 62, rootless: false });
  S.n('m_fue', seq('A6 C7 D7 . D7! - - -', 0.5, 208, 1));
  S.d('taiko', [[208, 1], [208.5, 0.8], [209, 1], [212, 1.3]]); S.d('crash', [[212, 1.1]]); S.d('kick', [[212, 1]]);
  return S.build();
}
function practiceMochi() { const S = new SongBuilder(MOCHI.bpm, 4); registerAll2(S); mochiBars(S, 0, 4, MC_A, { drums: 'light' }); return S.build(); }

// ---------------------------------------------------------------------
//  7) カニのタップダンス   BPM 112 / Aマイナー(ジャズ・ファンク)
// ---------------------------------------------------------------------
const CRAB = { bpm: 112, bars: 56 };
const CR_A = ['Am9', 'D9', 'Am9', 'D9', 'Fmaj7', 'E7', 'Am9', 'E7'];
const CR_B = ['Dm9', 'G9', 'Cmaj9', 'Fmaj7', 'Bm7b5', 'E7', 'Am9', 'E7'];
const CR_MEL_A = 'A5 - C6 - E6 - D6 C6 | D6 - - - F#5 - A5 - | A5 - C6 - E6 - G6 E6 | F#6 - - - D6 - . . | F5 - A5 - C6 - E6 - | D6 - C6 - B5 - G#5 - | A5 - C6 - E6 - A6 - | G#6 - - - E6 - . .';
const CR_MEL_B = 'F6 - - - E6 - D6 - | B5 - - - D6 - F6 - | E6 - - - D6 - C6 - | A5 - - - C6 - E6 - | D6 - - - C6 - B5 - | G#5 - - - B5 - D6 - | C6 - - - B5 - A5 - | G#5 - - - . . . .';
function crabBars(S, from, to, chords, { mel = null, drums = 'full', brass = false, tr = 0 } = {}) {
  for (let i = 0; i < to - from; i++) {
    const bar = from + i, ch = chords[i % chords.length], nx = chords[(i + 1) % chords.length], b = bar * 4;
    walkBass(S, 'k_bass', bar, ch, nx, { tr, style: drums === 'light' ? 'walk' : 'funk', lo: 33 });
    comp(S, 'k_ep', bar, ch, [[0, 0.4, 0.8], [0.75, 0.2, 0.55], [1.5, 0.4, 0.7], [2.75, 0.2, 0.55], [3.5, 0.4, 0.65]], { tr, lo: 57 });
    if (brass && i % 2 === 1) comp(S, 'k_brass', bar, ch, [[2.5, 0.25, 1], [3, 0.25, 0.9], [3.5, 0.4, 1.1]], { tr, lo: 62 });
    if (drums === 'full' || drums === 'big') {
      S.d('kick', hits('x..x..x...x..x..', 0.25, b));
      S.d('snare', hits('....x.......x...', 0.25, b, 0.75));
      S.d('snare', hits('.......o.o......', 0.25, b, 0.3));
      S.d('hat', hits('xxxxxxxxxxxxxxxx', 0.25, b, 0.42));
      if (drums === 'big') { S.d('ohat', hits('..x...x...x...x.', 0.25, b, 0.4)); S.d('cowbell', hits('x..x..x...x.x...', 0.25, b, 0.5)); }
    } else {
      S.d('kick', hits('x.......x.......', 0.25, b, 0.7));
      S.d('hat', hits('..x...x...x...x.', 0.25, b, 0.4));
    }
  }
  if (mel) S.n('k_lead', seq(mel, 0.5, from * 4, 1, tr));
}
function songCrab() {
  const S = new SongBuilder(CRAB.bpm, CRAB.bars); registerAll2(S);
  crabBars(S, 0, 4, CR_A, { drums: 'light' });
  S.n('k_bell', seq('E6 . . A6 . . C7 . | . . . . . . . . | E6 . . A6 . . C7 . | B6 - - - G#6 - . .', 0.5, 0, 0.8));
  S.d('snare', hits('....x.x.xxxxXXXX', 0.25, 12, 0.6)); S.d('crash', [[16, 1]]);
  crabBars(S, 4, 12, CR_A, { mel: CR_MEL_A });
  crabBars(S, 12, 20, CR_A, { mel: CR_MEL_A, brass: true });
  S.d('crash', [[48, 0.8], [80, 1]]);
  crabBars(S, 20, 28, CR_B, { mel: CR_MEL_B, brass: true, drums: 'big' });
  S.d('crash', [[112, 1]]);
  crabBars(S, 28, 36, CR_A, { drums: 'light' });
  S.n('k_bell', seq('A6 - - - E6 - - - | F#6 - - - D6 - - - | A6 - - - C7 - - - | B6 - - - - - - - | A6 - - - F6 - - - | E6 - - - G#6 - - - | A6 - - - E6 - - - | G#6 - - - - - - -', 0.5, 112, 0.8));
  S.d('snare', hits('x.x.x.x.xxxxxxxx', 0.25, 140, 0.6).map((h, i) => [h[0], h[1] * (0.5 + i / 24)])); S.d('crash', [[144, 1.1]]);
  crabBars(S, 36, 44, CR_B, { mel: CR_MEL_B, brass: true, drums: 'big' });
  S.d('crash', [[176, 1]]);
  crabBars(S, 44, 52, CR_A, { mel: CR_MEL_A, brass: true, drums: 'big' });
  S.n('k_bass', [[208, 33, 0.3, 1], [208.5, 33, 0.3, 0.9], [209, 45, 0.3, 1], [212, 33, 3, 1]]);
  comp(S, 'k_brass', 52, 'Am9', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 60, rootless: false });
  comp(S, 'k_brass', 53, 'Am9', [[0, 2.5, 1.1]], { lo: 60, rootless: false });
  S.n('k_lead', seq('E6 G6 A6 . A6! - - -', 0.5, 208, 1));
  S.d('kick', [[208, 1], [208.5, 0.8], [209, 1], [212, 1.2]]); S.d('snare', [[208, 0.8], [208.5, 0.6], [209, 0.9]]); S.d('crash', [[212, 1.2]]);
  return S.build();
}
function practiceCrab() { const S = new SongBuilder(CRAB.bpm, 4); registerAll2(S); crabBars(S, 0, 4, CR_A, { drums: 'light' }); return S.build(); }

// ---------------------------------------------------------------------
//  リミックス2   BPM 118
// ---------------------------------------------------------------------
const REMIX2 = { bpm: 118, bars: 64 };
const REMIX2_SEGMENTS = [
  [4, 12, 'frog'], [12, 20, 'photo'], [20, 28, 'mochi'], [28, 36, 'crab'],
  [36, 40, 'frog'], [40, 44, 'photo'], [44, 48, 'mochi'], [48, 52, 'crab'],
  [52, 54, 'frog'], [54, 56, 'mochi'], [56, 58, 'photo'], [58, 60, 'crab'],
];
function songRemix2() {
  const S = new SongBuilder(REMIX2.bpm, REMIX2.bars); registerAll2(S);
  S.n('f_lead', seq('G5 - B5 - D6 - B5 G5', 0.5, 0, 0.9));
  S.n('p_bell', seq('E5 - G5 - C6 - G5 -', 0.5, 4, 0.9));
  S.n('m_fue', seq('D6 - F6 - G6 - A6 -', 0.5, 8, 0.9));
  S.n('k_lead', seq('A5 - C6 - E6 - D6 C6', 0.5, 12, 0.9));
  S.n('f_bass', [[0, 31, 3.8, 1]]); S.n('p_bass', [[4, 36, 3.8, 1]]); S.n('m_bass', [[8, 38, 3.8, 1]]); S.n('k_bass', [[12, 33, 3.8, 1]]);
  for (let b = 0; b < 16; b++) S.d('kick', [[b, b < 12 ? 0.7 : 0.9]]);
  S.d('snare', hits('....x...x.x.xxxx', 0.25, 12, 0.6)); S.d('crash', [[16, 1]]);
  for (const [a, z, g] of REMIX2_SEGMENTS) {
    if (g === 'frog') frogBars(S, a, z, FR_A, { mel: FR_MEL_A, flute: a >= 36, drums: a >= 36 ? 'big' : 'full' });
    if (g === 'photo') photoBars(S, a, z, PH_A, { mel: PH_MEL_A, chip: a >= 36, drums: a >= 36 ? 'big' : 'full' });
    if (g === 'mochi') mochiBars(S, a, z, MC_A, { mel: MC_MEL_A, koto: a >= 36, drums: a >= 36 ? 'big' : 'full' });
    if (g === 'crab') crabBars(S, a, z, CR_A, { mel: CR_MEL_A, brass: a >= 36, drums: a >= 36 ? 'big' : 'full' });
    if (a > 4) S.d('crash', [[a * 4, 0.8]]);
    S.d('tom', [[z * 4 - 1, 0.6, 200], [z * 4 - 0.5, 0.7, 140]]);
  }
  S.n('k_bass', [[240, 33, 0.3, 1], [240.5, 33, 0.3, 1], [241, 33, 0.3, 1], [244, 33, 3, 1.1]]);
  comp(S, 'brass', 60, 'A6', [[0, 0.3, 1], [0.5, 0.3, 0.9], [1, 0.4, 1]], { lo: 61, rootless: false });
  comp(S, 'brass', 61, 'Amaj9', [[0, 2.8, 1.1]], { lo: 61, rootless: false });
  comp(S, 'f_organ', 61, 'Amaj9', [[0, 3, 1]], { lo: 57, rootless: false });
  S.n('f_lead', seq('E6 F#6 A6 . A6! - - -', 0.5, 240, 1));
  S.n('glock', seq('. . . . A6 C#7 E7 A7', 0.25, 244, 0.8));
  S.d('kick', [[240, 1], [240.5, 0.8], [241, 1], [244, 1.2]]); S.d('snare', [[240, 0.8], [240.5, 0.6], [241, 0.9]]); S.d('crash', [[244, 1.3]]);
  S.d('taiko', [[244, 1]]);
  return S.build();
}
