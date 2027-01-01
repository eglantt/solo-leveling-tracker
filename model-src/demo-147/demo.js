// Демо 147b — разделы Инвентаря (аккордеон). Настоящее приложение 9.2.17, память своя; Инвентарь после сборки раскладывается по разделам здесь.
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {};
  const G = { one: 'many', look: 'rowpics', fx: 'shift', sp: .8, st: 'off', re: 'all', mv: 'max' }, $ = s => document.querySelector(s), rus = x => String(x).replace('.', ',');
  const ov = document.getElementById('invOverlay'), cont = document.getElementById('invContent'), body = () => cont.parentElement;
  let open = new Set(), last = '', busy = [], stat = '', res = {}, done = null, run = false;
  const FULL = { level: 80, dailyTargetLevel: 80, credits: 42000, titlesUnlocked: ['Пробужденный', 'Целеустремлённый', 'Бегущий', 'Марафонец', 'Неутомимый', 'Торговец Врат'], activeTitle: 'Марафонец', inventory: Object.keys(ARTEFACTS), equippedArtifacts: ['crystal_speed', 'amulet_will', 'sphere_growth', 'seal_limit'], boxes: { box_basalt: 7, box_onyx: 6, box_obsidian: 2, box_dark_quartz: 1 }, keys: { key_scarlet: 1, key_crimson: 1 }, consumables: { bone_bead: 3, stone_reckoning: 1, potion_growth: 4, potion_restoration: 3, rune_protection: 3, rune_stability: 2, rune_freedom: 1, rune_cleansing: 2, shard_limit: 5, scroll_contract: 2, scroll_focus: 1, scroll_exclusion: 2 } };
  const NEW = { level: 4, dailyTargetLevel: 4, credits: 700, titlesUnlocked: ['Новичок'], activeTitle: 'Новичок', inventory: [], equippedArtifacts: [null, null, null, null], boxes: { box_basalt: 2 }, keys: {}, consumables: { rune_cleansing: 1, potion_growth: 1 } };
  function preset(full) {
    Object.assign(data, JSON.parse(JSON.stringify(full ? FULL : NEW)), { rulesAcknowledged: true, playerName: 'Игрок', giftNy: 2099, soundEnabled: true, notificationsEnabled: true, activeScroll: null, pendingScroll: null, curseActiveToday: false, pendingCurse: false, insurance: false, insuranceSourceId: null, streakShield: false, expBoostToday: 0, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS) });
    data.gear = gearClean(full ? { have: [...GEAR_ARMOR], on: [...GEAR_ARMOR], v: 1 } : {}); data.dailyNotices.morning = true; G.set = full ? 'full' : 'new'; open = new Set(); last = '';
  }

  const css = document.createElement('style'); css.textContent = `
    :is(#invOverlay,[data-gid="invOverlay"]) .status-window{height:90vh}body.theme-sys :is(#invOverlay,[data-gid="invOverlay"]) .sf-win.mwin{height:auto}body.theme-sys :is(#invOverlay,[data-gid="invOverlay"]) .sf-win.mwin>.sf-content{height:92vh}
    :is(#invOverlay,[data-gid="invOverlay"]) .status-body{flex:1 1 auto;min-height:0;overflow-anchor:none}
    .acC{position:relative}.acS{position:relative}.acB{position:relative}.acS:not(.op)>.acB{display:none}.acS.gone>.acB{display:block;position:absolute;left:0;right:0;pointer-events:none;z-index:0}
    .acH{cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;position:relative;z-index:2;box-sizing:border-box;min-height:44px;font-family:'Exo 2',sans-serif}
    .acH .nm{white-space:nowrap}.acH .ct{font-family:'Orbitron','Exo 2',sans-serif;font-size:.8rem;letter-spacing:0;color:#9fd8ff;order:4}.acH .ar{order:5;flex:0 0 14px;width:14px;height:14px;transition:transform var(--acT,.3s) ease}.acS.op>.acH .ar{transform:rotate(180deg)}
    .acH .th{order:2;display:flex;gap:5px;margin-left:auto}.acH .th img{width:24px;height:24px;object-fit:contain;display:block}
    .acS.em>.acH{opacity:.4;cursor:default}.acS.em>.acH .ar{display:none}.acS.em>.acH .ct{font-family:'Exo 2 Text','Exo 2',sans-serif;text-transform:none;font-size:.85rem}
    /* строка */
    .L-row .acH{margin:0!important;display:flex!important;align-items:center;gap:9px}.L-row .acS{margin-bottom:2px}.L-row .acH::after{order:1}.L-row:not(.pc) .acH .th{display:none}.L-row.pc .acH::after{margin-right:2px}body:not(.theme-sys) .L-row .acH .nm{flex:1}.L-row .acB{padding-top:6px}
    /* плашка */
    .L-plate .acH,.L-pics .acH{margin:0!important;display:flex!important;align-items:center;gap:10px;padding:0 12px!important;min-height:52px}.L-plate .acS,.L-pics .acS{margin-bottom:8px}.L-plate .acH::after,.L-pics .acH::after{display:none!important}.L-plate .acH .nm{flex:1}.L-plate .acH .th{display:none}.L-plate .acB,.L-pics .acB{padding-top:8px}
    body:not(.theme-sys) :is(.L-plate,.L-pics) .acH{border:1px solid rgba(0,170,255,.3)!important;border-radius:8px;background:#04101f}body:not(.theme-sys) :is(.L-plate,.L-pics) .acS.op>.acH{border-color:#40c0ff!important;background:#07203a}
    body.theme-sys :is(.L-plate,.L-pics) .acH{border:1px solid rgba(190,225,255,.38)!important;background:#050d1b}body.theme-sys :is(.L-plate,.L-pics) .acS.op>.acH{border-color:rgba(225,242,255,.9)!important;background:#0a1d38}
    @media(max-width:379px){.L-row.pc .acH{gap:7px}.L-row.pc .acH .th{gap:3px}.L-row.pc .acH .th img{width:22px;height:22px}.L-pics .acH{gap:7px;padding:0 9px!important}.L-pics .acH .th{gap:3px}.L-pics .acH .th img{width:21px;height:21px}}
    /* заголовок остаётся сверху */
    .stk .acS.op>.acH{position:sticky;top:0;z-index:5}.stk.L-row .acS.op>.acH{background:#04101f}body.theme-sys .stk.L-row .acS.op>.acH{background:#060f1f}
    body.theme-sys .sf-win.mw-scroll.mw-top .status-body:has(.stk){-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 18px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 18px),transparent)}
    /* облегчённое движение: рамка стоит, пока разделы едут; «без размытия» — как в окне техники: живого размытия позади окна нет, главный экран не рисуется */
    .acP *,.acP *::before,.acP *::after{animation-play-state:paused!important}.acW{position:relative}
    body.nb :is(#invOverlay,[data-gid="invOverlay"]){-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:rgba(0,4,12,.82)!important}body.nb .system-container{visibility:hidden!important}
    /* управление демо: только в верхнем зазоре над окном */
    #dG{position:fixed;z-index:99990;right:4px;top:0;width:48px;height:44px;border:0;background:none;padding:0;touch-action:none;cursor:pointer}#dG i{position:absolute;right:2px;top:2px;width:32px;height:32px;border-radius:50%;background:#1b66a8;border:1px solid #bfe3ff;display:flex;align-items:center;justify-content:center;font:18px/1 system-ui;color:#fff;box-shadow:0 1px 6px #000}#dG.on i{background:#d9efff;color:#0a2a48}
    #dM{position:fixed;z-index:99980;left:6px;right:56px;top:3px;height:22px;display:flex;align-items:center;font:600 12px/1 system-ui,sans-serif;color:#a9e9c4;pointer-events:none;white-space:nowrap;text-shadow:0 0 3px #000,0 0 3px #000}#dM.bad{color:#ff8585}
    #dP{position:fixed;z-index:99985;left:0;right:0;bottom:0;max-height:58vh;overflow:auto;overscroll-behavior:contain;background:#070d19;border-top:1px solid #3b6a9c;border-radius:14px 14px 0 0;padding:0 12px calc(16px + env(safe-area-inset-bottom));display:none;font:15px/1.35 system-ui,sans-serif;color:#dce9f7}#dP.on{display:block}
    #dP .hd{position:sticky;top:0;background:#070d19;display:flex;align-items:center;justify-content:space-between;padding:10px 0 6px;z-index:2;font-weight:700}#dP h4{margin:12px 0 6px;font:600 14px system-ui,sans-serif;color:#9cc4ea}#dP .r{display:flex;flex-wrap:wrap;gap:6px}
    #dP button{font:600 14px/1.2 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;min-height:42px;padding:6px 11px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer;text-align:left}#dP button small{display:block;font:400 12.5px/1.3 system-ui;color:#a9c3dd;margin-top:2px}#dP button.s{background:#215a92;border-color:#8fc6ff}
    @media(min-width:900px){#dG{right:14px;top:10px}#dP{left:auto;right:16px;top:64px;bottom:auto;width:330px;max-height:calc(100vh - 84px);border:1px solid #3b6a9c;border-radius:12px}#dM{left:16px;top:16px;font-size:14px}}`;
  document.head.append(css);

  // ---- раскладка по разделам
  const AR = '<svg class="ar" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 4.5 7 10l5-5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const cards = b => [...b.querySelectorAll('.item-card')];
  function arrange() {
    const nodes = [...cont.childNodes], S = []; let cur = null;
    nodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('section-title')) { const s = document.createElement('div'); s.className = 'acS'; s.dataset.s = n.textContent.trim(); n.classList.add('acH'); n.setAttribute('role', 'button'); n.setAttribute('tabindex', '0'); const b = document.createElement('div'); b.className = 'acB'; s.append(n, b); S.push(s); cur = b; } else if (cur) cur.append(n); });
    cont.textContent = ''; cont.className = `acC ${G.look === 'rowpics' ? 'L-row pc' : 'L-' + G.look}${G.st === 'on' ? ' stk' : ''}`; cont.style.setProperty('--acT', (G.fx === 'now' ? .2 : G.sp) + 's'); cont.append(...S);
    S.forEach(s => {
      const h = s.firstChild, k = s.dataset.s, C = cards(s.lastChild);
      if (!C.length) { s.classList.add('em'); open.delete(k); if (last === k) last = [...open].pop() || ''; } if (open.has(k)) s.classList.add('op');
      h.innerHTML = `<span class="nm">${k}</span><span class="th">${C.slice(0, 4).map(c => { const i = c.querySelector('.item-icon img'); return i ? `<img alt="" src="${i.getAttribute('src')}">` : ''; }).join('')}</span><span class="ct">${C.length || 'пусто'}</span>${AR}`; h.setAttribute('aria-expanded', open.has(k));
    });
  }
  const secs = () => [...cont.children], byName = k => secs().find(s => s.dataset.s === k), sync = () => { if (SysTheme.syncScroll) SysTheme.syncScroll(ov); };
  const headTop = s => s.offsetTop;   // место заголовка в списке, без «липкости»
  const open0 = openInv; openInv = function () {
    const was = ov.style.display === 'flex', y = was ? body().scrollTop : 0; stop(); cont.style.minHeight = was ? cont.offsetHeight + 'px' : '';  open0.apply(this, arguments); arrange(); cont.style.minHeight = ''; sync();
    const s = last && byName(last); body().scrollTop = was ? y : s && open.has(last) ? headTop(s) : 0;
  };

  // ---- раскрытие: сначала всё построить и отрисовать первый кадр, потом двигать; только transform и прозрачность
  function stop() { busy.forEach(a => { try { a.cancel(); } catch (e) {} }); busy = []; ov.classList.remove('acP'); cont.querySelectorAll('.acW').forEach(w => w.replaceWith(...w.childNodes)); secs().forEach(s => { if (s.classList.contains('gone')) { s.classList.remove('gone'); s.lastChild.style.cssText = ''; } }); }
  function toggle(k) {
    const s = byName(k); if (!s || s.classList.contains('em')) return; const t0 = performance.now(); stop(); const sc = body(), V = sc.getBoundingClientRect(), H = secs(), y0 = H.map(x => x.firstChild.getBoundingClientRect().top), opening = !open.has(k), goes = H.filter(x => open.has(x.dataset.s) && (x === s || (opening && G.one === 'one'))), old = goes.map(x => [x, x.lastChild.getBoundingClientRect()]);
    goes.forEach(x => { open.delete(x.dataset.s); x.classList.remove('op'); x.firstChild.setAttribute('aria-expanded', false); }); if (opening) { open.add(k); s.classList.add('op'); s.firstChild.setAttribute('aria-expanded', true); last = k; } else if (last === k) last = [...open][0] || '';
    if (opening) sc.scrollTop = headTop(s); else { const at = y0[H.indexOf(s)] - V.top; sc.scrollTop = headTop(s) - at; }
    sync(); const fin = (n, gap) => report(n, gap, t0);
    if (G.fx === 'now') { requestAnimationFrame(() => requestAnimationFrame(() => fin(0, 0))); return; }
    const D = G.sp * 1000, E = 'cubic-bezier(.3,.05,.2,1)', A = [], add = (e, kf, o) => { const a = e.animate(kf, Object.assign({ duration: D, easing: E, fill: 'both' }, o)); a.pause(); A.push(a); };
    if (G.mv !== 'old') { light(s, H, y0, old, opening, V, D, add); ov.classList.add('acP'); } else {
    const vis = r => r.bottom > V.top - 40 && r.top < V.bottom + 40;
    let ride = 0;   // на сколько едет заголовок открываемого раздела — карточки едут вместе с ним
    H.forEach((x, i) => { const r = x.firstChild.getBoundingClientRect(), d = y0[i] - r.top; if (Math.abs(d) > .5 && (vis(r) || vis({ top: y0[i], bottom: y0[i] + r.height }))) { const c = Math.max(-V.height, Math.min(V.height, d)); if (x === s) ride = c; add(x.firstChild, [{ transform: `translateY(${c}px)` }, { transform: 'none' }]); } });
    old.forEach(([x, r]) => { const b = x.lastChild; x.classList.add('gone'); const p = x.getBoundingClientRect().top; b.style.top = (r.top - p) + 'px'; cards(b).forEach(c => { const q = c.getBoundingClientRect(); if (!vis(q)) c.style.visibility = 'hidden'; }); add(b, [{ opacity: 1 }, { opacity: 0 }], { duration: D / 3, easing: 'ease-out' }); });
    if (opening) {
      const b = s.lastChild, r = b.getBoundingClientRect(), h = Math.max(40, Math.min(r.height, V.bottom - r.top)), L = [...b.children].filter(c => { const q = c.getBoundingClientRect(); return q.top < V.bottom + 20; });
      if (G.fx === 'shift') L.forEach(c => { add(c, [{ transform: `translateY(${ride}px)` }, { transform: 'none' }]); add(c, [{ opacity: 0 }, { opacity: 1 }], { duration: D * .65, delay: D * .2, easing: 'ease-out' }); });
      else { add(b, [{ transform: `translateY(${ride}px)` }, { transform: 'none' }]); add(b, [{ clipPath: `inset(0 -10px ${r.height}px -10px)` }, { clipPath: `inset(0 -10px ${r.height - h}px -10px)` }]); L.forEach(c => add(c, [{ transform: `translateY(${-h * .35}px)` }, { transform: 'none' }])); }
    }
    }
    busy = A; const me = A; let n = 0, gap = 0, p = 0;
    requestAnimationFrame(() => requestAnimationFrame(t => { if (busy !== me) return; p = t; A.forEach(a => a.play()); const end = D * 1.05; const step = t2 => { if (busy !== me) return; n++; gap = Math.max(gap, t2 - p); p = t2; if (t2 - t < end) requestAnimationFrame(step); else { old.forEach(([x]) => cards(x.lastChild).forEach(c => { c.style.visibility = ''; })); stop(); fin(n, gap); } }; requestAnimationFrame(step); }));
  }
  // крупными кусками: 1) весь список едет разом, 2) всё, что ниже раздела, — одним куском, 3) карточки раздела проявляются одним куском
  function light(s, H, y0, old, opening, V, D, add) {
    const i = H.indexOf(s), cut = d => Math.max(-V.height, Math.min(V.height, d)), d = cut(y0[i] - s.firstChild.getBoundingClientRect().top), low = H.slice(i + 1);
    if (Math.abs(d) > .5) add(cont, [{ transform: `translateY(${d}px)` }, { transform: 'none' }]);
    if (low.length) { const y = low[0].firstChild.getBoundingClientRect().top, w = document.createElement('div'); w.className = 'acW'; low[0].before(w); w.append(...low); const q = cut(y0[i + 1] - y - d); if (Math.abs(q) > .5) add(w, [{ transform: `translateY(${q}px)` }, { transform: 'none' }]); }
    old.forEach(([x]) => { x.classList.add('gone'); x.lastChild.style.top = x.firstChild.offsetHeight + 'px'; add(x.lastChild, [{ opacity: 1 }, { opacity: 0 }], { duration: D / 3, easing: 'ease-out' }); });
    if (opening) add(s.lastChild, [{ opacity: 0 }, { opacity: 1 }], { duration: D * .65, delay: D * .2, easing: 'ease-out' });
  }
  function report(n, gap, t0) { const bad = gap > 50, m = $('#dM'); stat = n ? `кадров ${n}, самая долгая заминка ${Math.round(gap)} мс` : 'без движения'; m.textContent = stat[0].toUpperCase() + stat.slice(1); m.classList.toggle('bad', bad); mark(); if (done) done({ n, gap }); }
  cont.addEventListener('click', e => { const h = e.target.closest('.acH'); if (h && !run) toggle(h.parentElement.dataset.s); });
  cont.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('acH')) { e.preventDefault(); toggle(e.target.parentElement.dataset.s); } });

  // ---- «Прогнать замер»: закрыть всё и открыть разделы по очереди, запомнить худшую заминку
  const wait = ms => new Promise(z => setTimeout(z, ms));
  const still = ms => new Promise(z => { let n = 0, p = 0, g = 0, t0 = 0; const f = t => { if (!t0) t0 = p = t; else { n++; g = Math.max(g, t - p); p = t; } if (t - t0 < ms) requestAnimationFrame(f); else z({ fps: Math.round(n * 1000 / (t - t0)), gap: Math.round(g) }); }; requestAnimationFrame(f); });
  async function measure() {
    if (run) return; run = true; P.classList.remove('on'); mark(); const keep = G.mv, m = $('#dM'), say = t => { m.textContent = t; m.classList.remove('bad'); }; res = {}; if (ov.style.display !== 'flex') { openInv(); await wait(900); }
    for (const v of ['old', 'big', 'max']) {
      setMv(v); stop(); open = new Set(); last = ''; openInv(); body().scrollTop = 0; await wait(700); say(`Замер: ${N.mv[v]}, покой`); const rest = await still(1500); let sum = 0, cnt = 0, gap = 0, at = '';
      for (const k of secs().filter(x => !x.classList.contains('em')).map(x => x.dataset.s)) { const o = await new Promise(z => { done = z; toggle(k); setTimeout(() => z(null), G.sp * 1000 + 2500); }); done = null; if (o) { sum += o.n; cnt++; if (o.gap > gap) { gap = o.gap; at = k; } } await wait(350); }
      res[v] = { fps: Math.round(sum / (Math.max(1, cnt) * G.sp * 1.05)), gap: Math.round(gap), at, rest: rest.fps };
    }
    setMv(keep); run = false; say('Замер готов: ⚙ → результаты'); mark(); P.classList.add('on'); P.scrollTop = 0; mark();
  }
  function setMv(v) { G.mv = v; document.body.classList.toggle('nb', v === 'max'); }

  // ---- панель
  const P = document.createElement('div'), B = document.createElement('button'), M = document.createElement('div'); P.id = 'dP'; B.id = 'dG'; M.id = 'dM'; B.setAttribute('aria-label', 'Настройки демо'); B.innerHTML = '<i>⚙</i>'; M.textContent = 'Касание заголовка — раскрыть раздел'; document.body.append(M, P, B);
  const row = (t, k, O) => `<h4>${t}</h4><div class="r">${O.map(([x, n, d]) => `<button data-k="${k}" data-x="${x}">${n}${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>`;
  P.innerHTML = '<div class="hd"><span>Настройки</span><button data-a="hide">Скрыть</button></div>'
    + '<h4>Замер</h4><div class="r"><button data-a="run">Прогнать замер<small>сам проверит все три способа, около 35 с, экран не трогать</small></button></div><div id="dR" style="margin-top:8px;font-size:14px"></div>'
    + row('Как двигается', 'mv', [['old', 'Как раньше', 'каждый заголовок и карточка по отдельности'], ['big', 'Крупными кусками', 'рамка на это время замирает'], ['max', 'Крупными кусками, без размытия позади', 'фон за окном темнее и не размыт']]) + row('Скорость раскрытия', 'sp', [.4, .6, .8, 1, 1.3].map(x => [x, rus(x) + ' с']))
    + '<h4>Проверка</h4><div class="r"><button data-a="re">Закрыть и открыть Инвентарь</button></div><h4>Игрок</h4><div class="r"><button data-a="full">Развитый</button><button data-a="new">Новичок</button></div><h4>Оформление</h4><div class="r"><button data-t="system">Система</button><button data-t="classic">Классика</button></div><h4>Сборка</h4><div id="dS" style="font-size:13.5px;margin-bottom:8px"></div><div class="r"><button data-a="copy">Скопировать сборку</button></div>';
  const N = { mv: { old: 'как раньше', big: 'крупными кусками', max: 'крупными кусками без размытия' } }, line = v => { const q = res[v]; return q ? `${N.mv[v]}: ${q.fps} к/с, заминка ${q.gap} мс (${q.at}), в покое ${q.rest}` : ''; };
  const build = () => `Сборка 147b — движение: ${N.mv[G.mv]}, ${rus(G.sp)} с; ${isSysTheme() ? 'Система' : 'Классика'}, ширина ${innerWidth}; ${res.max ? 'замер — ' + ['old', 'big', 'max'].map(line).join('; ') : 'замер не прогонялся'}`;
  function mark() { P.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('s', String(G[b.dataset.k]) === b.dataset.x)); P.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('s', (isSysTheme() ? 'system' : 'classic') === b.dataset.t)); P.querySelectorAll('[data-a=full],[data-a=new]').forEach(b => b.classList.toggle('s', b.dataset.a === G.set)); B.classList.toggle('on', P.classList.contains('on')); $('#dS').textContent = build(); $('#dR').innerHTML = ['old', 'big', 'max'].map(v => res[v] ? `<div>${line(v)[0].toUpperCase() + line(v).slice(1)}</div>` : '').join(''); }
  function restyle() { const y = body().scrollTop; openInv(); body().scrollTop = y; }
  function player(full) { res = {}; closeInv(); preset(full); render(); openInv(); }
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const { a, k, x, t } = b.dataset;
    if (a === 'hide') P.classList.remove('on'); else if (a === 'run') measure(); else if (a === 're') { closeInv(); setTimeout(openInv, 700); } else if (a === 'full' || a === 'new') player(a === 'full');
    else if (a === 'copy') { const s = build(), ok = () => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать сборку'; }, 1500); }, man = () => { const q = document.createElement('textarea'); q.value = s; document.body.append(q); q.select(); document.execCommand('copy'); q.remove(); ok(); }; navigator.clipboard ? navigator.clipboard.writeText(s).then(ok, man) : man(); }
    else if (t) { if ((isSysTheme() ? 'system' : 'classic') !== t) { res = {}; closeInv(); setTimeout(() => { setTheme(t); setTimeout(() => { render(); openInv(); mark(); }, 500); }, 450); } }
    else if (k) { if (k === 'mv') setMv(x); else { G[k] = +x; res = {}; } stat = ''; }
    mark();
  });
  // ⚙: касание — панель, можно отвести пальцем
  let dr = null; B.addEventListener('pointerdown', e => { const r = B.getBoundingClientRect(); dr = { x: e.clientX - r.left, y: e.clientY - r.top, sx: e.clientX, sy: e.clientY, mv: false }; try { B.setPointerCapture(e.pointerId); } catch (x) {} });
  B.addEventListener('pointermove', e => { if (!dr) return; if (!dr.mv && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 10) return; dr.mv = true; B.style.right = 'auto'; B.style.left = Math.max(0, Math.min(innerWidth - 48, e.clientX - dr.x)) + 'px'; B.style.top = Math.max(0, Math.min(innerHeight - 44, e.clientY - dr.y)) + 'px'; });
  B.addEventListener('pointerup', () => { const d = dr; dr = null; if (d && !d.mv) { P.classList.toggle('on'); mark(); } }); B.addEventListener('pointercancel', () => { dr = null; });

  document.querySelectorAll('.status-overlay').forEach(e => { e.style.display = 'none'; }); preset(true); render(); openInv(); setMv(G.mv); mark(); window.DEMO = { setMv, res: () => res, G, toggle, measure, open: () => [...open], build, restyle, player, mark, stat: () => stat };
})();
