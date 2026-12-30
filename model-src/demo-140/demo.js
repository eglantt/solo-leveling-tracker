// Демо 140: управление. Всё остальное — настоящее приложение 9.1.2 (память отдельная, в сеть не ходит).
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {};
  const KS = ['contract', 'focus', 'transfer', 'renunciation', 'freeze'], NM = { contract: 'Договор', focus: 'Сосредоточение', transfer: 'Перенос', renunciation: 'Отречение', freeze: 'Заморозка' };
  const G = { k: 'contract', st: 'active', call: 'both', time: 4, mode: 'parts', dim: 78, spd: 1, size: 88, snd: 'call', vol: 70, ico: 'new' };
  const V = {}; KS.forEach(k => { V[k] = { gl: 100, wd: 100, op: 100 }; }); const DEF = JSON.stringify([G, V]);
  const $ = id => document.getElementById(id), mk = (t, cls, p) => { const e = document.createElement(t); if (cls) e.className = cls; if (p) p.append(e); return e; };
  const css = mk('style'); css.textContent = `
    #sO{position:fixed;inset:0;z-index:3000;display:none;touch-action:none}#sO .bg{position:absolute;inset:0;background:#000;opacity:0}#sO .bx{position:absolute;left:50%;top:50%;will-change:transform,opacity}#sO canvas{display:block;width:100%;height:100%}
    .effect-icon-btn.seal-i{touch-action:pan-x}.effect-icon-btn.seal-i img{-webkit-user-drag:none;user-select:none}
    @keyframes sealHint{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.14);opacity:.72}}.effect-icon-btn.seal-i.seal-hint{animation:sealHint 1.8s ease-in-out infinite}
    #effectDetail.seal-d{cursor:pointer}#fullscreenSealOverlay img.nw{width:calc(min(80vw,420px)*1.142);height:calc(min(80vw,420px)*1.142);filter:none;flex:none}
    #dB{position:fixed;left:0;right:0;bottom:0;z-index:99999;display:flex;gap:6px;padding:7px 8px calc(7px + env(safe-area-inset-bottom));background:rgba(6,8,14,.94);border-top:1px solid #333c4d}
    #dB button,#dP button{font:600 13px/1.2 system-ui,sans-serif;color:#fff;background:#222a38;border:1px solid #46536b;border-radius:8px;min-height:42px;padding:0 9px;text-shadow:none;letter-spacing:0;text-transform:none;cursor:pointer;flex:none}
    #dB button{flex:1 1 auto;padding:0 6px}#dB .cog,#dB [data-a=prev],#dB [data-a=next]{flex:0 0 38px}#dB .go{background:#6a33a8;border-color:#a56be0}#dB button:active,#dP button:active{background:#5b3a86}
    #dP{position:fixed;left:0;right:0;bottom:57px;z-index:99998;max-height:62vh;overflow:auto;background:rgba(6,8,14,.97);border-top:1px solid #46536b;padding:10px 12px 16px;font:14px/1.35 system-ui,sans-serif;color:#dfe6f2;display:none}#dP.on{display:block}
    #dP h4{margin:12px 0 6px;font:600 13px system-ui;color:#9fb0c8}#dP h4:first-child{margin-top:0}#dP .r{display:flex;flex-wrap:wrap;gap:6px}#dP button.s{background:#6a33a8;border-color:#c08bff}
    #dP label{display:grid;grid-template-columns:132px 1fr 52px;gap:8px;align-items:center;min-height:38px}#dP input{width:100%;accent-color:#a56be0;height:26px}#dP label b{font-weight:600;text-align:right}#dP .sm{color:#8a99b0;font-size:12px;margin-top:6px}
    @media(min-width:900px){#dP{left:auto;right:12px;bottom:12px;top:12px;max-height:none;width:360px;border:1px solid #46536b;border-radius:10px;display:block}#dB{left:12px;right:auto;bottom:12px;border:1px solid #46536b;border-radius:10px;width:430px}#dB .cog{display:none}}`; document.head.append(css);

  // ---- печать на экране
  const O = mk('div', '', document.body); O.id = 'sO'; const bg = mk('div', 'bg', O), bx = mk('div', 'bx', O), cvs = mk('canvas', '', bx), ctx = cvs.getContext('2d');
  let cur = null, raf = 0, fps = 0, fN = 0, fT = 0;
  const side = () => Math.round(Math.min(innerWidth, innerHeight, 620) * G.size / 100 * Seal.HALF / 975), pxOf = () => Math.min(1200, Math.round(side() * Math.min(devicePixelRatio || 1, 3)));
  const B = () => Seal.get(G.k, pxOf(), V[G.k].gl / 100, V[G.k].wd / 100);
  const icon = () => document.querySelector('#effectsRow .seal-i');
  function place(p) {   // p: 0 — значок, 1 — центр экрана
    const s = side(), r = cur.r, k0 = r ? r.w * 1.2 / s : .1, x0 = r ? r.x - innerWidth / 2 : 0, y0 = r ? r.y - innerHeight / 2 : 0, e = p;
    return `translate(-50%,-50%) translate(${(x0 * (1 - e)).toFixed(1)}px,${(y0 * (1 - e)).toFixed(1)}px) scale(${(k0 + (1 - k0) * e).toFixed(4)})`; }
  const OP = () => V[G.k].op / 100 * (cur.sleep ? .5 : 1);
  function begin() { const i = icon(), r = i && i.getBoundingClientRect(), s = side(), px = pxOf(); if (cvs.width !== px) cvs.width = cvs.height = px; bx.style.width = bx.style.height = s + 'px';
    cur = { r: r && { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }, sleep: G.st === 'pending', B: B(), p: 0, t0: 0, D: G.time || 6 }; bx.getAnimations().concat(bg.getAnimations(), cvs.getAnimations()).forEach(a => a.cancel());
    cvs.style.filter = cur.sleep ? 'saturate(.55) brightness(.85)' : ''; O.style.display = 'block'; if (i) i.style.visibility = 'hidden'; Seal.frame(ctx, cur.B, 0, cur.D, G.spd, cur.sleep ? 'still' : G.mode); }
  function pull(p) { cur.p = p; bx.style.transform = place(p * .8); bx.style.opacity = OP() * (.45 + .55 * p); bg.style.opacity = G.dim / 100 * p * .8; }
  function open() {   // из текущего положения — в центр
    const p0 = cur.p * .8, o0 = cur.p ? OP() * (.45 + .55 * cur.p) : 0, b0 = G.dim / 100 * p0; cur.open = 1; cur.t0 = performance.now(); sealBusyUntil = Date.now() + (G.time ? G.time * 1000 : 6e5);
    bx.style.transform = place(1); bx.style.opacity = OP(); bg.style.opacity = G.dim / 100;
    bx.animate([{ transform: place(p0), opacity: o0 }, { transform: place(1), opacity: OP() }], { duration: 750, easing: 'cubic-bezier(.2,.75,.25,1)' }); bg.animate([{ opacity: b0 }, { opacity: G.dim / 100 }], { duration: 500, easing: 'ease' });
    if (cur.sleep) cvs.animate([{ opacity: 1 }, { opacity: .55 }, { opacity: 1 }], { duration: 3600, iterations: Infinity, easing: 'ease-in-out' });
    else if (data.soundEnabled) SealSound.play(G.snd, G.k, G.time ? Math.max(1.6, G.time - .5) : 60, G.vol / 100);
    const c = cur; fN = 0; fT = 0; cancelAnimationFrame(raf); if (!cur.sleep) raf = requestAnimationFrame(loop); if (G.time) c.tm = setTimeout(() => { if (cur === c) close(); }, G.time * 1000 - 500); }
  function loop(n) { if (!cur) return; const t = Math.max(0, (n - cur.t0) / 1000); if (!fT) fT = n; else { fN++; if (n - fT > 900) { fps = Math.round(fN * 1000 / (n - fT)); fT = n; fN = 0; const e = $('dF'); if (e) e.textContent = fps; } } Seal.frame(ctx, cur.B, t, cur.D, G.spd, G.mode); raf = requestAnimationFrame(loop); }
  function close(early) { const c = cur; if (!c || c.cl) return; c.cl = 1; clearTimeout(c.tm); if (early || !G.time) SealSound.stop(.9);
    const from = getComputedStyle(bx), p0 = c.open ? 1 : c.p * .8, t0 = from.transform, o0 = +from.opacity, a = bx.animate([{ transform: t0, opacity: o0 }, { transform: place(0), opacity: .25 * OP() }], { duration: c.open ? 500 : 260, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }); bg.animate([{ opacity: +getComputedStyle(bg).opacity }, { opacity: 0 }], { duration: c.open ? 500 : 260, fill: 'forwards' });
    a.onfinish = () => { cancelAnimationFrame(raf); cur = null; O.style.display = 'none'; a.cancel(); bg.getAnimations().forEach(x => x.cancel()); cvs.getAnimations().forEach(x => x.cancel()); const i = icon(); if (i) i.style.visibility = ''; sealBusyUntil = 0; setTimeout(processNotificationQueue, 50); }; }
  function show() { if (cur) return; panel(false); setTimeout(() => { begin(); cur.p = 0; open(); }, 0); }
  O.addEventListener('pointerdown', e => { if (cur && cur.open && performance.now() - cur.t0 > 350) close(true); e.preventDefault(); });

  // ---- вызов: касание описания и жест
  $('effectDetail').addEventListener('click', () => { if (G.call !== 'pull' && $('effectDetail').classList.contains('seal-d')) show(); });
  let g = null, eat = 0;
  $('effectsRow').addEventListener('pointerdown', e => { const i = e.target.closest('.seal-i'); if (!i || G.call === 'tap' || cur) return; g = { x: e.clientX, y: e.clientY, id: e.pointerId, i }; });
  addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) { if (Math.abs(dx) > 14 && Math.abs(dx) > dy) { g = null; return; } if (dy < 9 || dy < Math.abs(dx)) return; g.on = 1; try { g.i.setPointerCapture(g.id); } catch (x) {} begin(); }
    pull(Math.max(0, Math.min(1, (dy - 9) / 150))); });
  const up = e => { if (!g || e.pointerId !== g.id) return; const on = g.on; g = null; if (!on) return; eat = Date.now(); if (cur.p >= .55 && e.type === 'pointerup') open(); else close(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('effectsRow').addEventListener('click', e => { if (Date.now() - eat < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ---- «Активные эффекты»: выбранный свиток — первым
  const ic = {}; function mini(k) { if (ic[k]) return ic[k]; const c = document.createElement('canvas'); c.width = c.height = 160; const q = document.createElement('canvas'); q.width = q.height = 640; Seal.frame(q.getContext('2d'), Seal.get(k, 640, .5, 1.2), 0, 5, 1, 'still'); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const z = 640 * 1000 / 1180, m = (640 - z) / 2; for (let i = 0; i < 3; i++) x.drawImage(q, m, m, z, z, 0, 0, 160, 160); return ic[k] = c.toDataURL(); }
  const g0 = getActiveEffects; getActiveEffects = function () { const a = data.activeScroll, p = data.pendingScroll, f = data.focusExerciseId, t = data.transferExerciseId, act = G.st === 'active' || G.k === 'transfer'; try { data.activeScroll = act ? G.k : null; data.pendingScroll = act ? null : G.k; data.focusExerciseId = 'pushups'; data.transferExerciseId = 'press'; const L = g0(), i = L.findIndex(e => /mag_seal_/.test(e.icon)); if (i > 0) L.unshift(L.splice(i, 1)[0]); return L; } finally { data.activeScroll = a; data.pendingScroll = p; data.focusExerciseId = f; data.transferExerciseId = t; } };
  const r0 = renderActiveEffects; renderActiveEffects = function () { r0(); const b = document.querySelector('#effectsRow .effect-icon-btn'); if (b) { b.classList.add('seal-i'); const m = b.querySelector('img'), s = G.ico === 'new' ? mini(G.k) : __IC['mag_seal_' + G.k]; if (m && m.getAttribute('src') !== s) m.src = s; } };
  const t0 = toggleActiveEffect; toggleActiveEffect = function (i) { t0(i); const on = openEffectIndex === 0; $('effectDetail').classList.toggle('seal-d', on && G.call !== 'pull'); const b = icon(); if (b) b.classList.toggle('seal-hint', on && G.call !== 'pull'); };
  function redo() { window.__activeEffectsSignature = ''; $('effectDetail').classList.remove('seal-d'); renderActiveEffects(); }

  // ---- активация свитка — как в приложении: 2 с + 0,5 с, вращение 7,2 с, затем уведомление
  const TXT = { contract: 'Цели повышены. Награда — за полное исполнение.', focus: 'Отжимания — цель повышена на 50%. Награда — за полное исполнение.', transfer: 'Пресс снято на сегодня — его вес лёг на оставшиеся четыре.', renunciation: 'При активации свитка Система намеренно перестаёт учитывать накопленные сборкой преимущества до завершения дневного задания.', freeze: 'Задание заморожено на 7 циклов.' }, OC = { renunciation: '#aaaaaa', transfer: '#40c0ff', focus: '#ff8a30', contract: '#ff3333', freeze: '#c8f5ff' };
  function activate(old) { panel(false); if (cur || Date.now() < sealBusyUntil) return; clearN(); if (G.k === 'focus' || G.k === 'transfer') playSound('questDone'); const im = $('fullscreenSealImg'); im.classList.toggle('nw', !old);
    showFullscreenSeal(G.k, OC[G.k]); if (old) { im.src = __IC['mag_seal_' + G.k + '_big']; im.style.opacity = ''; } else { const q = document.createElement('canvas'), v = V[G.k]; q.width = q.height = 1100; Seal.frame(q.getContext('2d'), Seal.get(G.k, 1100, v.gl / 100, v.wd / 100), 0, 5, 1, 'still'); im.src = q.toDataURL(); }
    showNotice(TXT[G.k], 'info'); }
  const clearN = () => { notificationQueue.length = 0; document.querySelectorAll('.sys-notice, .system-popup').forEach(e => { e.click(); setTimeout(() => e.remove(), 350); }); };

  // ---- панель
  const bar = mk('div', '', document.body); bar.id = 'dB'; const P = mk('div', '', document.body); P.id = 'dP'; const panel = on => { P.classList.toggle('on', on); };
  bar.innerHTML = '<button data-a="prev">‹</button><button class="go" data-a="act">Активировать</button><button data-a="show">Показать</button><button data-a="next">›</button><button class="cog" data-a="cog">⚙</button>';
  const row = (t, k, o) => `<h4>${t}</h4><div class="r">${o.map(([v, n]) => `<button data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`, sl = (t, k, a, b, s, u) => `<label>${t}<input type="range" data-r="${k}" min="${a}" max="${b}" step="${s}"><b data-o="${k}" data-u="${u}"></b></label>`;
  P.innerHTML = row('Печать', 'k', KS.map(k => [k, NM[k]])) + '<h4 id="dN"></h4>' + sl('Сила свечения', 'gl', 0, 250, 5, '%') + sl('Ширина свечения', 'wd', 20, 250, 5, '%') + sl('Яркость печати', 'op', 20, 100, 5, '%') + '<div class="r"><button data-a="same">Применить эти три ко всем печатям</button></div>'
    + '<h4>Общее</h4>' + sl('Затемнение фона', 'dim', 0, 100, 2, '%') + sl('Скорость', 'spd', .3, 2.5, .1, '×') + sl('Размер', 'size', 55, 100, 1, '%') + row('Время на экране при вызове', 'time', [[3, '3 с'], [4, '4 с'], [5, '5 с'], [7, '7 с'], [0, 'До касания']]) + row('Движение', 'mode', [['parts', 'По частям'], ['whole', 'Целиком, как старая']])
    + row('Состояние свитка', 'st', [['active', 'Действует'], ['pending', 'Ожидает (спит)']]) + row('Вызов из «Активных эффектов»', 'call', [['both', 'Оба'], ['tap', 'Касание описания'], ['pull', 'Потянуть значок вниз']]) + row('Звук при вызове', 'snd', [['bowl', 'Поющая чаша'], ['flow', 'Поток силы'], ['call', 'Призыв'], ['none', 'Без звука']]) + sl('Громкость', 'vol', 0, 100, 5, '%') + '<div class="r"><button data-a="hear">▶ Послушать без печати</button></div>'
    + row('Значок в эффектах', 'ico', [['new', 'Новый'], ['old', 'Старый']]) + row('Оформление', 'th', [['system', 'Система'], ['classic', 'Классика']]) + '<div class="r" style="margin-top:14px"><button data-a="old">Старая печать при активации</button><button data-a="def">Сбросить всё</button><button data-a="copy">Скопировать сборку</button></div><div id="dC" class="sm" style="user-select:text"></div><div class="sm">Кадров в секунду при последнем показе: <span id="dF">—</span></div>';
  const isV = k => k === 'gl' || k === 'wd' || k === 'op', val = k => k === 'th' ? data.theme : isV(k) ? V[G.k][k] : G[k], ru = v => String(v).replace('.', ',');
  const sync = () => { P.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('s', String(val(b.dataset.k)) === b.dataset.v)); P.querySelectorAll('[data-r]').forEach(r => { r.value = val(r.dataset.r); }); P.querySelectorAll('[data-o]').forEach(o => { o.textContent = ru(val(o.dataset.o)) + o.dataset.u; }); $('dN').textContent = 'Только для печати: ' + NM[G.k]; };
  const LB = { call: { both: 'касание описания и потянуть вниз', tap: 'касание описания', pull: 'потянуть вниз' }, snd: { bowl: 'поющая чаша', flow: 'поток силы', call: 'призыв', none: 'без звука' } };
  const code = () => 'Сборка 140 — ' + KS.map(k => `${NM[k]}: свечение ${V[k].gl}%, ширина ${V[k].wd}%, яркость ${V[k].op}%`).join('; ') + `. Фон ${G.dim}%, скорость ${ru(G.spd)}×, размер ${G.size}%, время ${G.time ? G.time + ' с' : 'до касания'}, движение ${G.mode === 'parts' ? 'по частям' : 'целиком'}, вызов: ${LB.call[G.call]}, звук: ${LB.snd[G.snd]} ${G.vol}%, значок ${G.ico === 'new' ? 'новый' : 'старый'}`;
  let warm = 0; const prep = () => { clearTimeout(warm); warm = setTimeout(() => { if (!cur) B(); }, 250); };
  const pick = d => { G.k = KS[(KS.indexOf(G.k) + d + 5) % 5]; redo(); sync(); prep(); };
  function act(a, b) { if (a === 'cog') panel(!P.classList.contains('on')); else if (a === 'prev') pick(-1); else if (a === 'next') pick(1); else if (a === 'act') activate(false); else if (a === 'old') activate(true); else if (a === 'show') { scrollTo(0, 0); show(); } else if (a === 'hear') SealSound.play(G.snd, G.k, 4, G.vol / 100);
    else if (a === 'same') { KS.forEach(k => { V[k] = Object.assign({}, V[G.k]); }); b.textContent = 'Применено'; setTimeout(() => { b.textContent = 'Применить эти три ко всем печатям'; }, 1200); }
    else if (a === 'def') { const [x, y] = JSON.parse(DEF), k = G.k; Object.assign(G, x, { k }); Object.assign(V, y); redo(); sync(); prep(); }
    else if (a === 'copy') { const t = code(); $('dC').textContent = t; try { navigator.clipboard.writeText(t).then(() => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать сборку'; }, 1500); }, () => {}); } catch (x) {} } }
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.a, b); });
  P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) return act(b.dataset.a, b); const k = b.dataset.k, v = b.dataset.v; if (k === 'th') setTheme(v); else G[k] = k === 'time' ? +v : v; if (/^(k|st|call|ico|th)$/.test(k)) redo(); if (k === 'snd') SealSound.play(v, G.k, 3, G.vol / 100); sync(); prep(); });
  P.addEventListener('input', e => { const r = e.target.dataset.r; if (!r) return; if (isV(r)) V[G.k][r] = +e.target.value; else G[r] = +e.target.value; sync(); prep(); });
  document.querySelectorAll('.status-overlay').forEach(e => { e.style.display = 'none'; });
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 62, rank: 'a', soundEnabled: true, streakShield: true, streakShieldSourceId: 'rune_stability', equippedArtifacts: ['amulet_will', 'crystal_speed', 'amulet_continuity'], inventory: ['amulet_will', 'crystal_speed', 'amulet_continuity'] }); data.dailyNotices.morning = true;
  data.gear = gearClean({ have: [], on: [], v: 1 }); data.giftNy = 2099; try { examOffer = () => {}; } catch (e) {}   // без окон подарка, выдачи экипировки и испытания
  const rn = render; render = function () { rn.apply(this, arguments); document.querySelectorAll('img[src*="title_novice"]').forEach(e => { e.src = __IC.title_novice; }); };
  render(); redo(); sync(); prep(); setTimeout(clearN, 3500); setTimeout(() => { clearN(); window.READY = true; }, 600); window.DEMO = { G, V, show, activate, act, get cur() { return cur; } };
})();
