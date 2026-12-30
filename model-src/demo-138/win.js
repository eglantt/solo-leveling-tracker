// ---------- Демо 138d: окно «Экипировка» ----------
(function () {
  const IT = { h: ['Теневой шлем', 0], p: ['Теневые наплечники', 4], c: ['Теневая кираса', 1], b: ['Теневые наручи', 3], g: ['Теневые поножи', 2], s: ['Теневой меч', -1] };   // предмет → часть доспеха в сцене
  const ORD = ['b', 'g', 'p', 'c', 'h', 's'], ST = { on: {}, have: { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }, sel: 'b', snd: 'metal', arm: 1500, q: 1, l: 1 }, $ = id => document.getElementById(id); let SC = null, busy = false;
  const cell = k => `<div class="ek-b" data-i="${k}" role="button" tabindex="0" aria-label="${IT[k][0]}"><img src="${EK_IC[k]}" alt=""></div>`;
  $('ekL').innerHTML = cell('h') + cell('p') + cell('c'); $('ekR').innerHTML = cell('b') + cell('g') + cell('s');
  const cnt = () => ['h', 'p', 'c', 'b', 'g'].filter(k => ST.on[k]).length;
  function paint() {
    document.querySelectorAll('#ekOv .ek-b').forEach(e => { const k = e.dataset.i; e.classList.toggle('on', !!ST.on[k]); e.classList.toggle('no', !ST.have[k]); e.classList.toggle('sel', ST.sel === k); });
    $('ekN').textContent = cnt() + ' / 5'; const k = ST.sel, own = !!ST.have[k], bt = $('ekBtn');
    $('ekT').innerHTML = `<b>${IT[k][0]}</b>${own ? 'Свойства обсуждаются.' : 'Предмет не получен.'}`; bt.textContent = ST.on[k] ? 'СНЯТЬ' : 'НАДЕТЬ'; bt.disabled = !own;
    const r = $('ekRow'); if (r) r.innerHTML = ORD.map(q => `<span class="${ST.on[q] ? 'on' : ''}${ST.have[q] ? '' : ' no'}"><img src="${EK_IC[q]}" alt=""></span>`).join('');
    document.querySelectorAll('#dmP [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === ST.snd)); document.querySelectorAll('#dmP [data-l]').forEach(b => b.classList.toggle('on', +b.dataset.l === ST.l)); document.querySelectorAll('#dmP [data-q]').forEach(b => b.classList.toggle('on', +b.dataset.q === ST.q)); document.querySelectorAll('#dmP [data-a]').forEach(b => b.classList.toggle('on', +b.dataset.a === ST.arm)); document.querySelectorAll('#dmP [data-t]').forEach(b => b.classList.toggle('on', (b.dataset.t === 'system') === isSysTheme()));
  }
  function wear(k, on) { if (!ST.have[k] || !!ST.on[k] === on) return; ST.on[k] = on; if (SC) k === 's' ? SC.takeSword(on) : SC.put(IT[k][1], on); paint(); }
  const sync = () => { if (SC) { let m = 0; for (const k of 'hpcbg') if (ST.on[k]) m |= 1 << IT[k][1]; SC.set(m, !!ST.on.s); } };
  document.querySelectorAll('#ekOv .ek-b').forEach(e => { e.onclick = () => { ST.sel = e.dataset.i; paint(); }; e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); e.click(); } }; });
  $('ekBtn').onclick = () => wear(ST.sel, !ST.on[ST.sel]);
  window.ekOpen = () => {
    const ov = $('ekOv'); document.querySelector('#ekOv .ek-snap').style.display = 'none'; ov.style.display = 'flex'; document.body.classList.add('ek-open'); paint();
    if (SC) { SC.front(); sync(); SC.start(); return; } if (busy) return; busy = true;
    setTimeout(async () => { try { SC = await makeEkScene($('ek3d'), EK_DATA, { ev: (n, i) => EkSound.play(n, i), fps: q => { $('dmF').textContent = `Последнее движение: ${q.fps} кадров в секунду, самая долгая пауза ${q.max} мс.`; } }); $('ekLoad').remove(); window.EKS = SC; sync(); if (ov.style.display === 'flex') SC.start(); } catch (e) { window.EKERR = String(e.stack || e); $('ekLoad').textContent = 'Фигура недоступна на этом устройстве.'; } busy = false; }, 120);
  };
  window.ekClose = () => { const ov = $('ekOv'); if (ov.style.display !== 'flex') return; if (SC) { const im = ov.querySelector('.ek-snap'); try { im.src = SC.snapshot(); im.style.display = 'block'; } catch (e) {} SC.stop(); } EkSound.stop(); ov.style.display = 'none'; document.body.classList.remove('ek-open'); };
  $('ekOv').addEventListener('click', e => { if (!e.target.closest('.status-window')) ekClose(); });
  // строка в «Статусе»
  const eq = $('eqSlots'); if (eq) { const d = document.createElement('div'); d.className = 'st-sec'; d.innerHTML = '<div class="st-sec-title">ЭКИПИРОВКА</div><div class="ek-row" id="ekRow" role="button" tabindex="0" aria-label="Открыть экипировку"></div>'; eq.closest('.st-sec').after(d); d.querySelector('.ek-row').onclick = ekOpen; }
  // панель демо
  const P = document.createElement('div'); P.id = 'dmP'; P.innerHTML = '<div class="lb">Звуки</div><div class="rw"><button data-f="metal">Металл</button><button data-f="shadow">Тень</button><button data-f="off">Без звука</button></div><div class="lb">Подъём и опускание руки</div><div class="rw"><button data-a="1200">1,2 с</button><button data-a="1500">1,5 с</button><button data-a="1800">1,8 с</button></div><div class="lb">Повторить</div><div class="rw"><button id="dmR">Последнюю часть</button><button id="dmM">Меч</button></div>' +
    '<div class="lb">Подробность фигуры</div><div class="rw"><button data-q="0">Полная</button><button data-q="1">Средняя</button><button data-q="2">Лёгкая</button></div><div class="lb">Свет при повороте</div><div class="rw"><button data-l="1">Стоит на месте</button><button data-l="0">Идёт за зрителем</button></div><div class="lb">Комплект</div><div class="rw"><button id="dmA">Надеть всё по очереди</button><button id="dm0">Снять всё</button></div><div class="lb">Вид ячеек</div><div class="rw"><button id="dmH">Всё получено</button><button id="dmN">Получено два из шести</button></div>' +
    '<div class="lb">Тема</div><div class="rw"><button data-t="system">Система</button><button data-t="classic">Классика</button></div><div class="lb">Окно</div><div class="rw"><button id="dmW">Открыть экипировку</button><button id="dmS">Открыть «Статус»</button></div><div class="ds" id="dmF">Скорость появится после первого движения.</div>';
  const G = document.createElement('button'); G.id = 'dmG'; G.textContent = '⚙'; G.setAttribute('aria-label', 'Настройки демо'); G.onclick = () => P.classList.toggle('on'); document.body.append(P, G);
  const hide = () => P.classList.remove('on'); let tm = [];
  const stopQ = () => { tm.forEach(clearTimeout); tm = []; };
  P.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { ST.snd = b.dataset.f; EkSound.set(ST.snd); paint(); if (ST.snd !== 'off') EkSound.play('on', 3); });
  P.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { ST.q = +b.dataset.q; if (SC) SC.level(ST.q); paint(); });
  P.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { ST.l = +b.dataset.l; if (SC) SC.light(ST.l); paint(); });
  P.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { ST.arm = +b.dataset.a; if (SC) SC.T.up = SC.T.down = ST.arm; paint(); });
  $('dmM').onclick = () => { stopQ(); hide(); ST.have.s = 1; ST.on.s = false; sync(); ST.sel = 's'; paint(); tm.push(setTimeout(() => wear('s', true), 500)); };
  P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const op = $('ekOv').style.display === 'flex'; if (op) ekClose(); setTimeout(() => { if ((b.dataset.t === 'system') !== isSysTheme()) dmTheme(b.dataset.t); if (op) setTimeout(ekOpen, 60); paint(); }, op ? 450 : 0); });
  $('dmR').onclick = () => { stopQ(); hide(); for (const k of 'hpcbg') { ST.have[k] = 1; ST.on[k] = k !== 'h'; } sync(); ST.sel = 'h'; paint(); tm.push(setTimeout(() => wear('h', true), 500)); };
  $('dmA').onclick = () => { stopQ(); hide(); ST.have = { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }; ST.on = {}; sync(); paint(); ORD.forEach((k, i) => tm.push(setTimeout(() => { ST.sel = k; wear(k, true); paint(); }, 400 + i * 1700 + (k === 's' ? 2900 : 0)))); };
  $('dm0').onclick = () => { stopQ(); ST.on = {}; sync(); paint(); };
  $('dmH').onclick = () => { ST.have = { h: 1, p: 1, c: 1, b: 1, g: 1, s: 1 }; paint(); }; $('dmN').onclick = () => { stopQ(); ST.have = { b: 1, g: 1 }; for (const k in ST.on) if (!ST.have[k]) ST.on[k] = false; ST.sel = 'b'; sync(); paint(); };
  $('dmW').onclick = () => { hide(); ekOpen(); }; $('dmS').onclick = () => { hide(); ekClose(); setTimeout(() => { $('rankInfoBtn').click(); paint(); }, 450); };
  window.EKT = { ST, wear, paint, sync };
})();
