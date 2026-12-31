// Демо 140b: печать из частей на холсте. Каждая часть — вектор, один раз запечённый в картинку вместе со свечением; в кадре — только поворот и сдвиг картинок.
self.SLSeal = self.SLSeal || {};
self.SLSeal.bake = (() => {
  const COL = { renunciation: ['#ffffff', '#b9c6da'], transfer: ['#4a9af5', '#2f78f0'], focus: ['#ff9547', '#ff7a1e'], contract: ['#ff5a52', '#ff2a22'], freeze: ['#4ce9ff', '#18c4f0'] };
  const HALF = 1180;
  // размытие без ctx.filter (старые Safari) — тенью от картинки, сдвинутой за край
  const FL = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
  function blurDraw(x, f, r, a, col) { x.save(); x.globalAlpha = a; if (FL) { x.filter = `blur(${r.toFixed(2)}px)`; x.drawImage(f, 0, 0); } else { x.shadowColor = col; x.shadowBlur = r * 2; x.shadowOffsetX = f.width + 50; x.drawImage(f, -f.width - 50, 0); } x.restore(); }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const P2 = {}, bake = {};
  // дуги под мечами и стрелами: пока они летят, круги под ними целые
  const ARC = { contract: [[815, 9], [782, 8], [668.5, 13], [565, 8], [517.5, 7], [386.5, 9], [316.5, 9]], focus: [[821, 8], [788, 8], [673.5, 13], [571, 8], [521.5, 7], [389, 8], [318.5, 9]] };
  function path(k, n) { return P2[k + n] || (P2[k + n] = new Path2D(self.SL_SEALS[k].parts[n].d)); }
  function center(k) { return self.SL_SEALS[k].parts[k === 'transfer' ? 'out' : k === 'renunciation' ? 'star' : k === 'freeze' ? 'cry' : 'sun'].c; }
  // запекание: N — точек на полразмера 1180; glow — сила, wid — ширина свечения
  function get(k, px, glow, wid) {
    const key = [k, px, glow, wid].join('|'); if (bake.key === key) return bake.v;
    const S = px / 2 / HALF, sp = {}, C = center(k), m = Math.ceil(70 * wid * S * 1.6) + 3;
    for (const n in self.SL_SEALS[k].parts) {
      const pth = path(k, n), b = self.SL_SEALS[k].parts[n].b || (self.SL_SEALS[k].parts[n].b = box(self.SL_SEALS[k].parts[n].d)), w = Math.ceil((b[2] - b[0]) * S) + 2 * m, h = Math.ceil((b[3] - b[1]) * S) + 2 * m, c = cv(w, h), x = c.getContext('2d'), sil = n.startsWith('sil');
      const draw = (y, col) => { y.setTransform(S, 0, 0, S, m - b[0] * S, m - b[1] * S); y.fillStyle = col; y.fill(pth, 'evenodd'); y.setTransform(1, 0, 0, 1, 0, 0); };
      if (sil) draw(x, '#000');
      else {
        const f = cv(w, h), y = f.getContext('2d'); draw(y, COL[k][1]);
        if (glow > 0) [[34, .7], [13, .62], [4.5, .55]].forEach(([r, o]) => { let a = o * glow; while (a > .01) { blurDraw(x, f, r * wid * S * 1.6, Math.min(1, a), COL[k][1]); a -= 1; } });
        draw(y, COL[k][0]); x.drawImage(f, 0, 0);
      }
      const o = self.SL_SEALS[k].parts[n].c; sp[n] = { c, x: (o[0] - b[0]) * S + m, y: (o[1] - b[1]) * S + m, dx: (o[0] - C[0]) * S, dy: (o[1] - C[1]) * S, S, m, b };
    }
    if (ARC[k]) { const c = cv(px, px), x = c.getContext('2d'), f = cv(px, px), y = f.getContext('2d'), st = (q, col) => { q.setTransform(S, 0, 0, S, px / 2 - C[0] * S, px / 2 - C[1] * S); q.strokeStyle = col; ARC[k].forEach(([r, lw]) => { q.lineWidth = lw; for (let z = 0; z < 4; z++) { const a = Math.PI / 4 + z * Math.PI / 2, d = (r > 600 ? 7 : r > 480 ? 11 : 12) * Math.PI / 180; q.beginPath(); q.arc(C[0], C[1], r, a - d, a + d); q.stroke(); } }); q.setTransform(1, 0, 0, 1, 0, 0); };
      st(y, COL[k][1]); if (glow > 0) blurDraw(x, f, 13 * wid * S * 1.6, Math.min(1, glow), COL[k][1]); st(y, COL[k][0]); x.drawImage(f, 0, 0); sp.arcs = { c, x: px / 2, y: px / 2, dx: 0, dy: 0, S, m: 0 }; }
    bake.key = key; return bake.v = { sp, S, px, k, C };
  }
  function box(d) { const v = d.match(/-?[\d.]+/g); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < v.length; i += 2) { const x = +v[i], y = +v[i + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return [a, b, c, e]; }

  function free() { bake.key = ''; bake.v = null; }   // память частей (≈ 16–20 МБ) освобождается, когда печать давно закрыта
  return { COL, HALF, get, free, blurDraw };
})();
