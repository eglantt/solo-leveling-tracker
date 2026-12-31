// v9.2.0: звук печати — поющая чаша: тон возникает сам, без удара; у каждой печати свой характер. burden — тяжёлый гул Бремени Аномалии вместе с дыханием.
self.SLSeal = self.SLSeal || {};
self.SLSeal.sound = (() => {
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
  function play(k, D, vol, off, op) {   // op — за сколько секунд раскрывается (проявление печати); off — { c, bus, rev } для проверки без динамика
    stop(.08); if (!(vol > 0)) return null; if (!off) { init(); if (A.state === 'suspended') A.resume(); }
    const c = off ? off.c : A, B = off ? off.bus : bus, RV = off ? off.rev : rev, C = CH[k], t0 = c.currentTime + .03, tE = t0 + D, all = [], m = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain();
    lp.type = 'lowpass'; lp.Q.value = .4; m.gain.value = vol; lp.connect(m); m.connect(B); wet.gain.value = .75; m.connect(wet); wet.connect(RV);
    const osc = (type, f, to, det) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(t0); o.stop(tE + 4); all.push(o); return o; };
    const gain = (to) => { const g = c.createGain(); g.gain.value = 0; g.connect(to); return g; };
    const pan = (x, to) => { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
    const env = (g, a, at, lev, rel, rt) => { g.gain.setValueAtTime(0.0001, t0); g.gain.setValueAtTime(0.0001, t0 + a); g.gain.setTargetAtTime(lev, t0 + a, at / 3); g.gain.setTargetAtTime(0.0001, rel, rt / 3); };
    const F = C.f, G = Math.min(D, 60), rel = i => C.empty ? (i === 0 ? tE : t0 + G * (.35 + .13 * (4 - i))) : tE;   // G — за сколько раскрывается характер (показ «до касания» — до 10 минут)
    // обертоны чаши парами: биения — в такт вращению
    lp.frequency.value = C.lp * 2.4; const f0 = F * (F < 100 ? 2 : 1), PR = [1, 2.0, 2.76, 4.1, 5.4];
    PR.forEach((r, i) => { const n = C.empty ? [2, 1, 2.76, 4.1, 5.4][i] : r, fr = f0 * n, lev = .2 / (1 + i * .95) * (C.ice ? .75 : 1); [-1, 1].forEach(s => { const g = gain(pan(s * (.25 + i * .12), lp)); const o = osc('sine', fr + s * (.35 + i * .22), g); if (C.conv) { o.frequency.setValueAtTime(fr * (1 + s * .05), t0); o.frequency.setTargetAtTime(fr, t0 + .2, G * .16); } if (C.cross && i < 2) { o.frequency.setValueAtTime(fr * (s > 0 ? 1 : 1.4983), t0); o.frequency.exponentialRampToValueAtTime(fr * (s > 0 ? 1.4983 : 1), t0 + G); } env(g, op ? i * op * .2 : i * .12, .9 + i * .25, lev, rel(i), 1.6); }); });
    if (k === 'contract') { const g = gain(lp); osc('triangle', F, g); env(g, 0, 1.4, .1, tE, 1.4); }
    if (C.ice) sparkle(.02);
    // мерцание: длинный показ готовится порциями на 2,5 с вперёд — всё сразу (сотни нот) телефон не успевает считать, и звук пропадает
    function sparkle(lev) { const per = C.ice ? 7 : 2.5, bf = C.f * (C.f < 200 ? 8 : 4), one = at => { const g = c.createGain(), o = c.createOscillator(); o.frequency.value = bf * [1, 1.1225, 1.4983, 1.6818, 2][Math.floor(Math.random() * 5)] * (Math.random() > .6 ? 2 : 1); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(lev * (.4 + Math.random() * .6), at + .05); g.gain.exponentialRampToValueAtTime(.0001, at + .7); o.connect(g); g.connect(pan(Math.random() * 1.6 - .8, lp)); o.start(at); o.stop(at + .8); all.push(o); o.onended = () => { const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); }; };
      let to = t0 + .25; const fill = lim => { lim = Math.min(lim, tE - .15); for (let n = Math.round((lim - to) * per); n > 0; n--) one(to + Math.random() * (lim - to)); if (lim > to) to = lim; };
      if (off && !off.live) return fill(tE); fill(c.currentTime + 2.5); const iv = setInterval(() => { if (c.currentTime > tE) clearInterval(iv); else if (c.state === 'running') fill(c.currentTime + 2.5); }, 1000); all.push({ stop() { clearInterval(iv); } }); }
    const h = { m, all, c, vol }; if (!off) live = h; return h;
  }
  // Бремя Аномалии: тяжёлое напряжение. Низкий диссонирующий гул, ходит вместе с дыханием (S — расписание: t — начало, a — нарастание, h — задержка, d — спад, k — сила)
  function burden(S, D, vol, off) {
    stop(.08); if (!(vol > 0)) return; if (!off) { init(); if (A.state === 'suspended') A.resume(); }
    const c = off ? off.c : A, B = off ? off.bus : bus, RV = off ? off.rev : rev, t0 = c.currentTime + .03, tE = t0 + D, all = [], m = c.createGain(), w = c.createGain(), lp = c.createBiquadFilter(), hum = c.createGain(), br = c.createGain();
    m.gain.value = vol * 1.8; m.connect(B); w.gain.value = .55; m.connect(w); w.connect(RV); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = .8; lp.connect(m); hum.connect(lp); hum.gain.setValueAtTime(.0001, t0); hum.gain.setTargetAtTime(.5, t0, .5); hum.gain.setTargetAtTime(.0001, tE, .35);
    [[55, .2], [58.27, .15], [82.4, .1], [116.5, .09], [174.6, .035]].forEach(([f, l], i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * (i % 2 ? 1.035 : .985), tE); g.gain.value = l; o.connect(g); g.connect(hum); o.start(t0); o.stop(tE + 3); all.push(o); });
    const L = c.sampleRate * 3, b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < L; i++) { y += (Math.random() * 2 - 1 - y) * .16; d[i] = y * 2.4; } const n = c.createBufferSource(), bp = c.createBiquadFilter(); n.buffer = b; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .7; n.connect(bp); bp.connect(br); br.connect(m); br.gain.setValueAtTime(.0001, t0); n.start(t0); n.stop(tE + 3); all.push(n);
    S.forEach(q => { const a = t0 + q.t; if (a > tE - .1) return; const k = q.k;
      lp.frequency.setTargetAtTime(420 + 1000 * k, a, q.a * .45); lp.frequency.setTargetAtTime(420, a + q.a + q.h, q.d * .4);
      br.gain.setTargetAtTime(.34 * k, a, q.a * .4); br.gain.setTargetAtTime(.02, a + q.a + q.h, q.d * .35); bp.frequency.setTargetAtTime(620, a, q.a * .5); bp.frequency.setTargetAtTime(260, a + q.a + q.h, q.d * .5); });
    br.gain.setTargetAtTime(.0001, tE, .25); const H = { m, all, c, vol }; if (!off) live = H; return H;
  }
  function stop(tm) { const h = live; if (!h) return; live = null; const t = h.c.currentTime; try { h.m.gain.cancelScheduledValues(t); h.m.gain.setTargetAtTime(0, t, (tm || .5) / 3); } catch (e) {} setTimeout(() => h.all.slice().forEach(o => { try { o.stop(); } catch (e) {} }), (tm || .5) * 1000 + 400); }
  return { init, play, burden, stop, CH };
})();
