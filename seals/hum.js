// v9.2.5: звуки неподвижных картинок — ожидающее Бремя («Тёмная чаша») и Преодоление предела («Сила»); демо 141, сборка пользователя.
// Отдельным файлом: рисунки печатей ради него заново не качаются. Звучат без конца, до stop; один звук за раз. Нот по расписанию нет — ровный звук и медленные волны.
self.SLSeal = self.SLSeal || {};
self.SLSeal.hum = (() => {
  let X = null, live = null;
  const V = {
    burden_wait: { k: .86, wet: .8, b(H) { const lp = H.f('lowpass', 900, .4, H.m); [1, 1.0595, 2, 2.83].forEach((r, i) => [-1, 1].forEach(s => { const g = H.g(H.pan(s * (.2 + i * .12), lp)); H.o('sine', 146.8 * r + s * (.22 + i * .16), g); H.up(g, .17 / (1 + i * .9), 1.4 + i * .4, i * .15); })); const s = H.g(lp); H.o('triangle', 73.4, s); H.up(s, .12, 2); } },
    limit: { k: 3.35, wet: .6, b(H) { const lp = H.f('lowpass', 260, .8, H.m), a = H.g(lp); lp.frequency.setValueAtTime(260, H.t0); lp.frequency.setTargetAtTime(1500, H.t0 + .1, 1); H.up(a, .42, 1.4); H.lfo(2.4, .1, a.gain); H.lfo(2.4, 420, lp.frequency); [[110, .16], [164.8, .13], [220, .12], [329.6, .08], [493.9, .045]].forEach(([f, l], i) => [-6, 6].forEach(d => H.o('sawtooth', f, H.g(H.pan(d > 0 ? .4 : -.4, a), l * .6), d + i))); } } };
  function play(k, vol, off) {   // off — { c, bus, rev } для проверки без динамика
    stop(.08); if (!V[k] || !(vol > 0)) return null; const S = self.SLSeal.sound, v = V[k];
    if (!off) { const ac = S.init(); if (ac.state === 'suspended') ac.resume(); if (!X || X.c !== ac) X = S.init(ac); }
    const x = off || X, c = x.c, t0 = c.currentTime + .03, m = c.createGain(), w = c.createGain(), all = []; m.gain.value = vol * v.k; m.connect(x.bus); w.gain.value = v.wet; m.connect(w); w.connect(x.rev);
    v.b({ m, t0,
      g(to, z) { const g = c.createGain(); g.gain.value = z || 0; g.connect(to); return g; },
      f(type, fr, q, to) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; b.connect(to); return b; },
      pan(z, to) { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = z; p.connect(to); return p; },
      o(type, fr, to, det) { const o = c.createOscillator(); o.type = type; o.frequency.value = fr; if (det) o.detune.value = det; o.connect(to); o.start(t0); all.push(o); return o; },
      lfo(per, depth, param) { const g = c.createGain(); g.gain.value = depth; g.connect(param); this.o('sine', 1 / per, g); },
      up(g, lev, at, dl) { g.gain.setValueAtTime(.0001, t0); g.gain.setTargetAtTime(lev, t0 + (dl || 0), at / 3); } });
    const h = { c, m, all, k, vol }; if (!off) live = h; return h;
  }
  function stop(tm) { const h = live; if (!h) return; live = null; const t = h.c.currentTime; try { h.m.gain.cancelScheduledValues(t); h.m.gain.setTargetAtTime(0, t, (tm || .5) / 3); } catch (e) {} setTimeout(() => { h.all.forEach(o => { try { o.stop(); } catch (e) {} }); try { h.m.disconnect(); } catch (e) {} }, (tm || .5) * 1000 + 400); }
  return { play, stop, _live: () => live };
})();
