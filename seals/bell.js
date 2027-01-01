// v9.2.16: звук Колокола Спокойствия (демо 146a, сборка пользователя). Проигрыватель — как в items.js; отдельным файлом, чтобы прежние файлы печатей не качались заново.
self.SLSeal = self.SLSeal || {};
self.SLSeal.bell = (() => {
  let X = null, live = null;
  const pad = (H, to, F, lev, at, type, wd) => F.forEach((f, i) => [-1, 1].forEach(s => { const g = H.g(H.pan(s * (.15 + i * .12), to)); H.o(type || 'sine', f + s * (wd || .3) * (1 + i * .4), g); H.up(g, lev / (1 + i * .7), at + i * .3, i * .12); }));
  const strike = (H, at, f, P, lev, d, to, a) => P.forEach(([r, l, q]) => H.ping(at, f * r, lev * l, a, d * q, to));
  const V = {
    // «Хрустальный колокол»: удар раз в 5 с над тёплым гулом
    bead: { k: 1.2, wet: 1.1, b(H) { const G = [[1, 1, 1], [2.32, .45, .6], [4.25, .22, .35], [6.63, .1, .2]], lp = H.f('lowpass', 4200, .4, H.m); pad(H, lp, [98, 196, 294], .06, 3); H.every(5, (at, q) => strike(H, at + .1, 392 * [1, 1.25, 1.5, 1.25][(q - 1) % 4], G, .17, 4.6, H.pan(q % 2 ? .25 : -.25, lp), .01)); } } };
  function play(id, vol, p, off) {   // off — { c, bus, rev, len } для проверки без динамика
    stop(.08); if (!V[id] || !(vol > 0)) return null; const S = self.SLSeal.sound, v = V[id];
    if (!off) { const ac = S.init(); if (ac.state === 'suspended') ac.resume(); if (!X || X.c !== ac) X = S.init(ac); }
    const x = off || X, c = x.c, t0 = c.currentTime + .03, m = c.createGain(), w = c.createGain(), all = [], iv = []; m.gain.value = vol * v.k; m.connect(x.bus); w.gain.value = v.wet; m.connect(w); w.connect(x.rev);
    v.b({ m, t0, p: Object.assign({ f: 1, t: 1 }, p),
      g(to, z) { const g = c.createGain(); g.gain.value = z || 0; g.connect(to); return g; },
      f(type, fr, q, to) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; b.connect(to); return b; },
      pan(z, to) { if (!c.createStereoPanner) return to; const n = c.createStereoPanner(); n.pan.value = z; n.connect(to); return n; },
      o(type, fr, to, det) { const o = c.createOscillator(); o.type = type; o.frequency.value = fr; if (det) o.detune.value = det; o.connect(to); o.start(t0); all.push(o); return o; },
      lfo(per, depth, param) { const g = c.createGain(); g.gain.value = depth; g.connect(param); this.o('sine', 1 / per, g); },
      up(g, lev, at, dl) { g.gain.setValueAtTime(.0001, t0); g.gain.setTargetAtTime(lev, t0 + (dl || 0), at / 3); },
      every(per, fn) { let q = 0; const fill = lim => { while (t0 + q * per < lim) fn(t0 + q++ * per, q); }; if (off) return fill(off.len); fill(c.currentTime + 3); iv.push(setInterval(() => { if (c.state === 'running') fill(c.currentTime + 3); }, 1000)); },
      ping(at, fr, lev, a, d, to, type) { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(lev, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d); o.connect(g); g.connect(to); o.start(at); o.stop(at + a + d + .1); all.push(o); o.onended = () => { const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); try { g.disconnect(); } catch (e) {} }; return o; } });
    const h = { c, m, w, all, iv, id, vol }; if (!off) live = h; return h;
  }
  function stop(tm) { const h = live; if (!h) return; live = null; h.iv.forEach(clearInterval); const t = h.c.currentTime; try { h.m.gain.cancelScheduledValues(t); h.m.gain.setTargetAtTime(0, t, (tm || .5) / 3); } catch (e) {} setTimeout(() => { h.all.slice().forEach(o => { try { o.stop(); } catch (e) {} }); try { h.m.disconnect(); h.w.disconnect(); } catch (e) {} }, (tm || .5) * 1000 + 400); }
  return { play, stop, ids: Object.keys(V), _live: () => live };
})();
