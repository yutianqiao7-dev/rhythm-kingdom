// =====================================================================
//  描画の道具:画像・スプライト・イージング・パーティクル・文字
// =====================================================================
'use strict';
const W = 1280, H = 720;
const FONT = '"M PLUS Rounded 1c", "Yu Gothic UI", "Meiryo", sans-serif';
const FONT2 = '"Dela Gothic One", "M PLUS Rounded 1c", "Yu Gothic UI", sans-serif';

const IMG = {
  map: {},
  load(names) {
    return Promise.all(names.map(n => new Promise(res => {
      if (this.map[n]) return res();
      const im = new Image();
      im.onload = () => { this.map[n] = im; res(); };
      im.onerror = () => { console.warn('img fail', n); res(); };
      im.src = 'assets/img/' + n + (n.startsWith('bg_') ? '.jpg' : '.png');
    })));
  },
  get(n) { return this.map[n]; },
};

// スプライトを描く(既定は下端中央が (x,y))
function spr(g, name, x, y, o = {}) {
  const im = IMG.get(name); if (!im) return;
  const s = o.scale ?? 1, sx = (o.sx ?? 1) * s * (o.flip ? -1 : 1), sy = (o.sy ?? 1) * s;
  const ax = o.ax ?? 0.5, ay = o.ay ?? 1;
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  g.scale(sx, sy);
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  if (o.clip) { g.beginPath(); g.rect(o.clip[0] - im.width * ax, o.clip[1] - im.height * ay, o.clip[2], o.clip[3]); g.clip(); }
  g.drawImage(im, -im.width * ax, -im.height * ay);
  g.restore();
}
// スプライトを左右(または上下)に半分ずつ切って描く(切られた物の表現)
function sprHalf(g, name, x, y, o, half) {
  const im = IMG.get(name); if (!im) return;
  const s = o.scale ?? 1;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(s, s);
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  const w = im.width, h = im.height;
  if (half === 'L') g.drawImage(im, 0, 0, w / 2, h, -w / 2, -h / 2, w / 2, h);
  else g.drawImage(im, w / 2, 0, w / 2, h, 0, -h / 2, w / 2, h);
  g.restore();
}

const E = {
  lin: t => t,
  inQ: t => t * t, outQ: t => 1 - (1 - t) * (1 - t), ioQ: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  outC: t => 1 - Math.pow(1 - t, 3), inC: t => t * t * t,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
  outBounce: t => { const n1 = 7.5625, d1 = 2.75; if (t < 1 / d1) return n1 * t * t; if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75; if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375; return n1 * (t -= 2.625 / d1) * t + 0.984375; },
};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
// 放物線(0→1でaからbへ、高さh)
function arc(ax, ay, bx, by, h, t) { return [lerp(ax, bx, t), lerp(ay, by, t) - h * 4 * t * (1 - t)]; }

// ---- パーティクル ----
class Particles {
  constructor() { this.list = []; }
  add(p) { this.list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, t: 0, size: 10, rot: 0, vr: 0, color: '#fff', kind: 'dot', drag: 0 }, p)); }
  burst(x, y, n, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = (opt.angle ?? 0) + (opt.spread ?? Math.PI * 2) * (Math.random() - 0.5);
      const sp = rnd(opt.speedMin ?? 150, opt.speedMax ?? 450);
      const colors = opt.colors || ['#fff'];
      this.add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opt.g ?? 600, life: rnd(opt.lifeMin ?? 0.4, opt.lifeMax ?? 0.9), size: rnd(opt.sizeMin ?? 6, opt.sizeMax ?? 14), color: colors[i % colors.length], kind: opt.kind || 'dot', vr: rnd(-8, 8), rot: rnd(0, 6), drag: opt.drag ?? 0.5 });
    }
  }
  ring(x, y, opt = {}) { this.add({ x, y, kind: 'ring', life: opt.life ?? 0.35, size: opt.size ?? 120, color: opt.color ?? '#fff', w: opt.w ?? 10 }); }
  text(x, y, str, opt = {}) { this.add({ x, y, vy: opt.vy ?? -80, kind: 'text', str, life: opt.life ?? 0.8, size: opt.size ?? 34, color: opt.color ?? '#fff', stroke: opt.stroke ?? '#2b2350', drag: 2 }); }
  update(dt) {
    for (const p of this.list) {
      p.t += dt; p.vy += p.g * dt;
      p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt * 0.3);
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.list = this.list.filter(p => p.t < p.life);
  }
  draw(g) {
    for (const p of this.list) {
      const k = p.t / p.life;
      g.save();
      g.globalAlpha = p.kind === 'text' ? clamp((1 - k) * 3) : 1 - E.inQ(k);
      g.translate(p.x, p.y); g.rotate(p.rot);
      if (p.kind === 'dot') { g.fillStyle = p.color; g.beginPath(); g.arc(0, 0, p.size * (1 - k * 0.5), 0, 7); g.fill(); }
      else if (p.kind === 'star') { star(g, 0, 0, p.size * (1 - k * 0.3), p.color); }
      else if (p.kind === 'square') { g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); }
      else if (p.kind === 'ring') { g.rotate(-p.rot); g.strokeStyle = p.color; g.lineWidth = p.w * (1 - k); g.beginPath(); g.arc(0, 0, p.size * E.outC(k), 0, 7); g.stroke(); }
      else if (p.kind === 'note') { g.fillStyle = p.color; g.font = `900 ${p.size * 2}px ${FONT}`; g.textAlign = 'center'; g.fillText('♪', 0, 0); }
      else if (p.kind === 'sweat') { g.fillStyle = '#7fd3ff'; g.strokeStyle = '#2b2350'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, p.size * 0.5, p.size * 0.8, 0, 0, 7); g.fill(); g.stroke(); }
      else if (p.kind === 'crumb') { g.fillStyle = p.color; g.strokeStyle = '#6b3d1e'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, p.size * 0.7, p.size * 0.5, 0, 0, 7); g.fill(); g.stroke(); }
      else if (p.kind === 'text') {
        g.rotate(-p.rot);
        const sc = 1 + 0.4 * Math.max(0, 1 - k * 6);
        g.scale(sc, sc);
        txt(g, p.str, 0, 0, { size: p.size, color: p.color, stroke: p.stroke, sw: 8 });
      }
      g.restore();
    }
  }
}
function star(g, x, y, r, color, stroke = null, n = 5) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fillStyle = color; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); }
}

// 縁取り文字
function txt(g, s, x, y, o = {}) {
  const size = o.size ?? 32;
  g.save();
  g.font = `${o.weight ?? 900} ${size}px ${o.font ?? FONT}`;
  g.textAlign = o.align ?? 'center'; g.textBaseline = o.base ?? 'middle';
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  g.lineJoin = 'round';
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(s, x + (o.shOff ?? 4), y + (o.shOff ?? 5)); if (o.stroke) { g.strokeStyle = o.shadow; g.lineWidth = o.sw ?? size * 0.22; g.strokeText(s, x + (o.shOff ?? 4), y + (o.shOff ?? 5)); } }
  if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.sw ?? size * 0.22; g.strokeText(s, x, y); }
  g.fillStyle = o.color ?? '#fff'; g.fillText(s, x, y);
  g.restore();
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// ポップなボタン/パネル
function panel(g, x, y, w, h, o = {}) {
  const r = o.r ?? 22;
  g.save();
  g.fillStyle = o.shadow ?? 'rgba(43,35,80,0.35)'; rrect(g, x + 6, y + 8, w, h, r); g.fill();
  g.fillStyle = o.fill ?? '#fff6e5'; rrect(g, x, y, w, h, r); g.fill();
  g.lineWidth = o.lw ?? 6; g.strokeStyle = o.stroke ?? '#2b2350'; g.stroke();
  if (o.shine !== false) { g.globalAlpha = 0.35; g.fillStyle = '#fff'; rrect(g, x + 10, y + 8, w - 20, Math.min(18, h * 0.25), 9); g.fill(); }
  g.restore();
}

// 横長の流れる縞模様(画面切り替えなどに)
function stripes(g, t, c1, c2, ang = -0.35, w = 60) {
  g.save(); g.fillStyle = c1; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.rotate(ang); g.fillStyle = c2;
  const off = (t * 60) % (w * 2);
  for (let x = -W * 1.5 + off; x < W * 1.5; x += w * 2) g.fillRect(x, -H * 1.5, w, H * 3);
  g.restore();
}
