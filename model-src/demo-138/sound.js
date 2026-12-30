// Звуки экипировки — синтез, как у остальных звуков приложения, без файлов. Наборы: metal («Металл»), shadow («Тень»), off.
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
      swordOn(c, o, t) { air(c, o, 'bandpass', 500, 2.2, t, 1.75, .3, .07, 4200); [1186, 1779, 2372].forEach((f, k) => tone(c, o, 'sine', f * .994, t + .3 * k, 1.5 - .3 * k, .6, .018, f)); tone(c, o, 'triangle', 73, t, 1.7, .5, .10, 98); },
      glint(c, o, t) { thud(c, o, t, 82, .34); ring(c, o, t, .055, 2.6); air(c, o, 'bandpass', 2200, 1.4, t + .02, .7, .45, .035, 8200); },
      swordOff(c, o, t) { ring(c, o, t, .022, 1.7); air(c, o, 'bandpass', 4200, 2, t, .12, 1.8, .06, 420); tone(c, o, 'triangle', 98, t, .2, 1.7, .08, 65); },
      armUp(c, o, t) { air(c, o, 'bandpass', 420, .7, t + .15, .5, .5, .030, 900); clank(c, o, t + .42, 520, .012, .10); clank(c, o, t + .78, 610, .010, .09); clank(c, o, t + 1.33, 700, .022, .10); },
      armDown(c, o, t) { air(c, o, 'bandpass', 800, .7, t + .1, .4, .6, .026, 380); clank(c, o, t + .5, 560, .010, .10); clank(c, o, t + 1.05, 480, .016, .12); } },
    shadow: {
      on(c, o, t, i) { const f = 110 * W[i]; tone(c, o, 'triangle', f * 2, t, .55, .75, .11, f * 3); tone(c, o, 'sine', f * 3.01, t, .6, .7, .07); air(c, o, 'bandpass', 260, 1, t, .6, .5, .14, 1300); thud(c, o, t + .62, 88 * W[i], .24); },
      off(c, o, t, i) { const f = 150 * W[i]; tone(c, o, 'triangle', f * 2, t, .02, .55, .10, f); air(c, o, 'bandpass', 1100, 1, t, .02, .55, .10, 220); },
      full(c, o, t) { air(c, o, 'bandpass', 180, .9, t, 1.45, .3, .26, 1100); [82.4, 123.5, 164.8, 247].forEach((f, k) => tone(c, o, k < 2 ? 'sawtooth' : 'triangle', f, t, 1.45, 2.0, k < 2 ? .030 : .055)); const L = t + 1.5; thud(c, o, L, 66, .46);
        [494, 587, 740, 988].forEach((f, k) => tone(c, o, 'sine', f, L + .1 + k * .24, .18, 1.5, .040)); air(c, o, 'bandpass', 500, 1.2, L, 1.0, .5, .09, 4200); },
      swordOn(c, o, t) { air(c, o, 'bandpass', 200, 1, t, 1.85, .2, .20, 1700); [110, 165, 220.6].forEach(f => tone(c, o, 'triangle', f, t, 1.8, .5, .055, f * 1.5)); },
      glint(c, o, t) { thud(c, o, t, 70, .44); [740, 988, 1480].forEach((f, k) => tone(c, o, 'sine', f, t + k * .16, .06, 1.7, .042)); air(c, o, 'bandpass', 900, 1.2, t, .7, .5, .06, 5200); },
      swordOff(c, o, t) { [247, 165, 110].forEach(f => tone(c, o, 'triangle', f, t, .15, 1.8, .06, f * .6)); air(c, o, 'bandpass', 1700, 1, t, .15, 1.8, .16, 190); },
      armUp(c, o, t) { air(c, o, 'bandpass', 260, .8, t + .1, .6, .7, .07, 620); }, armDown(c, o, t) { air(c, o, 'bandpass', 560, .8, t + .1, .5, .7, .06, 220); } } };
  const GRP = { on: 'p', off: 'p', full: 'p', swordOn: 's', glint: 's', swordOff: 's', armUp: 's', armDown: 's' };
  const kill = g => { const m = live[g]; if (m && C) { m.gain.cancelScheduledValues(C.currentTime); m.gain.setTargetAtTime(0, C.currentTime, .05); live[g] = null; } };
  function play(n, i, c0, at) { const S = M[set]; if (!S || !S[n]) return; const c = c0 || ctx(); if (!c) return; if (!c0 && (n === 'off' || n === 'swordOff' || n === 'armDown')) kill(GRP[n]); const o = bus(c, 1.25 * ({ off: 1.7, swordOff: 1.4, armUp: 2, armDown: 2 }[n] || 1), set === 'shadow' ? .75 : .55); if (!c0) live[GRP[n]] = o; S[n](c, o, (at || c.currentTime) + .01, i || 0); }
  return { play, set(v) { if (v !== set) { kill('p'); kill('s'); } set = v; }, get: () => set, stop() { kill('p'); kill('s'); }, unlock: ctx };
})();
