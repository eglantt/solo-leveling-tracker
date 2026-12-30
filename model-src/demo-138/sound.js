// Звуки экипировки — синтез, как у остальных звуков приложения, без файлов. Набор «Металл» (metal) или off.
const EkSound = (() => {
  let C = null, set = 'metal', live = {};
  const ctx = () => { try { C = C || new (window.AudioContext || window.webkitAudioContext)(); if (C.state === 'suspended') C.resume(); } catch (e) {} return C; };
  // общая шина: громкость + короткое эхо каменного зала
  function bus(c, gain, wet) { const m = c.createGain(); m.gain.value = gain; m.connect(c.destination); const s = c.createGain(); s.gain.value = wet; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    [[.043, .5], [.071, .42], [.113, .34], [.167, .25]].forEach(([d, g]) => { const l = c.createDelay(.5), k = c.createGain(), f = c.createGain(); l.delayTime.value = d; k.gain.value = g; f.gain.value = .45; m.connect(l); l.connect(f); f.connect(l); l.connect(k); k.connect(s); }); s.connect(lp); lp.connect(c.destination); return m; }
  const tone = (c, o, type, f, t, a, d, g, f2) => { const q = c.createOscillator(), e = c.createGain(); q.type = type; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + a + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0004, t + a + d); q.connect(e); e.connect(o); q.start(t); q.stop(t + a + d + .05); };
  let NB = null; const noise = c => { if (NB && NB.sampleRate === c.sampleRate) return NB; NB = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NB; };
  const air = (c, o, type, f, Q, t, a, d, g, f2) => { const n = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); n.buffer = noise(c); n.loop = true; b.type = type; b.Q.value = Q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0004, t + a + d); n.connect(b); b.connect(e); e.connect(o); n.start(t, Math.random()); n.stop(t + a + d + .05); };
  const clank = (c, o, t, f, g, d) => { [1, 1.47, 2.09, 2.76, 3.91, 5.3].forEach((r, i) => tone(c, o, i < 2 ? 'triangle' : 'sine', f * r * (1 + (Math.random() - .5) * .012), t, .002, d * (1 - i * .12), g * [1, .7, .55, .4, .25, .15][i])); air(c, o, 'bandpass', f * 5, .8, t, .001, .035, g * 1.6); };   // удар пластины
  const thud = (c, o, t, f, g) => { tone(c, o, 'sine', f * 1.7, t, .003, .16, g, f); tone(c, o, 'triangle', f * 2, t, .002, .07, g * .35, f * 1.3); };
  const ring = (c, o, t, g, d) => [1186, 1193, 2371, 3318, 4467, 5920].forEach((f, i) => tone(c, o, 'sine', f, t, .004, d * (1 - i * .11), g * [1, .8, .7, .5, .3, .18][i]));   // звон стали с биением
  const W = [1.0, .62, .72, 1.18, .9];   // высота по частям: шлем, кираса, поножи, наручи, наплечники
  const M = {
    metal: {
      on(c, o, t, i) { const f = 430 * W[i]; clank(c, o, t, f, .075, .30); clank(c, o, t + .085, f * 1.17, .055, .24); thud(c, o, t + .004, 92 * W[i], .30); if (i === 1 || i === 2) clank(c, o, t + .19, f * .93, .04, .22); air(c, o, 'bandpass', 900, .7, t + .1, .9, .5, .012, 3200); },
      off(c, o, t, i) { const f = 360 * W[i]; clank(c, o, t, f * 1.1, .045, .16); clank(c, o, t + .06, f, .03, .14); air(c, o, 'bandpass', 1800, .8, t, .02, .28, .03, 500); },
      full(c, o, t) { air(c, o, 'lowpass', 160, .8, t, 1.35, .35, .20, 900); [98, 147].forEach(f => tone(c, o, 'triangle', f, t, 1.4, 1.5, .10)); const L = t + 1.5; thud(c, o, L, 74, .42); clank(c, o, L, 262, .07, .7);
        air(c, o, 'bandpass', 700, 1.6, L, .9, .5, .10, 6800); for (let k = 0; k < 9; k++) tone(c, o, 'sine', 880 * Math.pow(2, k * 2 / 12), L + .05 + k * .125, .02, .5, .022); ring(c, o, L + 1.2, .035, 1.7); },
      swordOn(c, o, t, h) { if (h) {   // чёрный дым: шорох и гул, из них проступает сталь
          air(c, o, 'bandpass', 240, .9, t, 1.5, .9, .20, 900); air(c, o, 'bandpass', 1500, 1.4, t + .3, 1.2, .9, .028, 520); [73, 110].forEach(f => tone(c, o, 'triangle', f, t, 1.6, .9, .085)); [1186, 1779, 2372].forEach((f, k) => tone(c, o, 'sine', f * .992, t + 1.25 + .2 * k, 1.0 - .2 * k, .6, .017, f)); return; }
        tone(c, o, 'sine', 196, t, .10, .5, .16, 147); tone(c, o, 'triangle', 392, t, .08, .35, .07, 294); air(c, o, 'bandpass', 700, 1.2, t, .12, .3, .08, 1600);   // вспышка в кулаке
        air(c, o, 'bandpass', 520, 2.4, t + .2, 1.45, .16, .085, 5200); [593, 1186, 1779, 2372].forEach((f, k) => tone(c, o, 'sine', f * .97, t + .2 + .28 * k, 1.38 - .28 * k, .3, .020, f)); tone(c, o, 'triangle', 73, t + .1, 1.5, .25, .11, 110); },
      glint(c, o, t, h) { if (h) { thud(c, o, t, 78, .20); ring(c, o, t, .030, 2.2); air(c, o, 'bandpass', 1800, 1.4, t + .02, .7, .45, .028, 6800); return; }
        thud(c, o, t, 82, .42); clank(c, o, t, 330, .06, .45); air(c, o, 'lowpass', 900, .7, t, .003, .30, .16, 160); ring(c, o, t, .060, 2.8); air(c, o, 'bandpass', 2200, 1.4, t + .02, .7, .45, .035, 8200); },
      swordOff(c, o, t, h) { ring(c, o, t, .020, 1.3); const D = h ? 1.8 : 1.25; air(c, o, 'bandpass', h ? 1400 : 4600, h ? 1 : 2, t, .12, D, h ? .15 : .07, h ? 200 : 480); tone(c, o, 'triangle', 110, t, .2, D, .08, 65); if (!h) tone(c, o, 'sine', 147, t + 1.25, .08, .3, .12, 196); },
      armUp(c, o, t) { air(c, o, 'bandpass', 420, .7, t + .15, .5, .5, .030, 900); clank(c, o, t + .34, 520, .012, .10); clank(c, o, t + .62, 610, .010, .09); clank(c, o, t + 1.06, 700, .022, .10); },
      armDown(c, o, t) { air(c, o, 'bandpass', 800, .7, t + .1, .4, .6, .026, 380); clank(c, o, t + .4, 560, .010, .10); clank(c, o, t + .84, 480, .016, .12); } } };
  const GRP = { on: 'p', off: 'p', full: 'p', swordOn: 's', glint: 's', swordOff: 's', armUp: 's', armDown: 's' };
  const kill = g => { const m = live[g]; if (m && C) { m.gain.cancelScheduledValues(C.currentTime); m.gain.setTargetAtTime(0, C.currentTime, .05); live[g] = null; } };
  function play(n, i, c0, at) { const S = M[set]; if (!S || !S[n]) return; const c = c0 || ctx(); if (!c) return; if (!c0 && (n === 'off' || n === 'swordOff' || n === 'armDown')) kill(GRP[n]); const o = bus(c, 1.25 * ({ off: 1.7, swordOff: 1.4, armUp: 2, armDown: 2 }[n] || 1), .55); if (!c0) live[GRP[n]] = o; S[n](c, o, (at || c.currentTime) + .01, i || 0); }
  return { play, set(v) { if (v !== set) { kill('p'); kill('s'); } set = v; }, get: () => set, stop() { kill('p'); kill('s'); }, unlock: ctx };
})();
