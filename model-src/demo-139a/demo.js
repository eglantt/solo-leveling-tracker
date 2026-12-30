// Демо 139a: управление. Всё остальное — настоящее приложение 9.1.1 (память отдельная, в сеть не ходит).
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; ekClose = () => {}; try { playSound = playSound; } catch (e) {}
  const paint0 = ekPaint; let firstRv = false, firstZ = false; const NEW = () => ['i2', 'g2', 'gi'].includes(DM.fx);
  const res0 = ekRes; ekRes = function (on) { const was = ekEl('ekZ').classList.contains('on'); res0(on); if (on && !was && firstZ && !Ek.mute && NEW()) { firstZ = false; ekEl('ekZ').classList.add('fxnow'); Ek.lz = rowGo('ekZ', null, { nm: 'Теневой меч', n: 'РЕЗОНАНС' }, DM.fx, 'sword').then(() => ekEl('ekZ').classList.remove('fxnow')); } };
  ekPaint = function () {
    paint0(); const now = readLine(), was = LN; LN = now;
    if (!was || Ek.mute || (was.nm === now.nm && was.n === now.n)) return;
    if (was.nm === now.nm) return;   // меняется только число — как сейчас
    const mode = now.n === '' && firstRv ? DM.fx : DM.rep; if (now.n === '') firstRv = false;
    Ek.ln = rowGo('ekS', was, now, mode, 'chest');
  };
  ekName = function () { clearTimeout((Ek.tm || {}).hold); if (!Ek.hold) return; Ek.hold = false; ekPaint(); const T = Ek.tell; if (T && (T.r || T.z) && !gearRes()) Promise.resolve(Ek.ln).then(() => { if (Ek.tell === T) ekLater('tell', DM.pause, ekTell); }); };
  ekEv = function (n) { const T = Ek.tell || {}; if (n === 'full') ekLater('hold', firstRv && NEW() ? 700 : 1500, ekName);
    if (n === 'resHit' && (T.r || T.z)) { const t = Ek.tell; Promise.all([Ek.ln, new Promise(r => setTimeout(r, 1300))]).then(() => Ek.lz).then(() => { if (Ek.tell === t) ekLater('tell', DM.pause, ekTell); }); } };
  const clearN = () => { notificationQueue.length = 0; document.querySelectorAll('.sys-notice, .system-popup').forEach(e => { e.click(); setTimeout(() => e.remove(), 350); }); };
  const A4 = ['armor_pauldrons', 'armor_greaves', 'armor_bracers', 'armor_breastplate'], SW = () => DM.sword ? ['sword_shadow'] : [];
  let runT = 0;
  function reset(first) { clearTimeout(runT); Object.values(Ek.tm || {}).forEach(clearTimeout); Ek.tell = null; Ek.hold = false; firstZ = false; ['ekS', 'ekZ'].forEach(i => { TOK[i] = (TOK[i] || 0) + 1; ekEl(i).querySelectorAll('.fxl').forEach(e => e.remove()); ekEl(i).classList.remove('fxh', 'fxnow'); }); Ek.lz = null; clearN();
    data.gear = gearClean({ have: GEAR_IDS, on: A4.concat(SW()), v: 1, r: first ? 0 : 1, z: first ? 0 : 1 }); EkSound.resStop && EkSound.resStop(); Ek.sc.set(ekMask(), DM.sword); ekRes(false); Ek.sel = 'armor_helmet'; Ek.mute = true; ekPaint(); Ek.mute = false; }
  function run(first) { panel(false); reset(first); runT = setTimeout(() => { firstRv = firstZ = first; ekToggle(); }, 700); }
  function swordOn(first) { panel(false); reset(false); data.gear = gearClean({ have: GEAR_IDS, on: A4.concat('armor_helmet'), v: 1, r: 1, z: first ? 0 : 1 }); Ek.sc.set(ekMask(), false); Ek.sel = 'sword_shadow'; Ek.mute = true; ekPaint(); Ek.mute = false; runT = setTimeout(() => { firstZ = first; ekToggle(); }, 700); }
  function swordOff() { panel(false); reset(false); data.gear = gearClean({ have: GEAR_IDS, on: GEAR_IDS, v: 1, r: 1, z: 1 }); Ek.sc.set(ekMask(), true); Ek.sel = 'sword_shadow'; Ek.mute = true; ekRes(true); ekPaint(); Ek.mute = false; runT = setTimeout(ekToggle, 700); }
  function off() { panel(false); if (!gearFull()) { reset(false); data.gear = gearClean({ have: GEAR_IDS, on: A4.concat('armor_helmet', SW()), v: 1, r: 1, z: 1 }); Ek.sc.set(ekMask(), DM.sword); Ek.mute = true; ekPaint(); Ek.mute = false; } clearTimeout(runT); runT = setTimeout(() => { Ek.sel = 'armor_helmet'; ekToggle(); }, 500); }
  const css = document.createElement('style'); css.textContent = `
    #ekS,#ekZ{position:relative}#ekS.fxh>span,#ekS.fxh>b,#ekZ.fxh>span,#ekZ.fxh>b{visibility:hidden}#ekZ.fxnow{opacity:1!important;transition:none!important}.ek-rz{z-index:1}
    #ekOv .fxl{position:absolute;inset:0;pointer-events:none;z-index:6}#ekOv .fxl b{font-family:'Orbitron','Exo 2',sans-serif}#ekOv .fxl .fo,#ekOv .fxl .fn{position:absolute;inset:0;display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap}
    #ekOv .fl{font-style:normal;white-space:pre}#ekOv .fs{position:absolute;pointer-events:none;border-radius:2px}#ekOv .nm{position:relative}
    #dB{position:fixed;left:0;right:0;bottom:0;z-index:99999;display:flex;gap:6px;padding:7px 8px calc(7px + env(safe-area-inset-bottom));background:rgba(6,8,14,.94);border-top:1px solid #333c4d;font:600 14px/1.2 system-ui,sans-serif;color:#fff}
    #dB button,#dP button{font:600 14px/1.2 system-ui,sans-serif;color:#fff;background:#222a38;border:1px solid #46536b;border-radius:8px;min-height:42px;padding:0 12px;text-shadow:none;letter-spacing:0;text-transform:none;cursor:pointer;flex:none}
    #dB button:active,#dP button:active{background:#5b3a86}#dB .nm{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;min-width:0}#dB .go{background:#6a33a8;border-color:#a56be0}
    #dP{position:fixed;left:0;right:0;bottom:56px;z-index:99998;max-height:78vh;overflow:auto;background:rgba(6,8,14,.97);border-top:1px solid #46536b;padding:12px 12px 16px;font:14px/1.35 system-ui,sans-serif;color:#dfe6f2;display:none}#dP.on{display:block}
    #dP h4{margin:12px 0 6px;font:600 13px system-ui;color:#9fb0c8}#dP h4:first-child{margin-top:0}#dP .r{display:flex;flex-wrap:wrap;gap:6px}#dP button.s{background:#6a33a8;border-color:#c08bff}
    @media(min-width:900px){#dP{left:auto;right:12px;bottom:70px;width:340px;border:1px solid #46536b;border-radius:10px;display:block}#dB{left:50%;transform:translateX(-50%);width:460px;border:1px solid #46536b;border-radius:10px 10px 0 0}#dB .cog{display:none}}`; document.head.append(css);
  const bar = mk('div', '', document.body); bar.id = 'dB'; const P = mk('div', '', document.body); P.id = 'dP';
  bar.innerHTML = '<button data-s="-1">‹</button><span class="nm"></span><button data-s="1">›</button><button class="go">▶ Показать</button><button class="cog">⚙</button>';
  const panel = on => { P.classList.toggle('on', on); };
  const row = (t, k, o) => `<h4>${t}</h4><div class="r">${o.map(([v, n]) => `<button data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
  P.innerHTML = '<h4>Первое раскрытие: как появляется имя</h4><div class="r">' + FXK.map(k => `<button data-k="fx" data-v="${k}">${FXN[k]}</button>`).join('') + '</div>' + row('Скорость появления', 'sp', [[.7, '0,7× медленнее'], [1, '1×'], [1.5, '1,5× быстрее']]) + row('Меч в руке', 'sword', [[0, 'Нет'], [1, 'Да, с откликом']])
    + row('Пауза после имени до уведомления', 'pause', [[1000, '1 с'], [1500, '1,5 с'], [2000, '2 с']]) + row('Повторное надевание и снятие', 'rep', [['fade', 'Растворение, 0,6 с'], ['cut', 'Мгновенно (как сейчас)']])
    + '<div class="r" style="margin-top:8px"><button data-a="sw1">▶ Взять меч впервые (доспех уже надет)</button><button data-a="again">▶ Надеть шлем повторно</button><button data-a="off">▶ Снять шлем</button><button data-a="sw2">▶ Взять меч повторно</button><button data-a="sw0">▶ Убрать меч</button></div>' + row('Оформление', 'th', [['system', 'Система'], ['classic', 'Классика']]) + row('Звук', 'snd', [[1, 'Вкл'], [0, 'Выкл']]) + '<div class="r" style="margin-top:14px"><button data-a="copy">Скопировать сборку</button></div><div id="dC" style="margin-top:8px;user-select:text"></div>';
  const num = v => isNaN(+v) ? v : +v, val = k => k === 'th' ? data.theme : k === 'snd' ? (data.soundEnabled ? 1 : 0) : k === 'sword' ? (DM.sword ? 1 : 0) : DM[k];
  const sync = () => { bar.querySelector('.nm').textContent = FXN[DM.fx]; P.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('s', String(val(b.dataset.k)) === b.dataset.v)); };
  const code = () => `Сборка 139a — ${FXN[DM.fx]}; скорость ${String(DM.sp).replace('.', ',')}×; пауза до уведомления ${String(DM.pause / 1000).replace('.', ',')} с; повторно и при снятии: ${DM.rep === 'fade' ? 'растворение' : 'мгновенно'}`;
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { DM.fx = FXK[(FXK.indexOf(DM.fx) + +b.dataset.s + FXK.length) % FXK.length]; sync(); run(true); } else if (b.classList.contains('go')) run(true); else panel(!P.classList.contains('on')); });
  P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
    if (b.dataset.a === 'again') return run(false); if (b.dataset.a === 'off') return off(); if (b.dataset.a === 'sw1') return swordOn(true); if (b.dataset.a === 'sw2') return swordOn(false); if (b.dataset.a === 'sw0') return swordOff();
    if (b.dataset.a === 'copy') { const t = code(); document.getElementById('dC').textContent = t; try { navigator.clipboard.writeText(t).then(() => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать сборку'; }, 1500); }, () => {}); } catch (x) {} return; }
    if (k === 'th') { Ek.sc.stop(); setTheme(v); setTimeout(() => { Ek.sc.start(); LN = null; ekPaint(); }, 60); } else if (k === 'snd') data.soundEnabled = v === '1'; else if (k === 'sword') { DM.sword = v === '1'; reset(true); } else DM[k] = num(v); sync(); });
  window.DEMO = { run, off, reset, DM, swordOn, swordOff }; DM.sword = true;
  document.querySelectorAll('.status-overlay').forEach(e => { e.style.display = 'none'; });
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 80, rank: 's', soundEnabled: true }); data.dailyNotices.morning = true;
  data.gear = gearClean({ have: GEAR_IDS, on: A4, v: 1, r: 0, z: 0 }); Ek.sel = 'armor_helmet'; render(); sync();
  setTimeout(() => { ekOpen(); const w = setInterval(() => { if (Ek.sc && !Ek.busy) { clearInterval(w); clearN(); reset(true); window.READY = true; } }, 100); }, 300);
  setTimeout(clearN, 3500);
})();
