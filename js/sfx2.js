// =====================================================================
//  効果音その2:カエル池 / ペンギン写真館 / もちつきうさぎ / カニのタップダンス
// =====================================================================
'use strict';
// ゲコゲコ鳴き声のもと(声 + 速いふるえ)
function ribbit(c, o, t, { f0 = 150, f1 = 120, dur = 0.12, vowel = 'e', v2 = 'o', v = 0.8, rate = 38, shift = 0.9 } = {}) {
  const g = gainNode(c, 2.4, o);
  const am = osc(c, 'square', rate, t, t + dur + 0.2); const ag = c.createGain(); ag.gain.value = 0.5;
  const base = c.createGain(); base.gain.value = 0.5; am.connect(ag).connect(base.gain);
  base.connect(g);
  voice(c, base, t, { f0, f1, dur, vowel, v2, v, breath: 0.25, formantShift: shift, attack: 0.004 });
}
// 短いことば(音節の列) 例:[['i', 300, 0.08], ['i', 280, 0.1]]
function speak(c, o, t, syl, { v = 0.75, shift = 1.1, gap = 0.015, breath = 0.15 } = {}) {
  let tt = t;
  for (const [vowel, f0, dur, f1, v2, cons] of syl) {
    if (cons === 'k' || cons === 't' || cons === 'ch' || cons === 's' || cons === 'h') {
      const n = noiseSrc(c, tt, 0.06); const bp = c.createBiquadFilter(); bp.type = cons === 'h' ? 'lowpass' : 'highpass';
      bp.frequency.value = cons === 's' ? 5000 : cons === 'ch' ? 3500 : cons === 'h' ? 1500 : 2500;
      const ng = gainNode(c, 0, o); ng.gain.setValueAtTime(cons === 'h' ? 0.25 : 0.35, tt); ng.gain.exponentialRampToValueAtTime(0.001, tt + (cons === 's' || cons === 'h' ? 0.06 : 0.025));
      n.connect(bp).connect(ng); tt += cons === 's' || cons === 'h' ? 0.05 : 0.02;
    }
    voice(c, o, tt, { f0, f1: f1 || f0 * 0.92, dur, vowel, v2: v2 || null, v, breath, formantShift: shift, attack: 0.006 });
    tt += dur + gap;
  }
}
Object.assign(SFX, {
  // ============ カエル池 ============
  frog_croak(c, o, t) { ribbit(c, o, t, { f0: 140, f1: 115, dur: 0.13 }); Drum.woodblock(c, o, t, 0.18, 420); },
  frog_big(c, o, t) {
    ribbit(c, o, t, { f0: 130, f1: 150, dur: 0.14, vowel: 'e', v2: 'o' });
    ribbit(c, o, t + 0.17, { f0: 125, f1: 110, dur: 0.12, vowel: 'o' });
    ribbit(c, o, t + 0.31, { f0: 175, f1: 120, dur: 0.32, vowel: 'e', v2: 'o', v: 0.9 });
    Drum.tom(c, o, t, 0.4, 110);
  },
  frog_hop(c, o, t, { good = true, npc = false } = {}) {
    const v = npc ? 0.5 : 0.7;
    const x = osc(c, 'sine', 380, t, t + 0.2); x.frequency.exponentialRampToValueAtTime(good ? 1250 : 800, t + 0.09);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); x.connect(g);
    ribbit(c, o, t, { f0: npc ? 330 : 390, f1: npc ? 300 : 420, dur: 0.07, vowel: 'e', v2: 'o', v: v * 0.8, shift: 1.25, rate: 50 });
    if (good && !npc) Inst.bell(c, o, t + 0.01, 96, 0.15, 0.22);
  },
  frog_bighop(c, o, t, { good = true } = {}) {
    SFX.frog_hop(c, o, t, { good });
    SFX.whoosh(c, o, t, { dur: 0.35, up: true });
    if (good) { Inst.bell(c, o, t + 0.05, 100, 0.25, 0.3); Inst.bell(c, o, t + 0.1, 103, 0.3, 0.25); }
  },
  frog_land(c, o, t, { v = 0.5 } = {}) {
    const n = noiseSrc(c, t, 0.2); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(300, t + 0.12); bp.Q.value = 2;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.4 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); n.connect(bp).connect(g);
    const x = osc(c, 'sine', 600, t, t + 0.12); x.frequency.exponentialRampToValueAtTime(1400, t + 0.06);
    const g2 = gainNode(c, 0, o); g2.gain.setValueAtTime(0.15 * v, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08); x.connect(g2);
  },
  frog_splash(c, o, t) {
    const n = noiseSrc(c, t, 0.6); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.5);
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); n.connect(lp).connect(g);
    for (let k = 0; k < 4; k++) { const x = osc(c, 'sine', 500 + k * 230, t + 0.05 + k * 0.05, t + 0.2 + k * 0.05); x.frequency.exponentialRampToValueAtTime(1500 + k * 300, t + 0.1 + k * 0.05); const gg = gainNode(c, 0, o); gg.gain.setValueAtTime(0.08, t + 0.05 + k * 0.05); gg.gain.exponentialRampToValueAtTime(0.001, t + 0.15 + k * 0.05); x.connect(gg); }
    ribbit(c, o, t + 0.25, { f0: 300, f1: 200, dur: 0.25, vowel: 'e', v2: 'u', v: 0.5, shift: 1.2 });
  },
  // ============ ペンギン写真館 ============
  bear_ichi(c, o, t) { speak(c, o, t, [['i', 300, 0.07, 290], ['i', 330, 0.11, 300, null, 'ch']], { shift: 1.0 }); },
  bear_ni(c, o, t) { speak(c, o, t, [['i', 340, 0.14, 320]], { shift: 1.0 }); },
  bear_no(c, o, t) { speak(c, o, t, [['o', 400, 0.18, 430]], { shift: 1.0, v: 0.85 }); },
  bear_cheese(c, o, t) { speak(c, o, t, [['i', 420, 0.2, 380, null, 'ch']], { shift: 1.0 }); },
  bear_sneeze(c, o, t) {
    speak(c, o, t, [['a', 300, 0.1, 340, null, 'h']], { shift: 1.0, breath: 0.4 });
    speak(c, o, t + 0.22, [['a', 340, 0.12, 400, null, 'h']], { shift: 1.0, breath: 0.4 });
    const n = noiseSrc(c, t + 0.45, 0.4); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = 0.7;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t + 0.45); g.gain.linearRampToValueAtTime(0.55, t + 0.47); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8); n.connect(bp).connect(g);
    voice(c, o, t + 0.46, { f0: 420, f1: 260, dur: 0.25, vowel: 'u', v2: 'o', v: 0.6, breath: 0.6, formantShift: 1.0 });
  },
  bear_ha(c, o, t) {   // ハ…ハ…(くしゃみが出そう)
    speak(c, o, t, [['a', 320, 0.12, 380, null, 'h']], { shift: 1.0, breath: 0.5, v: 0.85 });
    speak(c, o, t + 0.2, [['a', 360, 0.14, 440, null, 'h']], { shift: 1.0, breath: 0.5, v: 0.9 });
  },
  bear_sneeze_end(c, o, t) {   // クション!
    const n = noiseSrc(c, t, 0.4); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = 0.7;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); n.connect(bp).connect(g);
    voice(c, o, t + 0.01, { f0: 420, f1: 260, dur: 0.25, vowel: 'u', v2: 'o', v: 0.6, breath: 0.6, formantShift: 1.0 });
    Drum.tom(c, o, t, 0.4, 180);
  },
  shutter(c, o, t, { good = true } = {}) {
    // カシャッ
    const n = noiseSrc(c, t, 0.12); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    n.connect(hp).connect(g);
    const n2 = noiseSrc(c, t + 0.05, 0.12); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 2;
    const g2 = gainNode(c, 0, o); g2.gain.setValueAtTime(0.45, t + 0.05); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1); n2.connect(bp).connect(g2);
    Drum.rim(c, o, t, 0.4);
    if (good) {
      const x = osc(c, 'sine', 3000, t + 0.02, t + 0.5); x.frequency.exponentialRampToValueAtTime(5200, t + 0.4);
      const g3 = gainNode(c, 0, o); g3.gain.setValueAtTime(0.0001, t + 0.02); g3.gain.linearRampToValueAtTime(0.06, t + 0.05); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.45); x.connect(g3);
      Inst.bell(c, o, t + 0.04, 91, 0.2, 0.3); Inst.bell(c, o, t + 0.1, 98, 0.3, 0.3);
    }
  },
  penguin_yay(c, o, t) { voice(c, o, t, { f0: 600, f1: 820, dur: 0.12, vowel: 'a', v2: 'i', v: 0.4, formantShift: 1.5 }); voice(c, o, t + 0.03, { f0: 700, f1: 900, dur: 0.12, vowel: 'e', v2: 'i', v: 0.3, formantShift: 1.6 }); },
  penguin_oops(c, o, t) { voice(c, o, t, { f0: 640, f1: 420, dur: 0.22, vowel: 'e', v2: 'u', v: 0.45, formantShift: 1.5 }); },
  // ============ もちつきうさぎ ============
  mochi_hai(c, o, t) { speak(c, o, t, [['a', 330, 0.07, 340, 'i', 'h'], ['i', 360, 0.05]], { shift: 1.15, v: 0.8 }); },
  mochi_hoi(c, o, t) { speak(c, o, t, [['o', 470, 0.06, 500, 'i', 'h'], ['i', 520, 0.04]], { shift: 1.2, v: 0.8 }); },
  mochi_matte(c, o, t) { speak(c, o, t, [['a', 380, 0.09, 400], ['e', 330, 0.14, 300, null, 't']], { shift: 1.15, v: 0.8 }); Drum.woodblock(c, o, t, 0.2, 600); },
  mochi_yoisho(c, o, t) { speak(c, o, t, [['o', 300, 0.08, 320], ['i', 330, 0.06], ['o', 380, 0.34, 330, null, 's']], { shift: 1.1, v: 0.85 }); },
  mochi_pound(c, o, t, { good = true, big = false } = {}) {
    Drum.kick(c, o, t, big ? 1 : 0.8, 0.9);
    const n = noiseSrc(c, t, 0.15); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); n.connect(lp).connect(g);
    Drum.woodblock(c, o, t, 0.25, 280);
    if (good) { Drum.taiko(c, o, t, big ? 0.8 : 0.35); if (big) Drum.crash(c, o, t, 0.4); }
  },
  mochi_ouch(c, o, t) { SFX.bonk(c, o, t); speak(c, o, t + 0.08, [['i', 520, 0.07, 560], ['a', 620, 0.14, 500, null, 't']], { shift: 1.25, v: 0.7 }); },
  mochi_whiff(c, o, t) { SFX.whoosh(c, o, t, { dur: 0.2, up: false }); SFX.miss_buzz(c, o, t + 0.05); },
  // ============ カニのタップダンス ============
  crab_tap(c, o, t, { side = 'L', me = false, good = true } = {}) {
    const f = side === 'L' ? 780 : 1350;
    Drum.woodblock(c, o, t, me ? 0.55 : 0.45, f);
    const n = noiseSrc(c, t, 0.05); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = side === 'L' ? 2500 : 4500;
    const g = gainNode(c, 0, o); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03); n.connect(hp).connect(g);
    if (me && good) Inst.bell(c, o, t + 0.005, side === 'L' ? 88 : 95, 0.12, 0.18);
  },
  crab_ready(c, o, t) { speak(c, o, t, [['a', 260, 0.08, 280, 'i', 'h'], ['i', 300, 0.05]], { shift: 0.9, v: 0.7 }); Drum.cowbell(c, o, t, 0.3); },
  crab_trip(c, o, t) { SFX.whoosh(c, o, t, { dur: 0.25, up: false }); Drum.tom(c, o, t + 0.12, 0.6, 120); voice(c, o, t + 0.1, { f0: 500, f1: 300, dur: 0.2, vowel: 'a', v2: 'u', v: 0.4, formantShift: 1.3 }); },
  crab_glare(c, o, t) { voice(c, o, t, { f0: 200, f1: 170, dur: 0.25, vowel: 'u', v2: 'o', v: 0.45, formantShift: 0.9 }); },
});
