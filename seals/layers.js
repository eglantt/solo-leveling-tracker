// v9.2.0 (демо 140–140d): печать готовыми слоями — вращает и двигает их видеокарта (Web Animations: только transform и opacity), перерисовки в кадре нет.
// Руны прячутся под малыми кругами и мечами неподвижной маской.
self.SLSeal = self.SLSeal || {};
self.SLSeal.layers = (() => {
  const TAU = Math.PI * 2, Q = Math.SQRT1_2, DIR = [[Q, -Q], [Q, Q], [-Q, Q], [-Q, -Q]], masks = {}, cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const el = (p, css) => { const e = document.createElement('div'); e.style.cssText = css || ''; p.append(e); return e; };
  function mask(k, id, B, draw) { const key = k + id; if (masks[key]) return masks[key]; const N = 720, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), z = N / B.px; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'destination-out'; const S = B.S * z; draw(x, (a, b, r) => { x.beginPath(); x.arc(N / 2 + (a - B.C[0]) * S, N / 2 + (b - B.C[1]) * S, r * S, 0, TAU); x.fill(); }, q => { const p = B.sp['sil' + q]; x.drawImage(p.c, N / 2 - p.x * z, N / 2 - p.y * z, p.c.width * z, p.c.height * z); }, N, S); return masks[key] = `url(${c.toDataURL()})`; }
  // Проявление — от центра к периметру (решение пользователя); слой с кругами разных радиусов режется на кольца: имя -> [часть, от, до, номер]
  const FADE = { contract: { spi: 0, sun: .9, inner: 2.2, arcs: 3, star: 3.7, mrune: 4.3, rune: 5.1 }, transfer: { core: 0, istar: 1.3, text: 2.7, star: 3.6, rune: 4.6, out: 5.5 }, renunciation: { star: 0, inner: 1.7, med: 2.9, rune: 4.7, out: 5.5 }, freeze: { cry: 0, ice: 1.2, wave: 3.1, vor: 4.3, rune: 4.8, out: 5.5 } };
  const CUT = { contract: { body: [[0, 400, 1.6, 1], [400, 799, 3, 2], [799, 2000, 5.7, 1]] }, focus: { body: [[0, 402, 1.6, 1], [402, 804, 3, 2], [804, 2000, 5.7, 1]] }, transfer: { circ: [[0, 220, .7], [220, 2000, 2]] }, renunciation: { body: [[0, 398, .9, 1], [398, 767, 3, 2], [767, 2000, 4, 1]] }, freeze: { circ: [[0, 720, 2.3], [720, 2000, 3.8]] } }; FADE.focus = FADE.contract;
  function ring(q, S, a, b, M, md) {   // копия слоя: только кольцо a…b; md: 1 — без малых кругов, 2 — вместе с малыми кругами
    const c = document.createElement('canvas'); c.width = q.c.width; c.height = q.c.height; const x = c.getContext('2d'), L = (M.big || M.med || []).concat(M.small || []), arc = (r, X, Y, d) => { x.moveTo(X + r, Y); x.arc(X, Y, r, 0, TAU, d); };
    x.save(); x.beginPath(); arc(b * S, q.x, q.y); if (a) arc(a * S, q.x, q.y, true); x.clip('evenodd'); x.drawImage(q.c, 0, 0); x.restore();
    if (md) { x.save(); x.beginPath(); L.forEach(d => arc((d[2] + 9) * S, q.x + (d[0] - M.C[0]) * S, q.y + (d[1] - M.C[1]) * S)); x.clip('nonzero'); x.clearRect(0, 0, c.width, c.height); if (md === 2) x.drawImage(q.c, 0, 0); x.restore(); }
    return Object.assign({}, q, { c }); }

  function mount(host, k, B, css, o) {   // o: { mode: show — всё на месте | still — без движения | build — проявление от центра, A — секунд на проявление, spd }
    const box = el(host, `position:absolute;inset:0;`), z = css / B.px, M = self.SL_SEALS[k].meta || {}, still = o.mode === 'still', bld = o.mode === 'build', sp = B.sp, full = 'position:absolute;inset:0;';
    const spin = (e, rate) => { if (!still && rate) e.animate([{ transform: 'rotate(0turn)' }, { transform: `rotate(${rate < 0 ? -1 : 1}turn)` }], { duration: TAU / Math.abs(rate * o.spd) * 1000, iterations: Infinity }); };
    const group = (p, m) => el(p, full + (m ? `-webkit-mask:${m} 0 0/100% 100% no-repeat;mask:${m} 0 0/100% 100% no-repeat;` : ''));
    const mid = (p, rate) => { const e = el(p, full + 'will-change:transform;'); spin(e, rate); return e; };   // общий поворот вокруг центра печати
    const A = o.A * 1000;
    function part(p, n, rate, sub, num, own) {   // часть: обёртка (появление) -> картинка (вращение)
      const q = own || sp[n]; if (!q) return null; if (bld && CUT[k][n] && num == null) { CUT[k][n].forEach(([a, b, i, md]) => part(p, n, rate, sub, i, ring(q, B.S, a, b, Object.assign({ C: B.C }, M), md))); return null; }
      const w = el(p, `position:absolute;left:${css / 2 + q.dx * z}px;top:${css / 2 + q.dy * z}px;width:0;height:0;`), c = q.c, base = n.replace(/\d$/, '');
      c.style.cssText = `position:absolute;inset:auto;left:${-q.x * z}px;top:${-q.y * z}px;width:${c.width * z}px;height:${c.height * z}px;transform-origin:${q.x * z}px ${q.y * z}px;will-change:transform;`; c.getAnimations().forEach(a => a.cancel()); w.append(c); spin(c, rate);
      const f = num == null ? FADE[k][base] : num;
      if (bld && f != null) { w.style.willChange = 'opacity'; w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: A * .4, delay: f / 5.7 * A * .6, fill: 'both', easing: 'ease-in-out' }); }   // центр — первые 40% времени, обод — последние 40%
      return w; }
    let fly = () => {};
    if (k === 'contract' || k === 'focus') {
      const con = k === 'contract', g = group(box, mask(k, 'a', B, (x, h, sil) => { M.big.forEach(c => h(c[0], c[1], 225)); M.small.forEach(c => h(c[0], c[1], 90)); for (let q = 0; q < 4; q++) sil(q); })), g2 = group(box, mask(k, 'b', B, (x, h) => M.small.forEach(c => h(c[0], c[1], 90))));
      part(g, 'rune', .26); part(g, 'inner', -.4); part(g, 'sun', con ? -.22 : .16); part(box, 'body', 0); const arcs = still ? null : part(box, 'arcs', 0);
      for (let q = 0; q < 4; q++) { part(g2, 'mrune' + q, (q % 2 ? 1 : -1) * .3, q); part(box, 'star' + q, (q % 2 ? -1 : 1) * .55, q); } part(box, 'spi', con ? 0 : -1.1);
      const gb = con ? box : group(box, mask(k, 'c', B, (x, h) => h(B.C[0], B.C[1], 284))), bl = [0, 1, 2, 3].map(q => { const e = part(gb, 'blade' + q, 0); e.getAnimations().forEach(a => a.cancel()); return e; });
      // вылет: мечи — от края к солнцу, стрелы — сквозь центр; кривая прежняя, вспышек нет
      if (!still) { bl.forEach(e => { e.style.opacity = 0; }); fly = delay => { const hit = con ? .5 : .4, L = hit + .75, N = 40; bl.forEach((e, q) => { const d = con ? DIR[q] : q === 0 || q === 2 ? DIR[0] : DIR[3], K = []; for (let i = 0; i <= N; i++) { const t = i / N * L, p = cl(t / hit), ez = con ? p * p * p : 1 - Math.pow(1 - p, 3), kick = t < hit ? 0 : (con ? -13 : 16) * Math.exp(-(t - hit) * 7) * Math.cos((t - hit) * 22), s = ((con ? 250 : -330) * (1 - ez) + (i === N ? 0 : kick)) * B.S * z, a = cl(t / .22); K.push({ transform: `translate(${(d[0] * s).toFixed(2)}px,${(d[1] * s).toFixed(2)}px)`, opacity: a * a * (3 - 2 * a), offset: i / N }); }
        e.style.opacity = 1; e.style.willChange = 'transform,opacity'; e.animate(K, { duration: L * 1000, delay: delay * 1000, fill: 'backwards' }); });
        if (arcs) { const c = arcs.firstChild; c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: (delay + hit - .1) * 1000, fill: 'forwards' }); } }; }
    } else if (k === 'transfer') { part(box, 'out', 0); part(box, 'circ', 0); part(box, 'rune', .2); part(box, 'star', -.15); part(box, 'text', .34); part(box, 'istar', .28); part(box, 'core', -.6); }
    else if (k === 'renunciation') { const o0 = -.07, r = mid(box, o0), g = group(r, mask(k, 'a', B, (x, h) => M.med.forEach(c => h(c[0], c[1], c[2] - 3)))); part(box, 'out', 0); part(g, 'rune', .16 - o0); part(g, 'inner', .3 - o0); part(r, 'body', 0); for (let q = 0; q < 4; q++) part(r, 'med' + q, (q % 2 ? -1 : 1) * .34, q); part(box, 'star', .3); }
    else { const vm = mask(k, 'a', B, (x, h) => M.vor.forEach(c => h(c[0], c[1], 85))), g = group(box, vm); part(box, 'out', 0); part(box, 'circ', 0); part(g, 'rune', .14); part(g, 'wave', .24); for (let q = 0; q < 6; q++) part(box, 'vor' + q, 1.5, q);
      const hex = mask(k, 'b', B, (x, h, sil, N, S) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6; x.lineTo(N / 2 + Math.cos(a) * 262 * S, N / 2 + Math.sin(a) * 262 * S); } x.closePath(); x.fill(); }), r = mid(box, .22), gi = group(r, still ? '' : hex); part(gi, 'ice', -.16 - .22); part(r, 'cry', 0); }
    if (bld) fly(k === 'contract' ? .28 * o.A : o.A - .3);   // v9.2.21 (демо 149a, решение пользователя): мечи Договора — в почти проявившееся солнце, пока широкого круга со щелями под ними ещё не видно; стрелы Сосредоточения — в конце
    return { fly, remove() { box.getAnimations({ subtree: true }).forEach(a => a.cancel()); box.remove(); } };
  }
  // Бремя Аномалии и Преодоление предела: готовая картинка, свечение запекается один раз на отдельном слое
  function pic(host, img, px, col, glow, wid) { const mk = () => { const c = document.createElement('canvas'); c.width = c.height = px; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;will-change:transform,opacity;'; host.append(c); return c; }, g = mk(), c = mk(), z = px * .8, m = (px - z) / 2, x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, m, m, z, z);
    const f = document.createElement('canvas'); f.width = f.height = px; const y = f.getContext('2d'); y.drawImage(img, m, m, z, z); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, px, px); self.SLSeal.bake.blurDraw(g.getContext('2d'), f, px * .032 * wid, Math.min(1, glow * .8), col); return { g, c }; }
  // рваный ритм дыхания: t — начало, a — вдох, h — задержка, d — выдох, k — глубина; похожих подряд нет, на биение сердца не похоже
  function rhythm(D) { const R = (a, b) => a + Math.random() * (b - a), L = []; let t = .75, last = 0; while (t < D) { let k; do { k = R(.35, 1); } while (Math.abs(k - last) < .18); last = k; const q = { t, a: R(.8, 1.9), h: R(.05, .65), d: R(.7, 1.7), k }; L.push(q); t += q.a + q.h + q.d + R(.02, .75); } return L; }
  function level(L, t) { for (const q of L) { const x = t - q.t; if (x < 0) return 0; if (x < q.a) { const p = x / q.a; return q.k * p * p * (3 - 2 * p); } if (x < q.a + q.h) return q.k; const y = (x - q.a - q.h) / q.d; if (y < 1) return q.k * (1 - y * y * (3 - 2 * y)); } return 0; }
  return { mount, pic, rhythm, level };
})();
