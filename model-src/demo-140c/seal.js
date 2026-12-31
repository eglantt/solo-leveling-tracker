// Демо 140b: печать из частей на холсте. Каждая часть — вектор, один раз запечённый в картинку вместе со свечением; в кадре — только поворот и сдвиг картинок.
const Seal = (() => {
  const COL = { renunciation: ['#ffffff', '#b9c6da'], transfer: ['#4a9af5', '#2f78f0'], focus: ['#ff9547', '#ff7a1e'], contract: ['#ff5a52', '#ff2a22'], freeze: ['#4ce9ff', '#18c4f0'] };
  const HALF = 1180, TAU = Math.PI * 2, Q = Math.SQRT1_2, DIR = [[Q, -Q], [Q, Q], [-Q, Q], [-Q, -Q]];
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out3 = x => 1 - Math.pow(1 - cl(x), 3), in3 = x => Math.pow(cl(x), 3);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const P2 = {}, bake = {};
  // дуги под мечами и стрелами: пока они летят, круги под ними целые
  const ARC = { contract: [[815, 9], [782, 8], [668.5, 13], [565, 8], [517.5, 7], [386.5, 9], [316.5, 9]], focus: [[821, 8], [788, 8], [673.5, 13], [571, 8], [521.5, 7], [389, 8], [318.5, 9]] };
  function path(k, n) { return P2[k + n] || (P2[k + n] = new Path2D(SEALS[k][n].d)); }
  function center(k) { return SEALS[k][k === 'transfer' ? 'out' : k === 'renunciation' ? 'star' : k === 'freeze' ? 'cry' : 'sun'].c; }
  // запекание: N — точек на полразмера 1180; glow — сила, wid — ширина свечения
  function get(k, px, glow, wid) {
    const key = [k, px, glow, wid].join('|'); if (bake.key === key) return bake.v;
    const S = px / 2 / HALF, sp = {}, C = center(k), m = Math.ceil(70 * wid * S * 1.6) + 3;
    for (const n in SEALS[k]) {
      const pth = path(k, n), b = SEALS[k][n].b || (SEALS[k][n].b = box(SEALS[k][n].d)), w = Math.ceil((b[2] - b[0]) * S) + 2 * m, h = Math.ceil((b[3] - b[1]) * S) + 2 * m, c = cv(w, h), x = c.getContext('2d'), sil = n.startsWith('sil');
      const draw = (y, col) => { y.setTransform(S, 0, 0, S, m - b[0] * S, m - b[1] * S); y.fillStyle = col; y.fill(pth, 'evenodd'); y.setTransform(1, 0, 0, 1, 0, 0); };
      if (sil) draw(x, '#000');
      else {
        const f = cv(w, h), y = f.getContext('2d'); draw(y, COL[k][1]);
        if (glow > 0) [[34, .7], [13, .62], [4.5, .55]].forEach(([r, o]) => { let a = o * glow; x.filter = `blur(${(r * wid * S * 1.6).toFixed(2)}px)`; while (a > .01) { x.globalAlpha = Math.min(1, a); x.drawImage(f, 0, 0); a -= 1; } }); x.filter = 'none'; x.globalAlpha = 1;
        draw(y, COL[k][0]); x.drawImage(f, 0, 0);
      }
      const o = SEALS[k][n].c; sp[n] = { c, x: (o[0] - b[0]) * S + m, y: (o[1] - b[1]) * S + m, dx: (o[0] - C[0]) * S, dy: (o[1] - C[1]) * S, S, m, b };
    }
    if (ARC[k]) { const c = cv(px, px), x = c.getContext('2d'), f = cv(px, px), y = f.getContext('2d'), st = (q, col) => { q.setTransform(S, 0, 0, S, px / 2 - C[0] * S, px / 2 - C[1] * S); q.strokeStyle = col; ARC[k].forEach(([r, lw]) => { q.lineWidth = lw; for (let z = 0; z < 4; z++) { const a = Math.PI / 4 + z * Math.PI / 2, d = (r > 600 ? 7 : r > 480 ? 11 : 12) * Math.PI / 180; q.beginPath(); q.arc(C[0], C[1], r, a - d, a + d); q.stroke(); } }); q.setTransform(1, 0, 0, 1, 0, 0); };
      st(y, COL[k][1]); x.filter = `blur(${(13 * wid * S * 1.6).toFixed(2)}px)`; x.globalAlpha = Math.min(1, glow); x.drawImage(f, 0, 0); x.filter = 'none'; x.globalAlpha = 1; st(y, COL[k][0]); x.drawImage(f, 0, 0); sp.arcs = { c, x: px / 2, y: px / 2, dx: 0, dy: 0, S, m: 0 }; }
    bake.key = key; return bake.v = { sp, S, px, k, C };
  }
  function box(d) { const v = d.match(/-?[\d.]+/g); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < v.length; i += 2) { const x = +v[i], y = +v[i + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return [a, b, c, e]; }

  // кадр. t — секунды от появления; mode: show — показ из эффектов (всё на месте, только движение), build — активация (печать прорисовывается, затем то же движение), still — покой
  // Правило пользователя: цвет и яркость элементов не меняются, ничего не исчезает.
  const TONG = [...Array(72)].map((_, i) => { const s = Math.sin(i * 12.9898) * 43758.5453, q = Math.sin(i * 78.233) * 12345.678; return .55 * (s - Math.floor(s)) + .45 * (q - Math.floor(q)); });
  function frame(ctx, B, t, spd, mode) {
    const { sp, S, px, k } = B, H = px / 2, still = mode === 'still', bld = mode === 'build'; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, px, px);
    // угол растёт от времени; при сборке движение плавно набирает ход к её концу
    const u = still ? 0 : spd * (bld ? (t < 2.6 ? 0 : t < 4.2 ? (t - 2.6) * (t - 2.6) / 3.2 : t - 3.4) : t);
    const W = (a, b) => bld ? ss(a, b, t) : 1;   // доля прорисовки
    // часть n: own — поворот вокруг своей оси, orb — вместе со всей печатью, sw — прорисовано по окружности (со знаком — направление), al — только для вылета мечей и стрел
    const put = (n, own, orb, sw, al, ox, oy) => { const q = sp[n]; if (!q) return; if (sw == null) sw = 1; if (al == null) al = 1; if (!sw || al <= .004) return; orb = orb || 0; const cs = Math.cos(orb), sn = Math.sin(orb), bx = q.dx + (ox || 0) * S, by = q.dy + (oy || 0) * S, A = orb + (own || 0);
      ctx.save(); ctx.globalAlpha = al; ctx.setTransform(Math.cos(A), Math.sin(A), -Math.sin(A), Math.cos(A), H + bx * cs - by * sn, H + bx * sn + by * cs);
      const d = sw < 0 ? -1 : 1, m = Math.abs(sw); if (m >= 1) ctx.drawImage(q.c, -q.x, -q.y);
      else { const pie = (a, b, o) => { if (b <= a) return; ctx.save(); ctx.globalAlpha = al * o; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, px, -Math.PI / 2 + TAU * a * d, -Math.PI / 2 + TAU * b * d, d < 0); ctx.closePath(); ctx.clip(); ctx.drawImage(q.c, -q.x, -q.y); ctx.restore(); }, f = .03; pie(0, Math.max(0, m - 3 * f), 1); for (let i = 0; i < 3; i++) pie(Math.max(0, m - (3 - i) * f), Math.max(0, m - (2 - i) * f), .75 - i * .25); }   // край прорисовки — мягкий
      ctx.restore(); };
    const knock = f => { ctx.globalCompositeOperation = 'destination-out'; f(); ctx.globalCompositeOperation = 'source-over'; };
    const hole = (x, y, r, orb) => { orb = orb || 0; ctx.setTransform(Math.cos(orb), Math.sin(orb), -Math.sin(orb), Math.cos(orb), H, H); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc((x - B.C[0]) * S, (y - B.C[1]) * S, r * S, 0, TAU); ctx.fill(); };
    const M = SEAL_META[k] || {};

    if (k === 'contract' || k === 'focus') {
      const con = k === 'contract', T = still ? 99 : bld ? t - 2.75 : t, h0 = .55, hit = con ? 1.05 : .95, p = cl((T - h0) / (hit - h0)), wB = W(0, 1.7), wS = W(1.3, 2.3);
      put('rune', u * .26, 0, W(.6, 2.2)); put('inner', -u * .4, 0, -W(1.7, 2.7)); if (wB) knock(() => M.big.forEach(c => { if (!bld || t > .5) hole(c[0], c[1], 224); }));
      for (let q = 0; q < 4; q++) { put('star' + q, (q % 2 ? -1 : 1) * u * .55, 0, wS); put('mrune' + q, (q % 2 ? 1 : -1) * u * .3, 0, -W(1.5, 2.6)); }
      knock(() => M.small.forEach(c => { if (!bld || t > .5) hole(c[0], c[1], 90); })); put('body', 0, 0, wB);
      // мечи и стрелы возникают и летят (решение пользователя), встали на места — больше не меняются; вспышек нет
      const e = con ? in3(p) : out3(p), kick = still || T < hit ? 0 : (con ? -13 : 16) * Math.exp(-(T - hit) * 7) * Math.cos((T - hit) * 22), al = still ? 1 : ss(h0, h0 + .22, T);
      const off = q => { const d = con ? DIR[q] : q === 0 || q === 2 ? DIR[0] : DIR[3], s = (con ? 250 : -330) * (1 - e) + kick; return [d[0] * s, d[1] * s]; }, sunA = con ? -u * .22 : u * .16;
      if (con) { put('sun', sunA, 0, W(2.2, 3.1)); put('spi', 0, 0, -W(2.4, 3.2)); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (!con) { ctx.beginPath(); ctx.rect(0, 0, px, px); ctx.arc(H, H, 283 * S, 0, TAU, true); ctx.clip(); }
      if (al > .02) knock(() => { for (let q = 0; q < 4; q++) { const o = off(q); put('sil' + q, 0, 0, 1, al, o[0], o[1]); } }); for (let q = 0; q < 4; q++) { const o = off(q); put('blade' + q, 0, 0, 1, al, o[0], o[1]); }
      ctx.restore(); if (!con) { put('sun', sunA, 0, W(2.2, 3.1)); put('spi', -u * 1.1, 0, -W(2.4, 3.2)); }
    } else if (k === 'transfer') {
      put('out', 0, 0, W(0, 1.4)); put('circ', 0, 0, -W(.3, 1.8)); put('rune', u * .2, 0, W(.6, 2.3)); put('star', -u * .15, 0, -W(1.2, 3)); put('text', u * .34, 0, W(2, 3.2)); put('istar', u * .28, 0, -W(2.5, 3.6)); put('core', -u * .6, 0, W(3.1, 4));
    } else if (k === 'renunciation') {
      const o = -u * .07; put('rune', u * .16, 0, W(.7, 2.3)); put('inner', u * .3, 0, -W(2.3, 3.2)); if (!bld || t > .9) knock(() => M.med.forEach(c => hole(c[0], c[1], c[2] - 3, o)));
      put('out', 0, 0, W(0, 1.4)); put('body', 0, o, -W(.5, 2.3)); for (let q = 0; q < 4; q++) put('med' + q, (q % 2 ? -1 : 1) * u * .34, o, W(1.6 + q * .15, 2.8 + q * .15)); put('star', u * .3, 0, W(3, 4));
    } else {
      const wi = W(1, 3.2), a = -u * .16; put('out', 0, 0, W(0, 1.4)); put('circ', 0, 0, -W(.3, 1.7)); put('rune', u * .14, 0, W(.6, 2.3)); put('wave', u * .24, 0, -W(1.4, 3));
      if (wi >= 1) put('ice', a); else if (wi > 0) {   // лёд прорастает от кристалла неровными языками
        ctx.save(); ctx.setTransform(1, 0, 0, 1, H, H); ctx.beginPath(); const N = TONG.length; for (let i = 0; i < N; i++) { const g = i / N * TAU, r = (225 + 440 * cl(wi * 1.75 - TONG[i] * .75)) * S; ctx.lineTo(Math.cos(g) * r, Math.sin(g) * r); } ctx.closePath(); ctx.clip(); put('ice', a); ctx.restore(); }
      knock(() => M.vor.forEach((c, q) => { if (!bld || t > 1.1 + q * .16) hole(c[0], c[1], 84); })); for (let q = 0; q < 6; q++) put('vor' + q, u * 1.5, 0, W(.9 + q * .16, 1.7 + q * .16));
      const ca = u * .22; if (!still && wi > 0) knock(() => { ctx.setTransform(Math.cos(ca), Math.sin(ca), -Math.sin(ca), Math.cos(ca), H, H); ctx.globalAlpha = 1; ctx.beginPath(); for (let i = 0; i < 6; i++) { const g = i * TAU / 6 + Math.PI / 6; ctx.lineTo(Math.cos(g) * 262 * S, Math.sin(g) * 262 * S); } ctx.closePath(); ctx.fill(); });
      put('cry', ca, 0, W(0, 1.1));
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
  return { COL, HALF, get, frame };
})();
