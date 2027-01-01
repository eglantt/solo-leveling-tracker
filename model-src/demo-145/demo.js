// Демо 145: показ и активация печатей всех свитков. Всё — настоящее приложение 9.2.15 (память отдельная, в сеть не ходит); здесь только список кнопок.
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {}; techScript = () => Promise.resolve(); enqueueNotification = () => {}; showNotice = () => {};
  // name, можно ли ставить в очередь, состояние дня
  const L = [['contract', 'Договор', 1], ['focus', 'Сосредоточение', 1, { focusExerciseId: 'pushups' }], ['transfer', 'Перенос', 0, { transferExerciseId: 'press', transferStreakDays: 1 }],
    ['renunciation', 'Отречение', 1], ['freeze', 'Заморозка', 1, { freezeEndTimestamp: Date.now() + 6.5 * 864e5 }], ['exclusion', 'Исключение', 0, { exclusionId: 'pushups', exclusionStreak: 1 }]];
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 34, dailyTargetLevel: 34, giftNy: 2099, credits: 4200, soundEnabled: true, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS), titlesUnlocked: ['Новичок', 'Целеустремлённый'], activeTitle: 'Целеустремлённый', inventory: ['crystal_speed', 'amulet_will'], equippedArtifacts: ['crystal_speed', 'amulet_will', null, null] });
  data.dailyNotices.morning = true; document.querySelectorAll('.status-overlay').forEach(e => e.style.display = 'none');
  const css = document.createElement('style'); css.textContent = `#dP{position:fixed;left:0;right:0;bottom:0;z-index:1900;background:#060b16;border-top:1px solid #2b4666;padding:8px 10px calc(10px + env(safe-area-inset-bottom));font:15px/1.25 system-ui,sans-serif;color:#dce9f7}
    #dP .l{display:flex;gap:6px;align-items:center;min-height:44px}#dP .n{flex:1;min-width:0}#dP button{font:600 14px/1 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;height:40px;padding:0 10px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer}
    #dP button:active{background:#24476f}#dP .t{display:flex;gap:6px;margin-bottom:4px}#dP .all{flex:1;background:#1d4674;border-color:#5b95cf}#dP .w{width:88px;padding:0}#dP.min .l{display:none}#dP.min .t{margin:0}
    body{padding-bottom:350px}body.seal-on #dP{display:none}
    @media(max-width:420px){#dP{font-size:14px}#dP button{font-size:12.5px;padding:0 6px}#dP .w{width:68px;padding:0}#dP .n{font-size:13.5px}}
    @media(min-width:900px){#dP{left:auto;right:16px;bottom:16px;width:430px;border:1px solid #2b4666;border-radius:12px;padding:12px}body{padding-bottom:0}}`;
  document.head.append(css);
  const P = document.createElement('div'); P.id = 'dP';
  P.innerHTML = '<div class="t"><button class="all" data-a="all">Показать все подряд</button><button data-a="min">Свернуть</button></div>' + L.map(([k, n, w]) => `<div class="l"><span class="n">${n}</span><button data-a="act" data-k="${k}">Активация</button><button data-a="show" data-k="${k}">Показ</button><button class="w" data-a="wait" data-k="${k}" ${w ? '' : 'style="visibility:hidden"'}>Ожидает</button></div>`).join('');
  document.body.append(P);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function state(k, pend) {   // день, в котором этот свиток действует или ждёт
    const x = L.find(l => l[0] === k); Object.assign(data, { activeScroll: null, pendingScroll: null, freezeEndTimestamp: null }, x[3] || {}); if (pend) { data.pendingScroll = k; data.freezeEndTimestamp = null; } else data.activeScroll = k; render();
  }
  const up = () => { const r = document.getElementById('effectsRow'); window.scrollTo(0, Math.max(0, r.getBoundingClientRect().top + scrollY - innerHeight * .28)); };
  async function act(k) { state(k); up(); await SealUI.warm(k); SealUI.act(k); }
  async function show(k, pend) { state(k, pend); up(); await wait(120); const i = window.__activeEffectsCache.findIndex(e => sealKeyOf(e) === k); const b = document.querySelectorAll('#effectsRow .effect-icon-btn')[i]; b.scrollIntoView({ inline: 'center', block: 'nearest' }); await wait(60); SealUI.show(b, window.__activeEffectsCache[i]); }
  let run = 0;
  const free = async me => { while (sealOn() && run === me) await wait(60); await wait(350); return run === me; };
  async function all() {   // по очереди; касание останавливает
    const me = ++run, hold = async (ms, built = 0) => { const t = performance.now(); while (performance.now() - t < ms) { if (run !== me) { while (sealOn() && performance.now() - t < built) await wait(50); SealUI.close(); return false; } await wait(50); } SealUI.close(); return free(me); };
    for (const [k, , w] of L) {
      await act(k); if (!await hold(7800, 5600)) return; await show(k); if (!await hold(4200)) return;
      if (w) { await show(k, true); if (!await hold(2600)) return; }
    }
  }
  document.getElementById('sealView').addEventListener('pointerdown', () => { run++; }, true);
  P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || sealOn()) return; const a = b.dataset.a, k = b.dataset.k; if (a === 'min') { b.textContent = P.classList.toggle('min') ? 'Развернуть' : 'Свернуть'; return; } run++; if (a === 'all') all(); else if (a === 'act') act(k); else show(k, a === 'wait'); });
  state('contract'); up(); window.DEMO = { L, act, show, all };
})();
