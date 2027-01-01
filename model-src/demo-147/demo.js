// Демо 147c — готовый код версии 9.2.18 (разделы — в самом приложении); здесь только панель и замер. Память своя.
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {};
  const $ = s => document.querySelector(s), wait = ms => new Promise(z => setTimeout(z, ms)), TH = { system: 'Система', classic: 'Классика' }, WN = { inv: 'Инвентарь', cat: 'Каталог' };
  const FULL = { level: 80, dailyTargetLevel: 80, credits: 42000, titlesUnlocked: ['Пробужденный', 'Целеустремлённый', 'Бегущий', 'Стремительный', 'Неутомимый', 'Торговец Врат'], activeTitle: 'Стремительный', inventory: Object.keys(ARTEFACTS), equippedArtifacts: ['crystal_speed', 'amulet_will', 'sphere_growth', 'seal_limit'], boxes: { box_basalt: 7, box_onyx: 6, box_obsidian: 2, box_dark_quartz: 1 }, keys: { key_scarlet: 1, key_crimson: 1 }, consumables: { bone_bead: 3, stone_reckoning: 1, potion_growth: 4, potion_restoration: 3, rune_protection: 3, rune_stability: 2, rune_freedom: 1, rune_cleansing: 2, shard_limit: 5, scroll_contract: 2, scroll_focus: 1, scroll_exclusion: 2 } };
  Object.assign(data, JSON.parse(JSON.stringify(FULL)), { rulesAcknowledged: true, playerName: 'Игрок', giftNy: 2099, soundEnabled: true, notificationsEnabled: true, activeScroll: null, pendingScroll: null, curseActiveToday: false, pendingCurse: false, insurance: false, insuranceSourceId: null, streakShield: false, expBoostToday: 0, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS) });
  data.gear = gearClean({ have: [...GEAR_ARMOR], on: [...GEAR_ARMOR], v: 1 }); data.dailyNotices.morning = true;
  const css = document.createElement('style'); css.textContent = `
    /* управление демо: только в верхнем зазоре над окном */
    #dG{position:fixed;z-index:99990;right:4px;top:0;width:48px;height:44px;border:0;background:none;padding:0;touch-action:none;cursor:pointer}#dG i{position:absolute;right:2px;top:2px;width:32px;height:32px;border-radius:50%;background:#1b66a8;border:1px solid #bfe3ff;display:flex;align-items:center;justify-content:center;font:18px/1 system-ui;color:#fff;box-shadow:0 1px 6px #000}#dG.on i{background:#d9efff;color:#0a2a48}
    #dM{position:fixed;z-index:99980;left:6px;right:56px;top:3px;height:22px;display:flex;align-items:center;font:600 12px/1 system-ui,sans-serif;color:#a9e9c4;pointer-events:none;white-space:nowrap;text-shadow:0 0 3px #000,0 0 3px #000}#dM.bad{color:#ff8585}
    #dP{position:fixed;z-index:99985;left:0;right:0;bottom:0;max-height:58vh;overflow:auto;overscroll-behavior:contain;background:#070d19;border-top:1px solid #3b6a9c;border-radius:14px 14px 0 0;padding:0 12px calc(16px + env(safe-area-inset-bottom));display:none;font:15px/1.35 system-ui,sans-serif;color:#dce9f7}#dP.on{display:block}
    #dP .hd{position:sticky;top:0;background:#070d19;display:flex;align-items:center;justify-content:space-between;padding:10px 0 6px;z-index:2;font-weight:700}#dP h4{margin:12px 0 6px;font:600 14px system-ui,sans-serif;color:#9cc4ea}#dP .r{display:flex;flex-wrap:wrap;gap:6px}
    #dP button{font:600 14px/1.2 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;min-height:42px;padding:6px 11px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer;text-align:left}#dP button small{display:block;font:400 12.5px/1.3 system-ui;color:#a9c3dd;margin-top:2px}#dR table{border-collapse:collapse;width:100%;font-size:13.5px}#dR td,#dR th{padding:4px 3px;text-align:center;border-bottom:1px solid #223a57;font-weight:400}#dR th{color:#9cc4ea}#dR td:first-child{text-align:left}#dR b{color:#ff8585;font-weight:700}#dP button.s{background:#215a92;border-color:#8fc6ff}
    @media(min-width:900px){#dG{right:14px;top:10px}#dP{left:auto;right:16px;top:64px;bottom:auto;width:330px;max-height:calc(100vh - 84px);border:1px solid #3b6a9c;border-radius:12px}#dM{left:16px;top:16px;font-size:14px}}`;
  document.head.append(css);
  let cur = 'inv', run = false, res = {};
  const shut = () => { ['invOverlay', 'fullCatalogOverlay', 'sysToolsOverlay', 'itemPreviewOverlay'].forEach(i => { document.getElementById(i).style.display = 'none'; }); };
  function show(k) { shut(); cur = k; if (k === 'inv') openInv(); else { document.getElementById('sysToolsOverlay').style.display = 'flex'; openFullCatalog(); } mark(); }
  const theme = () => isSysTheme() ? 'system' : 'classic', th = async t => { if (theme() === t) return; shut(); await wait(700); setTheme(t); await wait(700); render(); };
  // счёт кадров, пока условие верно
  const count = (on, max) => new Promise(z => { let n = 0, g = 0, p = 0, t0 = 0; const T = performance.now(), f = t => { if (on(t)) { if (!p) { p = t0 = t; } else { n++; g = Math.max(g, t - p); p = t; } } else if (p) return z({ n, ms: p - t0, gap: g }); if (performance.now() - T > max) return z(p ? { n, ms: p - t0, gap: g } : null); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const say = t => { $('#dM').textContent = t; };
  async function part(k, t) {
    const w = Acc.W[k], sc = () => document.getElementById(w.c).parentElement, names = () => [...document.querySelectorAll(`#${w.c} .acS:not(.em)`)].map(s => s.dataset.s), L = `${TH[t]}, ${WN[k]}`, r = {};
    w.open.clear(); show(k); await wait(1100); say(`Замер: ${L} — покой`); let T = performance.now(); r.rest = await count(() => performance.now() - T < 1300, 1400);
    const many = async (list, word) => { let n = 0, ms = 0, gap = 0, at = ''; for (const s of list) { say(`Замер: ${L} — ${word}`); const c = count(() => w.st === 2, 2500); Acc.toggle(k, s); const q = await c; if (q) { n += q.n; ms += q.ms; if (q.gap > gap) { gap = q.gap; at = s; } } await wait(220); } return { n, ms, gap, at }; };
    r.open = await many(names(), 'раскрытие'); say(`Замер: ${L} — прокрутка`); const e = sc(), max = Math.min(e.scrollHeight - e.clientHeight, 9000); e.scrollTop = 0; await wait(300); T = performance.now();
    const tick = () => { const q = (performance.now() - T) / 2600; if (q < 1) { e.scrollTop = max * (q < .5 ? 2 * q : 2 - 2 * q); requestAnimationFrame(tick); } }; requestAnimationFrame(tick); r.scroll = await count(() => performance.now() - T < 2600, 2700);
    r.close = await many(names().reverse(), 'закрытие'); w.open.clear(); return r;
  }
  async function measure() {
    if (run) return; run = true; P.classList.remove('on'); mark(); const t0 = theme(), k0 = cur; res = {};
    for (const t of ['system', 'classic']) { await th(t); for (const k of ['inv', 'cat']) res[t + k] = await part(k, t); }
    await th(t0); show(k0); run = false; say('Замер готов'); P.classList.add('on'); P.scrollTop = 0; mark();
  }
  const KS = [['rest', 'покой'], ['open', 'раскрытие'], ['close', 'закрытие'], ['scroll', 'прокрутка']], fps = q => q && q.ms ? Math.round(q.n * 1000 / q.ms) : 0, each = f => ['system', 'classic'].map(t => ['inv', 'cat'].map(k => res[t + k] ? f(t, k, res[t + k]) : '').filter(Boolean)).flat();
  const text = () => `Замер 147c, ширина ${innerWidth} — ` + (each((t, k, r) => `${TH[t]}, ${WN[k]}: ` + KS.map(([q, n]) => `${n} ${fps(r[q])} к/с${q === 'rest' ? '' : `, заминка ${Math.round(r[q].gap)} мс${r[q].at ? ` (${r[q].at})` : ''}`}`).join('; ')).join('. ') || 'не прогонялся');
  const cell = (r, q) => { const f = fps(r[q]), g = Math.round(r[q].gap), a = f < 45 ? `<b>${f}</b>` : f; return q === 'rest' ? a : `${a}<br>${g > 50 ? `<b>${g} мс</b>` : g + ' мс'}`; };
  const P = document.createElement('div'), B = document.createElement('button'), M = document.createElement('div'); P.id = 'dP'; B.id = 'dG'; M.id = 'dM'; B.setAttribute('aria-label', 'Настройки демо'); B.innerHTML = '<i>⚙</i>'; M.textContent = 'Касание заголовка — раскрыть раздел'; document.body.append(M, P, B);
  P.innerHTML = '<div class="hd"><span>Демо 147c</span><button data-a="hide">Скрыть</button></div><div class="r"><button data-a="run">Прогнать замер<small>оба окна в обеих темах, около двух минут, экран не трогать</small></button><button data-a="copy">Скопировать замер</button></div><div id="dR" style="margin-top:10px"></div><h4>Окно</h4><div class="r"><button data-w="inv">Инвентарь</button><button data-w="cat">Каталог Длани</button></div><h4>Оформление</h4><div class="r"><button data-t="system">Система</button><button data-t="classic">Классика</button></div>';
  function mark() { P.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('s', b.dataset.w === cur)); P.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('s', b.dataset.t === theme())); B.classList.toggle('on', P.classList.contains('on'));
    const R = each((t, k, r) => `<tr><td>${TH[t]}, ${WN[k]}</td>${KS.map(([q]) => `<td>${cell(r, q)}</td>`).join('')}</tr>`).join(''); $('#dR').innerHTML = R ? `<table><tr><th>кадров в секунду и заминка</th>${KS.map(x => `<th>${x[1]}</th>`).join('')}</tr>${R}</table>` : ''; }
  P.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || run) return; e.stopPropagation(); const { a, w, t } = b.dataset;
    if (a === 'hide') P.classList.remove('on'); else if (a === 'run') measure(); else if (w) show(w); else if (t) { await th(t); show(cur); }
    else if (a === 'copy') { const s = text(), ok = () => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать замер'; }, 1500); }, man = () => { const q = document.createElement('textarea'); q.value = s; document.body.append(q); q.select(); document.execCommand('copy'); q.remove(); ok(); }; navigator.clipboard ? navigator.clipboard.writeText(s).then(ok, man) : man(); }
    mark();
  });
  // ⚙: касание — панель, можно отвести пальцем
  let dr = null; B.addEventListener('pointerdown', e => { const r = B.getBoundingClientRect(); dr = { x: e.clientX - r.left, y: e.clientY - r.top, sx: e.clientX, sy: e.clientY, mv: false }; try { B.setPointerCapture(e.pointerId); } catch (x) {} });
  B.addEventListener('pointermove', e => { if (!dr) return; if (!dr.mv && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 10) return; dr.mv = true; B.style.right = 'auto'; B.style.left = Math.max(0, Math.min(innerWidth - 48, e.clientX - dr.x)) + 'px'; B.style.top = Math.max(0, Math.min(innerHeight - 44, e.clientY - dr.y)) + 'px'; });
  B.addEventListener('pointerup', () => { const d = dr; dr = null; if (d && !d.mv && !run) { P.classList.toggle('on'); mark(); } }); B.addEventListener('pointercancel', () => { dr = null; });

  document.querySelectorAll('.status-overlay').forEach(e => { e.style.display = 'none'; }); render(); show('inv'); window.DEMO = { show, th, measure, text, res: () => res, run: () => run };
})();
