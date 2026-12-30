// Демо 140: звук печати — голос магии, без щелчков и ударов. Три варианта (bowl — поющая чаша, flow — поток силы, call — призыв), у каждой печати свой характер.
const SealSound = (() => {
  let A = null, bus = null, rev = null, live = null;
  const CH = {   // f — основной тон, n — ноты аккорда, lp — «крышка» сверху
    contract: { f: 98, n: [1, 1.5, 2, 2.3784, 2.8284], lp: 1300 },
    focus: { f: 130.81, n: [1, 1.5, 2, 2.5198, 3], lp: 1700, conv: true },
    transfer: { f: 110, n: [1, 1.4983, 2, 2.2449, 2.9966], lp: 1500, cross: true },
    renunciation: { f: 164.81, n: [2, 1, 1.1892, 1.4983, 1.7818], lp: 1500, empty: true },
    freeze: { f: 261.63, n: [1, 1.4983, 2.2449, 2.9966, 3.7755], lp: 5200, ice: true } };
  function init(ac) {
    if (!ac && A) return A; const c = ac || new (window.AudioContext || window.webkitAudioContext)(), sr = c.sampleRate, L = Math.floor(sr * 3.6), ir = c.createBuffer(2, L, sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < L; i++) { const t = i / L, k = .55 - .45 * t; y += (Math.random() * 2 - 1 - y) * k; d[i] = y * Math.pow(1 - t, 2.6) * Math.min(1, i / (sr * .03)); } }
    const cv = c.createConvolver(); cv.buffer = ir; const g = c.createGain(), w = c.createGain(), cp = c.createDynamicsCompressor(); w.gain.value = .9; cp.threshold.value = -16; cp.ratio.value = 5; cp.attack.value = .02; cp.release.value = .4; g.connect(cp); cv.connect(w); w.connect(cp); cp.connect(c.destination);
    if (ac) return { c, bus: g, rev: cv }; A = c; bus = g; rev = cv; return A;
  }
  function play(v, k, D, vol, off) {   // off — { c, bus, rev } для проверки без динамика
    stop(.08); if (v === 'none' || !(vol > 0)) return null; if (!off) { init(); if (A.state === 'suspended') A.resume(); }
    const c = off ? off.c : A, B = off ? off.bus : bus, RV = off ? off.rev : rev, C = CH[k], t0 = c.currentTime + .03, tE = t0 + D, all = [], m = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain();
    lp.type = 'lowpass'; lp.Q.value = .4; m.gain.value = vol; lp.connect(m); m.connect(B); wet.gain.value = .75; m.connect(wet); wet.connect(RV);
    const osc = (type, f, to, det) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(t0); o.stop(tE + 4); all.push(o); return o; };
    const gain = (to) => { const g = c.createGain(); g.gain.value = 0; g.connect(to); return g; };
    const pan = (x, to) => { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
    const env = (g, a, at, lev, rel, rt) => { g.gain.setValueAtTime(0.0001, t0); g.gain.setValueAtTime(0.0001, t0 + a); g.gain.setTargetAtTime(lev, t0 + a, at / 3); g.gain.setTargetAtTime(0.0001, rel, rt / 3); };
    const noise = to => { const L = c.sampleRate * 3, b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(t0); s.stop(tE + 4); all.push(s); return s; };
    const lfo = (f, dep, prm) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = dep; o.connect(g); g.connect(prm); o.start(t0); o.stop(tE + 4); all.push(o); };
    const F = C.f, open = Math.min(1.2, D * .35), rel = i => C.empty ? (i === 0 ? tE : t0 + D * (.35 + .13 * (4 - i))) : tE;
    if (v === 'bowl') {   // тон возникает сам: обертоны чаши парами, биения — в такт вращению
      lp.frequency.value = C.lp * 2.4; const f0 = F * (F < 100 ? 2 : 1), PR = [1, 2.0, 2.76, 4.1, 5.4];
      PR.forEach((r, i) => { const n = C.empty ? [2, 1, 2.76, 4.1, 5.4][i] : r, fr = f0 * n, lev = .2 / (1 + i * .95) * (C.ice ? .75 : 1); [-1, 1].forEach(s => { const g = gain(pan(s * (.25 + i * .12), lp)); const o = osc('sine', fr + s * (.35 + i * .22), g); if (C.conv) { o.frequency.setValueAtTime(fr * (1 + s * .05), t0); o.frequency.setTargetAtTime(fr, t0 + .2, D * .16); } if (C.cross && i < 2) { o.frequency.setValueAtTime(fr * (s > 0 ? 1 : 1.4983), t0); o.frequency.exponentialRampToValueAtTime(fr * (s > 0 ? 1.4983 : 1), tE); } env(g, i * .12, .9 + i * .25, lev, rel(i), 1.6); }); });
      if (k === 'contract') { const g = gain(lp); osc('triangle', F, g); env(g, 0, 1.4, .1, tE, 1.4); }
      if (C.ice) sparkle(.02);
    } else if (v === 'flow') {   // шелест стягивается к центру и раскрывается волной
      lp.frequency.value = 9000; const g = gain(lp), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9; const top = C.lp * 1.6, fr = bp.frequency; fr.setValueAtTime(top * 1.4, t0); fr.exponentialRampToValueAtTime(F * 2.2, t0 + open * .75); fr.exponentialRampToValueAtTime(top, t0 + open * 1.5); fr.setTargetAtTime(F * 5, t0 + open * 1.5, .8); fr.setTargetAtTime(top * 1.2, tE - .2, .35);
      const p = c.createStereoPanner ? c.createStereoPanner() : null; noise(bp); if (p) { bp.connect(p); p.connect(g); lfo(C.cross ? .5 : .28, .75, p.pan); } else bp.connect(g);
      const V = g.gain, z = C.ice ? .42 : .72; V.setValueAtTime(.0001, t0); V.linearRampToValueAtTime(z * .3, t0 + open * .45); V.linearRampToValueAtTime(z * .12, t0 + open * .75); V.linearRampToValueAtTime(z, t0 + open * 1.35); V.setTargetAtTime(C.empty ? .02 : z * .3, t0 + open * 1.4, C.empty ? D * .22 : .6); V.setTargetAtTime(z * .45, tE - .25, .12); V.setTargetAtTime(.0001, tE + .15, .22);
      [1, 1.4983, 2].forEach((r, i) => { const q = gain(lp), l2 = c.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.value = Math.max(1100, C.lp * .9); l2.connect(q); osc('sawtooth', F * (C.empty ? [2, 1, 1.4983][i] : r) * (F > 200 ? .5 : 1), l2, i ? 5 : -4); osc('sine', F * r * (F > 200 ? .5 : 1), l2, i ? -5 : 4); env(q, open * .6 + i * .1, .7, .1 / (1 + i * .4), rel(i), 1.1); });
      sparkle(C.ice ? .035 : .012);
    } else {   // призыв: глубокий тон, ноты вступают по одной и гаснут в обратном порядке
      lp.frequency.setValueAtTime(C.lp * .35, t0); lp.frequency.setTargetAtTime(C.lp * 1.5, t0 + .1, open * .8); lp.frequency.setTargetAtTime(C.lp * .3, tE, .5);
      const s0 = gain(lp); osc('sine', F > 200 ? F / 2 : F > 100 ? F / 2 : F, s0); env(s0, 0, .7, C.empty ? .12 : F < 200 ? .13 : .2, C.empty ? t0 + D * .5 : tE + .35, 1.3);
      C.n.forEach((r, i) => { const g = gain(pan([0, -.4, .4, -.65, .65][i], lp)); [-6, 5].forEach((d, j) => { const o = osc(j ? 'sawtooth' : 'triangle', F * r, g, d); if (C.conv && i) { const to = F * [1, 1, 2, 2, 3][i]; o.frequency.setValueAtTime(F * r, t0 + open); o.frequency.setTargetAtTime(to, t0 + D * .45, D * .1); } if (C.cross && i < 3) { const a = F * r, b = F * C.n[2 - i]; o.frequency.setValueAtTime(a, t0 + .6); o.frequency.exponentialRampToValueAtTime(b, tE); } });
        env(g, .12 + i * open * .2, .55, .145 * (C.empty ? 1.7 : 1) * (F < 150 ? .85 + i * .12 : 1 - i * .11), C.empty ? rel(i) : tE + (4 - i) * .09, .9); });
      if (C.ice) sparkle(.016);
    }
    function sparkle(lev) { const n = Math.floor(D * (C.ice ? 7 : 2.5)), bf = C.f * (C.f < 200 ? 8 : 4); for (let i = 0; i < n; i++) { const at = t0 + .25 + Math.random() * (D - .4), g = c.createGain(), o = c.createOscillator(); o.frequency.value = bf * [1, 1.1225, 1.4983, 1.6818, 2][i * 7 % 5] * (Math.random() > .6 ? 2 : 1); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(lev * (.4 + Math.random() * .6), at + .05); g.gain.exponentialRampToValueAtTime(.0001, at + .7); o.connect(g); g.connect(pan(Math.random() * 1.6 - .8, lp)); o.start(at); o.stop(at + .8); all.push(o); } }
    const h = { m, all, c, vol }; if (!off) live = h; return h;
  }
  function stop(tm) { const h = live; if (!h) return; live = null; const t = h.c.currentTime; try { h.m.gain.cancelScheduledValues(t); h.m.gain.setTargetAtTime(0, t, (tm || .5) / 3); } catch (e) {} setTimeout(() => h.all.forEach(o => { try { o.stop(); } catch (e) {} }), (tm || .5) * 1000 + 400); }
  return { init, play, stop, CH };
})();
