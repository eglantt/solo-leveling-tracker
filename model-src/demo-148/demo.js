// Демо 148 — возврат картинки в значок «Активных эффектов». Настоящее приложение (код будущей 9.2.19), память своя; здесь — состояния, панель и замер.
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {}; techScript = () => Promise.resolve(); enqueueNotification = () => {}; showNotice = () => {};
  const $ = s => document.querySelector(s), rus = x => String(x).replace('.', ','), G = { ease: 'fast', ms: 500, glow: 750, near: 'after', slow: 1, st: 'on' };
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 80, dailyTargetLevel: 80, giftNy: 2099, credits: 4200, soundEnabled: true, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS), titlesUnlocked: ['Новичок', 'Целеустремлённый'], activeTitle: 'Целеустремлённый', inventory: ['amulet_will', 'crystal_speed'], equippedArtifacts: ['amulet_will', 'crystal_speed', null, null], consumables: {} });
  data.gear = gearClean({ have: [...GEAR_ARMOR, GEAR_SWORD], on: [...GEAR_ARMOR, GEAR_SWORD], v: 1, r: 1, z: 1 }); data.dailyNotices.morning = true; document.querySelectorAll('.status-overlay').forEach(e => { e.style.display = 'none'; });
  // три набора: настоящие записи эффектов, собранные приложением при разных данных
  const real = getActiveEffects, keep = JSON.stringify(data), take = (set, keys) => { Object.assign(data, JSON.parse(keep), set); const L = real(); Object.assign(data, JSON.parse(keep)); return keys.map(k => L.find(e => sealKeyOf(e) === k)).filter(Boolean); };
  const base = { activeScroll: null, pendingScroll: null, pendingCurse: false, curseActiveToday: false, insurance: false, isGoalMet: false };
  const SETS = {
    on: [...take({ ...base, activeScroll: 'contract', isGoalMet: true }, ['amulet_will', 'armor_full', 'contract', 'limit']), ...take({ ...base, activeScroll: 'veil', veilLifted: false }, ['bone_bead'])],
    wait: [...take({ ...base, pendingScroll: 'contract', pendingCurse: false }, ['contract']), ...take({ ...base, pendingScroll: 'veil' }, ['bone_bead']), ...take({ ...base, activeScroll: 'contract', targetDiscountToday: .1, targetDiscountSourceId: 'rune_freedom' }, ['rune_freedom']), ...take({ ...base, pendingCurse: true }, ['burden_wait'])],
    sup: [...take({ ...base, activeScroll: 'renunciation' }, ['amulet_will', 'armor_full', 'title_determined']), ...take({ ...base, curseActiveToday: true, insurance: true, insuranceSourceId: 'rune_protection' }, ['rune_protection'])]
  };
  Object.assign(data, base); getActiveEffects = () => SETS[G.st];

  const EASE = { fast: 'cubic-bezier(.3,.3,.35,1)', even: 'cubic-bezier(.33,.33,.62,1)', soft: 'cubic-bezier(.45,.05,.35,1)', out: 'cubic-bezier(.2,.75,.25,1)', old: '' };
  function apply() { SEAL_HOME.ms = G.ms * G.slow; SEAL_HOME.glow = G.glow * G.slow; SEAL_HOME.near = G.near === 'near' && G.ease !== 'old'; SEAL_HOME.ease = EASE[G.ease]; SEAL_HOME.old = G.ease === 'old'; }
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
    const i = Math.min(last, btns().length - 1), b = btns()[i]; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); SealUI.show(b, SETS[G.st][i]); for (let k = 0; k < 60 && !(SealUI._cur() && SealUI._cur().open); k++) await wait(50); await wait(1300); SealUI.close();
    for (let k = 0; k < 120 && SealUI.on(); k++) await wait(50); await wait(SEAL_HOME.glow + 500); auto = false; if (was) P.classList.add('on'); mark();
  }

  // ---- панель
  const css = document.createElement('style'); css.textContent = `
    .dB,.dB:hover,.dB:active{background:none!important;border:0!important;box-shadow:none!important}.dB{position:fixed;z-index:3500;width:44px;height:44px;border:0;background:none;padding:0;touch-action:none;cursor:pointer}.dB i{position:absolute;inset:5px;border-radius:50%;background:#1b66a8;border:1px solid #bfe3ff;display:flex;align-items:center;justify-content:center;font:18px/1 system-ui;color:#fff;box-shadow:0 1px 6px #000}.dB.on i{background:#d9efff;color:#0a2a48}
    #dM{position:fixed;z-index:3400;left:8px;top:4px;padding:3px 7px;border-radius:6px;background:rgba(4,10,20,.8);font:600 12px/1.2 system-ui,sans-serif;color:#a9e9c4;pointer-events:none}#dM.bad{color:#ff8585}#dM:empty{display:none}
    #dP{position:fixed;z-index:3450;left:0;right:0;bottom:0;max-height:62vh;overflow:auto;overscroll-behavior:contain;background:#070d19;border-top:1px solid #3b6a9c;border-radius:14px 14px 0 0;padding:0 12px calc(18px + env(safe-area-inset-bottom));display:none;font:15px/1.4 system-ui,sans-serif;color:#dce9f7}#dP.on{display:block}
    #dP .hd{position:sticky;top:0;background:#070d19;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 0 8px;z-index:2;font-weight:700}#dP h4{margin:18px 0 2px;font:700 15px system-ui,sans-serif;color:#9cc4ea}#dP p{margin:0 0 8px;font-size:13.5px;color:#a9c3dd}#dP .r{display:flex;flex-wrap:wrap;gap:6px}#dP .r.c button{flex:1 1 100%}
    #dP button{font:600 14.5px/1.25 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;min-height:44px;padding:7px 12px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer;text-align:left}#dP button small{display:block;font:400 13px/1.35 system-ui;color:#a9c3dd;margin-top:2px}#dP button.s{background:#215a92;border-color:#8fc6ff}#dP button.s small{color:#dcebfa}#dP #dS{font-size:13.5px;margin-bottom:8px}
    @media(min-width:900px){#dP{left:auto;right:16px;top:70px;bottom:auto;width:360px;max-height:calc(100vh - 90px);border:1px solid #3b6a9c;border-radius:12px}}`;
  document.head.append(css);
  const mk = (id, h, l) => { const b = document.createElement('button'); b.id = id; b.className = 'dB'; b.innerHTML = `<i>${h}</i>`; b.setAttribute('aria-label', l); return b; };
  const P = document.createElement('div'), M = document.createElement('div'), B = mk('dG', '⚙', 'Настройки демо'), Q = mk('dQ', '↻', 'Повторить показ'); P.id = 'dP'; M.id = 'dM'; B.style.cssText = 'right:2px;top:2px'; Q.style.cssText = 'right:46px;top:2px'; document.body.append(M, P, Q, B);
  const sec = (t, d, k, O, c) => `<h4>${t}</h4><p>${d}</p><div class="r${c ? ' c' : ''}">${O.map(([x, n, s]) => `<button data-k="${k}" data-x="${x}">${n}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
  P.innerHTML = '<div class="hd"><span>Демо 148</span><span class="r"><button data-a="rep">↻ Повторить</button><button data-a="hide">Скрыть</button></span></div><p>Коснитесь значка, затем его описания — или потяните значок вниз. Ещё одно касание — картинка вернётся. «Повторить» сам покажет и вернёт последний предмет, панель на это время спрячется.</p>'
    + sec('1. Движение назад', 'С какой скоростью картинка едет к значку. Время одно и то же, меняется разгон и торможение.', 'ease', [['fast', 'Быстрый старт', 'Уходит сразу и быстро, к концу мягко притормаживает. Это вариант с раскадровки'], ['even', 'Ровно', 'Почти одинаковая скорость всю дорогу, притормаживает только у самого значка'], ['soft', 'Плавно', 'Мягко трогается, разгоняется и мягко садится'], ['out', 'Как вылет', 'Очень резкий уход, потом долго доезжает: та же кривая, что при вылете вперёд'], ['old', 'Как сейчас в приложении', 'Для сравнения: картинка по дороге тускнеет, потом значок вспыхивает. Пункты 3 и 4 на него не действуют']], 1)
    + sec('2. Время возврата', 'Сколько длится вся дорога назад. Сейчас в приложении 0,5 с.', 'ms', [[400, '0,4 с'], [500, '0,5 с'], [600, '0,6 с'], [750, '0,75 с']])
    + sec('3. Сколько разгорается свет вокруг значка', 'Касается значков, которые светятся в панели: Доспех, Колокол, Предел и любой значок с открытым описанием.', 'glow', [[0, 'Сразу'], [500, '0,5 с'], [750, '0,75 с'], [1000, '1 с']])
    + sec('4. Когда свет начинает разгораться', 'К времени из пункта 3.', 'near', [['after', 'После посадки', 'Картинка села на место, потом пошёл свет'], ['near', 'На подлёте', 'Свет проступает в последней трети пути и догорает уже на месте']], 1)
    + sec('Какие предметы показать', 'Меняет набор в «Активных эффектах».', 'st', [['on', 'Действуют', 'Амулет Воли, Доспех, Договор, Предел, Колокол'], ['wait', 'Ожидают', 'Договор, Колокол, Руна Освобождения, Бремя Аномалии'], ['sup', 'Подавлены', 'Амулет Воли, Доспех, титул, Руна Защиты']], 1)
    + sec('Скорость просмотра', 'Только для проверки: чтобы рассмотреть посадку. В сборку не входит.', 'slow', [[1, 'Обычная'], [4, 'Замедлить в 4 раза']])
    + '<h4>Оформление</h4><div class="r" style="margin-top:6px"><button data-t="system">Система</button><button data-t="classic">Классика</button></div><h4>Сборка</h4><div id="dS"></div><div class="r"><button data-a="copy">Скопировать сборку</button></div>';
  const N = { fast: '«Быстрый старт»', even: '«Ровно»', soft: '«Плавно»', out: '«Как вылет»', old: '«Как сейчас»' }, theme = () => isSysTheme() ? 'system' : 'classic';
  const build = () => `Сборка 148 — движение ${N[G.ease]}, ${rus(G.ms / 1000)} с; свет ${G.glow ? `разгорается ${rus(G.glow / 1000)} с` : 'сразу'}, ${G.near === 'near' ? 'на подлёте' : 'после посадки'}${stat ? `; последний возврат ${G.slow > 1 ? '(замедлен) ' : ''}${stat}` : ''}`;
  function mark() { P.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('s', String(G[b.dataset.k]) === b.dataset.x)); P.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('s', b.dataset.t === theme())); B.classList.toggle('on', P.classList.contains('on')); $('#dS').textContent = build(); M.textContent = stat ? 'Возврат: ' + stat : ''; M.classList.toggle('bad', bad); }
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || auto) return; e.stopPropagation(); const { a, k, x, t } = b.dataset;
    if (a === 'hide') P.classList.remove('on'); else if (a === 'rep') { repeat(); return; }
    else if (a === 'copy') { const s = build(), ok = () => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать сборку'; }, 1500); }, man = () => { const q = document.createElement('textarea'); q.value = s; document.body.append(q); q.select(); document.execCommand('copy'); q.remove(); ok(); }; navigator.clipboard ? navigator.clipboard.writeText(s).then(ok, man) : man(); }
    else if (t) { if (t !== theme()) { setTheme(t); setTimeout(() => { render(); mark(); }, 700); } }
    else if (k) { G[k] = /^(ms|glow|slow)$/.test(k) ? +x : x; stat = ''; bad = false; apply(); if (k === 'st') { last = 0; render(); } }
    mark();
  });
  Q.addEventListener('click', repeat);
  let dr = null; B.addEventListener('pointerdown', e => { const r = B.getBoundingClientRect(); dr = { x: e.clientX - r.left, y: e.clientY - r.top, sx: e.clientX, sy: e.clientY }; try { B.setPointerCapture(e.pointerId); } catch (x) {} });
  B.addEventListener('pointermove', e => { if (!dr) return; if (!dr.mv && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 10) return; dr.mv = true; const x = Math.max(44, Math.min(innerWidth - 44, e.clientX - dr.x)), y = Math.max(0, Math.min(innerHeight - 44, e.clientY - dr.y)); [[B, x], [Q, x - 44]].forEach(([q, l]) => { q.style.right = 'auto'; q.style.left = l + 'px'; q.style.top = y + 'px'; }); });
  B.addEventListener('pointerup', () => { const d = dr; dr = null; if (d && !d.mv && !auto) { P.classList.toggle('on'); mark(); } }); B.addEventListener('pointercancel', () => { dr = null; });
  render(); mark(); window.DEMO = { G, apply, repeat, build, SETS, render: () => { last = 0; render(); }, pick: i => { last = i; } };
})();
