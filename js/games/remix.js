// =====================================================================
//  リズム王国リミックス:4つのゲームが1曲の中で次々に入れかわる
// =====================================================================
'use strict';
function Remix() {
  const sub = { bakery: Bakery(), rally: Rally(), chorus: Chorus(), ninja: Ninja() };
  const G = {
    id: 'remix', title: 'リズム王国リミックス', color: '#ff5c8a',
    images: [...new Set([].concat(...Object.values(sub).map(s => s.images)))],
    song: songRemix, practiceSong: null, noPractice: true,
    desc: ['4つのゲームが 1曲の中で', 'つぎつぎ 入れかわる!', 'さいごの力だめし!'],
    comments: {
      bakery: ['パン屋さんのパートで つまずいたね。', 'パン屋さんのパートは ばっちり!'],
      rally: ['宇宙ラリーのパートが むずかしかったね。', '宇宙ラリーのパートは かんぺき!'],
      chorus: ['合唱団のパートで 声がずれちゃったね。', '合唱団のパートは きれいにそろったね!'],
      ninja: ['忍者のパートで 左右をまちがえたかも。', '忍者のパートは みごと!'],
    },
  };
  Object.defineProperty(G, 'keys', { get() { return (G.active && sub[G.active].keys) || 'A'; } });
  G.reset = (play) => { for (const s of Object.values(sub)) s.reset(play); G.active = 'bakery'; G.prev = null; G.switchAt = -99; };
  G.chart = (play) => {
    for (const [a, z, name] of REMIX_SEGMENTS) {
      const before = play.hits.length;
      sub[name].remix(play, a, z);
      for (const h of play.hits.slice(before)) {
        const old = h.tag;
        h._g = sub[name];
        h.tag = name;
        if (play.stats.tags[old] && play.stats.tags[old].n === 0) delete play.stats.tags[old];
        if (!play.stats.tags[name]) play.stats.tags[name] = { n: 0, ok: 0 };
      }
      play.at(a * 4 - 0.35, () => { G.prev = G.active; G.active = name; G.switchAt = a * 4 - 0.35; AU.play('whoosh', 0, { dur: 0.3 }); });
      play.at(a * 4 + 0.1, () => { play.parts.list = []; });
    }
  };
  G.practice = [];
  G.onHit = (play, h, res) => (h._g || sub[G.active]).onHit(play, h, res);
  G.onMiss = (play, h) => (h._g || sub[G.active]).onMiss(play, h);
  G.onEmpty = (play, key, b) => sub[G.active].onEmpty(play, key, b);
  G.update = (play, dt) => { for (const s of Object.values(sub)) s.update(play, dt); };
  G.draw = (g, play) => {
    const beat = play.beat;
    const k = (beat - G.switchAt) / 0.5;
    sub[G.active].draw(g, play);
    // 切りかえの演出:前のゲームが斜めにスライドして消える
    if (G.prev && k >= 0 && k < 1) {
      g.save();
      const off = E.inQ(k) * (W + 400);
      g.beginPath(); g.moveTo(off, 0); g.lineTo(W + 400, 0); g.lineTo(W + 400, H); g.lineTo(off - 300, H); g.closePath(); g.clip();
      sub[G.prev].draw(g, play);
      g.restore();
      g.save(); g.strokeStyle = '#fff'; g.lineWidth = 18; g.beginPath(); g.moveTo(off, 0); g.lineTo(off - 300, H); g.stroke();
      g.strokeStyle = G.color; g.lineWidth = 8; g.stroke(); g.restore();
    }
    // 右上に今のゲーム名
    const title = sub[G.active].title;
    const a = clamp((beat - G.switchAt) * 2) * clamp(3 - (beat - G.switchAt));
    if (a > 0) {
      g.save(); g.globalAlpha = a;
      panel(g, W - 330, 20, 300, 54, { fill: '#fff6e5', r: 18, lw: 4 });
      txt(g, title, W - 180, 47, { size: 26, color: '#2b2350' });
      g.restore();
    }
  };
  return G;
}
