// Демо 144: печать Свитка Исключения — движение частей. Только transform; прозрачность — лишь при появлении части, яркость потом ровная.
self.SLEx = (() => {
  const TAU = Math.PI * 2, el = (p, css) => { const e = document.createElement('div'); e.style.cssText = css || ''; p.append(e); return e; }, full = 'position:absolute;inset:0;';
  const cfg = { v: 'vortex', q: .7, g: .5, r: .7 };   // g — обороты знаков при активации, r — их ход в покое (доли первой сборки)
  //   // q — доля прежней раскрутки
  const TICK = { oct: [.30, .38, .46], frame: [.50, .585, .67, .755], ring: [.72, .785, .85, .915], out: [.985] };   // «Затвор»: доли времени, когда кольцо встаёт на очередной зубец
  function mount(host, B, css, o) {
    const box = el(host, full), z = css / B.px, sp = B.sp, still = o.mode === 'still', bld = o.mode === 'build', A = o.A * 1000, v = bld ? cfg.v : '', R = o.spd;
    const spin = (e, rate) => { if (!still && rate) { e.style.willChange = 'transform'; e.animate([{ transform: 'rotate(0turn)' }, { transform: `rotate(${rate < 0 ? -1 : 1}turn)` }], { duration: TAU / Math.abs(rate * R) * 1000, iterations: Infinity }); } };
    const lay = p => { const e = el(p, full + 'will-change:transform;'); return e; };   // слой, вращается вокруг центра печати
    const keys = (fn, n, t0, t1, e) => { const K = []; for (let i = 0; i <= n; i++) K.push(Object.assign({ offset: i / n }, fn(i / n))); return e.animate(K, { duration: (t1 - t0) * A, delay: t0 * A, fill: 'both' }); };
    const fade = (e, a, b) => { if (!bld) return; e.style.willChange = 'transform,opacity'; e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (b - a) * A, delay: a * A, fill: 'both', easing: 'ease-in-out' }); };
    function part(p, n, rate) {   // место -> доворот при появлении -> постоянное вращение
      const q = sp[n], w = el(p, `position:absolute;left:${css / 2 + q.dx * z}px;top:${css / 2 + q.dy * z}px;width:0;height:0;`), t = el(w, 'position:absolute;width:0;height:0;will-change:transform;'), c = q.c;
      c.style.cssText = `position:absolute;inset:auto;left:${-q.x * z}px;top:${-q.y * z}px;width:${c.width * z}px;height:${c.height * z}px;transform-origin:${q.x * z}px ${q.y * z}px;`; c.getAnimations().forEach(a => a.cancel()); t.append(c); spin(c, rate); return { w, t, q }; }
    const grp = (rate) => { const a = lay(box), b = lay(a); spin(b, rate); return { a, b }; };   // a — движение при появлении, b — постоянный ход
    const out = lay(box), ring = grp(.2), star = grp(0), oct = lay(box), fl = lay(box), co = lay(box);
    part(out, 'out', 0); part(ring.b, 'rune', 0); part(star.b, 'frame', 0); part(oct, 'oct', 0); if (sp.inner) part(star.b, 'inner', 0);
    const sol = [], gem = []; for (let i = 0; i < 8; i++) { sol.push(part(ring.b, 'sol' + i, (i % 2 ? 1 : -1) * .5 * cfg.r)); gem.push(part(star.b, 'gem' + i, (i % 2 ? -1 : 1) * .55 * cfg.r)); }
    const F = part(fl, 'flower', -.28), S = part(co, 'sun', .5);
    const all = [[co, 0], [fl, 1], [oct, 2], [star.a, 3], [ring.a, 4], [out, 5]];
    if (v === 'calm') all.forEach(([e, i]) => fade(e, i / 5 * .6, i / 5 * .6 + .4));
    if (v === 'spin') {   // быстрый ход, который плавно сходит к спокойному
      all.forEach(([e, i]) => fade(e, i / 5 * .5, i / 5 * .5 + .3));
      const run = (e, turns, a) => keys(t => ({ transform: `rotate(${(-turns * Math.pow(1 - t, 3)).toFixed(4)}turn)` }), 48, 0, a || 1, e);
      run(co, 5); run(fl, -3.5); run(oct, 2); run(star.a, -1.5); run(ring.a, 2); gem.forEach((g, i) => run(g.t, i % 2 ? -7 : 7)); sol.forEach((g, i) => run(g.t, i % 2 ? 6 : -6)); }
    if (v === 'lock') {
      all.forEach(([e, i]) => { const a = [0, .08, .16, .3, .5, .7][i]; fade(e, a, a + .2); });
      const ticks = (e, L, dir, step) => { const end = Math.min(1.12, L[L.length - 1] + .14); keys(t => { const T = t * end; let a = 0; L.forEach((h, j) => { const d = .055, x = (T - (h - d)) / d, left = dir * step; if (x < 0) a += left; else if (x < 1) a += left * (1 - x * x * x); else { const u = (T - h) * o.A; a += dir * -2.6 * Math.exp(-u * 11) * Math.sin(u * 34); } }); return { transform: `rotate(${a.toFixed(3)}deg)` }; }, 150, 0, end, e); };
      ticks(oct, TICK.oct, 1, 45); ticks(star.a, TICK.frame, -1, 45); ticks(ring.a, TICK.ring, 1, 30);
      const h = TICK.out[0]; keys(t => { const T = .7 + t * .42, x = (T - (h - .1)) / .1, s = x < 0 ? 1.1 : x < 1 ? 1 + .1 * (1 - x * x * x) : 1 - .012 * Math.exp(-(T - h) * o.A * 11) * Math.sin((T - h) * o.A * 34); return { transform: `scale(${s.toFixed(4)})` }; }, 60, .7, 1.12, out); }
    if (v === 'vortex') {
      const E = t => 1 - Math.pow(1 - t, 3.2), grow = (e, a, b, s0, tw) => { keys(t => { const k = E(t); return { transform: `rotate(${(tw * cfg.q * (1 - k)).toFixed(4)}turn) scale(${(s0 + (1 - s0) * k).toFixed(4)})` }; }, 48, a, b, e); fade(e, a, a + .13); };
      grow(co, 0, .45, .05, 2); grow(fl, .06, .6, .04, -1.5); grow(oct, .18, .72, .1, 1.1); grow(star.a, .27, .86, .08, -1.25); grow(ring.a, .42, .96, .15, 1.2); grow(out, .5, 1, .2, 0);
      gem.forEach((g, i) => { const X = g.q.dx * z, Y = g.q.dy * z; keys(t => { const k = E(t), a = (1 - k) * 1.1 * cfg.q * TAU, c = Math.cos(a), s = Math.sin(a); return { transform: `translate(${((X * c - Y * s) * k - X).toFixed(2)}px,${((X * s + Y * c) * k - Y).toFixed(2)}px) rotate(${((1 - k) * 4 * cfg.g).toFixed(3)}turn) scale(${(.3 + .7 * k).toFixed(3)})` }; }, 56, .36 + i * .018, .9 + i * .012, g.t); }); }
    return { fly() {}, remove() { box.getAnimations({ subtree: true }).forEach(a => a.cancel()); box.remove(); } };
  }
  // ---- звук: общая чаша печатей + слой движения
  const snd = { id: 'wheel' };
  function extra(h, build, rev) {
    const c = h.c, t0 = c.currentTime + .03, all = h.all, add = (o, a, b) => { o.start(a); if (b) o.stop(b); all.push(o); };
    if (snd.id === 'wheel') {   // «Маховик»: шорох и низкий тон ходят вместе с вращением и сходят к спокойному
      const N = c.sampleRate * 2, b = c.createBuffer(1, N, c.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < N; i++) { y += (Math.random() * 2 - 1 - y) * .25; d[i] = y * 2; }
      const n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), am = c.createGain(), l = c.createOscillator(), ld = c.createGain(); n.buffer = b; n.loop = true; bp.type = 'bandpass'; bp.Q.value = 1.1; n.connect(bp); bp.connect(am); am.connect(g); g.connect(h.m); l.connect(ld); ld.connect(am.gain); am.gain.value = .55; ld.gain.value = .45;
      const f = (p, a, e, T) => { p.setValueAtTime(a, t0); if (build) p.setTargetAtTime(e, t0 + .1, T / 2.6); };
      f(l.frequency, build ? 11 : .45, .45, build); f(bp.frequency, build ? 1250 : 330, 330, build); g.gain.setValueAtTime(.0001, t0); g.gain.setTargetAtTime(build ? .3 : .06, t0, .35); if (build) g.gain.setTargetAtTime(.06, t0 + build * .3, build / 3.2); add(n, t0); add(l, t0);
      const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; f(o.frequency, build ? 185 : 61.7, 61.7, build); og.gain.setValueAtTime(.0001, t0); og.gain.setTargetAtTime(.075, t0, .5); o.connect(og); og.connect(h.m); add(o, t0); }
    if (snd.id === 'lock' && build) {   // «Механизм»: щелчки там, где кольца встают на место
      const T = cfg.v === 'lock' ? [].concat(...Object.values(TICK)) : [.12, .3, .46, .6, .73, .85, .97], L = T.length; T.slice().sort((a, b) => a - b).forEach((t, i) => { const at = t0 + t * build, last = i === L - 1, k = last ? 1 : .42 + .2 * (i % 3);
        [[1, 1], [1.52, .6], [2.31, .45], [3.73, .25]].forEach(([r, m]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = (last ? 190 : 410 + i * 14) * r; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(.2 * m * k, at + .003); g.gain.exponentialRampToValueAtTime(.0001, at + (last ? 1.5 : .3) / Math.sqrt(r)); o.connect(g); g.connect(h.m); add(o, at, at + 1.7); });
        const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(last ? 120 : 150, at); o.frequency.exponentialRampToValueAtTime(48, at + .12); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime((last ? .75 : .32) * (.7 + .3 * k), at + .004); g.gain.exponentialRampToValueAtTime(.0001, at + (last ? .5 : .18)); o.connect(g); g.connect(h.m); add(o, at, at + .6); }); }
  }
  function install(parts) {
    (self.SL_SEALS = self.SL_SEALS || {}).exclusion = { meta: {}, parts }; SLSeal.bake.COL.exclusion = ['#58ffa0', '#12d468'];
    const m0 = SLSeal.layers.mount; SLSeal.layers.mount = (h, k, B, css, o) => k === 'exclusion' ? mount(h, B, css, o) : m0(h, k, B, css, o);
    SLSeal.sound.CH.exclusion = { f: 123.47, n: [1, 1.4983, 2, 2.5198, 2.9966], lp: 1700 };
    const p0 = SLSeal.sound.play; SLSeal.sound.play = (k, D, vol, off, op) => { const h = p0(k, D, vol, off, op); if (h && k === 'exclusion') { h.m.gain.value = vol * (1); extra(h, op || 0); } return h; };
  }
  return { cfg, snd, install, TICK };
})();
