// Демо 149: обод Отречения, вылет кинжалов Договора и стрел Сосредоточения — «как сейчас» и «исправлено». Остальное — настоящее приложение 9.2.20 (память отдельная).
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {}; techScript = () => Promise.resolve(); enqueueNotification = () => {}; showNotice = () => {};
  const L = [['renunciation', 'Отречение', 'обод'], ['contract', 'Договор', 'кинжалы', {}], ['focus', 'Сосредоточение', 'стрелы', { focusExerciseId: 'pushups' }]];
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 34, dailyTargetLevel: 34, giftNy: 2099, credits: 4200, soundEnabled: true, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS), titlesUnlocked: ['Новичок', 'Целеустремлённый'], activeTitle: 'Целеустремлённый', inventory: ['crystal_speed', 'amulet_will'], equippedArtifacts: ['crystal_speed', 'amulet_will', null, null] });
  data.dailyNotices.morning = true; document.querySelectorAll('.status-overlay').forEach(e => e.style.display = 'none');
  const css = document.createElement('style'); css.textContent = `#dP{position:fixed;left:0;right:0;bottom:0;z-index:1900;background:#060b16;border-top:1px solid #2b4666;padding:10px 10px calc(12px + env(safe-area-inset-bottom));font:15px/1.25 system-ui,sans-serif;color:#dce9f7}
    #dP .l{margin-bottom:10px}#dP .n{margin-bottom:5px}#dP .n i{font-style:normal;opacity:.65}#dP .b{display:flex;gap:8px}#dP button{flex:1;min-width:0;font:600 14px/1 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;height:44px;padding:0 6px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer}
    #dP button.g{background:#1d4674;border-color:#5b95cf}#dP button.on{background:#7a5a12;border-color:#d9ac45}#dP button:disabled{opacity:.4}#dP button:active{background:#24476f}
    #dT{position:fixed;left:0;right:0;top:12px;z-index:5000;text-align:center;font:600 15px/1.3 system-ui,sans-serif;color:#dce9f7;pointer-events:none;display:none}body.seal-on #dT{display:block}
    body{padding-bottom:330px}body.seal-on #dP{display:none}
    @media(min-width:900px){#dP{left:auto;right:16px;bottom:16px;width:400px;border:1px solid #2b4666;border-radius:12px;padding:14px}body{padding-bottom:0}}`;
  document.head.append(css);
  const P = document.createElement('div'), T = document.createElement('div'); P.id = 'dP'; T.id = 'dT';
  P.innerHTML = L.map(([k, n, w]) => `<div class="l"><div class="n">${n} <i>— ${w}</i></div><div class="b"><button data-k="${k}" data-o="1">Как сейчас</button><button class="g" data-k="${k}" data-o="0">Исправлено</button></div></div>`).join('') + '<div class="b"><button data-a="rep" disabled>Повторить</button><button data-a="slow">Медленно ×3: нет</button></div>';
  document.body.append(P, T);
  let slow = false, last = null; const wait = ms => new Promise(r => setTimeout(r, ms));
  const up = () => { const r = document.getElementById('effectsRow'); window.scrollTo(0, Math.max(0, r.getBoundingClientRect().top + scrollY - innerHeight * .28)); };
  function pace() { if (!sealOn()) return; document.querySelectorAll('#sealView .sv-box, #sealView .sv-bg').forEach(e => e.getAnimations({ subtree: true }).forEach(a => { if (a.playbackRate === 1) a.playbackRate = 1 / 3; })); requestAnimationFrame(pace); }
  async function play(k, old) {
    if (sealOn()) return; last = [k, old]; P.querySelector('[data-a=rep]').disabled = false; self.__OLD = old; self.SLSeal.bake.free(); self.SL_SEALS.renunciation = old ? self.__RO : self.__RN;
    const x = L.find(l => l[0] === k); Object.assign(data, { activeScroll: k, pendingScroll: null }, x[3] || {}); render(); up(); T.textContent = `${x[1]}: ${old ? 'как сейчас' : 'исправлено'}${slow ? ' · медленно ×3' : ''}`; await wait(120);
    SealUI.act(k); if (slow) requestAnimationFrame(pace);
  }
  P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'slow') { slow = !slow; b.textContent = 'Медленно ×3: ' + (slow ? 'да' : 'нет'); b.classList.toggle('on', slow); } else if (b.dataset.a === 'rep') play(...last); else play(b.dataset.k, b.dataset.o === '1'); });
  Object.assign(data, { activeScroll: 'renunciation', pendingScroll: null }); render(); up(); window.DEMO = { play };
})();
