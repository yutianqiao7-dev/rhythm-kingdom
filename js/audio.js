// =====================================================================
//  音のエンジン:シンセ楽器・ドラム・効果音・曲の書き出し(OfflineAudioContext)
//  どの楽器関数も (c=AudioContext, out=出力ノード, t=鳴らす時刻, ...) の形。
//  リアルタイム用にもオフライン書き出し用にも同じ関数を使う。
// =====================================================================
'use strict';

const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(n) {               // 'C4' 'F#3' 'Bb5' → MIDI番号 / 数値ならそのまま
  if (typeof n === 'number') return n;
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) throw new Error('bad note ' + n);
  return 12 * (+m[3] + 1) + NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// ---- 文脈ごとの共有バッファ(ノイズなど) ----
const _cache = new WeakMap();
function shared(c) {
  let s = _cache.get(c);
  if (s) return s;
  s = {};
  const sr = c.sampleRate;
  const nb = c.createBuffer(1, sr * 2, sr);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  s.noise = nb;
  // ピンクっぽいノイズ
  const pb = c.createBuffer(1, sr * 2, sr);
  const p = pb.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < p.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056;
    p[i] = (b0 + b1 + b2 + w * 0.1848) * 0.9;
  }
  s.pink = pb;
  // 声っぽい音源用:パルス波の周期波形
  const real = new Float32Array(40), imag = new Float32Array(40);
  for (let k = 1; k < 40; k++) imag[k] = (1 / k) * Math.pow(0.92, k);
  s.glottal = c.createPeriodicWave(real, imag);
  // オルガン
  const r2 = new Float32Array(12), i2 = new Float32Array(12);
  [0, 1, 0.6, 0.0, 0.45, 0, 0.25, 0, 0.18, 0, 0, 0].forEach((v, k) => i2[k] = v);
  s.organ = c.createPeriodicWave(r2, i2);
  // リバーブのインパルス
  s.ir = makeIR(c, 2.6, 2.4);
  s.irShort = makeIR(c, 0.9, 3.0);
  _cache.set(c, s);
  return s;
}
function makeIR(c, sec, decay) {
  const sr = c.sampleRate, n = Math.floor(sr * sec);
  const b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n;
      const env = Math.pow(1 - x, decay) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
      lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * x);   // 後ろほど暗く
      d[i] = lp * env * 0.9;
    }
    // 初期反射
    for (let k = 0; k < 9; k++) {
      const at = Math.floor(sr * (0.007 + Math.random() * 0.05));
      d[at] += (Math.random() * 2 - 1) * 0.5 * (1 - k / 10);
    }
  }
  return b;
}

// ---- 基本の部品 ----
function env(c, g, t, a, peak, d, sus, r, len) {   // ADSR(len=鳴らす長さ)
  const p = g.gain;
  p.cancelScheduledValues(t);
  p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(peak, t + a);
  p.setTargetAtTime(peak * sus, t + a, d / 3);
  const off = t + Math.max(len, a + 0.005);
  p.setTargetAtTime(0.0001, off, r / 4);
  return off + r * 1.2;
}
function gainNode(c, v, out) { const g = c.createGain(); g.gain.value = v; if (out) g.connect(out); return g; }
function noiseSrc(c, t, dur, pink) {
  const s = c.createBufferSource();
  s.buffer = pink ? shared(c).pink : shared(c).noise;
  s.loop = true;
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.05);
  return s;
}
function osc(c, type, f, t, stop) {
  const o = c.createOscillator();
  if (type === 'glottal') o.setPeriodicWave(shared(c).glottal);
  else if (type === 'organ') o.setPeriodicWave(shared(c).organ);
  else o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.start(t); o.stop(stop);
  return o;
}

// =====================================================================
//  ドラム
// =====================================================================
const Drum = {
  kick(c, out, t, v = 1, tone = 1) {
    const g = gainNode(c, 0, out);
    const o = osc(c, 'sine', 160 * tone, t, t + 0.6);
    o.frequency.exponentialRampToValueAtTime(48 * tone, t + 0.11);
    o.frequency.exponentialRampToValueAtTime(38 * tone, t + 0.5);
    o.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(1.0 * v, t + 0.003);
    g.gain.setTargetAtTime(0.0001, t + 0.06, 0.12);
    // 歪み気味の倍音
    const ws = c.createWaveShaper(); ws.curve = SOFTCLIP; o.connect(ws);
    const g2 = gainNode(c, 0.12 * v, g); ws.connect(g2);
    // クリック
    const n = noiseSrc(c, t, 0.02);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const gn = gainNode(c, 0, out);
    gn.gain.setValueAtTime(0.35 * v, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
    n.connect(hp).connect(gn);
  },
  snare(c, out, t, v = 1, tone = 1) {
    const n = noiseSrc(c, t, 0.3);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200 * tone; bp.Q.value = 0.6;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.75 * v, t + 0.002);
    g.gain.setTargetAtTime(0.0001, t + 0.01, 0.055);
    n.connect(bp).connect(hp).connect(g);
    const o = osc(c, 'triangle', 220 * tone, t, t + 0.2);
    o.frequency.exponentialRampToValueAtTime(150 * tone, t + 0.08);
    const go = gainNode(c, 0, out);
    go.gain.setValueAtTime(0.0001, t); go.gain.linearRampToValueAtTime(0.55 * v, t + 0.002);
    go.gain.setTargetAtTime(0.0001, t + 0.01, 0.035);
    o.connect(go);
  },
  rim(c, out, t, v = 1) {
    const o = osc(c, 'square', 1700, t, t + 0.05);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 4;
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    o.connect(bp).connect(g);
  },
  clap(c, out, t, v = 1) {
    const n = noiseSrc(c, t, 0.4);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 1.1;
    const g = gainNode(c, 0, out);
    const p = g.gain;
    p.setValueAtTime(0.0001, t);
    for (let k = 0; k < 3; k++) {
      p.setValueAtTime(0.8 * v, t + k * 0.011);
      p.exponentialRampToValueAtTime(0.08 * v, t + k * 0.011 + 0.009);
    }
    p.setValueAtTime(0.75 * v, t + 0.034);
    p.setTargetAtTime(0.0001, t + 0.036, 0.07);
    n.connect(bp).connect(g);
  },
  hat(c, out, t, v = 1, open = 0) {
    const g = gainNode(c, 0, out);
    // 金属っぽい矩形の束 + ノイズ
    const fr = [304.4, 522.7, 800];
    const mix = gainNode(c, 0.3, null);
    const len = open ? 0.45 : 0.08;
    for (const f of fr) { const o = osc(c, 'square', f * 1.9, t, t + len + 0.1); o.connect(mix); }
    const n = noiseSrc(c, t, len + 0.1); const ng = gainNode(c, 0.6, mix); n.connect(ng);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 10000; pk.gain.value = 6;
    mix.connect(hp).connect(pk).connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 * v, t + 0.002);
    g.gain.setTargetAtTime(0.0001, t + 0.004, open ? 0.13 : 0.022);
  },
  shaker(c, out, t, v = 1) {
    const n = noiseSrc(c, t, 0.12);
    const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 6500; hp.Q.value = 1.2;
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * v, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    n.connect(hp).connect(g);
  },
  crash(c, out, t, v = 1) {
    const n = noiseSrc(c, t, 2.5);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4200;
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.38 * v, t + 0.004);
    g.gain.setTargetAtTime(0.0001, t + 0.02, 0.55);
    n.connect(hp).connect(g);
    const fr = [340, 517, 711, 893];
    const mg = gainNode(c, 0, out);
    for (const f of fr) { const o = osc(c, 'square', f * 2.3, t, t + 2.5); const bp = c.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 5000; o.connect(bp).connect(mg); }
    mg.gain.setValueAtTime(0.0001, t); mg.gain.linearRampToValueAtTime(0.05 * v, t + 0.004); mg.gain.setTargetAtTime(0.0001, t + 0.02, 0.5);
  },
  tom(c, out, t, v = 1, f = 140) {
    const o = osc(c, 'sine', f * 1.6, t, t + 0.5);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7 * v, t + 0.003);
    g.gain.setTargetAtTime(0.0001, t + 0.03, 0.1);
    o.connect(g);
  },
  conga(c, out, t, v = 1, f = 330) {
    const o = osc(c, 'sine', f * 1.25, t, t + 0.35);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55 * v, t + 0.002);
    g.gain.setTargetAtTime(0.0001, t + 0.02, 0.07);
    o.connect(g);
  },
  cowbell(c, out, t, v = 1) {
    const g = gainNode(c, 0, out);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 2;
    for (const f of [562, 845]) osc(c, 'square', f, t, t + 0.4).connect(bp);
    bp.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35 * v, t + 0.002);
    g.gain.setTargetAtTime(0.0001, t + 0.02, 0.08);
  },
  woodblock(c, out, t, v = 1, f = 900) {
    const o = osc(c, 'sine', f, t, t + 0.15);
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6 * v, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g);
    const o2 = osc(c, 'sine', f * 2.7, t, t + 0.05); const g2 = gainNode(c, 0, out);
    g2.gain.setValueAtTime(0.2 * v, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.02); o2.connect(g2);
  },
  taiko(c, out, t, v = 1) {
    const o = osc(c, 'sine', 110, t, t + 1);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.15);
    const g = gainNode(c, 0, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1 * v, t + 0.004);
    g.gain.setTargetAtTime(0.0001, t + 0.05, 0.2);
    o.connect(g);
    const n = noiseSrc(c, t, 0.2, true); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
    const gn = gainNode(c, 0, out); gn.gain.setValueAtTime(0.6 * v, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    n.connect(lp).connect(gn);
  },
};
const SOFTCLIP = (() => { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = Math.tanh(2.5 * x); } return a; })();

// =====================================================================
//  音程のある楽器
//  play(c, out, t, midi, dur, vel)
// =====================================================================
const Inst = {
  // FMエレピ
  ep(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const car = osc(c, 'sine', f, t, t + dur + 1.6);
    const mod = osc(c, 'sine', f, t, t + dur + 1.6);
    const mg = c.createGain();
    mg.gain.setValueAtTime(f * 2.2 * v, t);
    mg.gain.setTargetAtTime(f * 0.35, t, 0.25);
    mod.connect(mg).connect(car.frequency);
    // 金属的なティン
    const tine = osc(c, 'sine', f * 14.0, t, t + 0.3);
    const tg = gainNode(c, 0, null);
    tg.gain.setValueAtTime(0.08 * v, t); tg.gain.exponentialRampToValueAtTime(0.0005, t + 0.12);
    const g = gainNode(c, 0, out);
    car.connect(g); tine.connect(tg).connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.28 * v, t + 0.004);
    p.setTargetAtTime(0.12 * v, t + 0.01, 0.5);
    p.setTargetAtTime(0.0001, t + dur, 0.18);
  },
  // マリンバ
  marimba(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const g = gainNode(c, 0, out);
    const o1 = osc(c, 'sine', f, t, t + 1.2); o1.connect(g);
    const o2 = osc(c, 'sine', f * 3.93, t, t + 0.3); const g2 = gainNode(c, 0, g); o2.connect(g2);
    g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    const o3 = osc(c, 'sine', f * 9.2, t, t + 0.1); const g3 = gainNode(c, 0, g); o3.connect(g3);
    g3.gain.setValueAtTime(0.12, t); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.45 * v, t + 0.002);
    g.gain.setTargetAtTime(0.0001, t + 0.01, Math.min(0.32, 0.12 + 40 / f));
  },
  // グロッケン/ベル
  bell(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const g = gainNode(c, 0, out);
    [[1, 1, 1.4], [2.76, 0.4, 0.5], [5.4, 0.25, 0.25], [8.93, 0.12, 0.12]].forEach(([r, a, d]) => {
      const o = osc(c, 'sine', f * r, t, t + d * 4 + 0.2);
      const gg = gainNode(c, 0, g);
      gg.gain.setValueAtTime(a, t); gg.gain.setTargetAtTime(0.0001, t, d);
      o.connect(gg);
    });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * v, t + 0.002);
    g.gain.setTargetAtTime(0.0001, t + Math.max(dur, 0.3), 0.4);
  },
  // シンセベース(ノコギリ+サブ、フィルター)
  bass(c, out, t, m, dur, v = 1, bright = 1) {
    const f = mtof(m);
    const end = t + dur + 0.25;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
    lp.frequency.setValueAtTime(180, t);
    lp.frequency.linearRampToValueAtTime(900 * bright + f * 2, t + 0.01);
    lp.frequency.setTargetAtTime(260 + f * 1.5, t + 0.012, 0.09);
    const g = gainNode(c, 0, out);
    const o1 = osc(c, 'sawtooth', f, t, end); o1.connect(lp);
    const o2 = osc(c, 'square', f * 0.5, t, end); const g2 = gainNode(c, 0.45, lp); o2.connect(g2);
    lp.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.34 * v, t + 0.005);
    p.setTargetAtTime(0.25 * v, t + 0.01, 0.15);
    p.setTargetAtTime(0.0001, t + dur, 0.03);
  },
  // ウッドベース(はじく)
  upright(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const end = t + dur + 0.3;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(1600, t); lp.frequency.setTargetAtTime(380, t, 0.06);
    const g = gainNode(c, 0, out);
    const o1 = osc(c, 'triangle', f, t, end); o1.connect(lp);
    const o2 = osc(c, 'sawtooth', f, t, end); const g2 = gainNode(c, 0.3, lp); o2.connect(g2);
    lp.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.6 * v, t + 0.004);
    p.setTargetAtTime(0.25 * v, t + 0.01, 0.18);
    p.setTargetAtTime(0.0001, t + dur, 0.05);
  },
  // パッド(ずらしたノコギリ3本、ゆっくり)
  pad(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const end = t + dur + 1.2;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1800, t + dur * 0.5);
    const g = gainNode(c, 0, out);
    for (const dt of [-9, 0, 8]) { const o = osc(c, 'sawtooth', f, t, end); o.detune.value = dt; o.connect(lp); }
    lp.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.05 * v, t + 0.35);
    p.setTargetAtTime(0.0001, t + dur, 0.35);
  },
  // ブラスの短い和音
  brass(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const end = t + dur + 0.4;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(3200, t + 0.04);
    lp.frequency.setTargetAtTime(1400, t + 0.05, 0.15);
    const g = gainNode(c, 0, out);
    for (const dt of [-6, 6]) { const o = osc(c, 'sawtooth', f, t, end); o.detune.setValueAtTime(dt - 30, t); o.detune.linearRampToValueAtTime(dt, t + 0.04); o.connect(lp); }
    lp.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.13 * v, t + 0.025);
    p.setTargetAtTime(0.09 * v, t + 0.03, 0.2);
    p.setTargetAtTime(0.0001, t + dur, 0.06);
  },
  // メロディ用リード(矩形+ビブラート)
  lead(c, out, t, m, dur, v = 1, type = 'square') {
    const f = mtof(m);
    const end = t + dur + 0.3;
    const o = osc(c, type, f, t, end);
    const o2 = osc(c, type, f, t, end); o2.detune.value = 7;
    const vib = osc(c, 'sine', 5.6, t, end); const vg = c.createGain();
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.35, dur));
    vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.8;
    const g = gainNode(c, 0, out);
    o.connect(lp); o2.connect(lp); lp.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.085 * v, t + 0.01);
    p.setTargetAtTime(0.065 * v, t + 0.02, 0.2);
    p.setTargetAtTime(0.0001, t + dur, 0.04);
  },
  // チップチューン(矩形25%)
  chip(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const real = new Float32Array(32), imag = new Float32Array(32);
    for (let k = 1; k < 32; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    const o = c.createOscillator(); o.setPeriodicWave(c.createPeriodicWave(real, imag)); o.frequency.value = f;
    o.start(t); o.stop(t + dur + 0.1);
    const g = gainNode(c, 0, out); o.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07 * v, t + 0.003);
    g.gain.setTargetAtTime(0.05 * v, t + 0.01, 0.1); g.gain.setTargetAtTime(0.0001, t + dur, 0.02);
  },
  // 口笛/フルート
  flute(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const end = t + dur + 0.3;
    const o = osc(c, 'sine', f, t, end);
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.05);
    const vib = osc(c, 'sine', 5.2, t, end); const vg = c.createGain();
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.01, t + 0.3);
    vib.connect(vg).connect(o.frequency);
    const o3 = osc(c, 'sine', f * 2, t, end); const g3 = gainNode(c, 0.12, null); o3.connect(g3);
    const n = noiseSrc(c, t, dur + 0.3); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 6;
    const gn = gainNode(c, 0.25, null); n.connect(bp).connect(gn);
    const g = gainNode(c, 0, out); o.connect(g); g3.connect(g); gn.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.2 * v, t + 0.04);
    p.setTargetAtTime(0.15 * v, t + 0.05, 0.3);
    p.setTargetAtTime(0.0001, t + dur, 0.05);
  },
  // オルガン
  organ(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const end = t + dur + 0.2;
    const o = osc(c, 'organ', f, t, end);
    const g = gainNode(c, 0, out); o.connect(g);
    const p = g.gain;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.09 * v, t + 0.008);
    p.setTargetAtTime(0.0001, t + dur, 0.03);
  },
  // ピチカート
  pizz(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.setTargetAtTime(f * 2, t, 0.05);
    const g = gainNode(c, 0, out);
    const o = osc(c, 'sawtooth', f, t, t + 0.6); o.connect(lp); lp.connect(g);
    const o2 = osc(c, 'triangle', f, t, t + 0.6); o2.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.003);
    g.gain.setTargetAtTime(0.0001, t + 0.01, 0.12);
  },
  // シンセの短いプラック(きらきら)
  pluck(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
    lp.frequency.setValueAtTime(f * 10, t); lp.frequency.setTargetAtTime(f * 1.5, t, 0.08);
    const g = gainNode(c, 0, out);
    for (const dt of [-8, 8]) { const o = osc(c, 'sawtooth', f, t, t + 0.8); o.detune.value = dt; o.connect(lp); }
    lp.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * v, t + 0.003);
    g.gain.setTargetAtTime(0.0001, t + 0.01, 0.15 + Math.min(dur, 0.4) * 0.2);
  },
  // スティールパン風
  steel(c, out, t, m, dur, v = 1) {
    const f = mtof(m);
    const g = gainNode(c, 0, out);
    [[1, 1], [2, 0.5], [3.01, 0.22], [4.2, 0.08]].forEach(([r, a]) => {
      const o = osc(c, 'sine', f * r, t, t + 1.2); const gg = gainNode(c, a, g); o.connect(gg);
    });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18 * v, t + 0.006);
    g.gain.setTargetAtTime(0.06 * v, t + 0.01, 0.12);
    g.gain.setTargetAtTime(0.0001, t + Math.max(0.2, dur), 0.2);
  },
};

// =====================================================================
//  声っぽい音(フォルマント合成):キャラの鳴き声やかけ声に使う
//  vowel: 'a','i','u','e','o'
// =====================================================================
const FORMANTS = {
  a: [[850, 1, 80], [1350, 0.6, 90], [2900, 0.25, 120]],
  i: [[320, 1, 60], [2500, 0.45, 100], [3300, 0.3, 130]],
  u: [[350, 1, 60], [1100, 0.35, 80], [2500, 0.15, 120]],
  e: [[550, 1, 70], [1900, 0.5, 100], [2800, 0.3, 120]],
  o: [[500, 1, 70], [900, 0.6, 80], [2700, 0.15, 120]],
};
function voice(c, out, t, { f0 = 400, f1 = null, dur = 0.2, vowel = 'a', v2 = null, v = 1, breath = 0.1, vib = 0, formantShift = 1.25, attack = 0.012 }) {
  const end = t + dur + 0.15;
  const src = osc(c, 'glottal', f0, t, end);
  if (f1) src.frequency.exponentialRampToValueAtTime(f1, t + dur);
  if (vib) { const lv = osc(c, 'sine', 6, t, end); const lg = c.createGain(); lg.gain.value = f0 * vib; lv.connect(lg).connect(src.frequency); }
  const pre = gainNode(c, 1, null); src.connect(pre);
  if (breath) { const n = noiseSrc(c, t, dur + 0.1); const ng = gainNode(c, breath, pre); n.connect(ng); }
  const g = gainNode(c, 0, out);
  const fa = FORMANTS[vowel], fb = v2 ? FORMANTS[v2] : null;
  fa.forEach(([ff, a, bw], i) => {
    const bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(ff * formantShift, t);
    if (fb) bp.frequency.linearRampToValueAtTime(fb[i][0] * formantShift, t + dur * 0.8);
    bp.Q.value = ff / bw;
    const gg = gainNode(c, a * 3.2, g);
    pre.connect(bp).connect(gg);
  });
  const p = g.gain;
  p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(0.55 * v, t + attack);
  p.setTargetAtTime(0.4 * v, t + attack, dur * 0.4);
  p.setTargetAtTime(0.0001, t + dur, 0.03);
}

// =====================================================================
//  曲の書き出し
//  song = { bpm, beats(長さ), tracks:[{inst, vol, pan, rev, dly, notes:[[beat, midi, durBeats, vel]]}],
//           drums:[{type, vol, pan, rev, hits:[[beat, vel, arg]]}] }
// =====================================================================
function buildBuses(c, master) {
  const s = shared(c);
  const rev = c.createConvolver(); rev.buffer = s.ir;
  const revIn = gainNode(c, 1, null);
  const revHP = c.createBiquadFilter(); revHP.type = 'highpass'; revHP.frequency.value = 250;
  revIn.connect(revHP).connect(rev);
  const revOut = gainNode(c, 0.55, master); rev.connect(revOut);
  // ピンポンディレイ
  const dIn = gainNode(c, 1, null);
  const dl = c.createDelay(2), dr = c.createDelay(2);
  const fb = gainNode(c, 0.38, null);
  const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3000;
  const pl = c.createStereoPanner(); pl.pan.value = -0.7;
  const pr = c.createStereoPanner(); pr.pan.value = 0.7;
  dIn.connect(dl); dl.connect(dr); dr.connect(dlp).connect(fb).connect(dl);
  const dOut = gainNode(c, 0.5, master);
  dl.connect(pl).connect(dOut); dr.connect(pr).connect(dOut);
  return { revIn, dIn, setDelay(sec) { dl.delayTime.value = sec; dr.delayTime.value = sec; } };
}

function masterChain(c, dest) {
  const pre = gainNode(c, 1, null);
  // ほんのりEQ
  const lo = c.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 120; lo.gain.value = 2;
  const hi = c.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 9000; hi.gain.value = 2.5;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.18;
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  const post = gainNode(c, 1.0, dest);
  pre.connect(lo).connect(hi).connect(comp).connect(lim).connect(post);
  return pre;
}

// 1つの区間(chunk)だけを書き出す。マスター処理は後でまとめてかける
async function renderChunk(song, c0, c1, tail, sr) {
  const spb = 60 / song.bpm, off = song.offset || 0;
  const startT = off + c0 * spb;
  const len = (c1 - c0) * spb + tail;
  const inRange = b => b >= c0 && b < c1;
  const any = (song.tracks || []).some(t => t.notes.some(n => inRange(n[0]))) || (song.drums || []).some(d => d.hits.some(h => inRange(h[0])));
  if (!any) return null;
  const c = new OfflineAudioContext(2, Math.ceil(len * sr), sr);
  const master = gainNode(c, 1, c.destination);
  const bus = buildBuses(c, master);
  bus.setDelay(spb * 0.75);
  const T = b => off + b * spb - startT;
  const chan = (vol, pan, rev, dly) => {
    const g = gainNode(c, vol, null);
    const p = c.createStereoPanner(); p.pan.value = pan || 0;
    g.connect(p).connect(master);
    if (rev) { const r = gainNode(c, rev, bus.revIn); p.connect(r); }
    if (dly) { const d = gainNode(c, dly, bus.dIn); p.connect(d); }
    return g;
  };
  const tailEnd = c1 + tail / spb;
  for (const tr of song.tracks || []) {
    const notes = tr.notes.filter(n => inRange(n[0]));
    if (!notes.length) continue;
    const ch = chan(tr.vol ?? 1, tr.pan, tr.rev, tr.dly);
    let dest = ch;
    if (tr.duck) {
      const dg = gainNode(c, 1, ch); dest = dg;
      for (const b of song.kickBeats || []) {
        if (b < c0 - 1 || b > tailEnd) continue;
        const t = T(b); if (t < 0) continue;
        dg.gain.setValueAtTime(1, t); dg.gain.linearRampToValueAtTime(1 - tr.duck, t + 0.01); dg.gain.setTargetAtTime(1, t + 0.02, spb * 0.25);
      }
    }
    const fn = Inst[tr.inst];
    for (const [b, m, d, v] of notes) fn(c, dest, T(b), midi(m), d * spb, v ?? 1, tr.arg);
  }
  for (const dr of song.drums || []) {
    const hs = dr.hits.filter(h => inRange(h[0]));
    if (!hs.length) continue;
    const ch = chan(dr.vol ?? 1, dr.pan, dr.rev, dr.dly);
    const fn = Drum[dr.type];
    for (const [b, v, a] of hs) fn(c, ch, T(b), v ?? 1, a ?? dr.arg);
  }
  const buf = await c.startRendering();
  return { buf, start: Math.round(startT * sr) };
}

async function renderSong(song, sr = 44100, onProgress = null) {
  const spb = 60 / song.bpm, off = song.offset || 0;
  const tail = 3.2;
  const total = Math.ceil((off + song.beats * spb + tail) * sr);
  const L = new Float32Array(total), R = new Float32Array(total);
  const CH = 4;   // 1小節ずつ
  const jobs = [];
  for (let c0 = 0; c0 < song.beats; c0 += CH) jobs.push([c0, Math.min(song.beats, c0 + CH)]);
  let done = 0;
  const work = async () => {
    while (jobs.length) {
      const [c0, c1] = jobs.shift();
      const r = await renderChunk(song, c0, c1, tail, sr);
      if (r) {
        const a = r.buf.getChannelData(0), b = r.buf.getChannelData(1);
        for (let i = 0, j = r.start; i < a.length && j < total; i++, j++) { L[j] += a[i]; R[j] += b[i]; }
      }
      done++; onProgress && onProgress(done);
    }
  };
  await Promise.all([work(), work(), work(), work(), work(), work()]);
  // マスター(EQ・コンプ・リミッター)をまとめてかける
  const c = new OfflineAudioContext(2, total, sr);
  const src = c.createBufferSource();
  const raw = c.createBuffer(2, total, sr);
  raw.copyToChannel(L, 0); raw.copyToChannel(R, 1);
  src.buffer = raw;
  src.connect(masterChain(c, c.destination));
  src.start(0);
  return await c.startRendering();
}

// =====================================================================
//  リアルタイム側(効果音・再生・時刻)
// =====================================================================
const AU = {
  ctx: null, master: null, sfx: null, music: null, bus: null,
  vol: { music: 0.72, sfx: 1.0 },
  voices: {},
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    this.ctx = new C({ latencyHint: 'interactive' });
    const c = this.ctx;
    // 最後の音割れ防止(曲と効果音をまとめて受ける)
    const fin = c.createDynamicsCompressor();
    fin.threshold.value = -3; fin.knee.value = 2; fin.ratio.value = 12; fin.attack.value = 0.002; fin.release.value = 0.12;
    fin.connect(c.destination);
    this.master = masterChain(c, fin);
    this.bus = buildBuses(c, this.master);
    this.bus.setDelay(0.25);
    this.music = gainNode(c, this.vol.music, fin);  // 曲は書き出し済みなので直接
    this.sfx = gainNode(c, this.vol.sfx, this.master);
    this.sfxRev = gainNode(c, 0.25, this.bus.revIn); this.sfx.connect(this.sfxRev);
    shared(c);
  },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); },
  // 聞こえている音の時刻(出力の遅れを考えた今)
  now() {
    const c = this.ctx;
    if (!c) return 0;
    if (c.getOutputTimestamp) {
      const ts = c.getOutputTimestamp();
      if (ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
    }
    return c.currentTime - (c.outputLatency || c.baseLatency || 0.02);
  },
  // イベントのタイムスタンプ(performance基準ms)→ 聞こえている音の時刻
  perfToAudio(ms) {
    const c = this.ctx;
    if (c.getOutputTimestamp) {
      const ts = c.getOutputTimestamp();
      if (ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (ms - ts.performanceTime) / 1000;
    }
    return c.currentTime - (c.outputLatency || c.baseLatency || 0.02) - (performance.now() - ms) / 1000;
  },
  // 「聞こえる時刻」→ スケジュールに使う ctx 時刻 への差
  lag() { return this.ctx.currentTime - this.now(); },
  playBuffer(buf, when, { loop = false, loopStart = 0, loopEnd = 0, gain = 1, dest = null, rate = 1 } = {}) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = buf; s.loop = loop; s.playbackRate.value = rate;
    if (loop) { s.loopStart = loopStart; s.loopEnd = loopEnd || buf.duration; }
    const g = gainNode(c, gain, dest || this.music); s.connect(g);
    s.start(Math.max(when, c.currentTime));
    return { src: s, gain: g, stop(t = 0) { try { const tt = Math.max(c.currentTime, t || c.currentTime); g.gain.setTargetAtTime(0.0001, tt, 0.05); s.stop(tt + 0.3); } catch (e) {} } };
  },
  // 効果音:SFX[name](c, out, t, opt)
  play(name, when = 0, opt = {}) {
    const c = this.ctx; if (!c) return;
    const t = Math.max(c.currentTime, when || c.currentTime);
    const fn = SFX[name];
    if (!fn) { console.warn('no sfx', name); return; }
    let out = this.sfx;
    if (opt.pan) { const p = c.createStereoPanner(); p.pan.value = opt.pan; p.connect(this.sfx); out = p; }
    fn(c, out, t, opt);
  },
  // 録音ずみの声(TTS)を鳴らす
  say(name, when = 0, opt = {}) {
    const b = this.voices[name]; if (!b) return;
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = opt.rate || 1;
    const g = gainNode(c, opt.gain ?? 1, this.sfx); s.connect(g);
    s.start(Math.max(c.currentTime, when || c.currentTime));
  },
  async loadVoice(name, url) {
    try {
      const r = await fetch(url); const ab = await r.arrayBuffer();
      this.voices[name] = await this.ctx.decodeAudioData(ab);
    } catch (e) { console.warn('voice load failed', name, e); }
  },
};

// =====================================================================
//  効果音ライブラリ
// =====================================================================
const SFX = {
  // ---- 共通 UI ----
  ui_move(c, o, t) { Inst.marimba(c, o, t, 84, 0.1, 0.6); },
  ui_ok(c, o, t) { Inst.marimba(c, o, t, 79, 0.1, 0.7); Inst.marimba(c, o, t + 0.07, 86, 0.2, 0.8); Inst.bell(c, o, t + 0.07, 98, 0.2, 0.3); },
  ui_back(c, o, t) { Inst.marimba(c, o, t, 79, 0.1, 0.6); Inst.marimba(c, o, t + 0.07, 72, 0.2, 0.6); },
  ui_pop(c, o, t) { voice(c, o, t, { f0: 700, f1: 1100, dur: 0.06, vowel: 'o', v: 0.5 }); },
  whoosh(c, o, t, { dur = 0.35, up = true } = {}) {
    const n = noiseSrc(c, t, dur + 0.1);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
    bp.frequency.setValueAtTime(up ? 400 : 3000, t); bp.frequency.exponentialRampToValueAtTime(up ? 3000 : 400, t + dur);
    const g = gainNode(c, 0, o);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(bp).connect(g);
  },
  metro(c, o, t, { hi = false } = {}) { Drum.woodblock(c, o, t, 0.6, hi ? 1500 : 1000); },
  count(c, o, t, { n = 1 } = {}) { Drum.rim(c, o, t, 0.6); Inst.marimba(c, o, t, n === 4 ? 84 : 72, 0.1, 0.5); },
  // ---- 結果画面 ----
  drumroll(c, o, t, { dur = 1.6 } = {}) {
    for (let k = 0; k < dur / 0.045; k++) Drum.snare(c, o, t + k * 0.045, 0.25 + 0.5 * k * 0.045 / dur);
  },
  rank_low(c, o, t) {
    [[67, 0], [66, 0.18], [65, 0.36], [64, 0.6]].forEach(([m, d], i) => Inst.lead(c, o, t + d, m, i === 3 ? 0.7 : 0.15, 0.9, 'triangle'));
    Inst.upright(c, o, t + 0.6, 40, 0.6, 0.9); Drum.tom(c, o, t + 0.6, 0.6, 90);
  },
  rank_mid(c, o, t) {
    [[72, 0], [76, 0.12], [79, 0.24], [84, 0.36]].forEach(([m, d]) => Inst.marimba(c, o, t + d, m, 0.2, 0.9));
    [60, 64, 67, 72].forEach(m => Inst.ep(c, o, t + 0.36, m, 0.8, 0.6));
    Drum.crash(c, o, t + 0.36, 0.4);
  },
  rank_high(c, o, t) {
    [[72, 0], [76, 0.1], [79, 0.2], [84, 0.3], [88, 0.4]].forEach(([m, d]) => { Inst.marimba(c, o, t + d, m, 0.2, 1); Inst.bell(c, o, t + d, m + 12, 0.2, 0.35); });
    [60, 64, 67, 71, 74].forEach(m => Inst.brass(c, o, t + 0.5, m, 0.9, 0.9));
    Inst.bass(c, o, t + 0.5, 36, 0.9, 1); Drum.crash(c, o, t + 0.5, 0.8); Drum.kick(c, o, t + 0.5, 1);
    for (let k = 0; k < 8; k++) Inst.bell(c, o, t + 0.6 + k * 0.06, 96 + (k % 4) * 3, 0.1, 0.25);
  },
  medal(c, o, t) { for (let k = 0; k < 6; k++) Inst.bell(c, o, t + k * 0.07, [88, 91, 96, 100, 103, 108][k], 0.3, 0.5); },
  stamp(c, o, t) { Drum.kick(c, o, t, 0.9, 0.7); Drum.clap(c, o, t, 0.5); },
  // ---- 失敗/空振りの共通 ----
  miss_buzz(c, o, t) {
    const x = osc(c, 'sawtooth', 110, t, t + 0.25); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.18, t); g.gain.setTargetAtTime(0.0001, t + 0.1, 0.05);
    x.connect(lp).connect(g);
  },
  // ============ こねこベーカリー ============
  dough_drop(c, o, t, { pitch = 1 } = {}) {        // ぽよん(生地が落ちる)
    const x = osc(c, 'sine', 260 * pitch, t, t + 0.3);
    x.frequency.exponentialRampToValueAtTime(720 * pitch, t + 0.05);
    x.frequency.exponentialRampToValueAtTime(380 * pitch, t + 0.16);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.006); g.gain.setTargetAtTime(0.0001, t + 0.06, 0.05);
    x.connect(g);
    Drum.woodblock(c, o, t, 0.25, 620 * pitch);
  },
  dough_pink(c, o, t, { n = 0 } = {}) {           // ぷるるん(ピンク生地)
    const p = [1.15, 1.35, 1.6][n] || 1.2;
    SFX.dough_drop(c, o, t, { pitch: p });
    voice(c, o, t + 0.005, { f0: 520 * p, f1: 700 * p, dur: 0.08, vowel: 'u', v2: 'i', v: 0.35, formantShift: 1.5 });
  },
  stamp_hit(c, o, t, { good = true } = {}) {       // ペタン!
    Drum.kick(c, o, t, 0.8, 1.3);
    Drum.clap(c, o, t, 0.55);
    const x = osc(c, 'sine', 900, t, t + 0.2); x.frequency.exponentialRampToValueAtTime(300, t + 0.08);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); x.connect(g);
    if (good) { Inst.bell(c, o, t + 0.01, 96, 0.2, 0.35); Inst.bell(c, o, t + 0.05, 103, 0.2, 0.25); }
  },
  stamp_barely(c, o, t) { Drum.kick(c, o, t, 0.6, 1.1); Drum.snare(c, o, t, 0.3, 0.6); voice(c, o, t + 0.04, { f0: 500, f1: 380, dur: 0.12, vowel: 'u', v: 0.4 }); },
  stamp_whiff(c, o, t) { SFX.whoosh(c, o, t, { dur: 0.12, up: false }); Drum.woodblock(c, o, t + 0.05, 0.35, 500); },
  dough_splat(c, o, t) {
    const n = noiseSrc(c, t, 0.3); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1500, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.2);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); n.connect(lp).connect(g);
    voice(c, o, t, { f0: 300, f1: 160, dur: 0.25, vowel: 'e', v2: 'u', v: 0.3 });
  },
  meow(c, o, t, { happy = true } = {}) {
    if (happy) voice(c, o, t, { f0: 720, f1: 980, dur: 0.2, vowel: 'i', v2: 'a', v: 0.5, vib: 0.02, formantShift: 1.4 });
    else voice(c, o, t, { f0: 640, f1: 420, dur: 0.3, vowel: 'i', v2: 'o', v: 0.5, vib: 0.03, formantShift: 1.4 });
  },
  oven_ding(c, o, t) { Inst.bell(c, o, t, 93, 0.5, 0.7); Inst.bell(c, o, t + 0.12, 89, 0.6, 0.6); },
  // ============ 宇宙ラリー ============
  rally_opp(c, o, t) {          // 相手が打つ:ポコン
    const x = osc(c, 'sine', 1300, t, t + 0.15); x.frequency.exponentialRampToValueAtTime(700, t + 0.04);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); x.connect(g);
    Drum.rim(c, o, t, 0.4);
  },
  rally_fast(c, o, t) {         // 速い球の合図:ピュイッ!
    voice(c, o, t, { f0: 900, f1: 1600, dur: 0.1, vowel: 'i', v: 0.45, formantShift: 1.3 });
    SFX.rally_opp(c, o, t + 0.0);
  },
  rally_charge(c, o, t) {       // 速い球の予告:キュイーン(上がっていく音)
    const x = osc(c, 'sawtooth', 300, t, t + 0.4); x.frequency.exponentialRampToValueAtTime(1800, t + 0.32);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(5000, t + 0.3); lp.Q.value = 6;
    const tr = osc(c, 'square', 24, t, t + 0.4); const tg = c.createGain(); tg.gain.value = 0.12;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.03); g.gain.setValueAtTime(0.2, t + 0.28); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    const am = c.createGain(); am.gain.value = 0.7; tg.gain.value = 0.3;
    tr.connect(tg).connect(am.gain); x.connect(lp).connect(am).connect(g);
    voice(c, o, t + 0.02, { f0: 500, f1: 1300, dur: 0.3, vowel: 'u', v2: 'i', v: 0.35, formantShift: 1.2 });
    Inst.bell(c, o, t, 96, 0.15, 0.25);
  },
  rally_lob(c, o, t) {          // ゆっくり球:ふわ〜ん
    const x = osc(c, 'triangle', 500, t, t + 0.6); x.frequency.exponentialRampToValueAtTime(900, t + 0.25); x.frequency.exponentialRampToValueAtTime(600, t + 0.5);
    const v = osc(c, 'sine', 9, t, t + 0.6); const vg = c.createGain(); vg.gain.value = 40; v.connect(vg).connect(x.frequency);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.03); g.gain.setTargetAtTime(0.0001, t + 0.3, 0.1); x.connect(g);
    SFX.rally_opp(c, o, t);
  },
  rally_bounce(c, o, t) {       // 隕石ではねる
    Drum.woodblock(c, o, t, 0.3, 760);
  },
  rally_hit(c, o, t, { power = 1 } = {}) {  // こちらが打つ:カキーン
    Drum.kick(c, o, t, 0.5 * power, 1.6);
    const x = osc(c, 'square', 1800, t, t + 0.3); x.frequency.exponentialRampToValueAtTime(1200, t + 0.1);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 3;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); x.connect(bp).connect(g);
    Inst.bell(c, o, t, 100, 0.2, 0.3 * power);
    if (power > 1) { Drum.crash(c, o, t, 0.5); SFX.whoosh(c, o, t, { dur: 0.3 }); }
  },
  rally_barely(c, o, t) { Drum.rim(c, o, t, 0.5); Drum.woodblock(c, o, t + 0.01, 0.4, 420); },
  rally_whiff(c, o, t) { SFX.whoosh(c, o, t, { dur: 0.15, up: true }); },
  rally_lose(c, o, t) {
    const x = osc(c, 'sine', 1200, t, t + 0.8); x.frequency.exponentialRampToValueAtTime(150, t + 0.7);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.25, t); g.gain.setTargetAtTime(0.0001, t + 0.5, 0.1); x.connect(g);
  },
  alien_cheer(c, o, t) { voice(c, o, t, { f0: 300, f1: 500, dur: 0.15, vowel: 'o', v2: 'i', v: 0.45, formantShift: 0.9 }); voice(c, o, t + 0.16, { f0: 520, f1: 700, dur: 0.2, vowel: 'a', v: 0.45, formantShift: 0.9 }); },
  // ============ ニワトリ合唱団 ============
  // 指揮者(リーダー)のコッ / コケッ / コケコー
  hen_lead(c, o, t, { m = 72, len = 0.12, vowel = 'o' } = {}) {
    const f = mtof(m);
    voice(c, o, t, { f0: f * 1.06, f1: f, dur: len, vowel, v: 0.75, vib: 0.015, formantShift: 1.15, attack: 0.006 });
    Drum.woodblock(c, o, t, 0.12, f * 2);
  },
  hen_me(c, o, t, { m = 72, len = 0.12, vowel = 'o', good = true } = {}) {
    const f = mtof(m) * (good ? 1 : 0.94);
    voice(c, o, t, { f0: f * 1.06, f1: f, dur: len, vowel, v: 0.85, vib: 0.02, formantShift: 1.3, attack: 0.005 });
    if (good) Inst.bell(c, o, t, m + 24, 0.1, 0.12);
  },
  hen_squawk(c, o, t) { voice(c, o, t, { f0: 700, f1: 1400, dur: 0.18, vowel: 'e', v2: 'a', v: 0.6, breath: 0.5, formantShift: 1.2 }); },
  hen_choir(c, o, t, { m = 72, len = 0.2 } = {}) { // コーラス隊(ほかのメンバー)
    voice(c, o, t, { f0: mtof(m), dur: len, vowel: 'o', v: 0.35, vib: 0.02, formantShift: 1.2 });
    voice(c, o, t + 0.005, { f0: mtof(m) * 1.003, dur: len, vowel: 'o', v: 0.3, vib: 0.02, formantShift: 1.35 });
  },
  rooster_tsk(c, o, t) { voice(c, o, t, { f0: 260, f1: 200, dur: 0.25, vowel: 'u', v2: 'o', v: 0.5, formantShift: 0.95 }); },
  // ============ にんにん道場 ============
  throw_left(c, o, t) {     // 左から:ハッ!
    voice(c, o, t, { f0: 210, f1: 170, dur: 0.12, vowel: 'a', v: 0.8, breath: 0.35, formantShift: 0.95, attack: 0.004 });
    SFX.whoosh(c, o, t + 0.04, { dur: 0.25, up: true });
  },
  throw_right(c, o, t) {    // 右から:ホッ!
    voice(c, o, t, { f0: 330, f1: 280, dur: 0.12, vowel: 'o', v: 0.8, breath: 0.35, formantShift: 1.05, attack: 0.004 });
    SFX.whoosh(c, o, t + 0.04, { dur: 0.25, up: true });
  },
  throw_both(c, o, t) {     // 両方:ハイヤッ!
    voice(c, o, t, { f0: 250, f1: 210, dur: 0.08, vowel: 'a', v2: 'i', v: 0.8, breath: 0.3, formantShift: 1 });
    voice(c, o, t + 0.09, { f0: 320, f1: 260, dur: 0.1, vowel: 'a', v: 0.8, breath: 0.3, formantShift: 1 });
    SFX.whoosh(c, o, t + 0.05, { dur: 0.3, up: true });
  },
  throw_triple(c, o, t) {   // 3連(タタタッ)の合図:ソイヤッ
    voice(c, o, t, { f0: 280, f1: 380, dur: 0.15, vowel: 'o', v2: 'i', v: 0.8, breath: 0.3, formantShift: 1 });
    Drum.taiko(c, o, t, 0.5);
  },
  slash(c, o, t, { pan = 0, good = true } = {}) {   // シャキーン(スパッ)
    const n = noiseSrc(c, t, 0.25);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(6000, t); bp.frequency.exponentialRampToValueAtTime(1800, t + 0.12);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    n.connect(bp).connect(g);
    if (good) {
      const x = osc(c, 'sine', 2600, t, t + 0.5); const x2 = osc(c, 'sine', 3900, t, t + 0.5);
      const g2 = gainNode(c, 0, o); g2.gain.setValueAtTime(0.12, t + 0.01); g2.gain.setTargetAtTime(0.0001, t + 0.02, 0.12);
      x.connect(g2); x2.connect(g2);
      Drum.taiko(c, o, t, 0.35);
    }
  },
  chop_veg(c, o, t) { Drum.woodblock(c, o, t, 0.5, 700); Drum.snare(c, o, t, 0.2, 1.3); },
  bonk(c, o, t) {           // ゴン!(当たった)
    Drum.tom(c, o, t, 0.9, 90); Drum.woodblock(c, o, t, 0.5, 300);
    const x = osc(c, 'triangle', 600, t + 0.05, t + 0.6); x.frequency.setValueAtTime(600, t + 0.05);
    const v = osc(c, 'sine', 14, t, t + 0.6); const vg = c.createGain(); vg.gain.value = 60; v.connect(vg).connect(x.frequency);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.15, t + 0.05); g.gain.setTargetAtTime(0.0001, t + 0.2, 0.1); x.connect(g);
  },
  gong(c, o, t) {
    const g = gainNode(c, 0, o);
    [[1, 1], [1.48, 0.6], [2.03, 0.4], [2.8, 0.3], [3.6, 0.2]].forEach(([r, a]) => { const x = osc(c, 'sine', 98 * r, t, t + 4); x.connect(gainNode(c, a, g)); });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.01); g.gain.setTargetAtTime(0.0001, t + 0.1, 1.2);
  },
};
