// Демо 140: печать из частей на холсте. Каждая часть — вектор, один раз запечённый в картинку вместе со свечением; в кадре — только поворот и сдвиг картинок.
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
      const draw = (y, col) => { y.setTransform(S, 0, 0, S, m - b[0] * S, m - b[1] * S); y.fillStyle = col; y.fill(pth, 'evenodd'); if (n === 'body' && ARC[k]) { y.strokeStyle = col; ARC[k].forEach(([r, lw]) => { y.lineWidth = lw; for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2, d = (r > 600 ? 7 : r > 480 ? 11 : 12) * Math.PI / 180; y.beginPath(); y.arc(C[0], C[1], r, a - d, a + d); y.stroke(); } }); } y.setTransform(1, 0, 0, 1, 0, 0); };
      if (sil) draw(x, '#000');
      else {
        const f = cv(w, h), y = f.getContext('2d'); draw(y, COL[k][1]);
        if (glow > 0) [[34, .7], [13, .62], [4.5, .55]].forEach(([r, o]) => { let a = o * glow; x.filter = `blur(${(r * wid * S * 1.6).toFixed(2)}px)`; while (a > .01) { x.globalAlpha = Math.min(1, a); x.drawImage(f, 0, 0); a -= 1; } }); x.filter = 'none'; x.globalAlpha = 1;
        draw(y, COL[k][0]); x.drawImage(f, 0, 0);
      }
      const o = SEALS[k][n].c; sp[n] = { c, x: (o[0] - b[0]) * S + m, y: (o[1] - b[1]) * S + m, dx: (o[0] - C[0]) * S, dy: (o[1] - C[1]) * S, S, m, b };
    }
    bake.key = key; return bake.v = { sp, S, px, k, C };
  }
  function box(d) { const v = d.match(/-?[\d.]+/g); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < v.length; i += 2) { const x = +v[i], y = +v[i + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return [a, b, c, e]; }

  // кадр. t — секунды от появления, D — сколько всего на экране, sp — скорость, mode: parts | whole | still
  function frame(ctx, B, t, D, spd, mode) {
    const { sp, S, px, k } = B, H = px / 2, w = t * spd, still = mode !== 'parts'; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, px, px);
    const base = mode === 'whole' ? w * TAU / 7.2 : 0;
    const put = (n, a, al, ox, oy, own) => { const q = sp[n]; if (!q || al <= .004) return; const cs = Math.cos(base), sn = Math.sin(base), bx = q.dx + (ox || 0) * S, by = q.dy + (oy || 0) * S;
      ctx.globalAlpha = Math.min(1, al == null ? 1 : al); const g = base + (own || 0); let X = H + bx * cs - by * sn, Y = H + bx * sn + by * cs, A = base + (a || 0);
      if (a && !q.dx && !q.dy) { X = H; Y = H; } ctx.setTransform(Math.cos(A), Math.sin(A), -Math.sin(A), Math.cos(A), X, Y); ctx.drawImage(q.c, -q.x, -q.y); if (al > 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, al - 1); ctx.drawImage(q.c, -q.x, -q.y); ctx.globalCompositeOperation = 'source-over'; } };
    const knock = f => { ctx.globalCompositeOperation = 'destination-out'; f(); ctx.globalCompositeOperation = 'source-over'; };
    const hole = (x, y, r) => { ctx.setTransform(Math.cos(base), Math.sin(base), -Math.sin(base), Math.cos(base), H, H); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc((x - B.C[0]) * S, (y - B.C[1]) * S, r * S, 0, TAU); ctx.fill(); };
    const M = SEAL_META[k] || {}, T = still ? 99 : t, u = still ? 0 : w;

    if (k === 'contract' || k === 'focus') {
      const con = k === 'contract', h0 = .55, hit = con ? 1.05 : .95, p = cl((T - h0) / (hit - h0));
      put('rune', u * .26, 1); put('inner', -u * .4, 1);
      knock(() => M.big.forEach(c => hole(c[0], c[1], 224)));
      for (let q = 0; q < 4; q++) { put('star' + q, (q % 2 ? -1 : 1) * u * .55, 1); put('mrune' + q, (q % 2 ? 1 : -1) * u * .3, 1); }
      knock(() => M.small.forEach(c => hole(c[0], c[1], 90)));
      const fl = still ? 0 : Math.exp(-Math.max(0, T - hit) * 2.6) * (T >= hit ? 1 : 0), breath = still ? 0 : .22 * Math.max(0, Math.sin((T - hit) * 1.9)) * ss(hit + .6, hit + 1.4, T);
      put('body', 0, 1 + fl * .35);
      // Договор: мечи — от края к солнцу; Сосредоточение: стрелы летят сквозь центр
      const e = con ? in3(p) : out3(p), kick = still ? 0 : (con ? -13 : 16) * Math.exp(-Math.max(0, T - hit) * 7) * Math.cos((T - hit) * 22) * (T >= hit ? 1 : 0), al = still ? 1 : ss(h0, h0 + .22, T);
      const off = q => { let d; if (con) { d = DIR[q]; const s = 250 * (1 - e) + kick; return [d[0] * s, d[1] * s]; } d = q === 0 || q === 2 ? DIR[0] : DIR[3]; const s = -330 * (1 - e) + kick; return [d[0] * s, d[1] * s]; };
      if (con) { put('sun', -u * .22, 1 + fl * .9 + breath); put('spi', 0, 1 + fl * .9 + breath); }
      const cut = fn => { if (con) return fn(); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(0, 0, px, px); ctx.arc(H, H, 283 * S, 0, TAU, true); ctx.clip(); fn(); ctx.restore(); };
      cut(() => { if (al > .02) knock(() => { for (let q = 0; q < 4; q++) { const o = off(q); put('sil' + q, 0, al, o[0], o[1]); } }); for (let q = 0; q < 4; q++) { const o = off(q); put('blade' + q, 0, al * (1 + fl * .8), o[0], o[1]); } });
      if (!con) { const sw = still ? 0 : spd * (.5 * T + 1.5 * Math.max(0, T - hit) * (1 - .45 * ss(hit, hit + 2, T))); put('sun', still ? 0 : u * .16, 1 + fl * .8 + breath); put('spi', -sw, 1 + fl * .9 + breath); }
    } else if (k === 'transfer') {
      const pw = still ? 1 : .72 + .28 * Math.sin(T * 1.9), pq = still ? 1 : .72 - .28 * Math.sin(T * 1.9);
      put('out', 0, 1); put('circ', 0, 1); put('rune', u * .2, still ? 1 : .35 + .85 * pw); put('star', -u * .15, 1); put('text', u * .34, still ? 1 : .35 + .85 * pq); put('istar', u * .28, 1); put('core', -u * .6, still ? 1 : 1 + .3 * Math.max(0, Math.sin(T * 1.9)));
    } else if (k === 'renunciation') {
      const f0 = .9, f1 = Math.max(f0 + .8, D - .9), g = still ? 0 : cl((T - f0) / (f1 - f0)), dim = 1 - .72 * ss(0, 1, g);
      put('out', 0, 1 - .45 * ss(0, 1, g));
      put('body', 0, dim); glyphs('rune', u * .05, .75); glyphs('inner', -u * .12, 1);
      put('star', u * .2, 1 + .55 * ss(.15, 1, g));
      function glyphs(n, a, stretch) { const q = sp[n], L = SEAL_GLYPHS[n]; if (!q) return; if (still) return put(n, 0, 1); ctx.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), H, H); const pad = q.m * .8;
        L.forEach(b => { const ang = (Math.atan2((b[0] + b[2]) / 2 - B.C[0], -((b[1] + b[3]) / 2 - B.C[1])) + TAU) % TAU / TAU, al = 1 - ss(ang * .88 * stretch, ang * .88 * stretch + .12, g) * .96; if (al < .02) return; ctx.globalAlpha = al;
          const sx = (b[0] - q.b[0]) * S + q.m - pad, sy = (b[1] - q.b[1]) * S + q.m - pad, sw = (b[2] - b[0]) * S + 2 * pad, sh = (b[3] - b[1]) * S + 2 * pad; ctx.drawImage(q.c, sx, sy, sw, sh, sx - q.x, sy - q.y, sw, sh); }); }
    } else {   // Заморозка: от кристалла к краю; дальше крутятся только вихри
      const r1 = 240 + 440 * ss(.45, 1.7, T), r2 = ss(1.35, 2.1, T), fz = still ? 0 : 1.9, fl = still ? 0 : Math.exp(-Math.max(0, T - fz) * 2.4) * (T >= fz ? 1 : 0), ra = still ? 0 : -.35 * Math.pow(1 - cl(T / fz), 2);
      const clip = (r, fn) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.arc(H, H, r * S, 0, TAU); ctx.clip(); fn(); ctx.restore(); };
      if (T < 1.75) { clip(r1, () => put('ice', 0, .55)); clip(r1 - 45, () => put('ice', 0, .75)); ctx.setTransform(1, 0, 0, 1, H, H); ctx.globalAlpha = .8 * ss(.45, .7, T) * (1 - ss(1.4, 1.75, T)); const fa = ctx.globalAlpha; ctx.strokeStyle = '#8ff2ff'; [[46, .07], [26, .12], [11, .2], [4, .5]].forEach(([lw, o]) => { ctx.globalAlpha = fa * o; ctx.lineWidth = lw * S; ctx.beginPath(); ctx.arc(0, 0, r1 * S, 0, TAU); ctx.stroke(); }); } else put('ice', 0, 1 + fl * .8);
      put('out', 0, .3 + .7 * r2 + fl * .3); put('circ', 0, .3 + .7 * r2 + fl * .3); put('wave', ra * .5, r2 * (1 + fl * .5)); put('rune', ra, .2 + .8 * r2);
      knock(() => M.vor.forEach(c => hole(c[0], c[1], 84)));
      for (let q = 0; q < 6; q++) put('vor' + q, still ? 0 : u * 1.5, .35 + .65 * ss(.2, 1, T));
      put('cry', 0, 1 + fl * .9 + (still ? 0 : .3 * (1 - ss(.3, 1.4, T))));
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
  return { COL, HALF, get, frame };
})();
