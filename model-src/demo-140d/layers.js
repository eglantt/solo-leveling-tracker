// Демо 140d: печать готовыми слоями. Каждая часть — запечённая картинка, вращает и двигает её видеокарта (Web Animations: только transform и opacity); перерисовки в кадре нет.
// Руны прячутся под малыми кругами и мечами неподвижной маской.
const SealLayers = (() => {
  const TAU = Math.PI * 2, Q = Math.SQRT1_2, DIR = [[Q, -Q], [Q, Q], [-Q, Q], [-Q, -Q]], masks = {}, cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const el = (p, css) => { const e = document.createElement('div'); e.style.cssText = css || ''; p.append(e); return e; };
  function mask(k, id, B, draw) { const key = k + id; if (masks[key]) return masks[key]; const N = 720, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), z = N / B.px; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'destination-out'; const S = B.S * z; draw(x, (a, b, r) => { x.beginPath(); x.arc(N / 2 + (a - B.C[0]) * S, N / 2 + (b - B.C[1]) * S, r * S, 0, TAU); x.fill(); }, q => { const p = B.sp['sil' + q]; x.drawImage(p.c, N / 2 - p.x * z, N / 2 - p.y * z, p.c.width * z, p.c.height * z); }, N, S); return masks[key] = `url(${c.toDataURL()})`; }
  // порядок сборки: номер — от края к центру; circ — круги (в «Кругах от центра» идут первыми)
  const ORD = { contract: { body: 0, arcs: 0, rune: 1, mrune: 2, star: 3, inner: 4, sun: 5, spi: 6 }, focus: { body: 0, arcs: 0, rune: 1, mrune: 2, star: 3, inner: 4, sun: 5, spi: 6 }, transfer: { out: 0, rune: 1, circ: 2, star: 3, text: 4, istar: 5, core: 6 }, renunciation: { out: 0, rune: 1, body: 2, med: 3, inner: 4, star: 5 }, freeze: { out: 0, rune: 1, circ: 1.6, vor: 2.2, wave: 3, ice: 4, cry: 5 } }, CIRC = /^(out|circ|body|arcs)$/;
  // «Проявление слоями» — от центра к периметру (решение пользователя); слой с кругами разных радиусов режется на кольца: имя -> [часть, от, до, номер]
  const FADE = { contract: { spi: 0, sun: .9, inner: 2.2, arcs: 3, star: 3.7, mrune: 4.3, rune: 5.1 }, transfer: { core: 0, istar: 1.3, text: 2.7, star: 3.6, rune: 4.6, out: 5.5 }, renunciation: { star: 0, inner: 1.7, med: 2.9, rune: 4.7, out: 5.5 }, freeze: { cry: 0, ice: 1.2, wave: 3.1, vor: 4.3, rune: 4.8, out: 5.5 } };
  const CUT = { contract: { body: [[0, 400, 1.6, 1], [400, 799, 3, 2], [799, 2000, 5.7, 1]] }, focus: { body: [[0, 402, 1.6, 1], [402, 804, 3, 2], [804, 2000, 5.7, 1]] }, transfer: { circ: [[0, 220, .7], [220, 2000, 2]] }, renunciation: { body: [[0, 398, .9, 1], [398, 767, 3, 2], [767, 2000, 4, 1]] }, freeze: { circ: [[0, 720, 2.3], [720, 2000, 3.8]] } }; FADE.focus = FADE.contract;
  function ring(q, S, a, b, M, md) {   // копия слоя: только кольцо a…b; md: 1 — без малых кругов, 2 — вместе с малыми кругами
    const c = document.createElement('canvas'); c.width = q.c.width; c.height = q.c.height; const x = c.getContext('2d'), L = (M.big || M.med || []).concat(M.small || []), arc = (r, X, Y, d) => { x.moveTo(X + r, Y); x.arc(X, Y, r, 0, TAU, d); };
    x.save(); x.beginPath(); arc(b * S, q.x, q.y); if (a) arc(a * S, q.x, q.y, true); x.clip('evenodd'); x.drawImage(q.c, 0, 0); x.restore();
    if (md) { x.save(); x.beginPath(); L.forEach(d => arc((d[2] + 9) * S, q.x + (d[0] - M.C[0]) * S, q.y + (d[1] - M.C[1]) * S)); x.clip('nonzero'); x.clearRect(0, 0, c.width, c.height); if (md === 2) x.drawImage(q.c, 0, 0); x.restore(); }
    return Object.assign({}, q, { c }); }

  function mount(host, k, B, css, o) {   // o: { mode: show | still | build, kind: wave | parts | fade, A — секунд на сборку, spd }
    const box = el(host, `position:absolute;inset:0;`), z = css / B.px, M = SEAL_META[k] || {}, still = o.mode === 'still', bld = o.mode === 'build', sp = B.sp, full = 'position:absolute;inset:0;';
    const spin = (e, rate) => { if (!still && rate) e.animate([{ transform: 'rotate(0turn)' }, { transform: `rotate(${rate < 0 ? -1 : 1}turn)` }], { duration: TAU / Math.abs(rate * o.spd) * 1000, iterations: Infinity }); };
    const group = (p, m) => el(p, full + (m ? `-webkit-mask:${m} 0 0/100% 100% no-repeat;mask:${m} 0 0/100% 100% no-repeat;` : ''));
    const mid = (p, rate) => { const e = el(p, full + 'will-change:transform;'); spin(e, rate); return e; };   // общий поворот вокруг центра печати
    const max = Math.max(...Object.values(ORD[k])), A = o.A * 1000;
    function part(p, n, rate, sub, num, own) {   // часть: обёртка (появление) -> картинка (вращение)
      const q = own || sp[n]; if (!q) return null; if (bld && o.kind === 'fade' && CUT[k][n] && num == null) { CUT[k][n].forEach(([a, b, i, md]) => part(p, n, rate, sub, i, ring(q, B.S, a, b, Object.assign({ C: B.C }, M), md))); return null; }
      const w = el(p, `position:absolute;left:${css / 2 + q.dx * z}px;top:${css / 2 + q.dy * z}px;width:0;height:0;`), c = q.c, base = n.replace(/\d$/, '');
      c.style.cssText = `position:absolute;inset:auto;left:${-q.x * z}px;top:${-q.y * z}px;width:${c.width * z}px;height:${c.height * z}px;transform-origin:${q.x * z}px ${q.y * z}px;will-change:transform;`; c.getAnimations().forEach(a => a.cancel()); w.append(c); spin(c, rate);
      if (bld && ORD[k][base] != null) { const i = ORD[k][base], ci = CIRC.test(base), f = o.kind === 'fade' ? (num == null ? FADE[k][base] : num) / 5.7 : o.kind === 'wave' ? (ci ? i * .12 : .3 + .7 * (1 - i / max)) : i / max, len = A * (o.kind === 'fade' ? .4 : o.kind === 'wave' && ci ? .55 : .42), t = f * (o.kind === 'fade' ? A * .6 : A * .92 - len) + (o.kind === 'fade' ? 0 : (sub || 0) * A * .035), dir = (Math.round(i) + (sub || 0)) % 2 ? 1 : -1;
        const from = o.kind === 'parts' ? { transform: `rotate(${dir * 75}deg) scale(1.55)`, opacity: 0 } : o.kind === 'wave' ? { transform: ci ? 'scale(.03)' : 'scale(.72)', opacity: 0 } : { transform: 'none', opacity: 0 };
        const mdl = o.kind === 'parts' ? [{ transform: `rotate(${dir * 22}deg) scale(1.16)`, opacity: .85, offset: .45 }] : o.kind === 'wave' && ci ? [{ transform: 'scale(.42)', opacity: 1, offset: .3 }] : [];
        w.style.willChange = 'transform,opacity'; w.animate([from, ...mdl, { transform: 'none', opacity: 1 }], { duration: len, delay: t, fill: 'both', easing: o.kind === 'fade' ? 'ease-in-out' : mdl.length ? 'linear' : 'cubic-bezier(.2,.7,.2,1)' }); if (mdl.length) w.getAnimations()[0].effect.updateTiming({ easing: 'cubic-bezier(.25,.6,.3,1)' }); }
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
    if (bld) fly(o.kind === 'fade' ? o.A - .3 : o.A * .8);
    return { fly, remove() { box.getAnimations({ subtree: true }).forEach(a => a.cancel()); box.remove(); } };
  }
  // Появление от центра по границе: готовая форма растёт на видеокарте (обёртка с маской увеличивается, содержимое внутри на столько же уменьшается — печать стоит на месте).
  // kind: soft — растушёвка, rag — рваный, sharp — чёткий, ring — чёткий с кольцом. Радиус: к половине времени открыт центр, к концу — вся печать; затем маска снимается.
  function edge(host, css, kind, A, wid, col) {
    const N = 640, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), H = N / 2; x.translate(H, H); let full;   // full — доля радиуса, внутри которой всё открыто
    if (kind === 'soft') { full = { narrow: .66, mid: .42, wide: .25 }[wid] || .42; const g = x.createRadialGradient(0, 0, 0, 0, 0, H); for (let i = 0; i <= 24; i++) { const r = i / 24, t = cl((r - full) / (1 - full)); g.addColorStop(r, `rgba(0,0,0,${(1 - t * t * (3 - 2 * t)).toFixed(3)})`); } x.fillStyle = g; x.fillRect(-H, -H, N, N); }
    else if (kind === 'rag') { full = .6; const P = 1080, ph = [...Array(9)].map(() => Math.random() * TAU), f = [3, 5, 8, 13, 21, 34, 55, 89, 144], w = [.16, .15, .15, .14, .12, .1, .08, .06, .04]; x.filter = 'blur(2px)'; x.beginPath();
      for (let i = 0; i < P; i++) { const a = i / P * TAU; let v = 0; f.forEach((q, j) => { v += w[j] * Math.pow(1 - Math.abs(Math.sin(a * q / 2 + ph[j] + .6 * Math.sin(a * 2 + ph[(j + 3) % 9]))), 1.7); }); const r = H * Math.min(.985, full + .62 * v); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.filter = 'none'; }
    else { full = .985; x.beginPath(); x.arc(0, 0, H * full, 0, TAU); x.fill(); }
    const D = css * 1.05, u = `url(${c.toDataURL()}) center/100% 100% no-repeat`, m = el(host, `position:absolute;left:${(css - D) / 2}px;top:${(css - D) / 2}px;width:${D}px;height:${D}px;-webkit-mask:${u};mask:${u};will-change:transform;`), q = el(m, `position:absolute;left:${(D - css) / 2}px;top:${(D - css) / 2}px;width:${css}px;height:${css}px;will-change:transform;`);
    const K = [], I = [], rad = p => 1.02 * Math.pow(p, 1.7), k = css / 2 / (D / 2 * full), n = 150; for (let i = 0; i <= n; i++) { const s = Math.max(.012, rad(i / n) * k); K.push({ transform: `scale(${s.toFixed(5)})` }); I.push({ transform: `scale(${(1 / s).toFixed(5)})` }); }
    const a = m.animate(K, { duration: A * 1000, fill: 'both' }), b = q.animate(I, { duration: A * 1000, fill: 'both' }); a.onfinish = () => { m.style.webkitMask = m.style.mask = 'none'; a.cancel(); b.cancel(); m.style.willChange = q.style.willChange = ''; };
    if (kind === 'ring') { const R = 961 / 1180, r = document.createElement('canvas'), z = 900; r.width = r.height = z; const y = r.getContext('2d'); y.strokeStyle = col[0]; y.shadowColor = col[1]; y.shadowBlur = 14; y.lineWidth = 5; y.beginPath(); y.arc(z / 2, z / 2, z / 2 * R, 0, TAU); y.stroke(); y.stroke(); r.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;will-change:transform,opacity;'; host.append(r);
      const L = [], pe = Math.pow(R / 1.02, 1 / 1.7); for (let i = 0; i <= 90; i++) L.push({ transform: `scale(${Math.max(.01, rad(i / 90 * pe) / R).toFixed(5)})`, opacity: i ? 1 : 0 }); r.animate(L, { duration: A * pe * 1000, fill: 'both' }).onfinish = () => r.remove(); }   // дошло до обода и легло на него
    return q; }
  return { mount, edge };
})();
