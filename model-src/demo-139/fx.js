// Демо 139: переход строки под фигурой. Строка окна (#ekS) всегда содержит правильный текст; на время перехода она скрыта, а поверх — слой .fxl:
// старая строка гаснет, новая появляется выбранным способом. Функции FX.* — прототип для приложения.
const DM = { fx: 'g', sp: 1, sword: false, pause: 1500, rep: 'fade' };
const FXN = { a: 'А. Растворение', b: 'Б. По буквам', v: 'В. Полоса света', g: 'Г. Из тени', d: 'Д. Расшифровка', e: 'Е. Сведение', zh: 'Ж. Пять вспышек', z: 'З. Счётчик становится именем', i: 'И. Свет от доспеха' };
const FXK = Object.keys(FXN);
const EO = 'cubic-bezier(.22,.8,.3,1)', PU = '#b45cff', PL = '#e2c4ff', FIN = '#cfe8ff';
const mk = (t, cls, p, css) => { const e = document.createElement(t); if (cls) e.className = cls; if (css) e.style.cssText = css; if (p) p.append(e); return e; };
const an = (e, k, ms, o) => e.animate(k, Object.assign({ duration: ms / DM.sp, fill: 'both', easing: EO }, o, o && o.delay ? { delay: o.delay / DM.sp } : {}));
const letters = (box, text) => [...text].map(c => { const i = mk('i', 'fl', box); i.textContent = c === ' ' ? '\u00a0' : c; return i; });
const wait = ms => new Promise(r => setTimeout(r, ms / DM.sp));
const GL = '0 0 5px ' + PU + ', 0 0 12px ' + PU, G0 = '0 0 5px rgba(180,92,255,0), 0 0 12px rgba(180,92,255,0)';
const FX = {
  async a(n, t) { n.textContent = t; an(n, [{ opacity: 0 }, { opacity: 1 }], 600, { easing: 'ease' }); await wait(600); },
  async b(n, t) { const L = letters(n, t);
    L.forEach((e, i) => an(e, [{ opacity: 0, color: '#fff', textShadow: GL }, { opacity: 1, color: PL, textShadow: GL, offset: .35 }, { opacity: 1, color: FIN, textShadow: G0 }], 520, { delay: i * 42, easing: 'ease-out' })); await wait(520 + 42 * L.length); },
  async v(n, t, w) { n.textContent = t; n.style.display = 'inline-block'; const W = n.offsetWidth, s = mk('div', 'fs', w, 'left:0;top:-9px;width:70px;height:36px;background:radial-gradient(9px 15px at 62px 50%,#fff,rgba(214,160,255,.75) 45%,transparent),radial-gradient(58px 11px at 58px 50%,rgba(180,92,255,.6),transparent);-webkit-mask:linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0)');
    an(n, [{ clipPath: 'inset(-8px 100% -8px 0)' }, { clipPath: 'inset(-8px 0% -8px 0)' }], 800, { easing: 'linear' }); an(n, [{ color: PL, textShadow: GL }, { color: FIN, textShadow: G0 }], 700, { delay: 600, easing: 'ease' });
    an(s, [{ transform: 'translateX(-66px)', opacity: 1 }, { transform: `translateX(${W - 62}px)`, opacity: 1, offset: .8 }, { transform: `translateX(${W + 10}px)`, opacity: 0 }], 1000, { easing: 'linear' }); await wait(1300); },
  async g(n, t, w) { n.textContent = t; n.style.display = 'inline-block'; const W = n.offsetWidth, s = mk('div', 'fs', w, `left:-22px;top:-13px;width:${W + 44}px;height:44px;background:radial-gradient(closest-side,rgba(120,40,190,.75),rgba(40,8,74,.55) 55%,transparent)`); w.prepend(s);
    an(s, [{ opacity: 0, transform: 'scale(.6,.5)' }, { opacity: 1, transform: 'scale(1,1)', offset: .4 }, { opacity: 0, transform: 'scale(1.12,1.1)' }], 1700, { easing: 'ease' });
    an(n, [{ opacity: 0, filter: 'blur(9px)', color: PU, transform: 'scale(1.05)' }, { opacity: .8, filter: 'blur(5px)', color: PU, transform: 'scale(1.03)', offset: .45 }, { opacity: 1, filter: 'blur(0px)', color: PL, transform: 'none', offset: .8 }, { opacity: 1, filter: 'blur(0px)', color: FIN, transform: 'none' }], 1500, { easing: 'ease-out' }); await wait(1700); },
  async d(n, t) { const L = letters(n, t), S = '/\\=+*?<>01247ЛПИНГЕТЪЭХ', W = L.map(e => e.getBoundingClientRect().width / SC());
    const pr = mk('i', 'fl', n, 'position:absolute;visibility:hidden'), SW = [...S].map(c => { pr.textContent = c; return pr.getBoundingClientRect().width / SC(); }); pr.remove();
    const FIT = W.map(w => { const q = [...S].filter((_, j) => SW[j] <= w + .8); return q.length ? q : ['/', '1']; });   // знак не шире своей буквы — соседи не налезают
    L.forEach((e, i) => { e.style.cssText = `display:inline-block;width:${W[i]}px;text-align:center;overflow:visible;color:${PU}`; });
    const T0 = performance.now(), D = 1300 / DM.sp, ord = L.map((_, i) => .25 + .75 * (i * 7 % L.length) / L.length), done = [];
    await new Promise(ok => { const f = () => { const k = (performance.now() - T0) / D; L.forEach((e, i) => { if (done[i]) return; if (t[i] === ' ' || k >= ord[i]) { done[i] = 1; e.textContent = t[i] === ' ' ? '\u00a0' : t[i]; an(e, [{ color: '#fff', textShadow: GL }, { color: FIN, textShadow: G0 }], 450, { easing: 'ease' }); } else e.textContent = FIT[i][Math.random() * FIT[i].length | 0]; }); if (done.filter(Boolean).length < L.length && n.isConnected) setTimeout(f, 48); else ok(); }; f(); }); await wait(450); },
  async e(n, t) { const L = letters(n, t); L.forEach((e, i) => { e.style.display = 'inline-block'; an(e, [{ opacity: 0, transform: `translateX(${i * 6}px)`, color: PL }, { opacity: .5, offset: .45 }, { opacity: 1, transform: 'none', color: FIN }], 1000, { easing: 'cubic-bezier(.16,.84,.3,1)' }); }); an(n, [{ textShadow: G0 }, { textShadow: GL, offset: .5 }, { textShadow: G0 }], 700, { delay: 800, easing: 'ease' }); await wait(1500); },
  async zh(n, t, w) { n.textContent = t; n.style.display = 'inline-block'; const W = n.offsetWidth, s = mk('div', 'fs', w, `left:-16px;top:-9px;width:${W + 32}px;height:36px;background:radial-gradient(closest-side,rgba(180,92,255,.6),transparent)`); w.prepend(s); n.style.opacity = 0; s.style.opacity = 0;
    const cells = ['armor_pauldrons', 'armor_greaves', 'armor_bracers', 'armor_breastplate', 'armor_helmet'];
    for (let k = 1; k <= 5; k++) { const last = k === 5, o = [0, .14, .3, .48, .68, 1][k]; n.style.opacity = o; const c = document.querySelector(`#ekOv .ek-b[data-i="${cells[k - 1]}"]`);
      if (c) an(c, [{ boxShadow: '0 0 18px 4px rgba(200,120,255,.95), inset 0 0 14px rgba(200,120,255,.6)' }, { boxShadow: '0 0 9px rgba(168,85,247,.55), inset 0 0 10px rgba(168,85,247,.28)' }], 420, { fill: 'none', easing: 'ease' });
      an(s, [{ opacity: last ? 1 : .45 + k * .08 }, { opacity: 0 }], last ? 700 : 260, { easing: 'ease' }); an(n, [{ color: '#fff', textShadow: GL, opacity: Math.min(1, o + .25) }, { color: last ? FIN : PL, textShadow: G0, opacity: o }], last ? 700 : 260, { easing: 'ease' }); await wait(last ? 700 : 270); } },
  async z(n, t, w, L) { const R = w.offsetWidth, num = mk('b', '', w, 'position:absolute;right:0;top:0;color:#c78bff'); num.textContent = L.oldN; n.textContent = t; n.style.display = 'inline-block'; n.style.opacity = 0;
    an(num, [{ textShadow: G0, transform: 'none', opacity: 1 }, { textShadow: GL, color: '#fff', transform: 'scale(1.45)', opacity: 1, offset: .7 }, { transform: 'scale(1.5,.05)', opacity: 0 }], 480, { easing: 'ease-in' }); await wait(430);
    const ln = mk('div', 'fs', w, `left:0;top:8px;width:${R}px;height:2px;background:linear-gradient(90deg,#fff,${PU});box-shadow:0 0 8px ${PU};transform-origin:100% 50%`); an(ln, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 340); await wait(330);
    n.style.transformOrigin = '0 50%'; an(ln, [{ opacity: 1 }, { opacity: 0 }], 420, { easing: 'ease' }); an(n, [{ opacity: 1, transform: 'scaleY(.05)', color: '#fff', textShadow: GL }, { opacity: 1, transform: 'none', color: PL, textShadow: GL, offset: .55 }, { opacity: 1, transform: 'none', color: FIN, textShadow: G0 }], 700); await wait(720); },
  async i(n, t, w) { const L = letters(n, t), W = n.offsetWidth, st = document.querySelector('#ekOv .ek-stage').getBoundingClientRect(), q = w.getBoundingClientRect(), k = SC(), x0 = (st.left + st.width / 2 - q.left) / k, y0 = (st.top + st.height * .62 - q.top) / k;
    L.forEach(e => { e.style.opacity = 0; });
    const p = mk('div', 'fs', w, `left:-15px;top:-6px;width:30px;height:30px;background:radial-gradient(closest-side,#fff 8%,${PL} 22%,rgba(180,92,255,.6) 45%,transparent)`);
    an(p, [{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 * .72}px) scale(1.1)`, opacity: 1, offset: .3 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], 800, { easing: 'cubic-bezier(.5,0,.6,1)' }); await wait(790);
    an(p, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${W}px,0)`, opacity: 1, offset: .9 }, { transform: `translate(${W + 14}px,0) scale(.3)`, opacity: 0 }], 750, { easing: 'linear' });
    L.forEach((e, i) => an(e, [{ opacity: 0, color: '#fff', textShadow: GL }, { opacity: 1, color: '#fff', textShadow: GL, offset: .25 }, { opacity: 1, color: FIN, textShadow: G0 }], 650, { delay: 675 * i / L.length, easing: 'ease-out' })); await wait(1350); }
};
const SC = () => { const e = ekEl('ekS'); return e.getBoundingClientRect().width / e.offsetWidth || 1; };
let LN = null, LTOK = 0;   // LN — показанное состояние строки
const readLine = () => ({ nm: ekEl('ekNm').textContent, n: ekEl('ekN').textContent });
async function lineGo(a, b, mode) {   // a → b; mode: ключ эффекта, 'fade' или 'cut'
  const S = ekEl('ekS'), tk = ++LTOK; S.querySelectorAll('.fxl').forEach(e => e.remove()); S.classList.remove('fxh');
  if (mode === 'cut') return;
  const l = mk('div', 'fxl', S), o = mk('div', 'fo', l), n = mk('div', 'fn', l); S.classList.add('fxh');
  o.innerHTML = '<span></span><b></b>'; o.firstChild.textContent = a.nm; o.lastChild.textContent = a.n;
  if (mode === 'fade') { an(o, [{ opacity: 1 }, { opacity: 0 }], 300, { easing: 'ease' }); n.innerHTML = '<span></span><b></b>'; n.firstChild.textContent = b.nm; n.lastChild.textContent = b.n; an(n, [{ opacity: 0 }, { opacity: 1 }], 400, { delay: 220, easing: 'ease' }); await wait(640); }
  else {
    if (mode === 'z') { o.lastChild.style.visibility = 'hidden'; }
    an(o, [{ opacity: 1 }, { opacity: 0 }], 400, { easing: 'ease' }); const nm = mk('span', 'nm', n); if (mode !== 'z') await wait(mode === 'i' ? 250 : 620); if (tk !== LTOK) return;
    await FX[mode](nm, b.nm, n, { oldN: a.n });
  }
  if (tk !== LTOK) return; l.remove(); S.classList.remove('fxh');
}
