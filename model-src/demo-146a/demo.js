// Демо 146 — «Колокол Спокойствия»: звук, анимация значка, остаточный эффект, показ. Остальное — настоящее приложение (память отдельная, в сеть не ходит).
(function () {
  giftTick = () => {}; gearTick = () => {}; checkMissedDays = () => {}; syncToLeaderboard = () => {}; techScript = () => Promise.resolve(); enqueueNotification = () => {}; showNotice = () => {};
  const B = window.BELL, S = SLSeal.bell, G = { snd: 'crys', wt: 'now', ic: 'swsp', sp: 3.2, tr: 'now', sh: 'swing', ss: 3.2 };   // сборка 146 пользователя
  const IC = { now: ['Как сейчас', 'Колокол неподвижен, вокруг искорки'], swing: ['Покачивание', 'Колокол качается внутри обруча, обруч стоит'], swsp: ['Покачивание и искорки', ''], wave: ['Волны', 'От колокола мягко расходятся тонкие кольца'], breath: ['Дыхание', 'Голубое свечение медленно нарастает и спадает'] };
  const WT = { now: ['Неподвижен', 'Одна искра бежит по кругу, как у всех ожидающих эффектов'], sway: ['Едва качается', 'Та же искра, колокол слегка покачивается'] };
  const TR = { now: ['Как сейчас', 'Колокол рассыпался, на его месте частицы'], hoop: ['Пустой обруч', 'Обруч остался, из него изредка летят частицы'], ghost: ['Призрак', 'Бледный неподвижный колокол'], rings: ['Затихающие кольца', 'На месте колокола изредка расходится слабое кольцо'] };
  const SPD = [2.4, 3.2, 4, 5, 6.5, 8], GR = { 1: 'Удар и ровный гул', 2: 'Переливы гула', 3: 'Перезвон', 4: 'Хрусталь', 5: 'Для сравнения' }, rus = x => String(x).replace('.', ',');
  Object.assign(data, { rulesAcknowledged: true, playerName: 'Игрок', level: 34, dailyTargetLevel: 34, giftNy: 2099, credits: 4200, soundEnabled: true, lastReset: getLastResetThreshold(Date.now()), codexUnlocked: Object.keys(CODEX_CHAPTERS), titlesUnlocked: ['Новичок', 'Целеустремлённый'], activeTitle: 'Целеустремлённый', inventory: ['crystal_speed', 'amulet_will'], equippedArtifacts: ['crystal_speed', 'amulet_will', null, null], consumables: { bone_bead: 3 }, activeScroll: 'veil', veilLifted: false });
  data.dailyNotices.morning = true; document.querySelectorAll('.status-overlay').forEach(e => e.style.display = 'none');

  const css = document.createElement('style'); css.textContent = `
    @keyframes blSw{0%,100%{transform:rotate(0);animation-timing-function:cubic-bezier(.33,.6,.6,1)}25%{transform:rotate(4.5deg);animation-timing-function:cubic-bezier(.4,0,.6,1)}75%{transform:rotate(-4.5deg);animation-timing-function:cubic-bezier(.4,0,.67,.4)}}
    @keyframes blWv{0%{opacity:0;transform:scale(.45)}18%{opacity:.75}100%{opacity:0;transform:scale(1.45)}}
    @keyframes blBr{0%,100%{opacity:.12}50%{opacity:1}}
    .blB{position:relative;display:block;width:32px;height:32px;flex-shrink:0;filter:drop-shadow(0 0 3px rgba(64,192,255,.5)) drop-shadow(0 0 6px rgba(64,192,255,.3))}
    .active>.blB{filter:drop-shadow(0 0 4px #40c0ff) drop-shadow(0 0 8px #40c0ff)}
    .effect-icon-btn .blB>img,.blB>img{position:absolute;inset:0;width:100%!important;height:100%!important;filter:none!important;opacity:1;animation:none}
    .blS>img.m{transform-origin:49.97% 8.59%;animation:blSw var(--bs,4s) infinite!important;will-change:transform}
    .Q .blS>img.m{animation-name:blQ!important;animation-duration:6s!important}@keyframes blQ{0%,100%{transform:rotate(0)}25%{transform:rotate(1.8deg)}75%{transform:rotate(-1.8deg)}}
    .blw{position:absolute;inset:0;border-radius:50%;border:1px solid #9fdcff;opacity:0;pointer-events:none;animation:blWv 4.2s ease-out infinite}.blw+.blw{animation-delay:2.1s}
    .blg{position:absolute;inset:-9px;border-radius:50%;background:radial-gradient(circle,rgba(90,200,255,.75) 0,rgba(64,170,255,.34) 45%,transparent 70%);pointer-events:none;animation:blBr 5s ease-in-out infinite;z-index:-1}
    .effect-icon-btn.blx{isolation:isolate}.blx.noSp .bsp{display:none}
    .blx.out .blB>img.m,.blx.out.all .blB>img{transition:opacity .9s ease-in;opacity:0!important}
    .blx.T .blB{filter:none}.blx.T.t-now .blB,.blx.T.t-rings .blB{opacity:0}.blx.T.t-hoop .blB>img.m{opacity:0}.blx.T.t-hoop .blB>img.h{opacity:.8}
    .blx.T.t-ghost .blB{opacity:.34;filter:grayscale(.75) brightness(1.25)}
    .blx.T .blw{border-color:#b8ccff;animation-duration:5.5s}.blx.T .blw+.blw{display:none}
    #dB,#dP,#dZ{font:15px/1.3 system-ui,sans-serif;color:#dce9f7;letter-spacing:0}
    #dB{position:fixed;left:0;right:0;bottom:0;z-index:1902;display:grid;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:#060b16;border-top:1px solid #2b4666}
    #dB button,#dP button{font:600 14px/1.2 system-ui,sans-serif;color:#dce9f7;background:#13233a;border:1px solid #33557c;border-radius:8px;min-height:44px;padding:6px 10px;text-shadow:none;letter-spacing:0;text-transform:none;box-shadow:none;cursor:pointer}
    #dB div{display:flex;gap:6px}#dB button{flex:1}#dB .go{background:#1d4674;border-color:#5b95cf}#dB .cog{flex:0 0 48px;font-size:20px}#dB button.s,#dP button.s{background:#215a92;border-color:#8fc6ff}
    #dP{position:fixed;left:0;right:0;bottom:calc(111px + env(safe-area-inset-bottom));z-index:1901;max-height:calc(100vh - 111px - 285px);overflow:auto;background:#060b16;border-top:1px solid #2b4666;padding:4px 10px 14px;display:none;overscroll-behavior:contain}#dP.on{display:block}
    #dP h4{margin:14px 0 6px;font:700 15px system-ui,sans-serif;color:#fff}#dP h5{margin:10px 0 4px;font:600 13px system-ui,sans-serif;color:#8fb4d8}#dP .r{display:flex;flex-wrap:wrap;gap:6px}
    #dP .v{display:block;width:100%;text-align:left;margin-bottom:6px}#dP .v small{display:block;font:400 13px/1.35 system-ui,sans-serif;color:#a9c3dd;margin-top:2px}#dP .v.pl{outline:2px solid #6fd0ff}
    #dZ{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:1900;width:196px;height:166px;background:#071224;border:1px solid #3b6a9c;border-radius:14px;display:none;align-items:center;justify-content:center}#dZ.on{display:flex}#dZ .effect-icon-btn{zoom:3.2;pointer-events:none}
    body{padding-bottom:140px}body.seal-on :is(#dB,#dP,#dZ){display:none!important}
    @media(min-width:900px){#dB,#dP{left:auto;right:16px;width:410px;border:1px solid #2b4666;border-radius:12px}#dB{bottom:16px}#dP{bottom:138px;max-height:calc(100vh - 168px)}#dZ{left:16px;transform:none;zoom:1.2}}`;
  document.head.append(css);

  // ---- значок
  const layers = () => `<img class="m" alt="" src="${B.s_back}"><img class="h" alt="" src="${B.s_hoop}"><img class="m" alt="" src="${B.s_front}">`;
  const W = '<i class="blw"></i><i class="blw"></i>', stage = document.createElement('div'); stage.id = 'dZ'; stage.innerHTML = '<div class="effect-icon-btn"></div>'; document.body.append(stage);
  const waits = () => data.pendingScroll === 'veil';
  const traced = () => data.activeScroll === 'veil' && data.veilLifted;
  function dress(btn, sparks) {   // настоящая кнопка значка: вместо картинки — слои колокола и выбранный вид
    const T = traced(), Q = waits(), ic = G.ic, sw = Q ? G.wt === 'sway' : !T && (ic === 'swing' || ic === 'swsp');
    btn.className = btn.className.split(' ').filter(c => !/^(blx|T|t-\w+|noSp|Q|out|all|bead-out|bead-trace)$/.test(c)).join(' ') + ' blx' + (Q ? ' noSp Q' : T ? ' T t-' + G.tr : ic === 'now' || ic === 'swsp' ? '' : ' noSp');
    btn.querySelectorAll('.blB,.blw,.blg,:scope>img').forEach(e => e.remove()); if (T || Q) btn.querySelectorAll('.bsp').forEach(e => e.remove());
    const b = document.createElement('span'); b.className = 'blB' + (sw ? ' blS' : ''); b.style.setProperty('--bs', G.sp + 's'); b.innerHTML = layers(); btn.prepend(b);
    if (Q) return; if (!T && ic === 'breath') btn.insertAdjacentHTML('afterbegin', '<i class="blg"></i>'); if ((!T && ic === 'wave') || (T && G.tr === 'rings')) btn.insertAdjacentHTML('beforeend', W);
    if (sparks && !T && !btn.querySelector('.bsp')) btn.insertAdjacentHTML('beforeend', beadSparksHtml());
  }
  const real = () => { const i = (window.__activeEffectsCache || []).findIndex(e => /bone_bead/.test(e.icon)); return i < 0 ? null : document.querySelectorAll('#effectsRow .effect-icon-btn')[i]; }, both = () => [real(), stage.firstChild].filter(Boolean);
  function look() { const r = real(); if (r) dress(r); const t = stage.firstChild, w = r && r.querySelector('.spark-ring-wrap'); t.querySelectorAll('.spark-ring-wrap').forEach(e => e.remove()); if (w) t.prepend(w.cloneNode(true)); dress(t, true); }
  const r0 = renderActiveEffects; renderActiveEffects = function () { r0.apply(this, arguments); look(); };
  updateBeadResidual = () => {}; let n = 0;   // частицы остатка: «Как сейчас» — каждые 130 мс, как в приложении; «Пустой обруч» — реже
  setInterval(() => { if (!traced() || document.hidden || sealOn() || veilLeaving) return; n++; if (G.tr === 'now' || (G.tr === 'hoop' && n % 4 === 0)) both().forEach(b => beadDust(b, 1, 8, 18, 1.1, 1.8, 2.5)); }, 130);

  // ---- снятие Пелены: настоящее, только колокол гаснет по выбранному остатку
  function lift() {
    if (!isVeilActive() || veilLeaving) return; liftVeil();
    both().forEach(b => { b.querySelectorAll('.bsp,.blw,.blg').forEach(e => e.remove()); b.classList.remove('bead-out'); if (G.tr !== 'ghost') b.classList.add('out'); if (G.tr !== 'hoop' && G.tr !== 'ghost') b.classList.add('all'); });
    beadDust(stage.firstChild, 30, 12, 32, 1, 1.8); mark();
  }
  function set(w) { if (veilLeaving) return; S.stop(.3); now = ''; data.pendingScroll = w ? 'veil' : null; data.activeScroll = w ? null : 'veil'; data.veilLifted = false; data.beadBlockUntil = null; window.__activeEffectsSignature = ''; render(); mark(); }

  function state(x) {   // Ожидает / Действует / Остаток; остаток — только настоящим снятием Пелены
    if (veilLeaving) return; if (x === 'wait') return set(true); if (x === 'veil') return set(false); if (traced()) return; const go = () => { lift(); setTimeout(mark, 4800); }; if (waits()) { set(false); setTimeout(go, 500); } else go();
  }

  // ---- показ: колокол неподвижен или качается; звук — выбранный
  const pic0 = SLSeal.layers.pic; SLSeal.layers.pic = function (host, img) { const r = pic0.apply(this, arguments); if (img && img.src === B.light && G.sh === 'swing' && !waits()) { r.c.style.visibility = 'hidden'; const d = document.createElement('div'); d.className = 'blS'; d.style.cssText = `position:absolute;inset:10%;--bs:${G.ss}s`; d.innerHTML = ['back', 'hoop', 'front'].map(k => `<img class="${k === 'hoop' ? 'h' : 'm'}" alt="" src="${B[k]}" style="position:absolute;inset:0;width:100%;height:100%">`).join(''); host.append(d); } return r; };
  const I = SLSeal.items, p0 = I.play, s0 = I.stop; I.play = (g, v, p) => g === 'bead' ? (now = '', S.play(G.snd, v, {})) : p0(g, v, p); I.stop = t => { S.stop(t); s0(t); };
  let now = ''; const listen = k => { if (now === k) { S.stop(.8); now = ''; } else { S.play(k, SHOW_LOOK.vol, {}); now = k; } };
  function show() { if (traced() || sealOn() || veilLeaving) return; S.stop(.3); now = ''; P.classList.remove('on'); mark(); const i = window.__activeEffectsCache.findIndex(e => sealKeyOf(e) === 'bone_bead'); SealUI.show(document.querySelectorAll('#effectsRow .effect-icon-btn')[i], window.__activeEffectsCache[i]); }

  // ---- панель
  const D = document.createElement('div'), P = document.createElement('div'); D.id = 'dB'; P.id = 'dP'; document.body.append(P, D);
  D.innerHTML = '<div><button data-a="st" data-x="wait">Ожидает</button><button data-a="st" data-x="veil">Действует</button><button data-a="st" data-x="trace">Остаток</button></div><div><button class="go" data-a="show">Показ</button><button data-a="zoom">Крупнее</button><button class="cog" data-a="cog" aria-label="Настройки">⚙</button></div>';
  const list = (k, O) => Object.keys(O).map(x => `<button class="v" data-k="${k}" data-x="${x}">${O[x][0]}${O[x][1] ? `<small>${O[x][1]}</small>` : ''}</button>`).join(''), spd = k => `<div class="r">${SPD.map(x => `<button data-k="${k}" data-x="${x}">${rus(x)} с</button>`).join('')}</div>`;
  P.innerHTML = '<h4>Звук: касание — слушать, ещё раз — стоп</h4>' + Object.keys(GR).map(g => `<h5>${GR[g]}</h5>` + S.ids.filter(k => S.V[k].g == g).map(k => `<button class="v" data-k="snd" data-x="${k}">${S.V[k].n}<small>${S.V[k].d}</small></button>`).join('')).join('')
    + '<h4>Значок, пока колокол ожидает следующего цикла</h4>' + list('wt', WT) + '<h4>Анимация значка, пока Пелена действует</h4>' + list('ic', IC) + '<h5>Скорость качания значка: туда и обратно за</h5>' + spd('sp') + '<h4>Остаточный эффект</h4>' + list('tr', TR)
    + '<h4>Колокол при показе</h4><div class="r"><button data-k="sh" data-x="still">Неподвижный</button><button data-k="sh" data-x="swing">Качается</button></div><h5>Скорость качания при показе: туда и обратно за</h5>' + spd('ss')
    + '<h4>Оформление</h4><div class="r"><button data-t="system">Система</button><button data-t="classic">Классика</button></div><h4>Сборка</h4><div id="dS" style="font-size:14px;margin-bottom:8px"></div><button class="v" data-a="copy">Скопировать сборку</button>';
  const up = () => scrollTo(0, Math.max(0, document.getElementById('effectsRow').getBoundingClientRect().top + scrollY - 222));
  const sw = () => G.ic === 'swing' || G.ic === 'swsp', build = () => `Сборка 146a — звук «${S.V[G.snd].n}»; ожидает «${WT[G.wt][0]}»; значок «${IC[G.ic][0]}»${sw() ? `, качание ${rus(G.sp)} с` : ''}; остаток «${TR[G.tr][0]}»; показ: ${G.sh === 'swing' ? `качается, ${rus(G.ss)} с` : 'неподвижный'}`;
  function mark() {
    P.querySelectorAll('[data-k]').forEach(b => { b.classList.toggle('s', String(G[b.dataset.k]) === b.dataset.x); b.classList.toggle('pl', b.dataset.k === 'snd' && now === b.dataset.x); }); P.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('s', (isSysTheme() ? 'system' : 'classic') === b.dataset.t));
    const T = traced() || veilLeaving, z = waits() ? 'wait' : T ? 'trace' : 'veil'; D.querySelectorAll('[data-a=st]').forEach(b => b.classList.toggle('s', b.dataset.x === z)); const g = D.querySelector('.go'); g.disabled = T; g.style.opacity = T ? .45 : 1; D.querySelector('[data-a=zoom]').classList.toggle('s', stage.classList.contains('on')); document.getElementById('dS').textContent = build();
  }
  addEventListener('click', e => {
    const b = e.target.closest('#dB button,#dP button'); if (!b) return; e.stopPropagation(); const { a, k, x, t } = b.dataset;
    if (a === 'show') return show(); if (a === 'st') return state(x); if (a === 'zoom') { if (stage.classList.toggle('on')) up(); } else if (a === 'cog') { if (P.classList.toggle('on')) up(); }
    else if (a === 'copy') { const s = build(), ok = () => { b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = 'Скопировать сборку'; }, 1500); }, old = () => { const q = document.createElement('textarea'); q.value = s; document.body.append(q); q.select(); document.execCommand('copy'); q.remove(); ok(); }; (navigator.clipboard ? navigator.clipboard.writeText(s).then(ok, old) : old()); }
    else if (t) { setTheme(t); window.__activeEffectsSignature = ''; render(); setTimeout(() => { window.__activeEffectsSignature = ''; render(); mark(); }, 900); }
    else if (k === 'snd') { G.snd = x; listen(x); } else if (k) { G[k] = k === 'sp' || k === 'ss' ? +x : x; if (k === 'sp' && !sw()) G.ic = 'swing'; if (k === 'ss') G.sh = 'swing'; if ((k === 'ic' || k === 'sp') && (traced() || waits())) set(false); if (k === 'wt' && !waits()) set(true); if (k === 'tr' && waits()) set(false); look(); }
    mark();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.stop(.2); now = ''; mark(); } });
  window.__activeEffectsSignature = ''; render(); look(); mark(); up(); window.DEMO = { G, look, mark, show, lift, set, state, listen, build };
})();
