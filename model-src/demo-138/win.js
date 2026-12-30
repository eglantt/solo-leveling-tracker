// ---------- Демо 138h: окно «Экипировка» ----------
(function () {
  const IT = { h: ['Теневой шлем', 0], p: ['Теневые наплечники', 4], c: ['Теневая кираса', 1], b: ['Теневые наручи', 3], g: ['Теневые поножи', 2], s: ['Теневой меч', -1] };   // предмет → часть доспеха в сцене
  const ORD = ['p', 'g', 'b', 'c', 'h', 's'], ST = { on: {}, have: { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }, sel: 'p', snd: 'metal' }, $ = id => document.getElementById(id); let SC = null, busy = false; const RV = { v: 0, d: 3000 };
  const cell = k => `<div class="ek-b" data-i="${k}" role="button" tabindex="0" aria-label="${IT[k][0]}"><img src="${EK_IC[k]}" alt=""></div>`;
  $('ekL').innerHTML = cell('h') + cell('p') + cell('c'); $('ekR').innerHTML = cell('b') + cell('g') + cell('s');
  const cnt = () => ['h', 'p', 'c', 'b', 'g'].filter(k => ST.on[k]).length;
  function paint() {
    document.querySelectorAll('#ekOv .ek-b').forEach(e => { const k = e.dataset.i; e.classList.toggle('on', !!ST.on[k]); e.classList.toggle('no', !ST.have[k]); e.classList.toggle('sel', ST.sel === k); });
    $('ekN').textContent = cnt() + ' / 5'; $('ekZ').classList.toggle('on', SC ? SC.S.res : cnt() === 5 && !!ST.on.s); const k = ST.sel, own = !!ST.have[k], bt = $('ekBtn');
    $('ekT').innerHTML = `<b>${IT[k][0]}</b>${own ? 'Свойства обсуждаются.' : 'Предмет не получен.'}`; bt.textContent = ST.on[k] ? 'СНЯТЬ' : 'НАДЕТЬ'; bt.disabled = !own;
    const r = $('ekRow'); if (r) r.innerHTML = ORD.map(q => `<span class="${ST.on[q] ? 'on' : ''}${ST.have[q] ? '' : ' no'}"><img src="${EK_IC[q]}" alt=""></span>`).join('');
    document.querySelectorAll('#dmP [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === ST.snd)); document.querySelectorAll('#dmP [data-rv]').forEach(b => b.classList.toggle('on', +b.dataset.rv === RV.v)); document.querySelectorAll('#dmP [data-rd]').forEach(b => b.classList.toggle('on', +b.dataset.rd === RV.d));
    if ($('dmX')) { const N = ['Отклик меча', 'Волна', 'Биение'], X = ['Свет стекает по руке в клинок, удар, кольцо, ответный свет снизу вверх.', 'Удар, и свет расходится от острия по камню, мечу и доспеху.', 'Меч и доспех вспыхивают вместе два раза, каждый раз с кольцом.'], c = v => String(v / 1000).replace('.', ','); $('dmX').textContent = X[RV.v]; $('dmO').textContent = `Сборка 138h — резонанс: ${N[RV.v]}, ${c(RV.d)} с. Если последним взят меч, эффект начинается с удара: ${c(Math.round(RV.d * (1 - [.46, .10, .12][RV.v]) / 100) * 100)} с.`; }
    document.querySelectorAll('#dmP [data-t]').forEach(b => b.classList.toggle('on', (b.dataset.t === 'system') === isSysTheme()));
  }
  function wear(k, on) { if (!ST.have[k] || !!ST.on[k] === on) return; ST.on[k] = on; if (SC) k === 's' ? SC.takeSword(on) : SC.put(IT[k][1], on); paint(); }
  const sync = () => { if (SC) { let m = 0; for (const k of 'hpcbg') if (ST.on[k]) m |= 1 << IT[k][1]; SC.set(m, !!ST.on.s); } };
  document.querySelectorAll('#ekOv .ek-b').forEach(e => { e.onclick = () => { ST.sel = e.dataset.i; paint(); }; e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); e.click(); } }; });
  $('ekBtn').onclick = () => wear(ST.sel, !ST.on[ST.sel]);
  window.ekOpen = () => {
    const ov = $('ekOv'); document.querySelector('#ekOv .ek-snap').style.display = 'none'; ov.style.display = 'flex'; document.body.classList.add('ek-open'); paint();
    if (SC) { SC.front(); sync(); SC.start(); return; } if (busy) return; busy = true;
    setTimeout(async () => { try { SC = await makeEkScene($('ek3d'), EK_DATA, { ev: (n, i) => { if (n === 'res') { $('ekZ').classList.toggle('on', !!i); return; } if (n === 'resStop') { EkSound.resStop(); return; } EkSound.play(n, i); }, fps: q => { $('dmF').textContent = `Последнее движение: ${q.fps} кадров в секунду, самая долгая пауза ${q.max} мс.`; } }); $('ekLoad').remove(); window.EKS = SC; SC.S.rv = RV.v; SC.T.res = RV.d; sync(); if (ov.style.display === 'flex') SC.start(); } catch (e) { window.EKERR = String(e.stack || e); $('ekLoad').textContent = 'Фигура недоступна на этом устройстве.'; } busy = false; }, 120);
  };
  window.ekClose = () => { const ov = $('ekOv'); if (ov.style.display !== 'flex') return; if (SC) { const im = ov.querySelector('.ek-snap'); try { im.src = SC.snapshot(); im.style.display = 'block'; } catch (e) {} SC.stop(); } EkSound.stop(); ov.style.display = 'none'; document.body.classList.remove('ek-open'); };
  $('ekOv').addEventListener('click', e => { if (!e.target.closest('.status-window')) ekClose(); });
  // строка в «Статусе»
  const eq = $('eqSlots'); if (eq) { const d = document.createElement('div'); d.className = 'st-sec'; d.innerHTML = '<div class="st-sec-title">ЭКИПИРОВКА</div><div class="ek-row" id="ekRow" role="button" tabindex="0" aria-label="Открыть экипировку"></div>'; eq.closest('.st-sec').after(d); d.querySelector('.ek-row').onclick = ekOpen; }
  // раздел «Экипировка» в Инвентаре: предметы только лежат — картинка, описание; без кнопок. Тексты — черновик
  const INV = { b: ['C', 'Защита рук от кисти до плеча. Часть Доспеха Монарха Теней.'], g: ['D', 'Защита ног от стопы до бедра. Часть Доспеха Монарха Теней.'], p: ['E', 'Защита плеч. Часть Доспеха Монарха Теней.'], c: ['B', 'Защита груди и спины. Часть Доспеха Монарха Теней.'], h: ['A', 'Защита головы. Часть Доспеха Монарха Теней.'], s: ['S', 'Клинок, рождённый из тени. Вступает в резонанс с полным Доспехом Монарха Теней.'] };
  const inv0 = openInv, prev0 = showItemPreview;
  const pics = () => document.querySelectorAll('#invContent img').forEach(i => { const n = (i.getAttribute('src') || '').split('/').pop(); if (EK_APP[n]) i.src = EK_APP[n]; });
  openInv = function () {
    inv0(); pics(); const L = ORD.filter(k => ST.have[k]); if (!L.length) return;
    const at = [...document.querySelectorAll('#invContent .section-title')].find(e => /^(Реликвии|Артефакты)$/.test(e.textContent)); const box = document.createElement('div');
    box.innerHTML = '<div class="section-title">Экипировка</div>' + L.map(k => `<div class="item-card${ST.on[k] ? ' eq-on' : ''}"><div class="item-icon"><img class="item-icon-img" src="${EK_IC[k]}" alt="" data-ek="${k}"></div><div class="item-info"><div class="item-name">${IT[k][0]}${ST.on[k] ? ' ●' : ''}</div><div class="item-desc">${INV[k][1]}</div></div></div>`).join('');
    box.querySelectorAll('[data-ek]').forEach(i => i.onclick = () => ekPreview(i.dataset.ek)); at.before(...box.childNodes);
  };
  function ekPreview(k) { prev0('title_novice', IT[k][0]); $('itemPreviewImg').src = EK_BIG[k]; $('itemPreviewMeta').textContent = `Ранг: ${INV[k][0]}\nТип: ${k === 's' ? 'Оружие' : 'Доспех'}\nПрименение: Надевается в окне «Экипировка»\n${INV[k][1]}`; }
  showItemPreview = function (id, n) { prev0(id, n); if (EK_APP[id + '.png']) $('itemPreviewImg').src = EK_APP[id + '.png']; };
  // панель демо
  const P = document.createElement('div'); P.id = 'dmP'; P.innerHTML = '<div class="lb">Вид резонанса</div><div class="rw"><button data-rv="0">Отклик меча</button><button data-rv="1">Волна</button><button data-rv="2">Биение</button></div><div class="ds" id="dmX"></div><div class="lb">Длительность резонанса</div><div class="rw dq"><button data-rd="1500">1,5 с</button><button data-rd="2000">2 с</button><button data-rd="2500">2,5 с</button><button data-rd="3000">3 с</button><button data-rd="3500">3,5 с</button><button data-rd="4000">4 с</button><button data-rd="5000">5 с</button></div><div class="lb">Посмотреть</div><div class="rw"><button id="rsA">Меч в руке, последним — шлем</button><button id="rsB">Доспех надет, последним — меч</button><button id="rsC">Меч без доспеха</button><button id="dmR">Доспех без меча</button></div><div class="ds" id="dmO"></div><div class="lb">Меч</div><div class="rw"><button id="dmM">Взять</button><button id="dmU">Убрать</button></div><div class="lb">Звук</div><div class="rw"><button data-f="metal">Включён</button><button data-f="off">Выключен</button></div>' +
    '<div class="lb">Комплект</div><div class="rw"><button id="dmA">Надеть всё по очереди</button><button id="dm0">Снять всё</button></div><div class="lb">Вид ячеек</div><div class="rw"><button id="dmH">Всё получено</button><button id="dmN">Получено два из шести</button></div>' +
    '<div class="lb">Тема</div><div class="rw"><button data-t="system">Система</button><button data-t="classic">Классика</button></div><div class="lb">Окно</div><div class="rw"><button id="dmW">Открыть экипировку</button><button id="dmS">Открыть «Статус»</button><button id="dmI">Открыть «Инвентарь»</button></div><div class="ds" id="dmF">Скорость появится после первого движения.</div>';
  const G = document.createElement('button'); G.id = 'dmG'; G.textContent = '⚙'; G.setAttribute('aria-label', 'Настройки демо'); G.onclick = () => P.classList.toggle('on'); document.body.append(P, G);
  const hide = () => P.classList.remove('on'); let tm = [];
  const stopQ = () => { tm.forEach(clearTimeout); tm = []; };
  P.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { ST.snd = b.dataset.f; EkSound.set(ST.snd); paint(); if (ST.snd !== 'off') EkSound.play('on', 3); });
  $('dmU').onclick = () => { stopQ(); hide(); ST.sel = 's'; wear('s', false); paint(); };
  $('dmM').onclick = () => { stopQ(); hide(); ST.have.s = 1; if (ST.on.s) { ST.on.s = false; sync(); } ST.sel = 's'; paint(); tm.push(setTimeout(() => wear('s', true), 500)); };
  P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const op = $('ekOv').style.display === 'flex'; if (op) ekClose(); setTimeout(() => { if ((b.dataset.t === 'system') !== isSysTheme()) dmTheme(b.dataset.t); if (op) setTimeout(ekOpen, 60); paint(); }, op ? 450 : 0); });
  const scen = (arm, sw, k) => { stopQ(); hide(); if ($('ekOv').style.display !== 'flex') ekOpen(); ST.have = { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }; ST.on = {}; for (const q of arm) ST.on[q] = true; if (sw) ST.on.s = true; sync(); ST.sel = k; paint(); tm.push(setTimeout(() => wear(k, true), 600)); };
  $('dmR').onclick = () => scen('pcbg', 0, 'h'); $('rsA').onclick = () => scen('pcbg', 1, 'h'); $('rsB').onclick = () => scen('hpcbg', 0, 's'); $('rsC').onclick = () => scen('', 0, 's');
  P.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => { RV.v = +b.dataset.rv; if (SC) SC.S.rv = RV.v; paint(); }); P.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => { RV.d = +b.dataset.rd; if (SC) SC.T.res = RV.d; paint(); });
  $('dmA').onclick = () => { stopQ(); hide(); ST.have = { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }; ST.on = {}; sync(); paint(); ORD.forEach((k, i) => tm.push(setTimeout(() => { ST.sel = k; wear(k, true); paint(); }, 400 + i * 1700 + (k === 's' ? 2900 : 0)))); };
  $('dm0').onclick = () => { stopQ(); ST.on = {}; sync(); paint(); };
  $('dmH').onclick = () => { ST.have = { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }; paint(); }; $('dmN').onclick = () => { stopQ(); ST.have = { p: 1, g: 1 }; for (const k in ST.on) if (!ST.have[k]) ST.on[k] = false; ST.sel = 'p'; sync(); paint(); };
  $('dmW').onclick = () => { hide(); ekOpen(); }; $('dmI').onclick = () => { hide(); ekClose(); setTimeout(openInv, 450); }; $('dmS').onclick = () => { hide(); ekClose(); setTimeout(() => { $('rankInfoBtn').click(); paint(); }, 450); };
  window.EKT = { ST, wear, paint, sync };
})();
