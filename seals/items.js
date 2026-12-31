// v9.2.10: звуки предметов, титулов, артефактов и экипировки, вытянутых из «Активных эффектов»; демо 143, сборка пользователя.
// Отдельным файлом: рисунки печатей ради него заново не качаются. Звучат без конца, до stop; один звук за раз.
// p.f — высота предмета в своей группе, p.t — ступень титула (1…3: чем значимее, тем богаче). Ноты по расписанию ставятся порциями на 3 с вперёд.
self.SLSeal = self.SLSeal || {};
self.SLSeal.items = (() => {
  let X = null, live = null; const R = Math.random, J = (a, b) => a + R() * (b - a);
  const pad = (H, to, F, lev, at, type, wd) => F.forEach((f, i) => [-1, 1].forEach(s => { const g = H.g(H.pan(s * (.15 + i * .12), to)); H.o(type || 'sine', f + s * (wd || .3) * (1 + i * .4), g); H.up(g, lev / (1 + i * .7), at + i * .3, i * .12); }));
  const V = {
    // «Голос знака»
    rune: { k: .6, wet: .9, b(H) { const f = 196 * H.p.f, lp = H.f('lowpass', 2200, .4, H.m); pad(H, lp, [f, f * 1.5, f * 2, f * 2.997], .17, 1.1, 'sine', .55); const s = H.g(lp); H.o('triangle', f / 2, s); H.up(s, .12, 1.8); const h = H.g(lp); H.o('sine', f * 4, h); H.up(h, .02, 2.5); H.lfo(3.1, .014, h.gain); } },
    // «Мерцание»
    crystal: { k: 1.35, wet: 1, b(H) { const f = 293.7 * H.p.f, lp = H.f('lowpass', 7000, .4, H.m); pad(H, lp, [f, f * 1.5, f * 2], .07, 1.6); H.every(.42, at => { if (R() < .8) H.ping(at + J(0, .3), f * 4 * [1, 1.125, 1.25, 1.5, 1.667, 2][R() * 6 | 0], J(.02, .055), .004, J(.6, 1.4), H.pan(J(-.8, .8), lp)); }); } },
    // «Пузырьки»
    potion: { k: 2.17, wet: .6, b(H) { const f = 174.6 * H.p.f; pad(H, H.m, [f, f * 1.5, f * 2], .07, 1.3); H.every(.33, at => { if (R() < .72) { const t = at + J(0, .25), q = J(320, 980), o = H.ping(t, q, J(.05, .13), .008, .11, H.pan(J(-.6, .6), H.m)); o.frequency.setValueAtTime(q, t); o.frequency.exponentialRampToValueAtTime(q * 1.9, t + .1); } }); } },
    // «Колыбельная»
    bead: { k: 1.36, wet: 1.1, b(H) { const lp = H.f('lowpass', 2200, .4, H.m); pad(H, lp, [130.8, 196], .05, 2); H.every(1.5, (at, q) => { const f = [392, 329.6, 293.7, 261.6][(q - 1) % 4]; H.ping(at + .1, f, .17, .05, 2.2, H.pan(q % 2 ? .25 : -.25, lp)); H.ping(at + .1, f * 2, .035, .03, 1.2, lp); }); } },
    // «Магический гул»
    art: { k: .81, wet: .7, b(H) { const f = 146.8 * H.p.f, lp = H.f('lowpass', 1300, .5, H.m); pad(H, lp, [f, f * 1.498, f * 2, f * 2.52], .17, 1.2, 'triangle', .65); H.lfo(5.5, 420, lp.frequency); } },
    // «Горны»
    title: { k: 2.41, wet: 1, b(H) { const T = H.p.t, lp = H.f('lowpass', 500, .6, H.m), a = H.g(lp), F = [146.8, 220, 293.7, 370, 440].slice(0, T + 2); lp.frequency.setValueAtTime(300, H.t0); lp.frequency.linearRampToValueAtTime(1100 + T * 450, H.t0 + .5 + T * .15); lp.frequency.setTargetAtTime(700 + T * 130, H.t0 + 1.4, 1.2); a.gain.setValueAtTime(.0001, H.t0); a.gain.linearRampToValueAtTime(.75, H.t0 + .16); a.gain.setTargetAtTime(.36, H.t0 + 1.2, 1); F.forEach((f, i) => [-6, 6].forEach(d => H.o('sawtooth', f, H.g(H.pan(d > 0 ? .3 : -.3, a), .13 / (1 + i * .25)), d + i))); if (T > 1) [293.7, 440, 587.3].slice(0, T).forEach((f, i) => H.ping(H.t0 + .05 + i * .19, f, .13, .03, .9, lp, 'sawtooth')); if (T > 2) { const s = H.g(H.m); H.o('triangle', 73.4, s); H.up(s, .16, 1); } } },
    // «Латы»
    gear: { k: 1.4, wet: .7, b(H) { const f = 400 * H.p.f, lp = H.f('lowpass', 5200, .4, H.m), t = H.t0; [[.02, 1, .16], [.11, 1.17, .11], [.27, .86, .08]].forEach(([d, r, l]) => [[1, 1, 1], [1.47, .7, .9], [2.09, .55, .8], [2.76, .4, .6], [3.91, .25, .5]].forEach(([q, m, n]) => H.ping(t + d, f * r * q, l * m, .002, .42 * n, lp))); const z = f / 4, q = H.f('lowpass', 700, .7, H.m); pad(H, q, [z, z * 1.5, z * 2.02, z * 2.95], .16, 1.2, 'triangle', .6); H.lfo(6, 240, q.frequency); } } };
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
