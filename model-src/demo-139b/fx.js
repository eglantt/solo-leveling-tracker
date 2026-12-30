// Демо 139: переход строки под фигурой. Строка окна (#ekS) всегда содержит правильный текст; на время перехода она скрыта, а поверх — слой .fxl:
// старая строка гаснет, новая появляется выбранным способом. Функции FX.* — прототип для приложения.
const DM = { rd: 2000, fx: 'g2', sp: 1, sword: false, pause: 1500, rep: 'fade' };
const FXN = { g2: 'Из тени' };
const FXK = Object.keys(FXN);
const EO = 'cubic-bezier(.22,.8,.3,1)', PU = '#b45cff', PL = '#e2c4ff', FIN = '#cfe8ff';
const mk = (t, cls, p, css) => { const e = document.createElement(t); if (cls) e.className = cls; if (css) e.style.cssText = css; if (p) p.append(e); return e; };
const an = (e, k, ms, o) => e.animate(k, Object.assign({ duration: ms / DM.sp, fill: 'both', easing: EO }, o, o && o.delay ? { delay: o.delay / DM.sp } : {}));
const letters = (box, text) => [...text].map(c => { const i = mk('i', 'fl', box); i.textContent = c === ' ' ? '\u00a0' : c; return i; });
const wait = ms => new Promise(r => setTimeout(r, ms / DM.sp));
const GL = '0 0 5px ' + PU + ', 0 0 12px ' + PU, G0 = '0 0 5px rgba(180,92,255,0), 0 0 12px rgba(180,92,255,0)';
const FX = {
  async g(n, t, w) { n.textContent = t; n.style.display = 'inline-block'; const W = n.offsetWidth, s = mk('div', 'fs', w, `left:-22px;top:-13px;width:${W + 44}px;height:44px;background:radial-gradient(closest-side,rgba(120,40,190,.75),rgba(40,8,74,.55) 55%,transparent)`); w.prepend(s);
    an(s, [{ opacity: 0, transform: 'scale(.6,.5)' }, { opacity: 1, transform: 'scale(1,1)', offset: .4 }, { opacity: 0, transform: 'scale(1.12,1.1)' }], 1700, { easing: 'ease' });
    an(n, [{ opacity: 0, filter: 'blur(9px)', color: PU, transform: 'scale(1.05)' }, { opacity: .8, filter: 'blur(5px)', color: PU, transform: 'scale(1.03)', offset: .45 }, { opacity: 1, filter: 'blur(0px)', color: PL, transform: 'none', offset: .8 }, { opacity: 1, filter: 'blur(0px)', color: FIN, transform: 'none' }], 1500, { easing: 'ease-out' }); await wait(1700); },
  async i(n, t, w) { const L = letters(n, t), W = n.offsetWidth, st = document.querySelector('#ekOv .ek-stage').getBoundingClientRect(), q = w.getBoundingClientRect(), k = SC(), x0 = (st.left + st.width / 2 - q.left) / k, y0 = (st.top + st.height * .62 - q.top) / k;
    L.forEach(e => { e.style.opacity = 0; });
    const p = mk('div', 'fs', w, `left:-15px;top:-6px;width:30px;height:30px;background:radial-gradient(closest-side,#fff 8%,${PL} 22%,rgba(180,92,255,.6) 45%,transparent)`);
    an(p, [{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 * .72}px) scale(1.1)`, opacity: 1, offset: .3 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], 800, { easing: 'cubic-bezier(.5,0,.6,1)' }); await wait(790);
    an(p, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${W}px,0)`, opacity: 1, offset: .9 }, { transform: `translate(${W + 14}px,0) scale(.3)`, opacity: 0 }], 750, { easing: 'linear' });
    L.forEach((e, i) => an(e, [{ opacity: 0, color: '#fff', textShadow: GL }, { opacity: 1, color: '#fff', textShadow: GL, offset: .25 }, { opacity: 1, color: FIN, textShadow: G0 }], 650, { delay: 675 * i / L.length, easing: 'ease-out' })); await wait(1350); }
};
const SC = () => { const e = ekEl('ekS'); return e.getBoundingClientRect().width / e.offsetWidth || 1; };
// Точка фигуры → координаты слоя строки. Камера — настоящая, поэтому работает и при повороте
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function at(v, w) { const c = ek3d.getBoundingClientRect(), q = w.getBoundingClientRect(), k = SC(), p = v.clone().project(Ek.sc._cam); return [(c.left + (p.x + 1) / 2 * c.width - q.left) / k, (c.top + (1 - p.y) / 2 * c.height - q.top) / k]; }
const CHEST = () => V3(0, 1.29, .15), front = () => Ek.sc._cam.position.z > 0;
const blade = u => { const n = Ek.sc.dbg().kn; return V3(n[0] + .03, (n[1] + .05) * (1 - u) + .03 * u, n[2] + .03); };   // u: 0 — гарда, 1 — остриё
const bez = (P, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [0, 1].map(i => a * P[0][i] + b * P[1][i] + c * P[2][i] + d * P[3][i]); };
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const mote = (w, d, o) => mk('div', 'fs', w, `left:${-d / 2}px;top:${9 - d / 2}px;width:${d}px;height:${d}px;opacity:0;background:radial-gradient(closest-side,rgba(255,255,255,${o}) 8%,rgba(226,196,255,${o}) 24%,rgba(180,92,255,${o * .6}) 48%,transparent)`);
function fly(w, pts, ms, o) {   // огонёк с хвостом по точкам; o.hide — первые доли пути скрыт (фигура спиной)
  const N = 7; let head = null;
  for (let i = N - 1; i >= 0; i--) { const m = mote(w, i ? 22 - i * 2 : 30, i ? .55 - i * .06 : 1), e = m.animate(pts.map((p, j) => ({ transform: `translate(${p[0].toFixed(1)}px,${(p[1] - 9).toFixed(1)}px)`, opacity: j / pts.length < (o.hide || 0) ? 0 : j === pts.length - 1 && i ? 0 : 1 })), { duration: ms / DM.sp, delay: i * 26 / DM.sp, easing: 'linear', fill: i ? 'none' : 'forwards' }); if (!i) head = m; }
  return head;
}
async function charge(w, v, ms, d) { const [x, y] = at(v, w); if (!front()) { await wait(ms); return; }
  const g = mk('div', 'fs', w, `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px;background:radial-gradient(closest-side,rgba(255,240,255,.95) 6%,rgba(200,120,255,.8) 26%,rgba(140,50,230,.35) 60%,transparent)`);
  an(g, [{ opacity: 0, transform: 'scale(.25)' }, { opacity: 1, transform: 'scale(1)', offset: .8 }, { opacity: 0, transform: 'scale(.35)' }], ms * 1.35, { easing: 'ease-in-out' }); await wait(ms); }
const pathChest = (w, x1) => { const c = at(CHEST(), w), W = w.offsetWidth, P = [c, [c[0] - W * .34, c[1] - 26], [W * .2, -120], [x1, 9]]; return Array.from({ length: 29 }, (_, i) => bez(P, ease(i / 28))); };   // дугой мимо ног, левее фигуры
const pathSword = (w, x1) => { const A = Array.from({ length: 12 }, (_, i) => at(blade(ease(i / 11)), w)), e = A[11], P = [e, [e[0] - 4, e[1] + 34], [x1 + 46, -30], [x1, 9]]; return A.concat(Array.from({ length: 14 }, (_, i) => bez(P, (i + 1) / 14))); };   // вдоль клинка до острия, затем к строке
function write(n, t, R) {   // буквы загораются там, где проходит огонёк; R — { nm, n } узлы новой строки
  const L = letters(R.nm, t[0]), Q = t[1] ? letters(R.n, t[1]) : [], W = R.nm.offsetWidth, all = n.offsetWidth, dur = Q.length ? 950 : 750, E = Q.length ? all : W, x0 = n.getBoundingClientRect().left, X = e => (e.getBoundingClientRect().left - x0) / SC();
  const lit = (e, at, fin) => an(e, [{ opacity: 0, color: '#fff', textShadow: GL }, { opacity: 1, color: '#fff', textShadow: GL, offset: .25 }, { opacity: 1, color: fin, textShadow: G0 }], 620, { delay: at, easing: 'ease-out' });
  const DL = L.map(e => dur * .92 * X(e) / E), DQ = Q.map(e => dur * .92 * X(e) / E); L.forEach((e, i) => lit(e, DL[i], FIN)); Q.forEach((e, i) => lit(e, DQ[i], '#c78bff')); return { W, all, dur }; }
async function light(n, t, R, src) {   // И2: копится в источнике → летит → пишет строку
  const V = src === 'chest' ? CHEST() : blade(0); await charge(n, V, src === 'chest' ? 420 : 160, src === 'chest' ? 74 : 46);
  const h = fly(n, src === 'chest' ? pathChest(n, 0) : pathSword(n, 0), src === 'chest' ? 760 : 700, { hide: front() ? 0 : .3 }); await wait(src === 'chest' ? 760 : 700);
  const { W, all, dur } = write(n, t, R), E = t[1] ? all : W; an(h, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${E}px,0)`, opacity: 1, offset: .92 }, { transform: `translate(${E + 12}px,0) scale(.3)`, opacity: 0 }], dur, { easing: 'linear' }); await wait(dur + 560); }
async function shade(n, t, R) {   // Г2: из тени — обе части строки
  await Promise.all([[R.nm, t[0], FIN], [R.n, t[1], '#c78bff']].filter(x => x[1]).map(async ([e, s, c]) => { e.textContent = s; e.style.display = 'inline-block'; const W = e.offsetWidth, x = e.offsetLeft, g = mk('div', 'fs', n, `left:${x - 22}px;top:-13px;width:${W + 44}px;height:44px;background:radial-gradient(closest-side,rgba(120,40,190,.75),rgba(40,8,74,.55) 55%,transparent)`); n.prepend(g);
    an(g, [{ opacity: 0, transform: 'scale(.6,.5)' }, { opacity: 1, transform: 'none', offset: .4 }, { opacity: 0, transform: 'scale(1.12,1.1)' }], 1600, { easing: 'ease' });
    an(e, [{ opacity: 0, filter: 'blur(9px)', color: PU }, { opacity: .8, filter: 'blur(5px)', color: PU, offset: .45 }, { opacity: 1, filter: 'blur(0px)', color: PL, offset: .8 }, { opacity: 1, filter: 'blur(0px)', color: c }], 1400, { easing: 'ease-out' }); })); await wait(1600); }
async function burst(n, t, R, src) {   // ГИ: огонёк долетает до середины строки, растекается дымкой, из неё проступает текст
  R.nm.textContent = t[0]; const W = R.nm.offsetWidth; R.nm.textContent = ''; const X = t[1] ? n.offsetWidth / 2 : W / 2;
  await charge(n, src === 'chest' ? CHEST() : blade(0), src === 'chest' ? 420 : 160, src === 'chest' ? 74 : 46); const h = fly(n, src === 'chest' ? pathChest(n, X) : pathSword(n, X), 760, { hide: front() ? 0 : .3 }); await wait(750);
  an(h, [{ transform: `translate(${X}px,0)`, opacity: 1 }, { transform: `translate(${X}px,0) scale(6,1.1)`, opacity: 0 }], 520, { easing: 'ease-out' }); await shade(n, t, R); }
Object.assign(FX, { i2: light, gi: burst, g2: shade });
let LN = null; const TOK = {};
const readLine = () => ({ nm: ekEl('ekNm').textContent, n: ekEl('ekN').textContent });
async function rowGo(id, a, b, mode, src) {   // строка id (ekS / ekZ): a → b; пустое имя — строки нет; возвращает true, если доиграла до конца
  const S = ekEl(id), tk = TOK[id] = (TOK[id] || 0) + 1, over = () => tk !== TOK[id]; let op = 1;
  const old = S.querySelector('.fxl');
  if (old) {   // прервали посреди смены: продолжаем с того, что сейчас видно, без скачка
    const v = [...old.children].map(e => ({ o: +getComputedStyle(e).opacity * (e.querySelector('.fq') ? +getComputedStyle(e.querySelector('.fq')).opacity : 1), nm: (e.children[0] || {}).textContent || '', n: (e.children[1] || {}).textContent || '' })).sort((x, y) => y.o - x.o)[0];
    if (v) { a = v; op = v.o; } }
  S.querySelectorAll('.fxl').forEach(e => e.remove()); S.classList.add('fxh');
  if (a && !a.nm) a = null;
  const l = mk('div', 'fxl', S), o = mk('div', 'fo', l), n = mk('div', 'fn', l), R = { nm: mk('span', 'nm', n), n: mk('b', '', n) };
  if (a) { o.innerHTML = '<span></span><b></b>'; o.firstChild.textContent = a.nm; o.lastChild.textContent = a.n; }
  const bl = mode === 'soft' ? 6 : 0, T = DM.rd, f = x => 'blur(' + x + 'px)';
  if (mode === 'fade' || mode === 'soft') {
    n.style.opacity = 0;
    if (a && a.nm === b.nm && op === 1) {   // сменилось только число
      R.nm.textContent = b.nm; R.n.textContent = b.n; o.firstChild.style.visibility = 'hidden'; n.style.opacity = 1; R.n.style.opacity = 0;
      an(o, [{ opacity: 1 }, { opacity: 0 }], T * .25, { easing: 'ease-in-out' }); await wait(T * .25); if (over()) return false;
      an(R.n, [{ opacity: 0 }, { opacity: 1 }], T * .35, { easing: 'ease-in-out' }); await wait(T * .35);
    } else {
      if (a) { const d = T * .45 * Math.max(.3, op); an(o, [{ opacity: op, filter: f(0) }, { opacity: 0, filter: f(bl) }], d, { easing: 'ease-in-out' }); await wait(d); if (over()) return false; }
      if (b.nm) { R.nm.textContent = b.nm; R.n.textContent = b.n; an(n, [{ opacity: 0, filter: f(bl) }, { opacity: 1, filter: f(0) }], T * .55, { easing: 'ease-in-out' }); await wait(T * .55); }
    }
  } else { if (a) { an(o, [{ opacity: 1 }, { opacity: 0 }], 700, { easing: 'ease-in-out' }); await wait(700); if (over()) return false; } await FX[mode](n, [b.nm, b.n], R, src); }
  if (over()) return false; l.remove(); S.classList.toggle('fxh', !b.nm); return true; }
