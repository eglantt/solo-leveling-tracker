// Демо 148e — возврат картинки в значок «Активных эффектов». Настоящее приложение (код будущей 9.2.19), память своя; здесь — состояния, панель и замер.
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {}; techScript = () => Promise.resolve(); enqueueNotification = () => {}; showNotice = () => {};
  const $ = s => document.querySelector(s), rus = x => String(x).replace('.', ','),
    // сейчас в приложении; G — начальные значения (как в 148e)
    NOW = { out: 750, oe: 'out', from: 'full', rise: 0, hide: 'now', bright: 1, ms: 500, e: 'old', to: .25, icon: 'now', show: 0, glow: 0, near: 'after', marks: 'all' },
    G = { out: 750, oe: 'out', from: 'zero', rise: 250, hide: 'stay', bright: 1, ms: 300, e: 'fast', to: 0, icon: 'near', show: 200, glow: 500, near: 'after', marks: 'stay', slow: 1, st: 'sup' };
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 80, dailyTargetLevel: 80, giftNy: 2099, credits: 4200, soundEnabled: true, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS), titlesUnlocked: ['Новичок', 'Целеустремлённый'], activeTitle: 'Целеустремлённый', inventory: ['amulet_will', 'crystal_speed'], equippedArtifacts: ['amulet_will', 'crystal_speed', null, null], consumables: {} });
  data.gear = gearClean({ have: [...GEAR_ARMOR, GEAR_SWORD], on: [...GEAR_ARMOR, GEAR_SWORD], v: 1, r: 1, z: 1 }); data.dailyNotices.morning = true; document.querySelectorAll('.status-overlay').forEach(e => { e.style.display = 'none'; });
  // три набора: настоящие записи эффектов, собранные приложением при разных данных
  const real = getActiveEffects, keep = JSON.stringify(data), take = (set, keys) => { Object.assign(data, JSON.parse(keep), set); const L = real(); Object.assign(data, JSON.parse(keep)); return keys.map(k => L.find(e => sealKeyOf(e) === k)).filter(Boolean); };
  const base = { activeScroll: null, pendingScroll: null, pendingCurse: false, curseActiveToday: false, insurance: false, isGoalMet: false };
  const SETS = { sup: [...take({ ...base, activeScroll: 'renunciation' }, ['amulet_will', 'armor_full', 'title_determined']), ...take({ ...base, curseActiveToday: true, insurance: true, insuranceSourceId: 'rune_protection' }, ['rune_protection'])] };
  Object.assign(data, base); getActiveEffects = () => SETS.sup;
  const EASE = { fast: [.3, .3, .35, 1], even: [.33, .33, .62, 1], soft: [.45, .05, .35, 1], out: [.2, .75, .25, 1], old: [.5, 0, .6, 1] };
  function apply() { const z = G.slow; Object.assign(SUP, { z, out: G.out * z, outE: EASE[G.oe], from: G.from, rise: G.rise * z, hide: G.hide, bright: G.bright, ms: G.ms * z, ease: EASE[G.e], to: G.to, icon: G.icon === 'fly' && G.to !== 'icon' ? 'now' : G.icon, show: G.show * z, glow: G.glow * z, near: G.near === 'near', marks: G.hide === 'stay' ? 'stay' : G.marks }); }
  apply();
  // ---- показ и замер
  let last = 0, auto = false, stat = '', bad = false; const wait = ms => new Promise(z => setTimeout(z, ms));
  const show0 = SealUI.show, btns = () => document.querySelectorAll('#effectsRow .effect-icon-btn');
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('#effectsRow .effect-icon-btn'); if (b) last = +b.dataset.i; }, true);
  (function watch() {   // каждый возврат: от начала движения до посадки
    let on = false, n = 0, g = 0, p = 0, t0 = 0; requestAnimationFrame(function f(t) { const c = SealUI._cur(), m = !!(c && c.cl && !c.act); if (m && !on) { on = true; n = g = 0; p = t0 = t; } else if (m) { n++; g = Math.max(g, t - p); p = t; } else if (on) { on = false; if (p > t0) { stat = `${Math.round(n * 1000 / (p - t0))} к/с, заминка ${Math.round(g)} мс`; bad = g > 50; mark(); } } requestAnimationFrame(f); });
  })();
  async function repeat() {
    if (auto || SealUI.on()) return; auto = true; const was = P.classList.contains('on') && innerWidth < 900; if (was) P.classList.remove('on'); mark(); await wait(was ? 250 : 0);
    const i = Math.min(last, btns().length - 1), b = btns()[i]; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); SealUI.show(b, SETS.sup[i]); for (let k = 0; k < 60 && !(SealUI._cur() && SealUI._cur().open); k++) await wait(50); await wait(1300); SealUI.close();
    for (let k = 0; k < 120 && SealUI.on(); k++) await wait(50); await wait(Math.max(SUP.glow, SUP.show) + 500); auto = false; if (was) P.classList.add('on'); mark();
  }

  // ---- панель
  const css = document.createElement('style'); css.textContent = `
    .dB,.dB:hover,.dB:active{background:none!important;border:0!important;box-shadow:none!important}.dB{position:fixed;z-index:3500;width:44px;height:44px;border:0;background:none;padding:0;touch-action:none;cursor:pointer}.dB i{position:absolute;inset:5px;border-radius:50%;background:#1b66a8;border:1px solid #bfe3ff;display:flex;align-items:center;justify-content:center;font:18px/1 system-ui;color:#fff;box-shadow:0 1px 6px #000}.dB.on i{background:#d9efff;color:#0a2a48}
    #dM{position:fixed;z-index:3400;left:8px;top:4px;padding:3px 7px;border-radius:6px;background:rgba(4,10,20,.8);font:600 12px/1.2 system-ui,sans-serif;color:#a9e9c4;pointer-events:none}#dM.bad{color:#ff8585}#dM:empty{display:none}
    #dP{position:fixed;z-index:3450;left:0;right:0;bottom:0;max-height:62vh;overflow:auto;overscroll-behavior:contain;background:#070d19;border-top:1px solid #3b6a9c;border-radius:14px 14px 0 0;padding:0 12px calc(18px + env(safe-area-inset-bottom));display:none;font:15px/1.4 system-ui,sans-serif;color:#dce9f7}#dP.on{display:block}
    #dP .hd{position:sticky;top:0;background:#070d19;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 0 8px;z-index:2;font-weight:700}#dP h4{margin:18px 0 2px;font:700 15px system-ui,sans-serif;color:#9cc4ea}#dP h3{margin:26px 0 0;padding-top:12px;border-top:1px solid #2a4a70;font:700 15px system-ui,sans-serif;color:#fff}#dP .no{color:#ffd98a!important;margin:2px 0 6px!important}#dP .no:empty{display:none}#dP .dis .r,#dP button:disabled{opacity:.38}#dP .dis button:disabled{opacity:1}#dP button:disabled{cursor:default}#dP em{font-style:normal;font-weight:600;font-size:12px;color:#ffd98a;margin-left:4px}#dP .nw{padding:9px 11px;border-radius:8px;background:#0e1b2e;border-left:3px solid #ffd98a;font-size:13.5px}#dF{padding-left:12px;border-left:2px solid #33557c;margin-top:8px}#dP p{margin:0 0 8px;font-size:13.5px;color:#a9c3dd}#dP .r{display:flex;flex-wrap:wrap;gap:6px}#dP .r.c button{flex:1 1 100%}
    #dP button{font:600 14.5px/1.25 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;min-height:44px;padding:7px 12px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer;text-align:left}#dP button small{display:block;font:400 13px/1.35 system-ui;color:#a9c3dd;margin-top:2px}#dP button.s{background:#215a92;border-color:#8fc6ff}#dP button.s small{color:#dcebfa}#dP #dS{font-size:13.5px;margin-bottom:8px}
    @media(min-width:900px){#dP{left:auto;right:16px;top:70px;bottom:auto;width:360px;max-height:calc(100vh - 90px);border:1px solid #3b6a9c;border-radius:12px}}`;
  document.head.append(css);
  const mk = (id, h, l) => { const b = document.createElement('button'); b.id = id; b.className = 'dB'; b.innerHTML = `<i>${h}</i>`; b.setAttribute('aria-label', l); return b; };
  const P = document.createElement('div'), M = document.createElement('div'), B = mk('dG', '⚙', 'Настройки демо'), Q = mk('dQ', '↻', 'Повторить показ'); P.id = 'dP'; M.id = 'dM'; B.style.cssText = 'right:2px;top:2px'; Q.style.cssText = 'right:46px;top:2px'; document.body.append(M, P, Q, B);

  // почему настройка сейчас не действует ('' — действует)
  const why = k => k === 'rise' && G.from === 'full' ? 'Не действует: картинка на старте сразу полная (пункт 3)'
    : G.hide === 'stay' && ['icon', 'show', 'glow', 'near', 'marks'].includes(k) ? 'Не действует: значок не прячется (пункт 5)'
    : k === 'show' && (G.icon === 'now' || G.icon === 'fly') ? 'Не действует: значок появляется разом (пункт 10)' : '';
  const MV = [['fast', 'Быстрый старт', 'Уходит сразу и быстро, к концу мягко притормаживает'], ['even', 'Ровно', 'Почти одинаковая скорость, притормаживает только в самом конце'], ['soft', 'Плавно', 'Мягко трогается, разгоняется и мягко садится'], ['out', 'Резкий старт', 'Почти всё проходит сразу, потом долго доезжает'], ['old', 'Медленный разгон и посадка', 'Долго трогается и долго садится']];
  const sec = (t, d, k, O, c) => `<div class="sc" data-s="${k}"><h4>${t}</h4>${d ? `<p>${d}</p>` : ''}<p class="no"></p><div class="r${c ? ' c' : ''}">${O.map(([x, n, q]) => `<button data-k="${k}" data-x="${x}"><span>${n}${k in NOW && String(NOW[k]) === String(x) ? ' <em>сейчас</em>' : ''}</span>${q ? `<small>${q}</small>` : ''}</button>`).join('')}</div></div>`;
  P.innerHTML = '<div class="hd"><span>Демо 148e</span><span class="r"><button data-a="rep">↻ Повторить</button><button data-a="hide">Скрыть</button></span></div><p>Только подавленные. Коснитесь значка, затем его описания — или потяните значок вниз. «Повторить» сам покажет и вернёт последний предмет. Слово «сейчас» — так в выпущенной версии.</p>'
    + '<h3>Вылет</h3>'
    + sec('1. Время вылета', '', 'out', [[500, '0,5 с'], [600, '0,6 с'], [750, '0,75 с'], [1000, '1 с']])
    + sec('2. Движение вперёд', '', 'oe', MV, 1)
    + sec('3. Яркость картинки на старте', 'Отсюда берётся высветление.', 'from', [['full', 'Сразу полная', 'Картинка ярче значка с первого кадра'], ['icon', 'Как у значка', 'Начинает такой же тусклой, как значок'], ['zero', 'С нуля', 'Проступает из прозрачной']], 1)
    + sec('4. За сколько набирает полную яркость', '', 'rise', [[150, '0,15 с'], [250, '0,25 с'], [400, '0,4 с']])
    + sec('5. Значок во время показа', '', 'hide', [['stay', 'Не прячется', 'Стоит на месте всё время, картинка проступает над ним'], ['now', 'Пропадает сразу', 'На его месте пусто, пока картинка на экране'], ['fade', 'Гаснет за 0,25 с', 'То же, но исчезает плавно']], 1)
    + '<h3>Показ</h3>'
    + sec('6. Яркость картинки на экране', 'Чем темнее, тем меньше разница со значком.', 'bright', [[1, '100%'], [.8, '80%'], [.6, '60%']])
    + '<h3>Возврат</h3>'
    + sec('7. Время возврата', 'Если значок не дотянули и отпустили — вдвое быстрее.', 'ms', [[250, '0,25 с'], [300, '0,3 с'], [400, '0,4 с'], [500, '0,5 с'], [600, '0,6 с']])
    + sec('8. Движение назад', '', 'e', MV, 1)
    + sec('9. Картинка по дороге назад', 'Какой она становится к посадке.', 'to', [['solid', 'Не гаснет', 'Плотная до самого конца'], ['icon', 'До яркости значка', 'Садится такой же тусклой, как значок'], [.5, 'До 50%'], [.25, 'До 25%'], [0, 'Гаснет полностью']], 1)
    + sec('10. Как возвращается значок', '', 'icon', [['fly', 'Долетает сам', 'Последние доли пути летит сам значок. Только вместе с «До яркости значка» в пункте 9'], ['near', 'На подлёте', 'Проступает на своём месте в последней трети пути'], ['after', 'После посадки', 'Сначала картинка долетела, потом проступает значок'], ['now', 'Сразу', 'Включается разом в момент посадки']], 1)
    + sec('11. За сколько проступает значок', '', 'show', [[100, '0,1 с'], [200, '0,2 с'], [300, '0,3 с'], [500, '0,5 с']])
    + '<h3>Свет, точка, подчёркивание</h3>'
    + sec('12. Сколько разгорается свет', 'Свет есть у значка с открытым описанием.', 'glow', [[0, 'Сразу'], [250, '0,25 с'], [500, '0,5 с'], [750, '0,75 с'], [1000, '1 с']])
    + sec('13. Когда начинает', '', 'near', [['after', 'После посадки'], ['near', 'На подлёте']])
    + sec('14. Точка и подчёркивание', '', 'marks', [['stay', 'Остаются на месте', 'Не прячутся вовсе'], ['light', 'Вместе со светом', 'Проступают за время из пункта 12'], ['all', 'Появляются разом', '']], 1)
    + '<h3>Просмотр (в сборку не входит)</h3>'
    + sec('Скорость', 'Замедляет вылет, возврат и свет.', 'slow', [[1, 'Обычная'], [4, 'Замедлить в 4 раза']])
    + '<h4>Оформление</h4><div class="r" style="margin-top:6px"><button data-t="system">Система</button><button data-t="classic">Классика</button></div><h3>Сборка</h3><div id="dS"></div><div class="r"><button data-a="copy">Скопировать сборку</button></div>';
  const theme = () => isSysTheme() ? 'system' : 'classic', t = x => x ? rus(x / 1000) + ' с' : 'сразу', nm = k => MV.find(m => m[0] === G[k])[1];
  const build = () => 'Сборка 148e, подавленные — вылет: ' + [`${t(G.out)}, «${nm('oe')}»`, { full: 'яркость сразу полная', icon: `старт с яркости значка, полная за ${t(G.rise)}`, zero: `старт с нуля, полная за ${t(G.rise)}` }[G.from], { stay: 'значок не прячется', now: 'значок пропадает сразу', fade: 'значок гаснет за 0,25 с' }[G.hide]].join(', ') + `; показ: ${G.bright * 100}%; возврат: ${t(G.ms)}, «${nm('e')}», картинка ${{ solid: 'не гаснет', icon: 'до яркости значка', 0: 'гаснет полностью' }[G.to] || `до ${G.to * 100}%`}`
    + (G.hide === 'stay' ? '' : `, значок ${{ fly: 'долетает сам', near: 'на подлёте', after: 'после посадки', now: 'сразу' }[G.icon]}${why('show') ? '' : ` за ${t(G.show)}`}; свет ${G.glow ? 'за ' + t(G.glow) : 'сразу'}, ${G.near === 'near' ? 'на подлёте' : 'после посадки'}; точка и подчёркивание ${{ stay: 'остаются', light: 'вместе со светом', all: 'разом' }[G.marks]}`) + (stat ? `; возврат ${G.slow > 1 ? '(замедлен) ' : ''}${stat}` : '');
  function mark() {
    P.querySelectorAll('[data-k]').forEach(b => { b.classList.toggle('s', String(G[b.dataset.k]) === b.dataset.x); b.disabled = !!why(b.dataset.k) || (b.dataset.k === 'icon' && b.dataset.x === 'fly' && G.to !== 'icon'); });
    P.querySelectorAll('.sc').forEach(e => { const w = why(e.dataset.s); e.classList.toggle('dis', !!w); e.querySelector('.no').textContent = w; });
    P.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('s', b.dataset.t === theme())); B.classList.toggle('on', P.classList.contains('on')); $('#dS').textContent = build(); M.textContent = stat ? 'Возврат: ' + stat : ''; M.classList.toggle('bad', bad);
  }
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || auto || b.disabled) return; e.stopPropagation(); const { a, k, x, t: th } = b.dataset;
    if (a === 'hide') P.classList.remove('on'); else if (a === 'rep') { repeat(); return; }
    else if (a === 'copy') { const s = build(), ok = () => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать сборку'; }, 1500); }, man = () => { const q = document.createElement('textarea'); q.value = s; document.body.append(q); q.select(); document.execCommand('copy'); q.remove(); ok(); }; navigator.clipboard ? navigator.clipboard.writeText(s).then(ok, man) : man(); }
    else if (th) { if (th !== theme()) { setTheme(th); setTimeout(() => { render(); mark(); }, 700); } }
    else if (k) { G[k] = /^(from|oe|e|hide|icon|near|marks)$/.test(k) || x === 'solid' || x === 'icon' ? x : +x; if (G.icon === 'fly' && G.to !== 'icon') G.icon = 'near'; stat = ''; bad = false; apply(); }
    mark();
  });
  Q.addEventListener('click', repeat);
  let dr = null; B.addEventListener('pointerdown', e => { const r = B.getBoundingClientRect(); dr = { x: e.clientX - r.left, y: e.clientY - r.top, sx: e.clientX, sy: e.clientY }; try { B.setPointerCapture(e.pointerId); } catch (x) {} });
  B.addEventListener('pointermove', e => { if (!dr) return; if (!dr.mv && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 10) return; dr.mv = true; const x = Math.max(44, Math.min(innerWidth - 44, e.clientX - dr.x)), y = Math.max(0, Math.min(innerHeight - 44, e.clientY - dr.y)); [[B, x], [Q, x - 44]].forEach(([q, l]) => { q.style.right = 'auto'; q.style.left = l + 'px'; q.style.top = y + 'px'; }); });
  B.addEventListener('pointerup', () => { const d = dr; dr = null; if (d && !d.mv && !auto) { P.classList.toggle('on'); mark(); } }); B.addEventListener('pointercancel', () => { dr = null; });
  render(); mark(); window.DEMO = { G, apply, repeat, build, mark, why, SETS, render: () => { last = 0; render(); }, pick: i => { last = i; } };
})();
