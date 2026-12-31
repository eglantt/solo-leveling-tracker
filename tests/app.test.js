const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf-8');

let SEED=null;
function boot() {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
    beforeParse(w) {
      w.AudioContext = function(){ return { currentTime:0, destination:{}, state:'running', resume(){},
        createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},
        createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}} }; };
      w.fetch = () => Promise.resolve({ json: () => Promise.resolve({}) });
      w.crypto.randomUUID = () => 'uuid-test';
      w.scrollTo = () => {};
      if (SEED) w.localStorage.setItem('sl_daily_v5_5_0', SEED);
    }
  });
  const w = dom.window;
  if (process.env.SL_THEME !== 'system') w.eval("setTheme('classic')");   // v7.0.0: набор написан под классическую тему; тема «Система» — theme.test.js
  return w;
}
const E = (w, c) => w.eval(c);
{ const w0 = boot(); SEED = w0.eval(`JSON.stringify(Object.assign({}, data, {level:20, exp:5000, rulesAcknowledged:true, playerName:'T', lastReset: getLastResetThreshold(Date.now()), dailyTargetLevel:20}))`); w0.close(); }
function setup(w, extra) {
  E(w, `data.completed={}; data.isGoalMet=false; data.dailyNotices.complete=false; data.dayDone=0; data.insurance=false; data.insuranceSourceId=null;
        data.activeScroll=null; data.pendingScroll=null; data.curseActiveToday=false; data.pendingCurse=false; data.streakShield=false;
        data.targetDiscountToday=false; data.targetDiscountRate=0; data.targetDiscountSourceId=null; data.insuranceHoldScroll=null;
        data.exp=5000; data.expDebt=0; data.consecutiveDays=5; data.dailyTargetLevel=data.level; ${extra||''}`);
}
function completeDay(w) {
  // довести все 5 упражнений до цели реальными кликами «+»
  E(w, `document.querySelectorAll('.quest-item').forEach(item => {
      const id=item.dataset.id; const t=getDynamicTarget(parseInt(item.dataset.target), data.dailyTargetLevel, id);
      if (item.style.display==='none') return;
      data.completed[id] = t-1;
    });`);
  const ids = E(w, `Array.from(document.querySelectorAll('.quest-item')).filter(i=>i.style.display!=='none').map(i=>i.dataset.id)`);
  for (const id of ids) E(w, `document.querySelector('.quest-item[data-id="${id}"] .add').click()`);
}
function reset(w) { E(w, `forceFullResetAction()`); }
function effects(w) { return E(w, `JSON.stringify(getActiveEffects().filter(e=>/Руна/.test(e.name)).map(e=>e.name+' | '+e.text+(e.sparkCount?' | искр:'+e.sparkCount:'')))`); }
const st = w => E(w, `JSON.stringify({ins:data.insurance, src:data.insuranceSourceId, hold:data.insuranceHoldScroll, scroll:data.activeScroll, streak:data.consecutiveDays, lastLoss:(data.penaltyStack.length ? data.penaltyStack[data.penaltyStack.length-1].loss : 0), disc:data.targetDiscountToday})`);

const results = [];
function check(name, cond, info) { results.push((cond?'OK  ':'FAIL')+' '+name+(info?'  → '+info:'')); }

// базовый штраф без руны для сравнения
let w = boot(); setup(w); reset(w);
const baseLoss = E(w,'(data.penaltyStack.length ? data.penaltyStack[data.penaltyStack.length-1].loss : 0)');

// 1. Руна Защиты + Договор, успех → руна выжила и спит, затем провал обычного цикла → половина
w = boot(); setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection'; data.activeScroll='contract';`);
completeDay(w);
check('1a Договор+Руна, успех: руна жива, hold=contract, Договор погас', E(w,'data.insurance && data.insuranceHoldScroll==="contract" && data.activeScroll===null'), st(w));
check('1b Панель после угасания Договора: ожидает, искра, текст', /ожидает.*приостановлено Свитком Договора до следующего цикла.*искр:1/.test(effects(w)), effects(w));
reset(w);
check('1c После сброса: руна жива, hold очищен, день успешен', E(w,'data.insurance && data.insuranceHoldScroll===null && data.consecutiveDays===6'), st(w));
check('1d Панель на обычном цикле: руна без «ожидает»', !/ожидает/.test(effects(w)), effects(w));
const full1 = E(w,'(()=>{let p=Math.max(0.05,0.20+Math.floor(data.level/10)*0.01-Math.max(0,data.stats.str-10)*0.0015)*[1,1.5,2,2.5,3,3.5,4,4.5,5][Math.min(8,data.penaltyStreak||0)]*(data.curseActiveToday?3:1); if(isArtifactEquipped("amulet_will"))p*=0.85; return Math.floor(getExpToNext(data.level)*p+1e-6);})()');
reset(w);
check('1e Провал обычного цикла: штраф вдвое, руна сгорела, серия 0', E(w,`(data.penaltyStack.length ? data.penaltyStack[data.penaltyStack.length-1].loss : 0)===Math.floor(${full1}*0.5) && !data.insurance && data.consecutiveDays===0`), st(w)+' полный='+full1+' уровень='+E(w,'data.level'));

// 2. То же с Переносом
w = boot(); setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection_charged'; data.activeScroll='transfer'; data.transferExerciseId='steps'; data.transferStreakDays=1; document.querySelector('.quest-item[data-id="steps"]').style.display='none';`);
completeDay(w);
check('2a Перенос+усиленная, успех: руна жива, спит', E(w,'data.insurance && getInsuranceHoldScroll()==="transfer"'), st(w));
check('2b Панель: Свитком Переноса', /ожидает.*Свитком Переноса до следующего цикла/.test(effects(w)), effects(w));
reset(w);
check('2c После сброса Перенос снят, руна жива', E(w,'data.insurance && data.activeScroll===null && data.insuranceHoldScroll===null'), st(w));
reset(w);
check('2d Провал обычного цикла: усиленная защищает полностью', E(w,'!data.insurance && data.history && Object.values(data.history).slice(-1)[0].status==="protected"'), st(w));

// 3. Провал под Договором — как в v6.5.30
w = boot(); setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection'; data.activeScroll='contract';`);
reset(w);
check('3 Провал под Договором: полный штраф, руна жива', E(w,`(data.penaltyStack.length ? data.penaltyStack[data.penaltyStack.length-1].loss : 0)===${baseLoss} && data.insurance`), st(w));

// 4. Без свитка, успех → руна гаснет как раньше
w = boot(); setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection';`);
completeDay(w);
check('4 Без свитка, успех: руна гаснет как раньше', E(w,'!data.insurance && data.insuranceHoldScroll===null'), st(w));

// 5. Бремя + Договор: руна не спит, при успехе гаснет
w = boot(); setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection'; data.activeScroll='contract'; data.curseActiveToday=true;`);
completeDay(w);
check('5 Бремя+Договор, успех: руна не спит, погасла', E(w,'!data.insurance && data.insuranceHoldScroll===null'), st(w));

// 6. Руна Снятия Бремени + Договор, успех: проснулась, в конце цикла сгорает
w = boot(); setup(w, `data.targetDiscountToday=true; data.targetDiscountRate=0.25; data.targetDiscountSourceId='rune_burden_release'; data.activeScroll='contract';`);
check('6a Панель при Договоре: до окончания действия Свитка Договора', /Снятия Бремени \(ожидает\) \| Действие руны приостановлено до окончания действия Свитка Договора\./.test(effects(w)), effects(w));
completeDay(w);
const t = E(w,'getDynamicTarget(100, data.dailyTargetLevel, "pushups")'), tNo = E(w,'(()=>{const d=data.targetDiscountToday;data.targetDiscountToday=false;const r=getDynamicTarget(100,data.dailyTargetLevel,"pushups");data.targetDiscountToday=d;return r;})()');
check('6b После выполнения руна проснулась (скидка действует)', t < tNo && !/ожидает/.test(effects(w)), `цель ${t} vs без руны ${tNo}`);
reset(w);
check('6c На сбросе руна сгорела', E(w,'!data.targetDiscountToday'), st(w));

// 7. Руна Снятия Бремени + Договор, провал: пережила цикл
w = boot(); setup(w, `data.targetDiscountToday=true; data.targetDiscountRate=0.25; data.targetDiscountSourceId='rune_burden_release'; data.activeScroll='contract';`);
reset(w);
check('7 Договор, провал: руна пережила цикл', E(w,'data.targetDiscountToday && data.targetDiscountSourceId==="rune_burden_release"'), st(w));

// 8. Бремя + Перенос: руна спит до следующего цикла
w = boot(); setup(w, `data.targetDiscountToday=true; data.targetDiscountRate=0.25; data.targetDiscountSourceId='rune_burden_release'; data.activeScroll='transfer'; data.curseActiveToday=true; data.transferExerciseId='steps'; data.transferStreakDays=1;`);
check('8a Панель: Свитком Переноса до следующего цикла', /Действие руны приостановлено Свитком Переноса до следующего цикла\./.test(effects(w)), effects(w));
reset(w);
check('8b Бремя+Перенос: руна пережила цикл', E(w,'data.targetDiscountToday'), st(w));


// ===== v6.5.32 =====
const eff = w => JSON.parse(E(w, `JSON.stringify(getActiveEffects().filter(e=>/Руна/.test(e.name)))`));
const tgt = w => E(w,'getDynamicTarget(100, data.dailyTargetLevel, "pushups")');
const tgtNoRune = w => E(w,'(()=>{const d=data.targetDiscountToday;data.targetDiscountToday=false;const r=getDynamicTarget(100,data.dailyTargetLevel,"pushups");data.targetDiscountToday=d;return r;})()');
const FREE = `data.targetDiscountToday=true; data.targetDiscountRate=0.1; data.targetDiscountSourceId='rune_freedom';`;

// 10. Освобождение + Договор, успех
w = boot(); setup(w, FREE + `data.activeScroll='contract';`);
check('10a Освобождение спит при Договоре', /Руна Освобождения \(ожидает\).*до окончания действия Свитка Договора\./.test(JSON.stringify(eff(w))) && tgt(w)===tgtNoRune(w), JSON.stringify(eff(w)));
completeDay(w);
check('10b После выполнения проснулась, скидка 10%', tgt(w) < tgtNoRune(w) && eff(w).some(e=>e.name==='Руна Освобождения' && e.text==='Дневная нагрузка снижена на 10% до следующего сброса.'), `цель ${tgt(w)} vs ${tgtNoRune(w)}`);
reset(w);
check('10c На сбросе сгорела', E(w,'!data.targetDiscountToday'), st(w));
// 11. Освобождение + Договор, провал
w = boot(); setup(w, FREE + `data.activeScroll='contract';`); reset(w);
check('11 Договор, провал: Освобождение пережила цикл', E(w,'data.targetDiscountToday && data.targetDiscountSourceId==="rune_freedom"'), st(w));
// 12. Бремя + Перенос
w = boot(); setup(w, FREE + `data.activeScroll='transfer'; data.curseActiveToday=true; data.transferExerciseId='steps'; data.transferStreakDays=1;`);
const e12 = eff(w);
check('12a Бремя+Перенос: спит, текст Переноса, без строки про Бремя', e12.length===1 && e12[0].text==='Действие руны приостановлено Свитком Переноса до следующего цикла.', JSON.stringify(e12));
reset(w);
check('12b Пережила цикл', E(w,'data.targetDiscountToday && data.targetDiscountSourceId==="rune_freedom"'), st(w));
// 13. Строка про Бремя у проснувшихся рун
w = boot(); setup(w, `data.targetDiscountToday=true; data.targetDiscountRate=0.25; data.targetDiscountSourceId='rune_burden_release'; data.curseActiveToday=true;`);
check('13a Снятие Бремени при Бремени: + строка', eff(w)[0].text==='Дневная нагрузка снижена на 25% до следующего сброса. Тяжесть Бремени Аномалии облегчена.', eff(w)[0].text);
E(w,'data.curseActiveToday=false; data.pendingCurse=true;');
check('13b Бремя только ожидает: строки нет', eff(w)[0].text==='Дневная нагрузка снижена на 25% до следующего сброса.', eff(w)[0].text);
w = boot(); setup(w, FREE + `data.curseActiveToday=true;`);
check('13c Освобождение при Бремени: + строка', eff(w)[0].text==='Дневная нагрузка снижена на 10% до следующего сброса. Тяжесть Бремени Аномалии облегчена.', eff(w)[0].text);
// 14. Подавленная Руна Защиты
for (const rid of ['rune_protection','rune_protection_charged']) {
  w = boot(); setup(w, `data.insurance=true; data.insuranceSourceId='${rid}'; data.curseActiveToday=true;`);
  const e = eff(w)[0];
  E(w,'renderActiveEffects()');
  const html = E(w,'document.getElementById("effectsRow").innerHTML');
  check(`14a ${rid} при Бремени: (подавлена), без искр, приглушена`, /\(подавлена\)$/.test(e.name) && e.text==='Бремя Аномалии подавляет действие руны. При провале дневного задания она будет поглощена без эффекта.' && /suppressed/.test(html) && !/spark-ring-wrap/.test(html), e.name);
  E(w,'data.curseActiveToday=false; data.pendingCurse=true;');
  check(`14b ${rid} при ожидающем Бремени: обычный текст`, eff(w)[0].name.indexOf('подавлена')<0, eff(w)[0].name+' | '+eff(w)[0].text);
  // с Бременем + Договор руна не спит, а подавлена
  E(w,'data.curseActiveToday=true; data.pendingCurse=false; data.activeScroll="contract";');
  check(`14c ${rid} Бремя+Договор: подавлена, не спит`, /подавлена/.test(eff(w)[0].name), eff(w)[0].name);
}
// 15. Тексты магазина и активных эффектов
w = boot();
const T = JSON.parse(E(w, `JSON.stringify(['rune_protection','rune_protection_charged','rune_burden_release','rune_freedom'].map(id=>[getConsumableInfo(id).desc, getConsumableInfo(id).effectDesc]))`));
check('15a Магазин: Руна Защиты', T[0][0]==='Снижает штраф за провал на следующий цикл вдвое. Серия дней при провале прерывается.');
check('15b Магазин: усиленная', T[1][0]==='Полностью защищает от штрафа за провал следующего цикла и сохраняет серию дней. При активации возвращает опыт, потерянный из-за последнего штрафа.');
check('15c Магазин: Снятия Бремени', T[2][0]==='Снижает дневную нагрузку на 25% до следующего сброса. Бремя Аномалии не снимает, но облегчает его тяжесть.');
check('15d Магазин: Освобождения', T[3][0]==='Снижает дневную нагрузку на 10% до следующего сброса. Бремя Аномалии не снимает, но немного облегчает его тяжесть.');
setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection';`);
check('15e Эффект работающей Руны Защиты', eff(w)[0].text==='При провале дневного задания штраф будет снижен вдвое. Серия дней прервётся.', eff(w)[0].text);
setup(w, `data.insurance=true; data.insuranceSourceId='rune_protection_charged';`);
check('15f Эффект работающей усиленной', eff(w)[0].text==='При провале дневного задания штраф будет полностью предотвращён. Серия дней сохранится.', eff(w)[0].text);
const shopHtml = E(w,'(()=>{ try { renderShop && renderShop(); } catch(e){} return document.body.innerHTML; })()');
check('15g В разметке нет старой фразы', shopHtml.indexOf('недоступна во время активации')<0);


























// ===== v6.9.2: выбор в панели эффектов — цвет свечения по группам, чёрточка =====
async function effectSelectTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document, cs = el => w.getComputedStyle(el);
  E(w, `data.level = 80; data.inventory = Object.keys(ARTEFACTS); data.equippedArtifacts = ['crystal_shadow', null, null, null];
        data.insurance = true; data.insuranceSourceId = 'rune_protection'; data.activeScroll = 'contract'; data.expBoostToday = 0.55; data.expBoostSourceId = 'crystal_clarity';
        data.curseActiveToday = false; data.pendingCurse = true; render();`);
  const btns = () => [...D.querySelectorAll('#effectsRow .effect-icon-btn')];
  const by = re => btns().find(b => re.test(b.querySelector('img').getAttribute('src')));
  const rune = by(/rune_protection\.png/), seal = by(/mag_seal_contract/), cryst = by(/crystal_clarity/), art = by(/crystal_shadow/), burden = by(/effect_anomaly_burden/);
  check('SE1 руна и печать помечены для тёмно-синего свечения, остальные — нет', rune.classList.contains('glow-deep') && seal.classList.contains('glow-deep')
    && !cryst.classList.contains('glow-deep') && !art.classList.contains('glow-deep') && !burden.classList.contains('glow-deep'));
  const glowOf = b => { const i = btns().indexOf(b); E(w, `toggleActiveEffect(${i})`); const f = cs(b.querySelector('img')).filter; E(w, `toggleActiveEffect(${i})`); return f; };
  const fr = glowOf(rune), fs = glowOf(seal), fc = glowOf(cryst);
  check('SE2 свечение: у руны и печати тёмно-синее (4px и 8px), у кристалла голубое', /#0d2f8f/i.test(fr) && /4px/.test(fr) && /8px/.test(fr) && /#0d2f8f/i.test(fs) && /#40c0ff/i.test(fc), `${fr} | ${fs} | ${fc}`);
  const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('SE3 чёрточка: голубая, 2px, на 7px ниже — у всех выбранных (в т. ч. Бремя)', /\.effect-icon-btn\.active::after \{ content: ''; position: absolute; left: 15%; right: 15%; bottom: -7px; height: 2px;[^}]*background: #40c0ff;/.test(css)
    && !/anomaly-active::after/.test(css));
  E(w, `toggleActiveEffect(${btns().indexOf(burden)})`);
  check('SE4 выбрана ровно одна иконка; Бремя сохраняет красное свечение', btns().filter(b => b.classList.contains('active')).length === 1 && burden.classList.contains('active')
    && /\.effect-icon-btn\.active\.anomaly-active img \{ filter: drop-shadow\(0 0 4px #ff5555\)/.test(css));
  E(w, `toggleActiveEffect(${btns().indexOf(burden)})`);
  check('SE5 повторное нажатие снимает выбор (и чёрточку)', btns().every(b => !b.classList.contains('active')));
  const row = D.getElementById('effectsRow');
  check('SE6 запас строки снизу (12px) вмещает чёрточку (−7px и 2px)', cs(row).paddingBottom === '12px');
}

// ===== v7.6.12: понижение уровня в Длани — артефакты из закрывшихся ячеек контура уходят в Инвентарь =====
async function contourDropTests() {
  const J = (w, c) => JSON.parse(E(w, `JSON.stringify(${c})`));
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const setLv = n => E(w, `(() => { let i = document.getElementById('sysLevelInput'); if (!i) { i = document.createElement('input'); i.id = 'sysLevelInput'; document.body.appendChild(i); } i.value = ${n}; setLevelAction(); })()`);
  E(w, "data.level = 37; data.exp = 0; Object.keys(ARTEFACTS).forEach(k => { if (!data.inventory.includes(k)) data.inventory.push(k); }); data.equippedArtifacts = ['seal_growth', 'amulet_will', null, null]; saveData(); render()");
  check('CT1 v7.6.12: 37-й уровень — открыты 2 ячейки, в обеих артефакты действуют', E(w, 'openContourCount(data.level)') === 2 && E(w, "isArtifactEquipped('seal_growth') && isArtifactEquipped('amulet_will')"));
  setLv(25);
  check('CT2 37 → 25: ячейка с 30-го закрылась, её артефакт в Инвентаре и не действует; первая — на месте', JSON.stringify(J(w, 'data.equippedArtifacts')) === JSON.stringify(['seal_growth', null, null, null]) && !E(w, "isArtifactEquipped('amulet_will')") && E(w, "data.inventory.includes('amulet_will')"), JSON.stringify(J(w, 'data.equippedArtifacts')));
  setLv(5);
  check('CT3 25 → 5: все ячейки закрыты, артефакты в Инвентаре, эффектов нет (без перезапуска)', J(w, 'data.equippedArtifacts').every(x => x === null) && !E(w, "isArtifactEquipped('seal_growth')") && E(w, "data.inventory.includes('seal_growth')"));
  setLv(15);
  check('CT4 5 → 15: первая ячейка открылась пустой (снарядить заново — самому)', E(w, 'openContourCount(data.level)') === 1 && J(w, 'data.equippedArtifacts').every(x => x === null));
  const inv0 = J(w, 'data.inventory').filter(k => k in J(w, 'ARTEFACTS')).sort().join();
  setLv(37);
  const inv = J(w, 'data.inventory'), arts = Object.keys(J(w, 'ARTEFACTS'));
  check('CT5 повторный набор до 37 — каждый артефакт в Инвентаре в одном экземпляре, новых не выдано', arts.every(k => inv.filter(x => x === k).length <= 1) && inv.filter(k => arts.includes(k)).sort().join() === inv0);
  E(w, 'data.level = 8; saveData()'); E(w, 'data.equippedArtifacts = sanitizeEquippedArtifacts(data.equippedArtifacts, data.inventory, data.level)');
  check('CT6 общая функция contourRecheck есть, понижение в Длани вызывает её', E(w, 'typeof contourRecheck') === 'function' && /contourRecheck\(\)/.test(E(w, 'setLevelAction.toString()')));
  w.close();
}

// ===== v7.6.10: Летопись в 6 рядов; Реестр — ранг, подсветка своей карточки, подсказки =====
async function registry7610Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document;
  const rows = [[2026, 1], [2026, 10], [2026, 7], [2027, 1]].map(([y, m]) => { E(w, `calViewYear = ${y}; calViewMonth = ${m}; calRenderCalendar()`);
    const g = D.getElementById('calDayGrid'); return [g.children.length, g.querySelectorAll('.cal-pad').length, [...g.querySelectorAll('.cal-pad')].every(c => w.getComputedStyle(c).visibility === 'hidden')]; });
  check('CAL6 v7.6.10: календарь всегда 6 рядов (42 ячейки; февраль 2027 — 4 ряда дней, февраль 2026 — 5, ноябрь и август 2026 — 6) — лишние ячейки невидимы', rows.every(r => r[0] === 42 && r[2]) && rows[0][1] === 8 && rows[1][1] === 6 && rows[3][1] === 14, JSON.stringify(rows));
  // отправка — с рангом
  let sent = null; w.fetch = (url, opt) => { if (opt && opt.method === 'POST') sent = JSON.parse(opt.body); return Promise.resolve({ json: () => Promise.resolve({ ok: true }) }); };
  E(w, "data.rank = 'b'; syncToLeaderboard()");
  const sentB = sent && sent.rk; E(w, "data.rank = null; syncToLeaderboard()");
  check('LB11 v7.6.10: в Реестр отправляется ранг (b; без ранга — null)', sentB === 'b' && sent.rk === null, JSON.stringify(sent));
  // окно Реестра с ответом скрипта
  const open = async (res, setup) => { E(w, setup || ''); w.fetch = () => Promise.resolve({ json: () => Promise.resolve(res) }); E(w, 'openLeaderboard()'); await new Promise(r => setTimeout(r, 60)); return D.getElementById('leaderboardContent'); };
  const top = [{ rank: 1, name: 'A', level: 60, rk: 'monarch', bestStreak: 9 }, { rank: 2, name: 'Я', level: 20, rk: null, bestStreak: 6 }, { rank: 3, name: 'C', level: 10, rk: 'd', bestStreak: 3 }];
  let c = await open({ ok: true, top, you: top[1] });
  const cards = [...c.querySelectorAll('.item-card')];
  check('LB12 карточка — три строки: «#N Имя … N ур.», ранг (как в «Статусе»: своим цветом, без ранга — «Без ранга» серым), «Лучшая серия дней: N»',
    cards.length === 3 && /^#1\s+A\s+60 ур\.$/.test(cards[0].querySelector('.item-name').textContent.replace(/ /g, ' ').trim().replace(/\s+/g, ' ')) && cards[0].querySelector('.lb-rk').classList.contains('rk-monarch') && cards[0].querySelector('.lb-rk .sc-rank').textContent === 'Shadow Monarch'
    && cards[1].querySelector('.lb-rk').classList.contains('rk-e') && cards[1].querySelector('.lb-rk .sc-rank').textContent === 'Без ранга' && cards[2].querySelector('.sc-rank').textContent === 'D-Rank'
    && cards[0].querySelector('.item-desc').textContent === 'Лучшая серия дней: 9' && cards[0].children[0].children.length === 3);
  check('LB13 своя карточка в десятке подсвечена (голубая рамка), чужие — нет; подсказки нет', cards[1].classList.contains('lb-you') && /#40c0ff/.test(cards[1].getAttribute('style')) && !cards[0].classList.contains('lb-you') && !c.querySelector('.lb-hint'));
  c = await open({ ok: true, top, you: { rank: 14, name: 'Я', level: 5, rk: 'e', bestStreak: 1 } });
  check('LB14 своё место ниже десятки — отдельной подсвеченной карточкой', c.querySelectorAll('.item-card').length === 4 && c.querySelectorAll('.lb-you').length === 1 && /#14/.test(c.querySelector('.lb-you .item-name').textContent));
  c = await open({ ok: true, top, you: null, me: 'check' }, "data.playerName = 'Эглант'; data.history = { '2026-10-01': { status: 'success' } }");
  check('LB15 себя нет в списке, данные отправляются — «Данные появятся в Реестре после проверки.»', c.querySelector('.lb-hint') && c.querySelector('.lb-hint').textContent === 'Данные появятся в Реестре после проверки.' && !c.querySelector('.lb-you'));
  c = await open({ ok: true, top: [], you: null }, "data.playerName = 'Игрок'");
  check('LB16 приложение данные не отправляет (имя «Игрок» или нет выполненного дня) — правило Реестра; пустой Реестр — «Реестр пока пуст.» и подсказка',
    /Реестр пока пуст\./.test(c.textContent) && c.querySelector('.lb-hint').textContent === 'В Реестре отображаются Игроки со своим именем и регулярным выполнением дневного задания.');
  c = await open({ ok: true, top: [{ rank: 1, name: 'Old', level: 7, bestStreak: 2 }], you: null }, "data.playerName = 'Эглант'");
  check('LB17 ответ прежнего скрипта (без rk) — «Без ранга», окно работает', c.querySelector('.sc-rank').textContent === 'Без ранга');
  const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n');
  { const bad = css.split('\n').filter(l => /\{/.test(l) && /#(leaderboardContent|legendBody)\b/.test(l.split('{')[0]) && !/\[data-gid="(leaderboardContent|legendBody)"\]/.test(l));
    check('LB19 v7.6.11: правила Реестра и легенды Летописи узнают и копию закрываемого окна (:is(#имя, [data-gid="имя"])) — подсказка и ранг при закрытии не прыгают', bad.length === 0, bad.join(' | ')); }
  check('LB18 «Система»: оболочка окна Реестра — по высоте содержимого (рамка не короче содержимого)', /body\.theme-sys :is\(#leaderboardOverlay, \[data-gid="leaderboardOverlay"\]\) \.sf-win\.mwin \{ height: auto; \}/.test(css));
  w.close();
}

// ===== v6.9.1: легенда Летописи — для каждого цвета дня есть пункт =====
async function legendTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document;
  const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  // цвета рамок дней календаря по статусам Летописи
  const dayColor = st => { const m = css.match(new RegExp('\\.day-cell\\.' + st + ' \\{ border-color: (#[0-9a-f]{6})')); return m ? m[1] : null; };
  const statuses = JSON.parse(E(w, `(() => { const f = sanitizeImportedData.toString(); const m = f.match(/VALID_STATUSES = (\\[[^\\]]+\\])/); return JSON.stringify(eval(m[1])); })()`));
  const items = [...D.querySelectorAll('#legendBody > span')].map(sp => ({ text: sp.textContent.trim(), border: (sp.querySelector('.cal-swatch') || {}).getAttribute ? sp.querySelector('.cal-swatch').getAttribute('style') || '' : '' }));
  const missing = statuses.filter(st => { const c = dayColor(st); return !c || !items.some(i => i.border.includes('2px solid ' + c)); });
  check('LG1 для каждого статуса дня в календаре есть пункт легенды того же цвета', missing.length === 0, 'нет: ' + missing.join(', ') + ' | статусы: ' + statuses.join(','));
  { E(w, 'calRenderCalendar()'); const ok = D.getElementById('legExOk'), fl = D.getElementById('legExFail');
    check('LG5 v7.6.8: «Испытание ранга пройдено» — только золотой квадратик (без шестигранника), «Испытание ранга» — только серый шестигранник (без квадратика)',
      !!ok && ok.classList.contains('cal-swatch') && !ok.querySelector('svg') && /#ffd34d/.test(ok.getAttribute('style'))
      && !!fl && fl.classList.contains('cal-ex') && !!fl.querySelector('svg path') && !fl.closest('.cal-swatch') && !fl.parentElement.querySelector('.cal-swatch')); }
  { E(w, 'openChronicle()'); const lb = D.getElementById('legendBody'), cap = D.getElementById('legendToggle'), hx = D.getElementById('legExFail');
    check('LG6 v7.6.9: «Обозначения» видны сразу и не сворачиваются — подпись без треугольника и без нажатия',
      w.getComputedStyle(lb).display === 'flex' && cap.textContent.trim() === 'Обозначения' && !cap.getAttribute('onclick') && !D.getElementById('legendArrow') && E(w, 'typeof toggleCalLegend') === 'undefined' && w.getComputedStyle(cap).cursor === 'default' && w.getComputedStyle(cap).paddingTop === '4px' && w.getComputedStyle(lb).marginTop === '4px' && w.getComputedStyle(lb).marginBottom === '15px');
    const kf = (css.match(/@keyframes calExBreath \{([\s\S]*?)\} \}/) || [])[1] || '';
    const order = [...kf.matchAll(/color: (#[0-9a-f]{6})/g)].map(m => m[1]);
    const want = JSON.parse(E(w, "JSON.stringify(['e','d','c','b','a','s','national','sss','monarch'].map(k => RANK_COLORS[k]))"));
    const grey = (kf.match(/color: rgba\(170,190,215,\.45\)/g) || []).length;
    const pct = [...kf.matchAll(/([\d.]+)%/g)].map(m => +m[1]);
    check('LG7 v7.6.9: значок «Испытание ранга» дышит 27 с: серый → E → серый → D … → Shadow Monarch, на ранг 1 / 0,5 / 1 / 0,5 с, со свечением цвета ранга',
      JSON.stringify(order) === JSON.stringify(want) && grey === 10 && pct.length === 37 && Math.abs(pct[1] - 100 / 27) < 0.01 && Math.abs(pct[2] - 150 / 27) < 0.01 && Math.abs(pct[3] - 250 / 27) < 0.01 && Math.abs(pct[4] - 300 / 27) < 0.01
      && /5\.556%, 9\.259% \{ color: #aaaaaa; filter: drop-shadow\(0 0 3px #aaaaaa\); \}/.test(kf)
      && hx.classList.contains('ex-breath') && w.getComputedStyle(hx).animationName === 'calExBreath' && w.getComputedStyle(hx).animationDuration === '27s' && w.getComputedStyle(hx).animationIterationCount === 'infinite'
      && hx.querySelector('path').getAttribute('stroke') === 'currentColor', JSON.stringify({ order, grey, n: pct.length }));
    let restarted = false; const oR = hx.classList.remove.bind(hx.classList); hx.classList.remove = (...c) => { if (c.includes('ex-breath')) restarted = true; return oR(...c); };
    E(w, "document.getElementById('chronicleOverlay').style.display = 'none'; openChronicle()");
    const kept = (() => { let r = false; hx.classList.remove = (...c) => { if (c.includes('ex-breath')) r = true; return oR(...c); }; E(w, 'calShiftMonth(-1); calGoToday()'); return !r; })();
    check('LG8 v7.6.9: при каждом открытии Летописи «дыхание» начинается заново (с серого и ранга E), листание месяцев его не сбрасывает', restarted && kept && hx.classList.contains('ex-breath'));
    hx.classList.remove = oR; E(w, "document.getElementById('chronicleOverlay').style.display = 'none'"); }
  const names = items.map(i => i.text);
  check('LG2 «Заморожено» — сразу после «Защищено»', names.indexOf('Заморожено') === names.indexOf('Защищено') + 1, names.join(' | '));
  const fr = items.find(i => i.text === 'Заморожено');
  check('LG3 квадратик «Заморожено»: ледяная рамка со свечением, как у дня', !!fr && fr.border.includes('2px solid #c8f5ff') && fr.border.includes('rgba(200,245,255,0.5)'));
  check('LG4 слово совпадает с итогами месяца («заморожено»)', /заморожено \$\{frozenCount\}/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8')));
}

// ===== v6.9.0: Бремя на карточках, чекбоксы, уведомление о выполнении, Перенос, Реестр =====
async function v690Tests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const w = boot(); await sleep(250);
  const D = w.document, cs = el => w.getComputedStyle(el);
  E(w, `data.paceControl = false; data.curseActiveToday = false; data.pendingCurse = false; data.isGoalMet = false; data.completed = {}; render()`);
  const list = D.querySelector('.quest-list'), item = id => D.querySelector(`.quest-list > .quest-item[data-id="${id}"]`);
  // --- чекбоксы ---
  const vis = [...D.querySelectorAll('.quest-list > .quest-item')].filter(i => i.style.display !== 'none');
  check('V1 у каждой видимой карточки чекбокс слева внизу, 22px', vis.every(i => { const q = i.querySelector(':scope > .qcheck'); return q && cs(q).width === '22px' && cs(q).left === '16px' && cs(q).bottom === '19px'; }));
  const q0 = item('pushups').querySelector(':scope > .qcheck');
  check('V2 не выполнено: целый тусклый контур, без галочки', !q0.classList.contains('done') && !!q0.querySelector('.qc-full') && cs(q0.querySelector('.qc-gap')).display === 'none');
  E(w, `data.completed = { pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups') - 1 }; render()`);
  item('pushups').querySelector('.add').click();
  const q1 = item('pushups').querySelector(':scope > .qcheck');
  check('V3 закрытие упражнения: контур с разрывом, галочка, анимация прорисовки', q1.classList.contains('done') && q1.classList.contains('drawing') && cs(q1.querySelector('.qc-gap')).display !== 'none' && cs(q1.querySelector('.qc-full')).display === 'none');
  check('V4 цвет галочки обычно — зелёный', ['#3dff8f','rgb(61,255,143)'].includes(cs(q1.querySelector('.qc-tick')).stroke.replace(/\s/g, '').toLowerCase()));
  E(w, `data.activeScroll = 'contract'; render()`);
  check('V4a под свитком — зелёный', ['#3dff8f','rgb(61,255,143)'].includes(cs(q1.querySelector('.qc-tick')).stroke.replace(/\s/g, '').toLowerCase()));
  const w2 = boot(); await sleep(250);
  E(w2, `data.paceControl = false; data.completed = { pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups') }; render()`);
  const q2 = w2.document.querySelector('.quest-list > .quest-item[data-id="pushups"] > .qcheck');
  check('V5 при открытии приложения выполненное — сразу, без анимации', q2.classList.contains('done') && !q2.classList.contains('drawing'));
  E(w, `data.activeScroll = null; data.isGoalMet = true; data.limitBreakRoundPending = true; render()`);
  check('V6 после начала Предела чекбоксов нет', [...D.querySelectorAll('.quest-list > .quest-item > .qcheck')].every(q => q.style.display === 'none'));
  E(w, `data.isGoalMet = false; data.limitBreakRoundPending = false; data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 3600000; render()`);
  check('V7 под Заморозкой чекбоксы на месте', [...D.querySelectorAll('.quest-list > .quest-item > .qcheck')].some(q => q.style.display !== 'none'));
  E(w, `data.activeScroll = 'transfer'; data.transferExerciseId = 'squats'; render()`);
  check('V8 снятое Переносом упражнение скрыто вместе с чекбоксом', item('squats').style.display === 'none');
  E(w, `data.activeScroll = null; data.transferExerciseId = null; data.freezeEndTimestamp = null; render()`);
  // --- Бремя ---
  check('V9 без Бремени рамки обычные', !list.classList.contains('burden-active'));
  E(w, `data.pendingCurse = true; render()`);
  check('V10 ожидающее Бремя — рамки обычные', !list.classList.contains('burden-active'));
  E(w, `data.pendingCurse = false; data.curseActiveToday = true; render()`);
  check('V11 при Бремени красные рамки у карточек', list.classList.contains('burden-active') && cs(item('squats')).borderColor.replace(/\s/g, '').startsWith('rgba(255,85,102'));
  check('V12 галочка под Бременем — красная', ['#ff4d5e','rgb(255,77,94)'].includes(cs(q1.querySelector('.qc-tick')).stroke.replace(/\s/g, '').toLowerCase()));
  E(w, `data.activeScroll = 'contract'; render()`);
  check('V12a «Бремя + свиток» — красная', ['#ff4d5e','rgb(255,77,94)'].includes(cs(q1.querySelector('.qc-tick')).stroke.replace(/\s/g, '').toLowerCase()));
  E(w, `data.activeScroll = null; render()`);
  item('squats').querySelector('.add').click();
  await sleep(30);   // сбой запускается после перерисовки
  const sq = item('squats');
  check('V13 засчитанное нажатие под Бременем — сбой А (3 полосы карточки) и Б (2 копии числа)', sq.classList.contains('qg-on') && sq.querySelectorAll(':scope > .qg-slice').length === 3 && sq.querySelectorAll('.counter > .qg-num').length === 2);
  check('V14 копии без повторяющихся id', D.querySelectorAll('#squats').length === 1 && D.querySelectorAll('#pushups').length === 1);
  await sleep(450);
  check('V15 после сбоя следов нет', !sq.classList.contains('qg-on') && !sq.querySelector('.qg-slice,.qg-num'));
  E(w, `data.paceControl = true; data.paceWindow = { start: Date.now(), used: 2, locked: true, hot: [] }; render()`);
  item('press').querySelector('.add').click();
  check('V16 отклонённое из-за темпа нажатие — без сбоя карточки', !item('press').classList.contains('qg-on') && !item('press').querySelector('.qg-slice'));
  E(w, `data.paceControl = false; data.paceWindow = emptyPaceWindow(); burdenGlitchTick()`);
  check('V17 микросбой запланирован при Бремени', E(w, 'questMicroTimer !== null'));
  E(w, `data.activeScroll = 'freeze'; burdenGlitchTick()`);
  check('V18 под Заморозкой микросбоев нет', E(w, 'questMicroTimer === null'));
  E(w, `data.activeScroll = null; data.curseActiveToday = false; burdenGlitchTick(); render()`);
  check('V19 Бремя закончилось — таймер снят, рамки обычные', E(w, 'questMicroTimer === null') && !list.classList.contains('burden-active'));
  // --- уведомление о выполнении ---
  const show = (body, check) => { E(w, `displayNotificationNow({ body: ${JSON.stringify(body)}, tone: 'info', check: ${check} })`); const a = D.querySelectorAll('.system-popup'); return a[a.length - 1]; };
  const clear = () => D.querySelectorAll('.system-popup').forEach(p => p.click());
  const texts = JSON.parse(E(w, 'JSON.stringify(SYSTEM_NOTICES.complete)'));
  let p = show(texts[3], true);
  const nc = p.querySelector(':scope > .notice-check, .gp-inner > .notice-check') || p.querySelector('.notice-check');
  check('V20 уведомление о выполнении: чекбокс 32px по центру под текстом', !!nc && cs(nc).width === '32px' && cs(nc).marginLeft === 'auto' && nc.previousElementSibling.classList.contains('system-popup-body'));
  const css690 = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('V21 галочка зелёная, прорисовывается после появления (через 0,3 с, за 0,5 с)', !nc.classList.contains('red') && /\.notice-check \.qc-tick \{ animation: qcDraw 0\.5s ease-out 0\.3s both; \}/.test(css690));
  clear();
  p = show('Получен предмет: Руна Роста', false);
  check('V22 в других уведомлениях чекбокса нет', !p.querySelector('.notice-check'));
  clear();
  E(w, `data.curseActiveToday = true`);
  p = show(texts[0], true);
  check('V23 под Бременем галочка красная, окно со сбоем Аномалии', p.querySelector('.notice-check').classList.contains('red') && p.dataset.glitch === 'anomaly');
  clear(); E(w, `data.curseActiveToday = false`);
  // уведомление ставится в очередь именно с чекбоксом и в журнал пишется текстом
  E(w, `data.completed = {}; data.dailyNotices.complete = false; data.isGoalMet = false; document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); }); data.completed.press -= 1; render();
        window.__Q = []; const _enq = enqueueNotification; enqueueNotification = pl => { window.__Q.push(pl); };`);
  item('press').querySelector('.add').click();
  await sleep(4700);
  const Q = JSON.parse(E(w, 'JSON.stringify(window.__Q)')), qc = Q.find(x => x.check);
  check('V24 при выполнении дня уведомление идёт с чекбоксом, текст из списка выполнения', !!qc && texts.includes(qc.body), JSON.stringify(Q.map(x => [x.body.slice(0, 20), !!x.check])));
  E(w, `logNotification(${JSON.stringify(texts[1])})`);
  check('V25 журнал — только текст', E(w, 'data.notificationLog[0].text') === texts[1]);
  // --- Перенос ---
  const tr = async (setup) => { const w3 = boot(); await sleep(250); E(w3, `window.__N = []; showNotice = (m) => window.__N.push(m); data.consumables = { scroll_transfer: 1 }; data.activeScroll = null; data.pendingScroll = null; ${setup}; performUseItem('scroll_transfer')`); return E(w3, 'window.__N[0]'); };
  const t1 = await tr(`data.completed = { pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups') }`);
  const t2 = await tr(`data.completed = { pushups: 1, squats: 1, pullups: 1, press: 1, steps: 100 }`);
  check('V26 Перенос: причина — упражнение уже выполнено', t1 === 'Использование Свитка Переноса невозможно: уже есть выполненные упражнения.', t1);
  const t3 = await tr(`data.isGoalMet = true; data.limitBreaksToday = 1; data.dailyNotices.complete = true; data.completed = { pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups'), squats: getDynamicTarget(120, data.dailyTargetLevel, 'squats'), pullups: getDynamicTarget(40, data.dailyTargetLevel, 'pullups'), press: getDynamicTarget(100, data.dailyTargetLevel, 'press'), steps: getDynamicTarget(10000, data.dailyTargetLevel, 'steps') }`);
  check('V26a (v7.5.3) Перенос после пройденного раунда Предела — тот же универсальный текст', t3 === 'Использование Свитка Переноса невозможно: уже есть выполненные упражнения.', t3);
  check('V27 Перенос: причина — все упражнения уже начаты', t2 === 'Использование Свитка Переноса невозможно: все упражнения уже начаты.', t2);
  const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
  check('V28 текста «Свиток нельзя применить сейчас» больше нет', !raw.includes('Свиток нельзя применить сейчас'));
  // --- Реестр ---
  const reg = async (setup) => { const w4 = boot(); await sleep(250); E(w4, `window.__S = 0; syncToLeaderboard = () => { window.__S++; }; data.lastSyncPeriod = null; ${setup}`); return w4; };
  let r = await reg(`data.playerName = 'Сон'; data.history = {}; data.dailyNotices.complete = false; trySyncRegistry()`);
  check('V29 без выполненного дня — отправки нет, период не потрачен', E(r, 'window.__S') === 0 && E(r, 'data.lastSyncPeriod') === null);
  r = await reg(`data.playerName = ''; data.history = { '2026-09-01': { status: 'success' } }; trySyncRegistry()`);
  check('V30 без своего имени — отправки нет', E(r, 'window.__S') === 0);
  r = await reg(`data.playerName = 'Игрок'; data.history = { '2026-09-01': { status: 'success' } }; trySyncRegistry()`);
  check('V31 имя «Игрок» — отправки нет', E(r, 'window.__S') === 0);
  r = await reg(`data.playerName = 'Сон'; data.history = { '2026-09-01': { status: 'success' } }; trySyncRegistry(); trySyncRegistry()`);
  check('V32 успешный день и своё имя — отправка, один раз за период', E(r, 'window.__S') === 1 && E(r, 'data.lastSyncPeriod') === E(r, 'getCurrentSyncPeriodKey()'));
  r = await reg(`data.playerName = 'Сон'; data.history = {}; data.dailyNotices.complete = false; data.paceControl = false; data.completed = {}; data.isGoalMet = false;
    document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); }); data.completed.press -= 1; render()`);
  r.document.querySelector('.quest-list > .quest-item[data-id="press"] .add').click();
  check('V33 отправка сразу при выполнении дневного задания', E(r, 'window.__S') === 1);
  r = await reg(`data.playerName = ''; data.history = { '2026-09-01': { status: 'success' } }; trySyncRegistry(); backupModalStep = 'editName'; renderBackupModal();`);
  const inp = r.document.getElementById('editNameInput');
  if (inp) { inp.value = 'Сон'; E(r, 'submitEditName()'); }
  check('V34 отправка сразу после задания имени (при выполненном дне)', !!inp && E(r, 'window.__S') === 1);
}

// ===== v6.8.6: сбой вывода в уведомлениях =====
async function glitchTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const w = boot(); await sleep(250);
  const D = w.document;
  const show = (body, tone) => { E(w, `displayNotificationNow({ body: ${JSON.stringify(body)}, tone: '${tone || 'info'}', skipLog: false })`); const all = D.querySelectorAll('.system-popup'); return all[all.length - 1]; };
  const clear = () => D.querySelectorAll('.system-popup').forEach(p => p.click());
  E(w, `data.curseActiveToday = false; data.pendingCurse = false;`);
  let p = show('Получен предмет: Руна Роста');
  check('G1 обычное уведомление — без сбоя', !p.dataset.glitch && !p.querySelector('.gp-noise') && !p.querySelector('.gp-slice'));
  clear();
  E(w, `data.pendingCurse = true;`);
  p = show('Получен предмет: Руна Роста');
  check('G2 ожидающее Бремя — без сбоя', !p.dataset.glitch);
  clear();
  E(w, `data.pendingCurse = false;`);
  p = show(E(w, 'PACE_NOTICE'), 'warn');
  check('G3 темп без Бремени — «перегрузка»: оранжевый, без срезов, есть помехи', p.dataset.glitch === 'pace' && !p.classList.contains('gp-anomaly') && !p.querySelector('.gp-slice') && !!p.querySelector('.gp-noise'));
  const fxP = [...p.classList].filter(c => c.startsWith('gfx-')).sort().join(',');
  check('G4 у перегрева только расслоение и помехи', fxP === 'gfx-noise,gfx-split', fxP);
  check('G5 текст и тон не меняются', p.querySelector('.system-popup-body').textContent === E(w, 'PACE_NOTICE') && p.querySelector('.system-popup-body').classList.contains('tone-warn'));
  await sleep(800);
  check('G6 перегрев: всплеск снимается, повторов нет', !p.classList.contains('glitch') && p._glitchTimers.length === 0);
  clear();
  E(w, `data.curseActiveToday = true;`);
  p = show('Получен предмет: Руна Роста');
  check('G7 при действующем Бремени любое уведомление — «наводка»: красная рамка, срезы, помехи', p.dataset.glitch === 'anomaly' && p.classList.contains('gp-anomaly') && p.querySelectorAll('.gp-slice').length === 3 && !!p.querySelector('.gp-noise'));
  const fxA = [...p.classList].filter(c => c.startsWith('gfx-')).sort().join(',');
  check('G8 у Аномалии все пять приёмов', fxA === 'gfx-flicker,gfx-noise,gfx-shake,gfx-slice,gfx-split', fxA);
  await sleep(800);
  check('G9 Аномалия: всплеск снят, запланированы микросбои', !p.classList.contains('glitch') && p._glitchTimers.length > 0);
  p.click(); const g10now = p._glitchStopped === true && p._glitchTimers.length === 0 && p.classList.contains('sp-out');
  await sleep(320);   // v7.3.6: уведомление уходит 0,25 с, затем удаляется
  check('G10 закрытие останавливает все таймеры сбоя', g10now && !p.isConnected);
  p = show(E(w, 'PACE_NOTICE'), 'warn');
  check('G11 темп во время Бремени — «наводка» Аномалии', p.dataset.glitch === 'anomaly');
  clear();
  check('G12 журнал уведомлений — обычный текст', E(w, 'data.notificationLog[0].text') === E(w, 'PACE_NOTICE'));
  const cs = w.getComputedStyle(D.querySelector('.system-popup') || show('x'));
  const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('G13 дрожь сдвигает только содержимое, не окно', /\.system-popup\.glitch\.gfx-shake \.gp-inner \{ transform:/.test(css) && !/\.system-popup\.glitch\.gfx-shake \{/.test(css));
  clear();
}

// ===== v6.8.5: «Контур снаряжения» =====
async function contourNamingTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document;
  E(w, `data.level = 50; data.inventory = Object.keys(ARTEFACTS).filter(k => ARTEFACTS[k].level <= 50); data.equippedArtifacts = [null,null,null,null]; updateStatusUI();`);
  check('CN1 заголовок секции в «СТАТУСЕ» — «КОНТУР СНАРЯЖЕНИЯ»', [...D.querySelectorAll('.st-sec-title')].some(t => t.textContent === 'КОНТУР СНАРЯЖЕНИЯ'));
  D.querySelector('#eqSlots .eq-slot:not(.locked)').click();
  check('CN2 заголовок окна выбора — «КОНТУР СНАРЯЖЕНИЯ»', D.getElementById('equipHeader').textContent === 'КОНТУР СНАРЯЖЕНИЯ');
  check('CN3 глава Кодекса: название и полный текст', E(w, 'CODEX_CHAPTERS.equipment.title') === 'Контур снаряжения' && E(w, 'CODEX_CHAPTERS.equipment.content') ===
    'Сила артефакта не пробуждается сама по себе: Система связывает её с Игроком лишь тогда, когда артефакт размещён в контуре снаряжения. Вместимость контура ограничена: Система расширяет её, когда Игрок доказывает, что готов нести больше. Извлечённый из контура артефакт не утрачивает силы — он ждёт своего часа. Выбор снаряжения — выбор пути: Игрок сам решает, какая сила сопровождает его.');
  const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
  const code = raw.split('\n').filter(l => !/^\s*(\/\/|\/\*|\*|<!--)/.test(l)).join('\n');
  check('CN4 в текстах нет «контуры/контуров/контурах» и заголовка «СНАРЯЖЕНИЕ»', !/контур(ы|ов|ах)\b/.test(code) && !/СНАРЯЖЕНИЕ/.test(code));
  const readme = require('fs').readFileSync(require('path').join(__dirname, '..', 'README.md'), 'utf-8');
  check('CN5 README: «при размещении в контуре снаряжения»', readme.includes('при размещении в контуре снаряжения') && !readme.includes('контурах'));
}

// ===== v6.8.4: Свиток Отречения подавляет артефакты и Силу; подавленные в панели =====
async function renunciationTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const mk = async (extra) => { const w = boot(); await sleep(250);
    E(w, `data.level = 80; data.inventory = Object.keys(ARTEFACTS); data.curseActiveToday = false; data.pendingCurse = false; data.insurance = false; data.insuranceSourceId = null;
          data.stats.str = 60; data.stats.int = 10; data.stats.agi = 10; data.stats.sta = 10; data.expBoostToday = 0; data.creditBoostToday = 0; data.paceControl = false; ${extra || ''}; render();`); return w; };
  { const w = await mk(`data.equippedArtifacts = ['crystal_shadow', null, null, null]`);
    const exp = (r, eq) => E(w, `(() => { data.activeScroll = ${r ? "'renunciation'" : 'null'}; data.equippedArtifacts = ${eq ? "['crystal_shadow', null, null, null]" : '[null, null, null, null]'}; return getDynamicExp(1000, 1, 'steps'); })()`);   // v7.5.0: шаги — без бонуса Силы
    check('RN1 опыт: Кристалл Теней (+5%) действует без Отречения и не действует под ним',
      exp(false, true) - exp(false, false) === 50 && exp(true, true) === exp(true, false), `${exp(false, true)}-${exp(false, false)} / ${exp(true, true)}-${exp(true, false)}`); }
  { const creds = async r => { const w = await mk(`data.equippedArtifacts = ['crystal_shadow', null, null, null]; data.activeScroll = ${r ? "'renunciation'" : 'null'}; data.activeTitle = 'Новичок';
        data.completed = { pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups') - 1 }; data.credits = 0; data.isGoalMet = false;`);
      E(w, `Math.random = () => 0.99; render()`); w.document.querySelector('.quest-item[data-id="pushups"] .add').click(); return E(w, 'data.credits'); };
    const c0 = await creds(false), c1 = await creds(true);
    check('RN2 кредиты: Кристалл Теней (+15%) под Отречением не действует', Math.abs(c0 / c1 - 1.15) < 0.02, `${c0} / ${c1}`); }
  { const box = async r => { const w = await mk(`data.equippedArtifacts = ['crystal_shadow', null, null, null]; data.activeScroll = ${r ? "'renunciation'" : 'null'}; data.boxes = {}; data.isGoalMet = false; data.dailyNotices.complete = false;
        data.completed = {}; document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); }); data.completed.pushups -= 1;`);
      E(w, `Math.random = () => 0; render()`); w.document.querySelector('.quest-item[data-id="pushups"] .add').click(); return [E(w, "data.boxes['box_obsidian'] || 0"), E(w, 'data.activeScroll')]; };
    const b0 = await box(false), b1 = await box(true);
    check('RN3 шкатулка Кристалла Теней за полный день: без Отречения есть, под Отречением нет (Отречение снято)', b0[0] === 1 && b1[0] === 0 && b1[1] === null, JSON.stringify([b0, b1])); }
  { const pen = async (r, eq) => { const w = await mk(`data.equippedArtifacts = ${JSON.stringify(eq)}; data.activeScroll = ${r ? "'renunciation'" : 'null'}; data.exp = 90000;`);
      return E(w, `computePenaltyAndApply('2026-09-01').loss`); };
    const expected = async (useStr, useAmulet) => { const w = await mk(''); return E(w, `(() => { const base = 0.20 + Math.floor(data.level / 10) * 0.01; let p = Math.max(0.05, base - ${useStr ? '(data.stats.str - 10) * 0.0015' : '0'}) * [1,1.5,2,2.5,3,3.5,4,4.5,5][Math.min(8, data.penaltyStreak || 0)] * (data.curseActiveToday ? 3 : 1); ${useAmulet ? 'p *= 0.85;' : ''} return Math.floor(getExpToNext(data.level) * p + 1e-6); })()`); };
    const withAll = await pen(false, ['amulet_will', null, null, null]), renounced = await pen(true, ['amulet_will', null, null, null]);
    check('RN4 штраф без Отречения: Сила и Амулет Воли снижают', withAll === await expected(true, true), `${withAll} vs ${await expected(true, true)}`);
    check('RN5 штраф под Отречением: без Силы и без Амулета Воли', renounced === await expected(false, false), `${renounced} vs ${await expected(false, false)}`); }
  { const w = await mk(`data.equippedArtifacts = ['amulet_will', null, null, null]; data.activeScroll = 'renunciation'; data.isGoalMet = false; data.completed = {}; data.exp = 90000; data.lastReset -= 86400000;`);
    E(w, 'checkMissedDays()');
    const st = JSON.parse(E(w, 'JSON.stringify(data.penaltyStack[data.penaltyStack.length - 1])'));
    const exp = await (async () => { const w2 = await mk(''); return E(w2, `Math.floor(getExpToNext(data.level) * Math.max(0.05, 0.20 + Math.floor(data.level / 10) * 0.01) * [1,1.5,2,2.5,3,3.5,4,4.5,5][Math.min(8, data.penaltyStreak || 0)] * (data.curseActiveToday ? 3 : 1) + 1e-6)`); })();
    check('RN6 проваленный день под Отречением: штраф на сбросе без Силы и Амулета Воли', st && st.loss === exp, `${st && st.loss} vs ${exp}`); }
  { const w = await mk(`data.equippedArtifacts = ['seal_limit', null, null, null]; data.activeScroll = 'renunciation'`);
    check('RN7 Печать Предела под Отречением действует', E(w, 'getDailyLimitBreakCap()') === 2 + E(w, 'data.extraLimitBreaksToday || 0'));
    E(w, `data.equippedArtifacts = ['seal_growth', 'sphere_growth', 'crystal_shadow', null]; data.statPoints = 0; data.exp = getExpToNext(data.level); checkLevelUp()`);
    check('RN8 очки при повышении уровня под Отречением те же (5+3+4+6)', E(w, 'data.statPoints') === 18, E(w, 'data.statPoints')); }
  { const w = await mk(`data.equippedArtifacts = ['crystal_insight', 'crystal_speed', 'amulet_continuity', null]; data.stats.int = 50`);
    const exp = r => E(w, `(() => { data.activeScroll = ${r ? "'renunciation'" : 'null'}; if (!data.titlesUnlocked.includes('Целеустремлённый')) data.titlesUnlocked.push('Целеустремлённый'); data.activeTitle = 'Целеустремлённый'; return getDynamicExp(1000, 1, 'pushups'); })()`);
    check('RN9 ранее отключаемое (Интеллект, титул, Прозрения, Непрерывности) по-прежнему отключено', exp(true) === 1000 && exp(false) > 1000, `${exp(true)} / ${exp(false)}`); }
  // панель
  { const w = await mk(`data.equippedArtifacts = ['crystal_shadow', 'seal_growth', 'amulet_will', 'seal_limit']; data.activeScroll = 'renunciation'; data.titlesUnlocked = ['Пробужденный']; data.activeTitle = 'Пробужденный'`);   // v7.6.0: титул — за ранг E, не за уровень
    const eff = () => JSON.parse(E(w, 'JSON.stringify(window.__activeEffectsCache.map(e => ({ n: e.name, t: e.text, s: !!e.isSuppressed, a: !!e.isArtifact, ti: !!e.isTitle })))'));
    const list = eff(), arts = list.filter(e => e.a), title = list.find(e => e.ti);
    check('RN10 подавлены ровно Кристалл Теней и Амулет Воли; Печать Развития и Печать Предела — обычные',
      JSON.stringify(arts.map(e => [e.n, e.s])) === JSON.stringify([['Артефакт: Кристалл Теней (подавлен)', true], ['Артефакт: Печать Развития', false], ['Артефакт: Амулет Воли (подавлен)', true], ['Артефакт: Печать Предела', false]]), JSON.stringify(arts));
    check('RN11 титул подавлен: «(подавлен)» и строка о Свитке Отречения', !!title && title.s && / \(подавлен\)$/.test(title.n) && title.t.endsWith('\nДействие титула подавляется эффектом Свитка Отречения.'), title && JSON.stringify(title));
    check('RN12 подробности артефакта: эффект, затем строка о Свитке Отречения', arts[0].t === E(w, `artifactEffectText('crystal_shadow')`) + '\nДействие артефакта подавляется эффектом Свитка Отречения.');
    const btns = [...w.document.querySelectorAll('#effectsRow .effect-icon-btn')];
    const dim = btns.map(b => b.querySelector('img').classList.contains('suppressed') ? 'D' : '.').join(''), dots = btns.filter(b => b.querySelector('.eff-dot')).length;
    check('RN13 тусклые иконки только у подавленных; точки-метки на месте', dim.endsWith('DD.D.') && dots === 5, `${dim}, точек ${dots}`);
    check('RN14 перенос строки в подробностях', w.getComputedStyle(w.document.getElementById('effectDetailText')).whiteSpace === 'pre-line');
    E(w, `data.activeScroll = null; render()`);
    check('RN15 после снятия Отречения всё обычное', eff().every(e => !e.s && !/подавлен/.test(e.n)));
    E(w, `data.pendingScroll = 'renunciation'; render()`);
    check('RN16 ожидающее Отречение ничего не подавляет', eff().filter(e => e.a || e.ti).every(e => !e.s)); }
  { const w = await mk('');
    check('RN17 описание Шкатулки Тёмного Кварца (v7.5.6: «…, иногда — кредиты. Среди предметов — более сильные версии расходников…»)', E(w, `BOX_CATALOG.box_dark_quartz.desc`) === 'Содержит 2–5 предметов высокого качества, иногда — кредиты. Среди предметов — более сильные версии расходников, могут быть ключи от запертых шкатулок.' && !E(w, `BOX_CATALOG.box_dark_quartz.desc`).includes('усиленн')); }
}

// ===== v6.8.2: артефакты в панели эффектов, четыре контура =====
async function effectsPanelTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const w = boot(); await sleep(250);
  const D = w.document, $ = id => D.getElementById(id), cs = el => w.getComputedStyle(el);
  E(w, `data.level = 80; data.inventory = Object.keys(ARTEFACTS); data.activeScroll = null; data.curseActiveToday = false; data.pendingCurse = false;
        data.insurance = true; data.insuranceSourceId = 'rune_protection'; data.expBoostToday = 0.55; data.expBoostSourceId = 'crystal_clarity';
        if (!data.titlesUnlocked.includes('Целеустремлённый')) data.titlesUnlocked.push('Целеустремлённый'); data.activeTitle = 'Целеустремлённый'; data.consecutiveDays = 7;   // v7.6.0: без серии титул снимается, а «Пробужденный» за уровень больше не выдаётся
        data.equippedArtifacts = ['crystal_shadow', 'amulet_will', 'crystal_insight', null]; render();`);
  const names = () => JSON.parse(E(w, 'JSON.stringify(window.__activeEffectsCache.map(e => e.name))'));
  const n1 = names(), iT = n1.findIndex(n => n.startsWith('Титул: '));
  check('EP1 порядок: временные → титул → артефакты в порядке контуров',
    iT > 0 && JSON.stringify(n1.slice(iT + 1)) === JSON.stringify(['Артефакт: Кристалл Теней', 'Артефакт: Амулет Воли', 'Артефакт: Кристалл Прозрения']) && n1.slice(0, iT).every(n => !n.startsWith('Артефакт') && !n.startsWith('Титул')), n1.join(' | '));
  const btns = [...D.querySelectorAll('#effectsRow .effect-icon-btn')];
  const dots = btns.map(b => b.querySelector('.eff-dot') ? (b.querySelector('.eff-dot').classList.contains('art') ? 'A' : 'T') : '-').join('');
  check('EP2 точки: у артефактов голубая, у титула зелёная, у остальных нет', dots === '-'.repeat(iT) + 'TAAA', dots);
  const d = btns[iT + 1].querySelector('.eff-dot');
  check('EP3 точка 7px справа снизу, цвета', cs(d).width === '7px' && cs(d).right === '-1px' && cs(d).bottom === '-1px' && cs(d).backgroundColor.replace(/\s/g, '') === 'rgb(64,192,255)'
    && cs(btns[iT].querySelector('.eff-dot')).backgroundColor.replace(/\s/g, '') === 'rgb(64,255,170)');
  E(w, `toggleActiveEffect(${iT + 1})`);
  check('EP4 подробности артефакта: «Артефакт: …» и эффект без приставки', $('effectDetailName').textContent === 'Артефакт: Кристалл Теней'
    && $('effectDetailText').textContent === E(w, `artifactEffectText('crystal_shadow')`) && !$('effectDetailText').textContent.includes('При размещении'));
  check('EP5 у артефактов нет разрядов, у руны есть', btns.slice(iT).every(b => !b.querySelector('.rune-bolt')) && btns.some(b => b.querySelector('.rune-bolt')));
  const row = $('effectsRow'), rs = cs(row);
  check('EP6 одна строка с прокруткой вбок, без полос прокрутки', rs.flexWrap === 'nowrap' && rs.overflowX === 'auto' && rs.scrollbarWidth === 'none');
  check('EP7 запас под свечение 12/10px компенсирован (размер панели прежний)', rs.paddingTop === '12px' && rs.paddingLeft === '10px' && rs.marginTop === '-12px' && rs.marginLeft === '-10px');
  // затухание (jsdom не считает раскладку — подставляем размеры)
  Object.defineProperty(row, 'scrollWidth', { configurable: true, get: () => 600 }); Object.defineProperty(row, 'clientWidth', { configurable: true, get: () => 300 });
  row.scrollLeft = 0; E(w, 'updateEffectsFade()');
  const f1 = [row.style.getPropertyValue('--fl'), row.style.getPropertyValue('--fr')];
  row.scrollLeft = 120; E(w, 'updateEffectsFade()');
  const f2 = [row.style.getPropertyValue('--fl'), row.style.getPropertyValue('--fr')];
  row.scrollLeft = 300; E(w, 'updateEffectsFade()');
  const f3 = [row.style.getPropertyValue('--fl'), row.style.getPropertyValue('--fr')];
  Object.defineProperty(row, 'scrollWidth', { configurable: true, get: () => 300 }); row.scrollLeft = 0; E(w, 'updateEffectsFade()');
  const f4 = [row.style.getPropertyValue('--fl'), row.style.getPropertyValue('--fr')];
  check('EP8 затухание 26px: в начале — только справа; сдвинули — с обеих сторон; в конце — только слева; без переполнения — нет',
    f1.join() === '0px,26px' && f2.join() === '26px,26px' && f3.join() === '26px,0px' && f4.join() === '0px,0px', JSON.stringify([f1, f2, f3, f4]));
  row.scrollLeft = 77; const keep = btns[1];
  E(w, `toggleActiveEffect(1)`);
  check('EP9 открытие подробностей не перерисовывает строку (прокрутка сохраняется)', $('effectsRow').querySelectorAll('.effect-icon-btn')[1] === keep && row.scrollLeft === 77);
  E(w, `extractArtifact('amulet_will')`);
  check('EP10 извлечённый артефакт исчезает из панели', !names().includes('Артефакт: Амулет Воли'));
  E(w, `equipArtifact('seal_growth', 1)`);
  check('EP11 снаряжённый появляется на месте своего контура', JSON.stringify(names().filter(n => n.startsWith('Артефакт'))) === JSON.stringify(['Артефакт: Кристалл Теней', 'Артефакт: Печать Развития', 'Артефакт: Кристалл Прозрения']));
  E(w, `data.insurance = false; data.insuranceSourceId = null; data.expBoostToday = 0; data.expBoostSourceId = null; data.activeTitle = 'Новичок'; render()`);
  check('EP12 панель видна, когда временных эффектов нет (только титул и артефакты)', $('effectsContainer').style.display === 'block' && names().every(n => n.startsWith('Артефакт') || n.startsWith('Титул')) && names().some(n => n.startsWith('Артефакт')));
  // «СТАТУС»: уведомление до 10-го уровня
  const w2 = boot(); await sleep(250);
  E(w2, `data.level = 5; data.inventory = []; data.equippedArtifacts = [null,null,null,null]; window.__N = []; const _sn = showNotice; showNotice = (m, t, x, s) => { window.__N.push([m, t]); return _sn(m, t, x, s); }; updateStatusUI();`);
  const cells = [...w2.document.querySelectorAll('#eqSlots .eq-slot')];
  cells[2].click(); cells[0].click(); cells[3].click();
  const N = JSON.parse(E(w2, 'JSON.stringify(window.__N)'));
  check('EP13 до 10-го: «Контур снаряжения недоступен на этом уровне.», информационный тон, без повторов', N.length === 1 && N[0][0] === 'Контур снаряжения недоступен на этом уровне.' && N[0][1] === 'info', JSON.stringify(N));
  E(w2, `data.level = 30; data.inventory = Object.keys(ARTEFACTS).filter(k => ARTEFACTS[k].level <= 30); window.__N = []; updateStatusUI();`);
  w2.document.querySelectorAll('#eqSlots .eq-slot.locked').forEach(c => c.click());
  check('EP14 с 10-го уровня закрытые контуры не реагируют', JSON.parse(E(w2, 'JSON.stringify(window.__N)')).length === 0 && w2.document.getElementById('equipOverlay').style.display !== 'flex');
}

// ===== v6.8.1: раздел «Контроль темпа» в Длани =====
async function paceSectionTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document;
  const titles = [...D.querySelectorAll('.backup-section-title')].map(t => t.textContent.trim());
  const iR = titles.indexOf('Реестр Игроков'), iP = titles.indexOf('Контроль темпа'), iF = titles.indexOf('Шкала усталости'), iT = titles.indexOf('Бег по треку'), iS = titles.indexOf('Сбросы');
  check('PS1 порядок: «Реестр Игроков» → «Контроль темпа» → «Шкала усталости» (v7.4.0) → «Бег по треку» (v8.0.0) → «Сбросы»', iR >= 0 && iP === iR + 1 && iF === iP + 1 && iT === iF + 1 && iS === iT + 1, titles.join(' | '));
  const tP = [...D.querySelectorAll('.backup-section-title')].find(t => t.textContent.trim() === 'Контроль темпа');
  const tR = [...D.querySelectorAll('.backup-section-title')].find(t => t.textContent.trim() === 'Реестр Игроков');
  const cs = el => w.getComputedStyle(el);
  check('PS2 заголовок в том же стиле, что у соседних разделов', tP.className === tR.className && cs(tP).fontFamily === cs(tR).fontFamily && cs(tP).fontSize === cs(tR).fontSize);
  const lbl = D.getElementById('paceControlLabel'), cb = D.getElementById('paceControlCheckbox');
  check('PS3 контроль включён: «Контроль: включён.», галочка', lbl.textContent === 'Контроль: включён.' && cb.classList.contains('on'));
  E(w, 'togglePaceControl()');
  check('PS4 контроль выключен: «Контроль: выключен.», галочки нет', lbl.textContent === 'Контроль: выключен.' && !cb.classList.contains('on'));
  E(w, 'togglePaceControl()');
  check('PS5 снова включён', lbl.textContent === 'Контроль: включён.' && cb.classList.contains('on'));
  const row = lbl.parentElement;
  check('PS6 строка оформлена как настройки Архива (тот же класс и раскладка)', row.classList.contains('backup-summary') && row.style.display === 'flex' && row.style.justifyContent === 'space-between'
    && row.querySelector('.sound-checkbox-zone .sound-checkbox') === cb);
}

// ===== v6.8.0: контроль темпа =====
async function paceTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const mk = async () => {
    const w = boot(); await sleep(250);
    E(w, `window.__t = Date.now(); Date.now = () => window.__t; window.__denied = 0; const _ps = playSound; playSound = n => { if (n === 'denied') window.__denied++; return _ps(n); };
          data.dailyTargetLevel = 80; data.completed = {}; data.isGoalMet = false; data.activeScroll = null; data.curseActiveToday = false; data.paceControl = true; data.paceWindow = emptyPaceWindow(); render();`);
    return w;
  };
  const tap = (w, id, v, n = 1) => { for (let i = 0; i < n; i++) { const b = w.document.querySelector(`.quest-item[data-id="${id}"] .add[data-value="${v}"]`); if (b && !b.disabled) b.click(); } };
  const cnt = (w, id) => E(w, `data.completed['${id}'] || 0`);
  const hot = (w, id) => [...w.document.querySelectorAll(`.quest-item[data-id="${id}"] .add`)].every(b => b.classList.contains('pace-hot'));
  const adv = (w, ms) => E(w, `window.__t += ${ms}; paceTick()`);
  { const w = await mk();
    check('PC0 контроль включён по умолчанию, чекбокс в Длани отмечен', E(w, 'data.paceControl') === true && w.document.getElementById('paceControlCheckbox').classList.contains('on'));
    tap(w, 'pushups', 10, 15);
    check('PC1 натыкать нельзя: 15 × «+10» отжиманий → засчитано 120 (два подхода)', cnt(w, 'pushups') === 120, cnt(w, 'pushups'));
    check('PC2 после отказа все три кнопки отжиманий перегреты, остаются нажимаемыми', hot(w, 'pushups') && [...w.document.querySelectorAll('.quest-item[data-id="pushups"] .add')].every(b => !b.disabled));
    check('PC3 кнопки приседаний до нажатия не перегреты', !hot(w, 'squats'));
    tap(w, 'squats', 1);
    check('PC4 окно закрыто для всех: «+1» приседаний — отказ, их кнопки перегреваются', cnt(w, 'squats') === 0 && hot(w, 'squats'));
    check('PC5 звук отказа на каждое отклонённое нажатие', E(w, 'window.__denied') === 4, E(w, 'window.__denied'));
    const n = E(w, `(currentNotificationBody === PACE_NOTICE ? 1 : 0) + notificationQueue.filter(x => x.body === PACE_NOTICE).length`);
    check('PC6 уведомление о темпе одно, при нескольких отказах подряд', n === 1, n);
    check('PC7 текст и тон уведомления', E(w, `PACE_NOTICE`) === 'Зафиксирован недопустимый темп. Последнее внесение не засчитано. Система восстанавливает контроль.'
      && E(w, `(notificationQueue.find(x => x.body === PACE_NOTICE) || { tone: 'warn' }).tone`) === 'warn');
    E(w, "data.runUnit = 'steps'; render()");   // v8.0.0: кнопки шагов (+100 / +500 / +1000) — в режиме шагов
    tap(w, 'steps', 1000, 80);
    check('PC8 шаги без ограничений: вся норма разом, запас окна не тратится', cnt(w, 'steps') >= E(w, `getDynamicTarget(10000, data.dailyTargetLevel, 'steps')`) && !hot(w, 'steps'));
    adv(w, 2 * 60000 + 10);
    check('PC9 конец окна: все кнопки остыли, окно пустое', !hot(w, 'pushups') && !hot(w, 'squats') && E(w, 'data.paceWindow.start') === null);
    tap(w, 'pushups', 10, 1);
    check('PC10 после остывания внесение снова засчитывается', cnt(w, 'pushups') === 130); }
  { const w = await mk();
    tap(w, 'pushups', 10, 6); tap(w, 'squats', 10, 8);
    check('PC11 общий запас: 60 отжиманий + 80 приседаний засчитаны', cnt(w, 'pushups') === 60 && cnt(w, 'squats') === 80);
    tap(w, 'press', 1);
    check('PC12 следующее нажатие любого упражнения — отказ', cnt(w, 'press') === 0 && hot(w, 'press')); }
  { const w = await mk();
    tap(w, 'pushups', 10, 1); adv(w, 60 * 60000); tap(w, 'pushups', 10, 20);
    check('PC13 запас не копится: +10, час перерыва, дальше подряд — засчитано ещё только 120', cnt(w, 'pushups') === 130, cnt(w, 'pushups')); }
  { const w = await mk();
    const target = E(w, `getDynamicTarget(100, data.dailyTargetLevel, 'pushups')`);
    let guard = 0; while (cnt(w, 'pushups') < target && guard++ < 50) { tap(w, 'pushups', 10, 3); adv(w, 150000); }
    check('PC14 честно по подходу (30) с перерывами 2,5 мин — ни одного отказа', cnt(w, 'pushups') >= target && E(w, 'window.__denied') === 0, `${cnt(w, 'pushups')} / ${target}`);
    const w2 = await mk();
    for (let i = 0; i < 60; i++) { tap(w2, 'press', 1); adv(w2, 3000); }
    check('PC15 по одному повторению каждые 3 с — ни одного отказа', cnt(w2, 'press') === 60 && E(w2, 'window.__denied') === 0); }
  { const w = await mk();
    tap(w, 'pushups', 10, 15);
    E(w, `data.completed = {}; document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); }); data.dailyNotices.complete = true; render()`);
    w.document.getElementById('limitBreakBtn').click(); w.document.querySelector('#confirmContent .confirm-btn-continue').click();
    check('PC16 начало раунда Предела сбрасывает окно', E(w, 'data.paceWindow.start') === null && !E(w, 'data.paceWindow.locked') && E(w, 'data.limitBreakRoundPending'));
    tap(w, 'pushups', 10, 15);
    check('PC17 в раунде Предела правило то же', cnt(w, 'pushups') === 120, cnt(w, 'pushups')); }
  { const w = await mk();
    tap(w, 'pushups', 10, 15);
    E(w, `data.lastReset -= 86400000; checkMissedDays()`);
    check('PC18 суточный сброс обнуляет окно', E(w, 'data.paceWindow.start') === null && !E(w, 'data.paceWindow.locked'));
    tap(w, 'pushups', 10, 15);
    E(w, `resetDailyProgressAction()`);
    check('PC19 инструмент Длани «сбросить прогресс» сбрасывает и окно (инструменты контролем не ограничены)', E(w, 'data.paceWindow.start') === null); }
  { const w = await mk();
    tap(w, 'pushups', 10, 15);
    E(w, `togglePaceControl()`);
    check('PC20 выключение в Длани: чекбокс снят, перегрев снят, сохранено', !w.document.getElementById('paceControlCheckbox').classList.contains('on') && !hot(w, 'pushups')
      && JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).paceControl === false);
    tap(w, 'squats', 10, 15);
    check('PC21 при выключенном контроле всё засчитывается', cnt(w, 'squats') === 150 && !hot(w, 'squats'));
    E(w, `togglePaceControl()`);
    check('PC22 включение обратно', E(w, 'data.paceControl') === true && w.document.getElementById('paceControlCheckbox').classList.contains('on')); }
  { const w = await mk();
    check('PC23 Кодекс: глава «Дневное Задание» дополнена', E(w, `CODEX_CHAPTERS.daily_quota.content`).endsWith('Выполненное задание приносит опыт и кредиты. Система следит за темпом выполнения: повторения, внесённые быстрее, чем их возможно совершить, не засчитываются.'));
    const legacy = JSON.parse(SEED); delete legacy.paceControl; delete legacy.paceWindow; const saved = SEED; SEED = JSON.stringify(legacy); const w2 = boot(); SEED = saved; await sleep(250);
    check('PC24 старое сохранение: контроль включён, окно пустое', E(w2, 'data.paceControl') === true && E(w2, 'JSON.stringify(data.paceWindow)') === JSON.stringify({ start: null, used: 0, locked: false, hot: [] }));
    const bad = JSON.parse(E(w, `JSON.stringify([ sanitizePaceWindow({ start: Date.now() + 999999, used: 1, locked: true, hot: ['pushups'] }),
      sanitizePaceWindow({ start: Date.now() - 1000, used: -5, locked: 1, hot: ['pushups', 'steps', 'evil', 'pushups'] }) ])`));
    check('PC25 бэкап: окно из будущего → пустое; отрицательный запас → 0; шаги и чужое из перегрева убраны',
      bad[0].start === null && bad[1].used === 0 && bad[1].locked === true && JSON.stringify(bad[1].hot) === '["pushups"]', JSON.stringify(bad));
    const clean = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData({ state: Object.assign(JSON.parse(${JSON.stringify(SEED)}), { paceControl: 'yes' }), total: {} }))`));
    check('PC26 бэкап с неверным флагом → контроль включён', clean.state.paceControl === true); }
}

// ===== v6.7.3: кредиты не уходят в минус =====
async function creditsFloorTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document;
  const act = (fn, v) => { D.getElementById('sysCreditsInput').value = String(v); E(w, fn + '()'); return E(w, 'data.credits'); };
  E(w, 'data.credits = 500'); const a = act('subCreditsAction', 800);
  E(w, 'data.credits = 500'); const b = act('subCreditsAction', 300);
  E(w, 'data.credits = 500'); const c = act('addCreditsAction', 300);
  check('CF1 (v6.10.4) Длань: отнять 800 при 500 → 0; отнять 300 → 200; добавить 300 → 800', a === 0 && b === 200 && c === 800, `${a}, ${b}, ${c}`);
  const legacy = JSON.parse(SEED); legacy.credits = -1200; const saved = SEED; SEED = JSON.stringify(legacy); const w2 = boot(); SEED = saved;
  await new Promise(r => setTimeout(r, 250));
  check('CF2 отрицательный баланс в сохранении → 0 при загрузке', E(w2, 'data.credits') === 0);
  const clean = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData({ state: Object.assign(JSON.parse(${JSON.stringify(SEED)}), { credits: -50 }), total: {} }))`));
  check('CF3 бэкап с отрицательным балансом → 0', clean.state.credits === 0);
  E(w, `data.credits = 10; window.__N = []; const _sn = showNotice; showNotice = (m) => window.__N.push(m); buyItem(Object.keys(SHOP_CATALOG)[0])`);
  check('CF4 покупка без нужной суммы отклоняется, баланс не меняется', E(w, 'data.credits') === 10 && E(w, 'window.__N.includes("Недостаточно кредитов.")'), E(w, 'JSON.stringify(window.__N)'));
}

// ===== v6.7.2: Восприятие снижает шансы простых шкатулок (Б-мягкий) =====
async function boxOddsTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const W = { box_basalt:70, box_onyx:30, box_obsidian:18, box_dark_quartz:10, box_scarlet:6, box_crimson:3, box_purple:2, box_shadow:1 };
  const expected = per => { const b = Math.max(0, per - 10), rare = 1 + 0.003 * b, w2 = {};
    for (const k in W) w2[k] = k === 'box_basalt' ? W[k] / (1 + 0.006 * b) : k === 'box_onyx' ? W[k] / (1 + 0.003 * b) : W[k] * rare;
    const t = Object.values(w2).reduce((a, x) => a + x, 0); const o = {}; for (const k in w2) o[k] = w2[k] / t; return o; };
  const sample = (lvl, per, n) => JSON.parse(E(w, `(() => { data.level = ${lvl}; data.stats.per = ${per}; const c = {}; for (let i = 0; i < ${n}; i++) { const x = rollBoxTier(); c[x] = (c[x] || 0) + 1; } return JSON.stringify(c); })()`));
  const N = 40000;
  for (const per of [10, 100, 200, 335]) {
    const c = sample(100, per, N), e = expected(per), bad = [];
    for (const k in W) { const got = (c[k] || 0) / N; if (Math.abs(got - e[k]) > 0.012) bad.push(`${k}: ${(got*100).toFixed(1)} vs ${(e[k]*100).toFixed(1)}`); }
    check(`BX Восприятие ${per}: шансы по таблице Б-мягкого`, bad.length === 0, bad.join(', '));
  }
  const e335 = expected(335);
  check('BX при Восприятии 335 Базальтовая ≈ 20%, Ониксовая ≈ 13%', Math.abs(e335.box_basalt - 0.201) < 0.002 && Math.abs(e335.box_onyx - 0.129) < 0.002);
  const e10 = expected(10);
  check('BX при Восприятии 10 — как прежде (50% / 21,4%)', Math.abs(e10.box_basalt - 0.5) < 1e-9 && Math.abs(e10.box_onyx - 30/140) < 1e-9);
  const low10 = sample(5, 10, N), low200 = sample(5, 200, N);
  check('BX до 10-го уровня (только две простые): Восприятие сдвигает к Ониксовой', (low200.box_onyx || 0) > (low10.box_onyx || 0) && Object.keys(low200).every(k => k === 'box_basalt' || k === 'box_onyx'),
    `${JSON.stringify(low10)} → ${JSON.stringify(low200)}`);
  check('BX Шкатулка Аномалии в выборе по весам не участвует', !Object.keys(sample(100, 335, 5000)).includes('box_anomaly'));
}

// ===== v6.7.1: превью артефактов, окно артефакта в «СТАТУСЕ», формулировка Сферы Роста =====
async function artifactPreviewTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 250));
  const D = w.document;
  E(w, `data.level = 80; data.inventory = Object.keys(ARTEFACTS); data.equippedArtifacts = ['sphere_growth', null, null, null]; render(); updateStatusUI();`);
  check('Q1 Сфера Роста: «если оба артефакта…» в описании и в главе',
    E(w, `ARTEFACTS.sphere_growth.desc`).endsWith('складывается с Печатью Развития, если оба артефакта размещены в контуре снаряжения.')
    && E(w, `CODEX_CHAPTERS.artifact_sphere_growth.content`).includes('если оба артефакта размещены в контуре снаряжения') && !E(w, `CODEX_CHAPTERS.artifact_sphere_growth.content`).includes('если обе'));
  const ids = JSON.parse(E(w, 'JSON.stringify(Object.keys(ARTEFACTS))'));
  const bad = [];
  for (const id of ids) {
    E(w, `showItemPreview('${id}', ARTEFACTS['${id}'].name)`);
    const t = D.getElementById('itemPreviewMeta').textContent.split('\n');
    if (t[2] !== 'Применение: Контур снаряжения' || !t[3] || !t[3].startsWith('Эффект: ') || t[3].includes('При размещении') || t.length !== 4) bad.push(id + ': ' + t.join(' / '));
  }
  check('Q2 превью всех 8 артефактов: «Применение: Контур снаряжения», «Эффект:» без приставки', bad.length === 0, bad.join(' | '));
  E(w, `showItemPreview('sphere_growth', 'Сфера Роста')`);
  check('Q3 пример — Сфера Роста', D.getElementById('itemPreviewMeta').textContent === 'Ранг: A\nТип: Артефакт восхождения\nПрименение: Контур снаряжения\nЭффект: +4 очка характеристик при повышении уровня; складывается с Печатью Развития, если оба артефакта размещены в контуре снаряжения.',
    D.getElementById('itemPreviewMeta').textContent);
  const rune = E(w, `itemPreviewText('rune_protection')`);
  check('Q4 превью других предметов не изменилось', /^Ранг: .+\nТип: .+\nПрименение: .+\nЭффект: /.test(rune) && !rune.includes('Контур снаряжения'), rune);
  D.querySelector('#eqSlots .eq-slot.filled').click();
  const meta = D.querySelector('#equipBody .item-preview-meta');
  check('Q5 окно артефакта в «СТАТУСЕ» — тот же текст, что в превью', !!meta && meta.textContent === E(w, `itemPreviewText('sphere_growth')`));
  check('Q6 текст окна по левому краю, строки сохраняются', w.getComputedStyle(meta).textAlign === 'left' && w.getComputedStyle(meta).whiteSpace === 'pre-line');
  const btnWrap = D.querySelector('#equipBody .eq-extract').parentElement;
  check('Q7 кнопка «ИЗВЛЕЧЬ» по центру', btnWrap.style.textAlign === 'center');
  E(w, `closeEquipOverlay(); data.equippedArtifacts = [null,null,null,null]; render(); updateStatusUI();`);
  D.querySelector('#eqSlots .eq-slot:not(.locked)').click();
  check('Q8 строка «Выберите артефакт:» осталась по центру', w.getComputedStyle(D.querySelector('#equipBody .eq-text')).textAlign === 'center');
  E(w, `closeEquipOverlay(); openInv()`);
  const card = [...D.querySelectorAll('#invContent .item-card')].find(c => c.querySelector('.item-name') && c.querySelector('.item-name').textContent.startsWith('Сфера Роста'));
  check('Q9 в Инвентаре описание полное, с приставкой', !!card && card.querySelector('.item-desc').textContent.startsWith('При размещении в контуре снаряжения: '));
}

// ===== v6.7.0: снаряжение — контуры артефактов =====
async function equipmentTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const mk = async (lvl, extra) => {
    const w = boot(); await sleep(250);
    E(w, `data.level = ${lvl}; data.inventory = Object.keys(ARTEFACTS).filter(k => ARTEFACTS[k].level <= ${lvl}); data.equippedArtifacts = [null,null,null,null]; ${extra || ''}; render(); updateStatusUI();`);
    return w;
  };
  // --- контуры по уровням ---
  { const w = await mk(1);
    const got = [9,10,29,30,49,50,69,70,80].map(l => E(w, `openContourCount(${l})`)).join(',');
    check('E1 контуры открываются на 10/30/50/70', got === '0,1,1,2,2,3,3,4,4', got); }
  { const bad = [];
    for (const [lvl, open] of [[5,0],[10,1],[30,2],[50,3],[70,4]]) {
      const w = await mk(lvl); const cells = [...w.document.querySelectorAll('#eqSlots .eq-slot')];
      const locked = cells.filter(c => c.classList.contains('locked')).length;
      if (cells.length !== 4 || locked !== 4 - open) bad.push(`${lvl}: ${cells.length}/${locked}`);
    }
    check('E2 (с v6.8.2) видны все 4 контура, закрытые — затемнены', bad.length === 0, bad.join(', ')); }
  // --- нажатия в «СТАТУСЕ» ---
  { const w = await mk(50); const D = w.document;
    E(w, `window.__N = []; const _sn = showNotice; showNotice = (m, t, x) => { window.__N.push(m); return _sn(m, t, x); }`);
    D.querySelector('#eqSlots .eq-slot.locked').click();
    check('E3 нажатие на закрытый контур ничего не делает', D.getElementById('equipOverlay').style.display !== 'flex');
    D.querySelectorAll('#eqSlots .eq-slot')[0].click();
    const opts = [...D.querySelectorAll('#equipBody .eq-opt')];
    check('E4 пустой контур → «Выберите артефакт:» со свободными артефактами', D.getElementById('equipOverlay').style.display === 'flex' && D.querySelector('#equipBody .eq-text').textContent === 'Выберите артефакт:' && opts.length === 5);
    opts[0].click();
    const first = E(w, 'data.equippedArtifacts[0]');
    check('E5 выбор размещает артефакт в контуре, окно закрывается, молча', !!first && D.getElementById('equipOverlay').style.display === 'none' && D.querySelector('#eqSlots .eq-slot.filled .eq-rk').textContent === E(w, `artifactRank('${first}')`) && E(w, 'window.__N.length') === 0);
    D.querySelector('#eqSlots .eq-slot.filled').click();
    check('E6 занятый контур → название, описание, «ИЗВЛЕЧЬ»', D.getElementById('equipHeader').textContent === E(w, `ARTEFACTS['${first}'].name`) && D.querySelector('#equipBody .eq-extract').textContent === 'ИЗВЛЕЧЬ');
    D.querySelector('#equipBody .eq-extract').click();
    check('E7 «ИЗВЛЕЧЬ» освобождает контур, молча', E(w, 'data.equippedArtifacts[0]') === null && !D.querySelector('#eqSlots .eq-slot.filled') && E(w, 'window.__N.length') === 0); }
  // --- Инвентарь ---
  { const w = await mk(50); const D = w.document;
    E(w, `openInv()`);
    const st = () => D.querySelector('#invContent .eq-state').textContent;
    check('E8 строка «Контур снаряжения: 0 из 3»', st() === 'Контур снаряжения: 0 из 3', st());
    const eqBtns = () => [...D.querySelectorAll('#invContent .eq-btn')];
    check('E9 у каждого артефакта кнопка «СНАРЯДИТЬ», ширина одинаковая (с 7.2.2 — полстроки, как вторая из двух кнопок)', eqBtns().length === 5 && eqBtns().every(b => b.textContent === 'СНАРЯДИТЬ' && w.getComputedStyle(b).width === 'calc(50% - 5px)'));
    const lastBtn = eqBtns()[4]; const lastId = lastBtn.getAttribute('onclick').match(/'([a-z_]+)'/)[1];
    lastBtn.click();
    const firstCard = D.querySelector('#invContent .eq-state').nextElementSibling;
    check('E10 снаряжённый — первым, голубая рамка, «●», кнопка «ИЗВЛЕЧЬ» той же ширины',
      firstCard.classList.contains('eq-on') && firstCard.querySelector('.item-name').textContent.endsWith(' ●') && firstCard.querySelector('.eq-btn').textContent === 'ИЗВЛЕЧЬ'
      && w.getComputedStyle(firstCard.querySelector('.eq-btn')).width === 'calc(50% - 5px)' && E(w, `isArtifactEquipped('${lastId}')`) && st() === 'Контур снаряжения: 1 из 3');
    eqBtns().filter(b => b.textContent === 'СНАРЯДИТЬ').slice(0, 2).forEach(b => b.click());
    check('E11 заполнены все три открытых контура', st() === 'Контур снаряжения: 3 из 3');
    D.querySelector('#invContent .eq-btn:not(.eq-extract)').click();
    const repl = [...D.querySelectorAll('#equipBody .eq-opt')];
    check('E12 все заняты → «Контур снаряжения заполнен. Заменить:»', D.querySelector('#equipBody .eq-text').textContent === 'Контур снаряжения заполнен. Заменить:' && repl.length === 3);
    const before = E(w, 'JSON.stringify(data.equippedArtifacts)'); repl[1].click();
    check('E13 замена работает', E(w, 'JSON.stringify(data.equippedArtifacts)') !== before && E(w, 'data.equippedArtifacts.filter(Boolean).length') === 3); }
  { const w = await mk(5); E(w, `openInv()`);
    check('E14 до первого контура: без строки и без кнопок', !w.document.querySelector('#invContent .eq-state') && !w.document.querySelector('#invContent .eq-btn')); }
  // --- при пустом контуре всегда есть свободный артефакт ---
  { const bad = [];
    const w = await mk(10);
    for (let lvl = 10; lvl <= 80; lvl++) {
      const free = E(w, `(() => { data.level = ${lvl}; data.inventory = Object.keys(ARTEFACTS).filter(k => ARTEFACTS[k].level <= ${lvl});
        const open = openContourCount(${lvl}); data.equippedArtifacts = [null,null,null,null];
        for (let i = 0; i < open - 1; i++) data.equippedArtifacts[i] = data.inventory[i];
        return freeArtifacts().length; })()`);
      if (free < 1) bad.push(lvl);
    }
    check('E15 на уровнях 10–80 при пустом контуре свободный артефакт есть всегда', bad.length === 0, bad.join(','));
    const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
    check('E16 текста «Все артефакты уже в снаряжении» нет', !raw.includes('Все артефакты уже в снаряжении')); }
  // --- действие каждого артефакта: размещён — есть, нет — нет ---
  { const w = await mk(80, `data.activeScroll = null; data.activeTitle = 'Целеустремлённый'; data.stats.int = 10;`);
    const exp = eq => E(w, `(() => { if (!data.titlesUnlocked.includes('Целеустремлённый')) data.titlesUnlocked.push('Целеустремлённый'); data.activeTitle = 'Целеустремлённый';
      data.equippedArtifacts = ${JSON.stringify(eq)}; return getDynamicExp(1000, 1, 'pushups'); })()`);
    const none = exp([null,null,null,null]);
    check('E17 Кристалл Прозрения: +8% опыта только в контуре', Math.abs(exp(['crystal_insight',null,null,null]) - none - 80) < 1, `${none} → ${exp(['crystal_insight',null,null,null])}`);
    check('E18 Кристалл Теней: +5% опыта только в контуре', Math.abs(exp(['crystal_shadow',null,null,null]) - none - 50) < 1);
    check('E19 Амулет Непрерывности: бонус «Целеустремлённого» ×1,5 только в контуре', Math.abs(exp(['amulet_continuity',null,null,null]) - none - 25) < 1);
    const cap = eq => E(w, `(() => { data.equippedArtifacts = ${JSON.stringify(eq)}; return getDailyLimitBreakCap(); })()`);
    check('E20 Печать Предела: +1 Преодоление только в контуре', cap(['seal_limit',null,null,null]) === cap([null,null,null,null]) + 1); }
  { const gain = async eq => { const w = await mk(40, `data.equippedArtifacts = ${JSON.stringify(eq)}; data.statPoints = 0;`);
      E(w, `data.exp = getExpToNext(data.level); checkLevelUp()`); return E(w, 'data.statPoints'); };
    const g0 = await gain([null,null,null,null]);
    check('E21 очки при повышении уровня: без артефактов 5', g0 === 5, g0);
    const g1 = await gain(['seal_growth',null,null,null]);
    check('E22 Печать Развития: +3 только в контуре', g1 === 8, g1);
    const w2 = await mk(80, `data.equippedArtifacts = ['seal_growth','sphere_growth','crystal_shadow',null]; data.statPoints = 0;`);
    E(w2, `data.exp = getExpToNext(data.level); checkLevelUp()`);
    check('E23 Печать Развития + Сфера Роста + Кристалл Теней в контурах: 5+3+4+6', E(w2, 'data.statPoints') === 18, E(w2, 'data.statPoints'));
    const w3 = await mk(80, `data.equippedArtifacts = [null,null,null,null]; data.statPoints = 0;`);
    E(w3, `data.exp = getExpToNext(data.level); checkLevelUp()`);
    check('E24 все артефакты лишь в Инвентаре — очков 5', E(w3, 'data.statPoints') === 5); }
  { const pen = async eq => { const w = await mk(40, `data.equippedArtifacts = ${JSON.stringify(eq)}; data.insurance = false; data.curseActiveToday = false; data.exp = 50000;`);
      return E(w, `computePenaltyAndApply('2026-09-01').loss`); };
    const p0 = await pen([null,null,null,null]), p1 = await pen(['amulet_will',null,null,null]);
    check('E25 Амулет Воли: штраф −15% только в контуре', p1 < p0 && Math.abs(p1 / p0 - 0.85) < 0.01, `${p0} → ${p1}`); }
  { const creds = async eq => { const w = await mk(40, `data.equippedArtifacts = ${JSON.stringify(eq)}; data.stats.agi = 10; data.creditBoostToday = 0; data.activeScroll = null; data.activeTitle = 'Новичок';
        data.completed = { steps: getDynamicTarget(10000, data.dailyTargetLevel, 'steps') - 1 }; data.credits = 0;`);
      E(w, `Math.random = () => 0.99; render()`); w.document.querySelector('.quest-item[data-id="steps"] .add').click(); return E(w, 'data.credits'); };
    const c0 = await creds([null,null,null,null]), c1 = await creds(['crystal_speed',null,null,null]), c2 = await creds(['crystal_shadow',null,null,null]);
    check('E26 Кристалл Ускорения: +10% кредитов за шаги только в контуре', Math.abs(c1 / c0 - 1.1) < 0.02, `${c0} → ${c1}`);
    check('E27 Кристалл Теней: +15% кредитов только в контуре', Math.abs(c2 / c0 - 1.15) < 0.02, `${c0} → ${c2}`); }
  { const box = async eq => { const w = await mk(80, `data.equippedArtifacts = ${JSON.stringify(eq)}; data.boxes = {}; data.isGoalMet = false; data.dailyNotices.complete = false;
        data.completed = {}; document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); });
        data.completed.pushups -= 1;`);
      E(w, `Math.random = () => 0; render()`); w.document.querySelector('.quest-item[data-id="pushups"] .add').click(); return E(w, "data.boxes['box_obsidian'] || 0"); };
    check('E28 Кристалл Теней: шанс шкатулки за полный день только в контуре', (await box(['crystal_shadow',null,null,null])) === 1 && (await box([null,null,null,null])) === 0); }
  // --- открытие контура: уведомление ---
  { const w = await mk(29); E(w, `window.__N = []; const _sn = showNotice; showNotice = (m) => window.__N.push(m); data.exp = getExpToNext(data.level); checkLevelUp()`);
    await sleep(4700);
    const n = JSON.parse(E(w, 'JSON.stringify(window.__N)'));
    check('E29 на 30-м уровне — «Вместимость контура снаряжения увеличена.»', n.includes('Вместимость контура снаряжения увеличена.'), n.join(' | '));
    const w2 = await mk(30); E(w2, `window.__N = []; const _sn = showNotice; showNotice = (m) => window.__N.push(m); data.exp = getExpToNext(data.level); checkLevelUp()`);
    await sleep(4700);
    check('E30 на 31-м — уведомления о контуре нет', !JSON.parse(E(w2, 'JSON.stringify(window.__N)')).includes('Вместимость контура снаряжения увеличена.')); }
  // --- Кодекс, старое сохранение, бэкап, отсутствие уровней в текстах ---
  { const w = await mk(1);
    check('E31 глава «Снаряжение» доступна с начала игры', E(w, `data.codexUnlocked.includes('equipment') && CODEX_CHAPTERS.equipment.title === 'Контур снаряжения'`));
    const legacy = JSON.parse(SEED); legacy.level = 55; legacy.inventory = ['crystal_speed','amulet_will','seal_growth','seal_limit','sphere_growth']; delete legacy.equippedArtifacts;
    legacy.codexUnlocked = ['daily_quota']; const saved = SEED; SEED = JSON.stringify(legacy); const w2 = boot(); SEED = saved; await sleep(250);
    check('E32 старое сохранение: контуры пустые, артефакты не действуют, глава открыта',
      E(w2, `JSON.stringify(data.equippedArtifacts)`) === '[null,null,null,null]' && !E(w2, `isArtifactEquipped('amulet_will')`) && E(w2, `data.codexUnlocked.includes('equipment')`));
    const clean = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData({ state: Object.assign(JSON.parse(${JSON.stringify(SEED)}), { level: 35, inventory: ['crystal_speed','amulet_will','seal_growth'], equippedArtifacts: ['crystal_shadow','amulet_will','amulet_will','seal_growth'] }), total: {} }))`));
    check('E33 бэкап: чужие, повторные и неоткрытые записи отбрасываются', JSON.stringify(clean.state.equippedArtifacts) === '[null,"amulet_will",null,null]', JSON.stringify(clean.state.equippedArtifacts));
    const texts = E(w, `CODEX_CHAPTERS.equipment.content`) + ' ' + 'Вместимость контура снаряжения увеличена.';
    check('E34 в текстах снаряжения нет уровней и цифр', !/\d/.test(texts));
    const descs = JSON.parse(E(w, `JSON.stringify(Object.values(ARTEFACTS).map(a => a.desc))`));
    check('E35 описания артефактов: «При размещении в контуре снаряжения:», без «Постоянный эффект»', descs.every(d => d.startsWith('При размещении в контуре снаряжения: ')) && !descs.some(d => d.includes('Постоянный эффект')));
    check('E36 главы Сферы Роста и Амулета Непрерывности обновлены',
      E(w, `CODEX_CHAPTERS.artifact_sphere_growth.content`).includes('если оба артефакта размещены в контуре снаряжения') && E(w, `CODEX_CHAPTERS.artifact_amulet_continuity.content`).includes('Пока размещён в контуре снаряжения и активен титул')); }
}

// ===== v6.6.12: бегущий разряд по работающим рунам =====
async function runeBoltTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, sleep = ms => new Promise(r => setTimeout(r, ms));
  const base = `data.insurance=false; data.insuranceSourceId=null; data.streakShield=false; data.streakShieldSourceId=null; data.activeScroll=null; data.pendingScroll=null;
    data.curseActiveToday=false; data.pendingCurse=false; data.targetDiscountToday=false; data.targetDiscountSourceId=null; data.expBoostToday=0; data.expBoostSourceId=null; data.creditBoostToday=0;`;
  const bolts = () => [...D.querySelectorAll('#effectsRow .rune-bolt')];
  const iconsWithBolt = () => bolts().map(b => b.parentElement.querySelector('img').getAttribute('src').replace(/icons\/items(-s)?\//, '').replace('.png', ''));
  // работающие руны — есть разряд; кристалл — нет
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection'; data.streakShield=true; data.streakShieldSourceId='rune_stability';
    data.targetDiscountToday=true; data.targetDiscountRate=0.1; data.targetDiscountSourceId='rune_freedom'; data.expBoostToday=0.55; data.expBoostSourceId='crystal_clarity'; render()`);
  const on = iconsWithBolt().sort().join(',');
  check('RB1 разряд у работающих рун (Защиты, Стабильности, Освобождения), у Кристалла Ясности — нет', on === 'rune_freedom,rune_protection,rune_stability', on);
  check('RB2 цвет: у обычных рун голубой (не отмечены как Абсолютная)', bolts().every(b => b.dataset.abs !== '1'));
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection_absolute'; data.streakShield=true; data.streakShieldSourceId='rune_protection_absolute'; render()`);
  const ab = bolts().find(b => b.parentElement.querySelector('img').src.includes('rune_protection_absolute'));
  check('RB3 у Абсолютной — отмечена для золотого разряда', !!ab && ab.dataset.abs === '1');
  // «спящая», «подавленная», ожидающие — без разряда
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection'; data.activeScroll='contract'; data.pendingCurse=true; render()`);
  check('RB4 «спящая» руна и ожидающее Бремя — без разряда', bolts().length === 0, iconsWithBolt().join(','));
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection'; data.curseActiveToday=true; render()`);
  check('RB5 «подавленная» руна — без разряда', bolts().length === 0, iconsWithBolt().join(','));
  // пробег
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection'; render()`);
  const svg = bolts()[0];
  E(w, `runRuneBolt(document.querySelector('#effectsRow .rune-bolt'))`);
  await sleep(150); const p1 = svg.querySelector('path') && svg.querySelector('path').getAttribute('d');
  await sleep(300); const p2 = svg.querySelector('path') && svg.querySelector('path').getAttribute('d');
  check('RB6 разряд появляется и движется', !!p1 && !!p2 && p1 !== p2);
  check('RB7 цвет голубой с белой сердцевиной', svg.querySelectorAll('path')[0].getAttribute('stroke') === '#40c0ff' && svg.querySelectorAll('path')[1].getAttribute('stroke') === '#ffffff');
  await sleep(500);   // ~0,95 с от запуска
  check('RB8a (v6.10.1) через ~1 с разряд ещё идёт', !!svg.querySelector('path'));
  await sleep(450);   // ~1,4 с от запуска
  check('RB8 к 1,3–1,4 с разряд погас; длительность 1,2 с', !svg.querySelector('path') && E(w, 'RUNE_BOLT_DURATION') === 1200);
  check('RB9 (v9.2.8) видимость ограничена контуром камня (многоугольник, выход за край 2 px)', (svg.querySelector('clipPath polygon') || { getAttribute: () => '' }).getAttribute('points').trim().split(/\s+/).length > 20 && svg.querySelector('g').getAttribute('clip-path').startsWith('url(#runeBoltClip'));
  const dirs = new Set(JSON.parse(E(w, `JSON.stringify(Array.from({length: 400}, () => Math.round(pickRuneBoltDirection() / (Math.PI / 4) * 1000) / 1000))`)));
  check('RB10 направления — только 8 допустимых', [...dirs].every(x => Number.isInteger(x) && x >= 0 && x <= 7) && dirs.size === 8, [...dirs].join(','));
  // интервал 8–15 с, независимый у каждой руны
  E(w, `window.__d = []; window.__cb = []; window.__st = setTimeout; setTimeout = (f, ms) => { window.__d.push(ms); window.__cb.push(f); return 0; };
        for (let i = 0; i < 60; i++) scheduleRuneBolt(document.querySelector('#effectsRow .rune-bolt')); setTimeout = window.__st;`);
  const delays = JSON.parse(E(w, 'JSON.stringify(window.__d)'));
  check('RB11 интервал каждой руны случайный в пределах 8–15 с', delays.length === 60 && delays.every(x => x >= 8000 && x <= 15000) && new Set(delays.map(Math.round)).size > 30, `${Math.min(...delays)}–${Math.max(...delays)}`);
  // свёрнутое приложение — пробег не запускается, но планируется следующий
  Object.defineProperty(D, 'hidden', { configurable: true, get: () => true });
  E(w, `window.__d = []; setTimeout = (f, ms) => { window.__d.push(ms); return 0; }; window.__cb[0](); setTimeout = window.__st;`);
  await sleep(120);
  check('RB12 пока приложение свёрнуто, пробег не запускается (следующий запланирован)', !svg.querySelector('path') && JSON.parse(E(w, 'JSON.stringify(window.__d)')).length === 1);
  Object.defineProperty(D, 'hidden', { configurable: true, get: () => false });
  // смена эффектов — старые таймеры сняты
  E(w, `clearRuneBolts()`);
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection'; data.streakShield=true; data.streakShieldSourceId='rune_stability'; render()`);
  const n1 = E(w, 'runeBoltTimers.length');
  E(w, base + `data.insurance=true; data.insuranceSourceId='rune_protection'; render()`);
  const n2 = E(w, 'runeBoltTimers.length');
  check('RB13 при смене эффектов старые таймеры снимаются, лишних не остаётся', n1 === 2 && n2 === 1, `${n1} → ${n2}`);
  E(w, base + `render()`);
  check('RB14 нет эффектов — нет таймеров', E(w, 'runeBoltTimers.length') === 0);
}

// ===== v6.6.10: значок кредитов вместо «◈» =====
async function creditIconTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, $ = id => D.getElementById(id), cs = el => w.getComputedStyle(el);
  const noDiamond = el => !el.textContent.includes('◈');
  const hasIcon = el => { const i = el.querySelector('.cr-ic'); return !!i && i.querySelector('use').getAttribute('href') === '#credSeal' && i.getAttribute('aria-label') === 'кредитов'; };
  check('W0 образец значка в разметке один', D.querySelectorAll('symbol#credSeal').length === 1);
  E(w, `data.credits = 8420; render(); updateStatusUI(); openShop()`);
  const places = { 'карточка': $('hdrCredits'), 'СТАТУС': $('stCredits'), 'баланс Магазина': $('shopBalance'), 'цена в Магазине': D.querySelector('#shopOverlay .item-price') };
  const bad = Object.entries(places).filter(([k, el]) => !el || !noDiamond(el) || !hasIcon(el)).map(([k]) => k);
  check('W1 карточка, «СТАТУС», баланс и цены: значок вместо «◈»', bad.length === 0, bad.join(', '));
  // всплывающее уведомление и журнал
  const waitPopup = async needle => { for (let i = 0; i < 80; i++) { const el = [...D.querySelectorAll('.system-popup-body')].find(b => b.textContent.includes(needle)); if (el) return el; await new Promise(r => setTimeout(r, 250)); } return null; };
  // проверяется вывод уведомления (не очередь) — вызываем показ напрямую
  E(w, `displayNotificationNow({ body: 'Договор исполнен: +10 EXP и +250 ◈.', tone: 'info', skipLog: true })`);
  const pop = await waitPopup('+250');
  check('W2 всплывающее уведомление: значок вместо «◈»', !!pop && noDiamond(pop) && hasIcon(pop) && pop.textContent.includes('+250'), pop && pop.innerHTML);
  // экранирование сохраняется
  E(w, `displayNotificationNow({ body: '<b id="evil">x</b> +5 ◈', tone: 'info', skipLog: true })`);
  const last = await waitPopup('evil');
  check('W3 экранирование прежнее: разметка из текста не исполняется, значок на месте', !D.getElementById('evil') && !!last && last.textContent.includes('<b id="evil">x</b>') && hasIcon(last), last && last.innerHTML);
  // журнал уведомлений, в т.ч. «старая» запись со «◈»
  E(w, `data.notificationLog.unshift({ time: '09:00', text: 'Старая запись: +120 ◈' }); backupModalStep = 'notifications'; renderBackupModal()`);
  const rows = [...D.querySelectorAll('.notif-log-text')];
  const old = rows.find(r => r.textContent.includes('Старая запись'));
  check('W4 журнал: старая запись со «◈» показана со значком', !!old && noDiamond(old) && hasIcon(old));
  check('W5 журнал: нигде нет видимого «◈»', rows.every(noDiamond));
  // COMPLETE
  E(w, `data.completed = { squats: getDynamicTarget(120, data.dailyTargetLevel, 'squats') - 1 }; render()`);
  D.querySelector('.quest-item[data-id="squats"] .add').click();
  const cp = D.querySelector('.quest-item[data-id="squats"] .cpx');
  check('W6 «COMPLETE»: значок вместо «◈»', !!cp && noDiamond(cp) && hasIcon(cp));
  // отблеск только на карточке и в «СТАТУСЕ»
  const gl = sel => cs(D.querySelector(sel + ' .cr-ic .gl')).display;
  check('W7 отблеск на карточке и в «СТАТУСЕ», в Магазине и уведомлениях — нет',
    gl('#hdrCredits') === 'block' && gl('#stCredits') === 'block' && gl('#shopBalance') === 'none' && gl('#shopOverlay .item-price') === 'none');
  const probe = D.createElement('div'); probe.className = 'system-popup-body'; probe.innerHTML = E(w, `creditsHtml('+1 ◈')`); D.body.appendChild(probe);
  check('W7a в уведомлениях значок неподвижен', cs(probe.querySelector('.cr-ic .gl')).display === 'none');
  const ic = cs(D.querySelector('#hdrCredits .cr-ic'));
  check('W8 размер значка 12px, стоит после числа', ic.width === '12px' && ic.height === '12px' && D.querySelector('#hdrCredits').lastElementChild.classList.contains('cr-ic'));
}

// ===== v6.6.9: плашки «Кредиты» и «Серия дней» — подпись над числом =====
async function chipsTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, cs = el => w.getComputedStyle(el);
  const bad = [];
  for (const sel of ['#rankInfoBtn .sc-chip.cr', '#rankInfoBtn .sc-chip.st', '#statusOverlay .sc-chip.cr', '#statusOverlay .sc-chip.st']) {
    const ch = D.querySelector(sel), k = ch.querySelector('.k'), n = ch.querySelector('.n');
    if (cs(ch).flexDirection !== 'column' || cs(k).alignSelf !== 'flex-start' || cs(n).alignSelf !== 'flex-end' || cs(ch).flexGrow !== '1') bad.push(sel);
  }
  check('P1 плашки одинаковые, подпись сверху слева, число снизу справа — на карточке и в «СТАТУСЕ»', bad.length === 0, bad.join(', '));
  check('P2 подпись мельче числа', D.querySelector('#rankInfoBtn .sc-chip .k') && cs(D.querySelector('#rankInfoBtn .sc-chip .k')).fontSize === '0.72rem');
  E(w, `data.credits = 123456789; data.consecutiveDays = 1234; render(); updateStatusUI()`);
  check('P3 большие значения выводятся целиком', D.getElementById('hdrCredits').textContent.trim() === '123456789' && !!D.querySelector('#hdrCredits .cr-ic') && D.getElementById('stStreak').textContent === '1234');
}

// ===== v6.6.8: активация Преодоления предела без перезагрузки страницы =====
async function limitActivateTests() {
  const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
  const hStart = raw.indexOf("document.getElementById('limitBreakBtn').onclick");
  const handler = raw.slice(hStart, raw.indexOf('\n  };', hStart) + 5).split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  check('L0 в обработчике активации Предела нет перезагрузки страницы', handler.length > 0 && !/location\.reload\(/.test(handler) && /saveData\(\); render\(\);/.test(handler));
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, $ = id => D.getElementById(id);
  E(w, `data.level = 20; data.dailyTargetLevel = 20; data.isGoalMet = false; data.limitBreakRoundPending = false; data.limitBreaksToday = 0; data.activeScroll = null; data.curseActiveToday = false;
        data.completed = {}; document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); });
        data.dailyNotices.complete = true; render(); window.__marker = 'тот же документ'`);
  check('L1 кнопка Предела доступна после выполнения задания', !$('limitBreakBtn').disabled);
  const counterEl = $('pushups');
  $('limitBreakBtn').click();
  D.querySelector('#confirmContent .confirm-btn-continue').click();
  check('L2 страница не перезагружалась (тот же документ и те же элементы)', E(w, 'window.__marker') === 'тот же документ' && $('pushups') === counterEl);
  check('L3 состояние: Предел начат, раунд идёт, счётчик Преодолений +1', E(w, 'data.isGoalMet && data.limitBreakRoundPending && data.limitBreaksToday === 1'));
  check('L4 счётчики упражнений обнулены на экране', [...D.querySelectorAll('.quest-item .counter')].every(c => c.textContent === (c.id === 'steps' && E(w, 'data.runUnit') === 'km' ? '0,0' : '0')));   // v8.0.0: бег в км — «0,0»
  const tintBad = [...D.querySelectorAll('.quest-item')].filter(q => !q.querySelector('.counter').classList.contains('limit-break') || !q.querySelector('.qbar-fill').classList.contains('limit-break'));
  check('L5 цифры и полоски голубые', tintBad.length === 0, tintBad.length);
  check('L6 блок Предела: «Завершите текущий раунд…»', $('limitStatus').textContent === 'Завершите текущий раунд Преодоления предела' && $('limitBreakBtn').disabled, $('limitStatus').textContent);
  const saved = JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0'));
  check('L7 данные сохранены', saved.isGoalMet === true && saved.limitBreakRoundPending === true && saved.limitBreaksToday === 1);
  E(w, `document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id) - 1; }); render()`);
  D.querySelectorAll('.quest-item').forEach(i => i.querySelector('.add').click());
  check('L8 закрытие раунда Предела работает как обычно', E(w, '!data.limitBreakRoundPending && data.isGoalMet'), E(w, 'JSON.stringify({p:data.limitBreakRoundPending,g:data.isGoalMet})'));
}

// ===== v7.4.4: надпись «COMPLETE» (демо 109) и порядок показа =====
async function completeTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const w = boot(); await sleep(300);
  const D = w.document;
  E(w, `data.completed = { pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups') - 1 }; render()`);
  D.querySelector('.quest-item[data-id="pushups"] .add').click();
  const kT0 = Date.now();   // v7.6.4: отсчёт K6 — от нажатия (проверки K1–K5 сами занимают время, и «1,9 с» уходило за 2 с)
  const p = D.querySelector('.quest-item[data-id="pushups"] .cpx');
  check('K1 надпись появляется при закрытии упражнения: COMPLETE и строка наград со значком', !!p && p.querySelector('.cpx-t').textContent === 'COMPLETE'
    && /^\+\d+ EXP \+\d+/.test(p.querySelector('.cpx-r').textContent.trim()) && !!p.querySelector('.cpx-r .cr-ic') && !/◈/.test(p.textContent), p && p.textContent);
  const cs = el => w.getComputedStyle(el), t = p.querySelector('.cpx-t'), box = p.querySelector('.cpx-box');
  check('K2 Orbitron жирный, 2rem, белые буквы с зелёным свечением', /^["']?Orbitron/.test(cs(t).fontFamily) && cs(p).fontSize === '2rem' && cs(t).fontWeight === '700'
    && /#f2fff8|242, 255, 248/i.test(cs(t).color) && /#00ff88|0, 255, 136/i.test(cs(t).textShadow), `${cs(p).fontSize} ${cs(t).color} ${cs(t).textShadow}`);
  check('K3 мягкая тень под надписью, без переноса строк', /radial-gradient/.test(cs(box).backgroundImage || cs(box).background) && cs(box).whiteSpace === 'nowrap');
  check('K3a мягкая подсветка карточки', !!D.querySelector('.quest-item[data-id="pushups"] .cpx-flash'));
  const css = [...D.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('K4 старой надписи, её анимации и неиспользуемой вспышки нет', !/\.complete-popup|@keyframes completeText|\.completion-effect|@keyframes flash\b/.test(css) && !D.querySelector('.complete-popup'));
  const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
  check('K5 в коде нет отложенных на 4,5 с уведомлений и прямых показов доплат свитков', !/, 4500\)/.test(raw) && (raw.match(/fxNotice\(\(\) =>/g) || []).length === 20);   // v7.6.0: окна «Новый ранг» при повышении уровня больше нет; v7.7.5: +1 — находка Чаши Перерождения; v8.2.7: +2 — Камень Расплаты и шкатулка вместо него
  await sleep(Math.max(0, 1900 - (Date.now() - kT0)));
  check('K6 надпись ещё на экране в 1,9 с', Date.now() - kT0 < 1990 && !!D.querySelector('.quest-item[data-id="pushups"] .cpx'), Date.now() - kT0);
  await sleep(250);
  check('K6a через 2 с все слои удалены', !D.querySelector('.cpx, .cpx-flash, .cpx-spark'));
}

// v7.4.4: COMPLETE → 0,5 с → LEVEL UP (звук с надписью) → 1,2 с → уведомления; предел 14 с; без надписей — 4,5 с, как раньше
async function sceneTests() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const mk = async (extra) => {
    const keep = SEED, o = JSON.parse(SEED); o.dailyNotices = Object.assign({}, o.dailyNotices, { morning: true }); SEED = JSON.stringify(o);   // без стартового уведомления
    const w = boot(); SEED = keep; await sleep(300);
    setup(w, `data.exp = 0; ${extra || ''}`);
    E(w, `checkReminderNotice = () => {}; notificationQueue.length = 0; notificationActive = false; document.querySelectorAll('.system-popup, .sys-notice').forEach(n => n.remove())`);
    E(w, `notificationQueue.length = 0; window.__ev = []; window.__t0 = 0;
      const _d = displayNotificationNow; displayNotificationNow = function(o){ __ev.push({k:'N', t:Date.now()-__t0, b:o.body}); return _d.apply(this, arguments); };
      const _l = levelUpFx; levelUpFx = function(){ __ev.push({k:'LV', t:Date.now()-__t0}); return _l.apply(this, arguments); };
      const _s = playSound; playSound = function(n){ __ev.push({k:'S', t:Date.now()-__t0, b:n}); };
      render();`);
    return w;
  };
  const ev = w => JSON.parse(E(w, 'JSON.stringify(__ev)'));
  const near = (a, b, d) => a !== undefined && Math.abs(a - b) <= (d || 250);
  const click = (w, id) => E(w, `__t0 = __t0 || Date.now(); document.querySelector('.quest-item[data-id="${id}"] .add').click()`);
  const almost = (w, id) => E(w, `data.completed['${id}'] = getDynamicTarget(parseInt(document.querySelector('.quest-item[data-id="${id}"]').dataset.target), data.dailyTargetLevel, '${id}') - 1; render()`);
  const nearLv = w => E(w, `data.exp = getExpToNext(data.level) - 1; data.expDebt = 0`);

  // 1) упражнение + новый уровень
  let w = await mk(); almost(w, 'pushups'); nearLv(w); const lv0 = E(w, 'data.level'); click(w, 'pushups');
  await sleep(300);
  let e = ev(w);
  check('SC1 при нажатии: COMPLETE, уровень уже вырос в данных, LEVEL UP ещё нет, звука уровня нет', !!w.document.querySelector('.cpx') && E(w, 'data.level') === lv0 + 1 && !e.some(x => x.k === 'LV') && !e.some(x => x.b === 'levelUp'), JSON.stringify(e));
  check('SC1a звук выполнения упражнения — при нажатии', e.some(x => x.k === 'S' && x.b === 'questDone' && x.t < 50));
  await sleep(7000); e = ev(w);
  const lv = e.find(x => x.k === 'LV'), snd = e.filter(x => x.b === 'levelUp'), n1 = e.find(x => x.k === 'N');
  check('SC2 LEVEL UP через 0,5 с после конца COMPLETE (≈2,5 с)', lv && near(lv.t, 2500), lv && lv.t);
  check('SC3 звук уровня — один раз, вместе с надписью', snd.length === 1 && lv && near(snd[0].t, lv.t, 30), JSON.stringify(snd));
  check('SC4 первое уведомление — через 1,2 с после LEVEL UP (≈6,7 с)', n1 && near(n1.t, 6700, 300), n1 && `${n1.t} ${n1.b}`);
  const q1 = JSON.parse(E(w, 'JSON.stringify(notificationQueue.map(q => q.body))'));
  check('SC4b порядок прежний: «Достигнут…», затем предметы, напоминание о сохранении, процент дня; главы ранга нет (v7.6.0)', (() => { const ix = re => q1.findIndex(x => re.test(x)); return ix(/Кодекс: .*Ранг/) < 0 && ((n1 && /^Достигнут \d+-й уровень/.test(n1.b)) || (ix(/^Достигнут \d+-й уровень/) >= 0 && ix(/^Достигнут \d+-й уровень/) < ix(/^Получен предмет/))) && ix(/^Получен предмет/) >= 0; })()   /* v7.6.0: без главы ранга «Достигнут…» — первое, уже на экране */ && /сохранить прогресс/.test(q1[q1.length - 2]) && /выполнено на/.test(q1[q1.length - 1]), JSON.stringify(q1));
  check('SC4a данные сохранены сразу', JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).level === lv0 + 1);

  // 2) упражнение без нового уровня
  w = await mk(); almost(w, 'pushups'); click(w, 'pushups'); await sleep(3600); e = ev(w);
  const p1 = e.find(x => x.k === 'N');
  check('SC5 без уровня: уведомление через 1,2 с после COMPLETE (≈3,2 с), LEVEL UP нет', p1 && near(p1.t, 3200, 300) && /выполнено на/.test(p1.b) && !e.some(x => x.k === 'LV'), p1 && `${p1.t} ${p1.b}`);

  // 3) два упражнения подряд — LEVEL UP ждёт последнего COMPLETE
  w = await mk(); almost(w, 'pushups'); almost(w, 'squats'); click(w, 'pushups'); await sleep(1000); nearLv(w); click(w, 'squats');
  await sleep(4000); e = ev(w);
  const lv3 = e.find(x => x.k === 'LV');
  check('SC6 два упражнения: LEVEL UP после конца второго COMPLETE (≈3,5 с), уведомлений до него нет', lv3 && near(lv3.t, 3500, 300) && !e.some(x => x.k === 'N' && x.t < lv3.t), JSON.stringify(e.filter(x => x.k !== 'S')));

  // 4) новый уровень без COMPLETE — сразу; LEVEL UP на экране не перезапускается
  w = await mk(); nearLv(w); E(w, '__t0 = Date.now(); gainExp(10); checkLevelUp()');
  await sleep(500); E(w, 'data.exp = getExpToNext(data.level); checkLevelUp()');
  await sleep(4000); e = ev(w);
  const lvs = e.filter(x => x.k === 'LV'), n4 = e.find(x => x.k === 'N');
  check('SC7 уровень не от упражнения: LEVEL UP сразу', lvs.length && lvs[0].t < 50, JSON.stringify(lvs));
  check('SC8 повторное повышение во время LEVEL UP — без перезапуска надписи', lvs.length === 1, lvs.length);
  check('SC9 уведомления — через 1,2 с после LEVEL UP (≈4,2 с)', n4 && near(n4.t, 4200, 300), n4 && n4.t);

  // 5) несколько уровней за раз — один звук
  w = await mk(); E(w, '__t0 = Date.now(); data.exp = 0; gainExp(getExpToNext(data.level) + getExpToNext(data.level + 1) + 5); checkLevelUp()');
  await sleep(100); e = ev(w);
  check('SC10 несколько уровней за раз — одна надпись и один звук', e.filter(x => x.k === 'LV').length === 1 && e.filter(x => x.b === 'levelUp').length === 1);

  // 6) доплата Договора — после надписей, а не сразу поверх
  w = await mk(`data.activeScroll='contract';`);
  E(w, `document.querySelectorAll('.quest-item').forEach(i => { data.completed[i.dataset.id] = getDynamicTarget(parseInt(i.dataset.target), data.dailyTargetLevel, i.dataset.id); }); data.completed.press -= 1; render()`);
  click(w, 'press'); await sleep(400); e = ev(w);
  check('SC11 Договор: доплата не показана сразу поверх COMPLETE', !e.some(x => x.k === 'N'));
  await sleep(9000); e = ev(w);
  const ct = e.find(x => x.k === 'N' && /^Договор исполнен/.test(x.b)), firstN = e.find(x => x.k === 'N'), lv6 = e.find(x => x.k === 'LV');
  check('SC12 Договор: доплата — первое уведомление, через 1,2 с после конца надписей', ct && firstN === ct && ct.t >= (lv6 ? lv6.t + 3000 : 2000) + 1100, JSON.stringify(e.filter(x => x.k !== 'S').map(x => x.k + x.t)));

  // 7) предел ожидания 14 с
  w = await mk(); E(w, `__t0 = Date.now(); completeFx(document.querySelector('.quest-item[data-id="pushups"]'), 1, 1, ''); showNotice('Проверка предела', 'info');
    window.__iv = setInterval(() => fxNoteComplete(), 1500)`);
  await sleep(14800); E(w, 'clearInterval(__iv)'); e = ev(w);
  const n7 = e.find(x => x.k === 'N');
  check('SC13 надписи идут дольше — уведомление не позже 14 с от начала', n7 && near(n7.t, 14000, 300), n7 && n7.t);

  // 8) без надписей — как раньше: через 4,5 с
  w = await mk(); E(w, `__t0 = Date.now(); fxNotice(() => showNotice('Проверка без надписей', 'info'))`);
  await sleep(4200); e = ev(w);
  const inQ = () => E(w, `notificationQueue.some(q => q.body === 'Проверка без надписей')`);
  check('SC14 без надписей: уведомление не раньше 4,5 с', !e.some(x => x.k === 'N' && x.b === 'Проверка без надписей') && !inQ());
  await sleep(600); e = ev(w);
  check('SC15 без надписей: через 4,5 с поставлено в очередь (или показано)', e.some(x => x.k === 'N' && x.b === 'Проверка без надписей') || inQ(), JSON.stringify(e));
  E(w, `notificationActive = false; notificationQueue.length = 0; __ev = []; __t0 = Date.now(); showNotice('Сразу', 'info')`); await sleep(50); e = ev(w);
  check('SC16 обычное уведомление без надписей — сразу, как раньше', e.some(x => x.k === 'N' && x.b === 'Сразу'));

  // 9) уведомления, поставленные во время нажатия до надписи (усталость), и темп — ждут; звук отказа — сразу
  w = await mk(); E(w, `__t0 = Date.now(); fxHold(); showNotice('Усталость', 'info')`); await sleep(50); e = ev(w);
  check('SC17 во время обработки нажатия уведомление ждёт', !e.some(x => x.k === 'N'));
  E(w, 'fxRelease()'); await sleep(50); e = ev(w);
  check('SC18 после нажатия без надписей — сразу', e.some(x => x.k === 'N' && x.b === 'Усталость'));
  const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
  const h0 = raw.indexOf("document.querySelectorAll('.add').forEach(btn => {"), hb = raw.slice(h0, raw.indexOf('function incStat', h0));
  check('SC19 нажатие «+»: удержание до усталости, снятие после перерисовки', hb.indexOf('fxHold()') > 0 && hb.indexOf('fxHold()') < hb.indexOf('fzAdd(') && hb.indexOf('fxRelease()') > hb.lastIndexOf('saveData(); render();'));
  w = await mk(); almost(w, 'pushups'); click(w, 'pushups'); await sleep(200);
  E(w, `__ev = []; data.paceControl = true; data.paceWindow = { start: Date.now(), used: 2, locked: false, hot: [] }; data.completed.squats = 0; render();
    document.querySelector('.quest-item[data-id="squats"] .add').click()`);
  await sleep(100); e = ev(w);
  check('SC20 темп во время надписи: звук отказа сразу, текст ждёт', e.some(x => x.b === 'denied') && !e.some(x => x.k === 'N'), JSON.stringify(e));
  await sleep(3200); e = ev(w);
  check('SC21 текст темпа — после надписи', e.some(x => x.k === 'N' && /недопустимый темп/.test(x.b)));

  // 10) печать свитка и надписи — уведомление ждёт обоих
  w = await mk(); almost(w, 'pushups'); E(w, `__t0 = Date.now(); sealBusyUntil = Date.now() + 5000; setTimeout(processNotificationQueue, 5020)`); click(w, 'pushups');
  await sleep(4000); e = ev(w);
  check('SC22 печать дольше надписей — уведомление ждёт печать', !e.some(x => x.k === 'N'));
  await sleep(1300); e = ev(w);
  check('SC23 после печати — показано', e.some(x => x.k === 'N'));
}

// ===== v6.6.6: запуск «Г+Д+З», полоса таймера, шрифты карточек упражнений =====
async function bootTests() {
  const raw = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
  check('B1 состояние загрузки заложено в разметке (<html class="booting …">)', /<html lang="ru" class="booting theme-pending">/.test(raw));   // v7.0.0: + theme-pending
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, $ = id => D.getElementById(id);
  check('B2 после первой отрисовки состояние загрузки снято', !D.documentElement.classList.contains('booting'));
  const css = [...D.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('B3 при загрузке скрыты значения карточки и упражнений, со страховкой через 5 с',
    /\.booting #hdrName,[^{]*\.booting \.quest-item \.counter, \.booting \.quest-item \.target, \.booting \.quest-item \.qbar-fill, \.booting \.quest-item \.reward \{\s*opacity: 0; animation: bootFailsafeShow 0s 5s forwards; \}/.test(css));
  check('B4 «Идентификация…» и «Синхронизация…» появляются через 0,25 с',
    /\.booting \.sc-idq \{[^}]*animation: bootAppear 0s 0\.25s forwards/.test(css) && /\.booting \.cap-id \{[^}]*bootAppear 0s 0\.25s/.test(css) && /\.booting \.boot-sync \{[^}]*bootAppear 0s 0\.25s/.test(css)
    && D.querySelector('.boot-sync').textContent === 'Синхронизация…' && D.querySelector('.cap-id').textContent === 'Идентификация…');
  check('B5 эмблема при загрузке серая, уровень скрыт со страховкой', /\.booting #hdrTop \{ --rk: #4a5b6e; \}/.test(css) && /\.booting #hdrLevel \{ visibility: hidden; animation: bootFailsafeVisible 0s 5s forwards; \}/.test(css));
  check('B6 вне загрузки служебные надписи скрыты', w.getComputedStyle(D.querySelector('.sc-idq')).display === 'none' && w.getComputedStyle(D.querySelector('.boot-sync')).display === 'none');
  // «З»: отсчёт уровня и печать имени
  E(w, `data.level = 26; data.playerName = 'Святослав'; render()`);
  check('B7 обычная отрисовка не запускает анимацию', $('hdrLevel').textContent === '26' && $('hdrName').textContent === 'Святослав');
  E(w, `playBootIntro()`);
  await new Promise(r => setTimeout(r, 120));
  const midLv = +$('hdrLevel').textContent, midNm = $('hdrName').textContent;
  check('B8 во время анимации уровень набегает, имя печатается', midLv >= 1 && midLv < 26 && midNm.length < 'Святослав'.length && 'Святослав'.startsWith(midNm), `${midLv} / «${midNm}»`);
  await new Promise(r => setTimeout(r, 900));
  check('B9 анимация заканчивается настоящими уровнем и именем', $('hdrLevel').textContent === '26' && $('hdrLevel').className === 'd2' && $('hdrName').textContent === 'Святослав');
  E(w, `playBootIntro()`); await new Promise(r => setTimeout(r, 60));
  E(w, `data.level = 31`); await new Promise(r => setTimeout(r, 120));
  check('B10 при изменении данных анимация прекращается и ставятся настоящие значения', $('hdrLevel').textContent === '31' && $('hdrName').textContent === 'Святослав', $('hdrLevel').textContent);
  // полоса таймера
  check('B11 место под время фиксированной высоты', w.getComputedStyle(D.querySelector('.tbox')).minHeight === '1.8rem');
  check('B12 полоса: минимальная высота под две строки (может расти)', /\.tstrip \{ min-height: calc\(0\.86rem \* 1\.25 \* 2 \+ 24px \+ 2px\); \}/.test(css) && !/\.tstrip \{[^}]*[^-]height: \d/.test(css.replace(/min-height/g, 'min_h')));
  check('B13 страховка узких экранов: перенос длинного слова', /\.tstrip \.reset-label \{ overflow-wrap: break-word; hyphens: auto; \}/.test(css));
  // шрифты
  const fam = sel => w.getComputedStyle(D.querySelector(sel)).fontFamily;
  const ORB = ['.counter', '.target', '.reward', '.buttons button', '.sc-exp .n', '.sc-chip .n'];
  const badO = ORB.filter(sel => !/^["']?Orbitron/.test(fam(sel)));
  check('B14 игровые числа — Orbitron (названия упражнений — Exo 2 Text с v7.6.16)', badO.length === 0, badO.map(x => x + '=' + fam(x)).join(', '));
  check('B15 (v7.6.16) названия упражнений: Exo 2 Text, обычный, без разрядки', /^["']?Exo 2 Text/.test(fam('.quest-name')) && w.getComputedStyle(D.querySelector('.quest-name')).fontWeight === '400' && /^(0|0px|normal)$/.test(w.getComputedStyle(D.querySelector('.quest-name')).letterSpacing), fam('.quest-name') + ' / ' + w.getComputedStyle(D.querySelector('.quest-name')).fontWeight + ' / ' + w.getComputedStyle(D.querySelector('.quest-name')).letterSpacing);
  const MONO = ['.notif-log-time'].concat(D.querySelector('#appVersionTag') ? ['#appVersionTag'] : []);
  const probe = D.createElement('span'); probe.className = 'notif-log-time'; D.body.appendChild(probe);
  const badM = MONO.filter(sel => !/Roboto Mono/.test(fam(sel)));
  check('B16 служебные числа (время в журнале, версия) — Roboto Mono', badM.length === 0, badM.join(','));
}

// ===== v6.6.5: окно имени (вариант Б), отступ под линией заголовка 10px =====
async function nameAndSpacingTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, $ = id => D.getElementById(id);
  const field = $('playerNameInput'), btn = $('nameConfirmBtn');
  const type = v => { field.value = v; field.dispatchEvent(new w.Event('input', { bubbles: true })); };
  E(w, `data.playerName=''; openNameModal()`);
  type('');
  check('N1 пустое поле — «Подтвердить» неактивна', btn.disabled);
  type('    ');
  check('N2 одни пробелы — неактивна', btn.disabled);
  type('<>"\'`');
  check('N3 одни запрещённые символы — неактивна', btn.disabled);
  type('Сон');
  check('N4 нормальное имя — активна', !btn.disabled);
  check('N5 подсказка под полем', D.querySelector('#nameOverlay .name-hint').textContent === 'Имя можно задать позже в Архиве.');
  E(w, `window.__fi = 0; finishInit = () => { window.__fi++; }`);
  type('   ');
  field.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  check('N6 Enter при неактивной кнопке ничего не делает', E(w, 'data.playerName') === '' && $('nameOverlay').style.display === 'flex');
  E(w, `submitPlayerName()`);
  check('N7 пустое имя подтвердить нельзя и программно', E(w, 'data.playerName') === '' && $('nameOverlay').style.display === 'flex');
  type('  Сон Джин-Ву  ');
  field.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  check('N8 Enter при активной кнопке сохраняет имя (без пробелов по краям)', E(w, 'data.playerName') === 'Сон Джин-Ву' && $('nameOverlay').style.display === 'none', E(w, 'data.playerName'));
  E(w, `data.playerName=''; openNameModal()`); type('Кто-то'); D.querySelector('#nameOverlay .danger-btn-cancel').click();
  check('N9 «Пропустить» — имя остаётся «Игрок», введённое не сохраняется', E(w, 'data.playerName') === '' && $('hdrName').textContent === 'Игрок');
  // --- отступы ---
  const cs = el => w.getComputedStyle(el), px = v => parseFloat(v) || 0;
  const headerMb = px(cs(D.querySelector('.status-header')).marginBottom);
  check('S1 отступ под линией заголовка — 10px', headerMb === 10, headerMb);
  const bal = D.querySelector('#shopOverlay .shop-balance');
  const toLine = px(cs(D.querySelector('#shopOverlay .status-header')).marginBottom) + px(cs(bal).marginTop);
  const toBody = px(cs(bal).marginBottom) + px(cs(D.querySelector('#shopOverlay .status-body')).marginTop);
  check('S2 Магазин: баланс в 8px от линии, до прокрутки 10px', toLine === 8 && toBody === 10, `${toLine} / ${toBody}`);
  const sb = cs(D.querySelector('#statusOverlay .status-body'));
  check('S3 «СТАТУС»: запас под свечение прежний (14px)', sb.paddingTop === '14px' && sb.paddingLeft === '14px');
  const all = [...D.querySelectorAll('.status-window')].filter(win => win.querySelector('.status-header') && win.querySelector('.status-body') && !win.querySelector('.shop-balance'));
  const bad = all.filter(win => px(cs(win.querySelector('.status-header')).marginBottom) + px(cs(win.querySelector('.status-body')).marginTop) !== 10).map(win => win.closest('.status-overlay').id);
  check('S4 во всех окнах от линии до прокрутки 10px', bad.length === 0 && all.length >= 8, bad.join(',') + ' / окон: ' + all.length);
}

// ===== v6.6.3: «Бег (шаги)», уборка стилей старого окна характеристик =====
async function cleanupTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, html = D.documentElement.outerHTML;
  check('C1 карточка называется «Бег» (расстояние, по умолчанию с v8.0.0) или «Бег (шаги)»', D.querySelector('.quest-item[data-id="steps"] .quest-name').textContent === 'Бег'
    && (E(w, "data.runUnit = 'steps'; render(); 0"), D.querySelector('.quest-item[data-id="steps"] .quest-name').textContent === 'Бег (шаги)'));
  E(w, "data.runUnit = 'km'; render()");
  check('C2 название для Летописи и уведомлений — «Бег (шаги)»', E(w, 'QUEST_DISPLAY_NAMES.steps') === 'Бег (шаги)');
  check('C3 «Пробежка» нигде не осталась', !html.includes('Пробежка'));
  const css = [...D.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  const gone = ['stat-row', 'stat-label', 'stat-value', 'stat-points-info'];
  check('C4 стили старого окна характеристик удалены', gone.every(c => !new RegExp('\\.' + c + '\\b').test(css)), gone.filter(c => new RegExp('\\.' + c + '\\b').test(css)).join(','));
  check('C5 и нигде не используются', gone.every(c => !D.querySelector('.' + c)));
}

// ===== v6.6.2: цвет в Пределе, «Предел + свиток», свечение эмблемы в «СТАТУСЕ» =====
async function limitTintTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document;
  const tint = () => {
    const c = [...D.getElementById('pushups').classList].filter(x => x !== 'counter').join(',');
    const t = [...D.querySelector('.quest-item[data-id="pushups"] .target').classList].filter(x => x !== 'target').join(',');
    const b = [...D.querySelector('.quest-item[data-id="pushups"] .qbar-fill').classList].filter(x => x !== 'qbar-fill').join(',');
    return (c === t && t === b) ? c : `РАЗНОЕ counter=${c} target=${t} bar=${b}`;
  };
  const full = `data.completed = {pushups: getDynamicTarget(100, data.dailyTargetLevel, 'pushups')};`;
  const CASES = [
    ['основной раунд идёт', 'data.isGoalMet=false; data.limitBreakRoundPending=false; data.activeScroll=null; data.curseActiveToday=false; data.completed={pushups:10};', ''],
    ['основной раунд закрыт', 'data.isGoalMet=false; data.limitBreakRoundPending=false;' + full, ''],
    ['Предел идёт', 'data.isGoalMet=true; data.limitBreakRoundPending=true; data.completed={pushups:10};', 'limit-break'],
    ['Предел закрыт', 'data.isGoalMet=true; data.limitBreakRoundPending=false;' + full, 'limit-break'],
    ['следующий раунд Предела', 'data.isGoalMet=true; data.limitBreakRoundPending=true; data.completed={};', 'limit-break'],
    ['основной раунд с Переносом', "data.isGoalMet=false; data.limitBreakRoundPending=false; data.activeScroll='transfer'; data.transferExerciseId='steps';" + full, 'scroll-tinted'],
    ['Предел + Перенос идёт', "data.isGoalMet=true; data.limitBreakRoundPending=true; data.activeScroll='transfer'; data.completed={pushups:10};", 'limit-scroll'],
    ['Предел + Перенос закрыт', "data.isGoalMet=true; data.limitBreakRoundPending=false; data.activeScroll='transfer';" + full, 'limit-scroll'],
    ['Бремя + Предел', "data.activeScroll=null; data.curseActiveToday=true; data.isGoalMet=true;", 'cursed'],
    ['Бремя + Перенос + Предел', "data.activeScroll='transfer'; data.curseActiveToday=true; data.isGoalMet=true;", 'cursed-scroll'],
  ];
  for (const [label, code, exp] of CASES) {
    E(w, code + ' render()');
    check(`T ${label}: ${exp || 'обычный зелёный'}`, tint() === exp, tint());
  }
  const css = [...D.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('T «Предел + свиток»: пульсирующий ореол у цифр и цели, свечение у полоски',
    /\.counter\.limit-scroll \{ color: #40c0ff; animation: limitScrollPulse/.test(css) && /\.target\.limit-scroll \{[^}]*animation: limitScrollPulseTarget/.test(css) && /\.qbar-fill\.limit-scroll \{ background: #40c0ff;/.test(css));
  // свечение эмблемы в окне «СТАТУС» помещается в запас прокручиваемой области
  const maxR = name => { const m = css.match(new RegExp('@keyframes ' + name + ' \\{([^\\n]*)\\}')); return m ? Math.max(...[...m[1].matchAll(/drop-shadow\(0 0 (\d+)px/g)].map(x => +x[1])) : Infinity; };
  const pad = parseFloat(w.getComputedStyle(D.querySelector('#statusOverlay .status-body')).paddingTop);
  const rs = maxR('hexPulseSssCompact'), rm = maxR('hexPulseMonarchCompact');
  check('G1 наибольший радиус свечения SSS/Monarch в «СТАТУСЕ» меньше запаса окна', rs <= 12 && rm <= 12 && rs < pad && rm < pad, `SSS ${rs}px, Monarch ${rm}px, запас ${pad}px`);
  check('G2 в «СТАТУСЕ» используется компактная пульсация, на главном экране — прежняя',
    /#statusOverlay \.rk-sss \.sc-hexw \{ animation-name: hexPulseSssCompact; \}/.test(css) && /#statusOverlay \.rk-monarch \.sc-hexw \{ animation-name: hexPulseMonarchCompact; \}/.test(css)
    && /\n    \.rk-sss \.sc-hexw \{ animation: hexPulseSss 2\.4s/.test(css));
  // v7.2.3: свечение шестиугольника в «Классике» — вариант В, одинаково в шапке и «СТАТУСЕ»
  const kf = name => { const m = css.match(new RegExp('@keyframes ' + name + ' \\{([^\\n]*)\\}')); return m ? m[1].replace(/\s+/g, ' ').trim() : null; };
  const SSS = '0%, 100% { filter: drop-shadow(0 0 3px #cc00ff); } 50% { filter: drop-shadow(0 0 5px #cc00ff) drop-shadow(0 0 1.5px #ff66ff); }';
  const MON = '0%, 100% { filter: drop-shadow(0 0 3px #aa00ff) drop-shadow(0 0 4px #6600aa); } 50% { filter: drop-shadow(0 0 5px #aa00ff) drop-shadow(0 0 6px #6600aa) drop-shadow(0 0 2px #ff44ff); }';
  check('G3 SSS: покой 3 px, пик 5 px + розовое 1,5 px — в шапке и «СТАТУСЕ» одинаково (v7.2.3)', kf('hexPulseSss') === SSS && kf('hexPulseSssCompact') === SSS, kf('hexPulseSss'));
  check('G4 Монарх: покой 3/4 px, пик 5/6 px + розовое 2 px — в шапке и «СТАТУСЕ» одинаково (v7.2.3)', kf('hexPulseMonarch') === MON && kf('hexPulseMonarchCompact') === MON, kf('hexPulseMonarch'));
}

// ===== v6.6.0: карточка статуса, полоса таймера, окно «СТАТУС» =====
async function headerTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document, $ = id => D.getElementById(id);
  // --- ранги, цвет, число в эмблеме ---
  // v7.6.0: ранг отдельно от уровня — без ранга «Без ранга» цвета E при любом уровне; ранг — из data.rank
  const RANKS = [[5,null,'e','Без ранга','d1'],[67,null,'e','Без ранга','d2'],[123,null,'e','Без ранга','d3'],[5,'e','e','E-Rank','d1'],[15,'d','d','D-Rank','d2'],[26,'c','c','C-Rank','d2'],[35,'b','b','B-Rank','d2'],[45,'a','a','A-Rank','d2'],
                 [55,'s','s','S-Rank','d2'],[67,'national','national','National Level','d2'],[88,'sss','sss','SSS-Rank','d2'],[100,'monarch','monarch','Shadow Monarch','d3'],[3,'monarch','monarch','Shadow Monarch','d1']];
  const bad = [];
  for (const [lv, rk, cls, name, dcls] of RANKS) {
    E(w, `data.level=${lv}; data.rank=${JSON.stringify(rk)}; render()`);
    if ($('hdrTop').className !== 'sc-top rk-' + cls || $('hdrRank').textContent !== name || $('hdrLevel').textContent !== String(lv) || $('hdrLevel').className !== dcls) bad.push(lv + ':' + $('hdrTop').className + '/' + $('hdrRank').textContent + '/' + $('hdrLevel').className);
  }
  check('H1 эмблема: уровень, класс цифр, цвет и название ранга для всех рангов', bad.length === 0, bad.join(', '));
  const css = [...D.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('H2 у SSS и Monarch пульсируют эмблема и название', /\.rk-sss \.sc-hexw \{ animation: hexPulseSss/.test(css) && /\.rk-monarch \.sc-hexw \{ animation: hexPulseMonarch/.test(css)
    && /\.rk-sss \.sc-rank \{ animation: auraPulseSss/.test(css) && /\.rk-monarch \.sc-rank \{ animation: auraPulseMonarch/.test(css));
  check('H3 у карточки нет уголков', !/\.status-card::(before|after)/.test(css) && !$('rankInfoBtn').classList.contains('hud-frame'));
  // --- имя, титул с иконкой, опыт, долг, кредиты, серия ---
  E(w, `data.playerName=''; data.activeTitle='Новичок'; data.level=26; data.exp=1250; data.expDebt=0; data.credits=8420.7; data.consecutiveDays=12; render()`);
  check('H4 имя по умолчанию «Игрок» без приставки', $('hdrName').textContent === 'Игрок', $('hdrName').textContent);
  E(w, `data.playerName='Святослав'; render()`);
  check('H5 имя игрока', $('hdrName').textContent === 'Святослав');
  const etn = E(w, 'getExpToNext(26)');
  const sp = t => t.replace(/[\u00a0\u202f]/g, ' ');
  check('H6 опыт «X / Y EXP» (без разделителя разрядов) и шкала', $('hdrExp').textContent === `1250 / ${etn} EXP` && Math.abs(parseFloat($('hdrBarFill').style.width) - 1250 / etn * 100) < 0.01, $('hdrExp').textContent);
  check('H7 кредиты целым числом со значком (без разделителя), «Серия дней» числом', $('hdrCredits').textContent.trim() === '8420' && !!$('hdrCredits').querySelector('.cr-ic') && $('hdrStreak').textContent === '12'
    && $('hdrStreak').previousElementSibling.textContent === 'Серия дней' && $('stStreak').previousElementSibling.textContent === 'Серия дней', $('hdrCredits').textContent + ' | ' + $('hdrStreak').textContent);
  const act = E(w, 'data.activeTitle'), hasIcon = E(w, `!!TITLE_ICON_IDS[data.activeTitle]`);
  check('H8 титул активный, иконка — если она есть у титула', $('hdrTitle').querySelector('span').textContent === act && !!$('hdrTitle').querySelector('img') === hasIcon, $('hdrTitle').innerHTML);
  E(w, `data.exp=0; data.expDebt=300; render()`);
  check('H9 долг: строка, красная шкала, строка долга', $('hdrExpRow').classList.contains('debt') && $('hdrExp').textContent === 'Долг −300 EXP' && $('hdrBar').classList.contains('debt')
    && $('hdrDebt').style.display === 'block' && $('hdrDebtVal').textContent === '300', $('hdrExp').textContent);
  E(w, `data.expDebt=0; render()`);
  check('H10 без долга строка долга скрыта', $('hdrDebt').style.display === 'none');
  E(w, `data.credits=1234567; data.exp=118400; render()`);
  check('H10a большие числа — без разделителя, как во всём приложении', $('hdrCredits').textContent.trim() === '1234567' && $('hdrExp').textContent.startsWith('118400 / ')
    && !/[\u00a0\u202f ]\d{3}\b/.test($('hdrCredits').textContent.trim()), $('hdrCredits').textContent + ' | ' + $('hdrExp').textContent);
  E(w, `data.credits=8420.7; data.exp=1250; render()`);
  // --- таймер ---
  E(w, `data.activeScroll=null; updateTimer()`);
  const cells = () => [...$('timer').children];
  check('H11 обычный таймер: 8 ячеек (6 цифр + 2 двоеточия), подпись', cells().length === 8 && cells().filter(c => c.classList.contains('col')).length === 2
    && $('resetTimerContainer').querySelector('.reset-label').textContent === 'Сброс задания через', cells().map(c => c.textContent).join(''));
  const exp24 = E(w, `(getNextResetTime() - Date.now()) / 86400000 * 100`);
  check('H12 линия — доля от 24 ч', Math.abs(parseFloat($('dayLineFill').style.width) - exp24) < 0.1, $('dayLineFill').style.width);
  const firstCell = cells()[0];
  E(w, `updateTimer()`);
  check('H13 при обновлении ячейки не пересоздаются', cells()[0] === firstCell);
  E(w, `data.activeScroll='freeze'; data.freezeEndTimestamp = Date.now() + (143*3600 + 12*60 + 5) * 1000; updateTimer()`);
  const txt = cells().map(c => c.textContent).join('');
  check('H14 Заморозка: 9 ячеек, часы трёхзначные, своя подпись', cells().length === 9 && /^14[23]:\d\d:\d\d$/.test(txt)
    && $('resetTimerContainer').querySelector('.reset-label').textContent === 'Заморозка закончится через', txt);
  check('H15 Заморозка: линия — доля от 7 суток, без красного', Math.abs(parseFloat($('dayLineFill').style.width) - (143*3600+12*60+5) / (7*86400) * 100) < 0.2 && !$('resetTimerContainer').classList.contains('warning'), $('dayLineFill').style.width);
  E(w, `data.activeScroll=null; updateTimer()`);
  check('H16 после Заморозки снова 8 ячеек', cells().length === 8);
  const warnNow = E(w, `(getNextResetTime() - Date.now()) < 3600000`);
  check('H17 красное состояние только при остатке меньше часа', $('resetTimerContainer').classList.contains('warning') === warnNow);
  check('H18 красное состояние: CSS для полосы, цифр и линии', /\.tstrip\.warning \{/.test(css) && /\.tstrip\.warning \.tc \{/.test(css) && /\.tstrip\.warning \.dayline i \{/.test(css));
  check('H19 цифры в ячейках одной ширины', /\.tbox \.tc\.dg \{ width: 0\.78em; \}/.test(css) && /\.tbox \{ margin-left: auto;/.test(css));
  // --- окно «СТАТУС» ---
  E(w, `data.statPoints=2; data.stats={str:18,agi:14,sta:22,int:12,per:15}; render()`);
  $('rankInfoBtn').click();
  check('H20 нажатие на карточку открывает «СТАТУС»', $('statusOverlay').style.display === 'flex' && D.querySelector('#statusOverlay .status-header').textContent === 'СТАТУС');
  check('H21 в окне та же карточка', $('stLevel').textContent === $('hdrLevel').textContent && $('stRank').textContent === $('hdrRank').textContent && $('stExp').textContent === $('hdrExp').textContent && $('stStreak').textContent === $('hdrStreak').textContent);
  check('H22 характеристики и свободные очки', $('valStr').textContent === '18' && $('valSta').textContent === '22' && $('statPoints').textContent === '2'
    && D.querySelector('#statusOverlay .st-free-k').textContent === 'Свободные очки характеристик');
  $('btnAgi').click();
  check('H23 «+» тратит очко и вспыхивает', $('valAgi').textContent === '15' && $('statPoints').textContent === '1' && $('btnAgi').classList.contains('stat-btn-flash'));
  $('btnAgi').click();
  check('H24 при нуле очков «+» неактивна', $('statPoints').textContent === '0' && $('btnStr').disabled);
  E(w, `window.__lore = null; const _o = showStatLore; showStatLore = id => { window.__lore = id; }`);
  D.querySelectorAll('#statusOverlay .st-k')[2].click();
  check('H25 касание названия открывает описание характеристики', E(w, 'window.__lore') === 'sta');
  const labels = [...D.querySelectorAll('#statusOverlay .st-k')].map(e => e.textContent).join(',');
  check('H26 названия характеристик по-русски', labels === 'Сила,Ловкость,Выносливость,Интеллект,Восприятие', labels);
  $('closeStatusBtn').click();
  check('H27 «ЗАКРЫТЬ» закрывает окно', $('statusOverlay').style.display === 'none');
  // --- шрифты новых элементов по правилу ---
  const fam = sel => w.getComputedStyle(D.querySelector(sel)).fontFamily;
  const textEls = ['.sc-title', '.sc-exp .k', '.sc-chip .k', '.tstrip .reset-label', '.st-k', '.st-free-k', '.sc-emb-cap'];
  const numEls = ['.sc-exp .n', '.sc-chip .n'];
  const badF = textEls.filter(s => !fam(s).includes('Exo 2 Text')).concat(numEls.filter(s => !/^["']?Orbitron/.test(fam(s))));
  check('H28 шрифты: текст — Exo 2 Text, игровые числа — Orbitron (с v6.6.6)', badF.length === 0, badF.join(', '));
  const cs = w.getComputedStyle(D.querySelector('#statusOverlay .status-body'));
  check('H29a «СТАТУС»: запас под свечение — 14px сверху и по бокам, снизу 0', cs.paddingTop === '14px' && cs.paddingLeft === '14px' && cs.paddingRight === '14px' && cs.paddingBottom === '0px', cs.padding);
  check('H29b «СТАТУС»: ширина содержимого прежняя (отступ компенсирован по горизонтали)', cs.marginLeft === '-14px' && cs.marginRight === '-14px');
  // края прокрутки: у всех окон одинаковые — (отступ под заголовком + верх области) и (низ области + отступ кнопки)
  const edges = id => {
    const win = D.getElementById(id), body = win.querySelector('.status-body'), hdr = win.querySelector('.status-header'), btn = win.querySelector('.close-status');
    const px = v => parseFloat(v) || 0, bs = w.getComputedStyle(body);
    return [px(w.getComputedStyle(hdr).marginBottom) + px(bs.marginTop), px(bs.marginBottom) + px(w.getComputedStyle(btn).marginTop)].join('/');
  };
  const E_ = ['statusOverlay', 'codexOverlay', 'shopOverlay', 'invOverlay'].map(id => id + '=' + edges(id));
  check('H29c края прокрутки «СТАТУСА» как у Кодекса, Инвентаря (10 под линией / 15 над кнопкой)', ['statusOverlay','codexOverlay','invOverlay'].every(id => E_.includes(id + '=10/15')), E_.join(', '));
  const other = ['codexOverlay', 'shopOverlay', 'invOverlay'].map(id => w.getComputedStyle(D.querySelector('#' + id + ' .status-body')));
  check('H29d другие окна не изменились', other.every(o => o.paddingTop === '0px' && o.marginLeft === '0px' && o.marginTop === '0px'), other.map(o => o.padding + '|' + o.margin).join(', '));
  check('H29 старой шапки в разметке нет', !D.querySelector('.header-bottom-row, .rank-info, #playerNameDisplay, #levelDisplay, #creditsVal, .reset-time'));
}

// ===== v6.5.36: дизайн =====
async function designTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document;
  // --- полоска прогресса ---
  const fillW = id => D.querySelector(`.quest-item[data-id="${id}"] .qbar-fill`).style.width;
  check('P1 полоска есть во всех пяти карточках, под «/ цель»', D.querySelectorAll('.quest-item .qbar .qbar-fill').length === 5
    && [...D.querySelectorAll('.quest-item')].every(q => q.querySelector('.target').nextElementSibling.classList.contains('qbar')));
  E(w, `data.completed={}; render()`);
  check('P2 0% при пустом прогрессе', fillW('pushups') === '0%', fillW('pushups'));
  E(w, `data.completed.pushups = Math.floor(getDynamicTarget(100, data.dailyTargetLevel, 'pushups') / 2); render()`);
  const t = E(w, `getDynamicTarget(100, data.dailyTargetLevel, 'pushups')`), half = Math.floor(t/2);
  check('P3 частичный прогресс = сделано ÷ цель', Math.abs(parseFloat(fillW('pushups')) - half / t * 100) < 0.01, fillW('pushups'));
  E(w, `data.completed.pushups = getDynamicTarget(100, data.dailyTargetLevel, 'pushups') + 7; render()`);
  check('P4 сверх цели — ровно 100%', fillW('pushups') === '100%', fillW('pushups'));
  const tintOf = () => [...D.querySelector('.quest-item[data-id="pushups"] .qbar-fill').classList].filter(c => c !== 'qbar-fill').join(',');
  const cases = [['обычный', 'data.curseActiveToday=false; data.activeScroll=null; data.limitBreakRoundPending=false;', ''],
                 ['свиток', "data.activeScroll='contract';", 'scroll-tinted'],
                 ['Предел', "data.activeScroll=null; data.limitBreakRoundPending=true;", 'limit-break'],
                 ['Бремя', "data.limitBreakRoundPending=false; data.curseActiveToday=true;", 'cursed'],
                 ['Бремя+свиток', "data.activeScroll='transfer'; data.transferExerciseId='steps';", 'cursed-scroll']];
  for (const [label, code, cls] of cases) {
    E(w, code + ' render()');
    const counterCls = [...D.getElementById('pushups').classList].join(',');
    check(`P5 цвет полоски = цвет цифр: ${label}`, tintOf() === cls && (cls === '' ? counterCls === 'counter' : counterCls.includes(cls)), tintOf() + ' | ' + counterCls);
  }
  // --- LEVEL UP ---
  const css = [...D.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  const lu = (css.match(/\.lvx-t \{([^}]*)\}/) || [])[1] || '', lr = (css.match(/\.lvx \{([^}]*)\}/) || [])[1] || '';
  check('L1 v7.3.4: надпись без поворота и раздувания (старых правил нет), середина надписи на 40% высоты экрана (v7.3.5), на полосе-стекле',
    !/@keyframes levelUp|levelup-popup|rotate\(/.test((css.match(/\.lvx[^{]*\{[^}]*\}/g) || []).join('') + (css.includes('levelup-popup') ? 'levelup-popup' : '') + (/@keyframes levelUp/.test(css) ? '@keyframes levelUp' : ''))
    && /position: fixed; left: 0; right: 0; top: 40%; transform: translateY\(-50%\); z-index: 100; display: flex; justify-content: center;/.test(lr) && /\.lvx-box::before, \.lvx-box::after \{/.test(css), lr);
  check('L2 одна строка, размер по ширине экрана, белая с голубым свечением', lu.includes('white-space: nowrap') && lu.includes('font-size: clamp(1.6rem, 11vw, 3.5rem)') && lu.includes('color: #f2fbff') && lu.includes('0 0 22px #40c0ff'), lu);
  { E(w, 'data.level = 5; data.dailyTargetLevel = 5; data.exp = 0; render()'); E(w, 'gainExp(getExpToNext(5) + getExpToNext(6) + getExpToNext(7) + 10); checkLevelUp(); render()');
    const n1 = D.querySelectorAll('.lvx').length, txt = (D.querySelector('.lvx .lvx-t') || {}).textContent;
    E(w, 'gainExp(getExpToNext(data.level) + 5); checkLevelUp(); render()'); const n2 = D.querySelectorAll('.lvx').length;
    await new Promise(r => setTimeout(r, 3150)); const n3 = D.querySelectorAll('.lvx, .lvx-hex, .lvx-pillar, .lvx-spark').length;
    check('L3 три уровня за раз — одна надпись «LEVEL UP»; новое повышение заменяет прежнюю; через 3 с слоёв не остаётся', n1 === 1 && txt === 'LEVEL UP' && n2 === 1 && n3 === 0, `${n1} ${txt} ${n2} ${n3}`); }
  // --- шрифты: по вычисленному стилю ---
  const fam = sel => { const el = D.querySelector(sel); return el ? w.getComputedStyle(el).fontFamily : null; };
  const probe = D.createElement('div'); probe.innerHTML = `
    <div class="item-card"><div class="item-info"><div class="item-name">x</div><div class="item-desc">x</div></div><button class="use-btn sell-btn">-1</button></div>
    <div class="item-preview-meta">x</div><div class="danger-text">x</div><ul class="danger-list"><li>x</li></ul>
    <div class="notif-log-row"><span class="notif-log-time">09:00</span><span class="notif-log-text">x</span></div>
    <div class="effect-detail-name">x</div><div class="effect-detail-text">x</div><div class="codex-chapter-text">x</div>
    <div class="stat-lore-text">x</div><div class="cal-month-summary">x</div><div class="legend">x</div><div class="cal-tooltip-body">x</div>
    <div class="system-popup-sub">x</div><div class="backup-summary">x</div><span class="restore-link">x</span>`;
  D.body.appendChild(probe);
  const TEXT = ['.item-name','.item-desc','.item-preview-meta','.danger-text','.danger-list','.notif-log-text','.effect-detail-name','.effect-detail-text',
                '.codex-chapter-text','.stat-lore-text','.cal-month-summary','.legend','.cal-tooltip-body','.system-popup-sub','.backup-summary','.restore-link',
                '.stats-container .stat-line > span','.stats-caption'];
  const bad = TEXT.filter(sel => !(fam(sel) || '').includes('Exo 2 Text'));
  check('F1 все текстовые элементы из таблицы — Exo 2 Text', bad.length === 0, bad.join(', '));
  const SIZES = { '.item-name':'1.03rem', '.item-desc':'0.81rem', '.item-preview-meta':'0.84rem', '.danger-text':'0.92rem', '.danger-list':'0.86rem', '.notif-log-text':'0.78rem',
                  '.effect-detail-name':'1.03rem', '.effect-detail-text':'0.81rem', '.codex-chapter-text':'0.86rem', '.stat-lore-text':'0.92rem',
                  '.cal-month-summary':'0.7rem', '.legend':'0.67rem', '.system-popup-sub':'0.81rem', '.backup-summary':'0.81rem', '.restore-link':'0.81rem' };
  const badSize = Object.entries(SIZES).filter(([sel, v]) => w.getComputedStyle(D.querySelector(sel)).fontSize !== v).map(([sel]) => sel + '=' + w.getComputedStyle(D.querySelector(sel)).fontSize);
  check('F2 размеры +8% по таблице', badSize.length === 0, badSize.join(', '));
  check('F3 межстрочный интервал Кодекса 1,55', w.getComputedStyle(D.querySelector('.codex-chapter-text')).lineHeight === '1.55');
  const NUM = ['#pushups', '.target', '.reward', '#hdrExp', '#hdrCredits', '#hdrStreak', '#totalDays', '.notif-log-time', '#timer .tc'];
  const badNum = NUM.filter(sel => D.querySelector(sel) && (fam(sel) || '').includes('Exo 2 Text'));
  check('F4 цифры и данные не перешли на Exo 2', badNum.length === 0, badNum.join(', '));
  const quest = fam('.quest-name') || '';
  check('F5 (v7.6.16) названия упражнений — Exo 2 Text', quest.includes('Exo 2 Text'), quest);
  check('F6 кнопки остались в Orbitron', (fam('.sell-btn') || '').includes('Orbitron'), fam('.sell-btn'));
  const faces = css.match(/@font-face \{[^}]*'Exo 2 Text'[^}]*\}/g) || [];
  const fs = require('fs'), path = require('path');
  const files = faces.map(f => f.match(/fonts\/([^']+)'/)[1]);
  check('F7 семейство Exo 2 Text: 4 начертания, файлы на месте', faces.length === 4 && files.every(f => fs.existsSync(path.join(__dirname, '..', 'fonts', f))), files.join(', '));
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf-8');
  check('F8 новые шрифты в списке докачки Service Worker', ['exo-2-cyrillic-400-normal.woff2','exo-2-latin-400-normal.woff2','exo-2-latin-700-normal.woff2'].every(f => sw.includes(`'./fonts/${f}'`)));
  const exo2Weights = (css.match(/@font-face \{[^}]*font-family: 'Exo 2';[^}]*\}/g) || []).map(f => f.match(/font-weight: (\d+)/)[1]).sort().join(',');
  check('F9 семейство Exo 2 для заголовков не тронуто (только 500 и 700)', exo2Weights === '500,700', exo2Weights);
}

// ===== v6.5.33: окно правил =====
async function rulesTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 300));
  const D = w.document;
  E(w, `showRulesOverlay('onboarding')`);
  const lines = [...D.querySelectorAll('#rulesText .rules-line')];
  check('R1 заголовок УВЕДОМЛЕНИЕ', D.getElementById('rulesHeader').textContent === 'УВЕДОМЛЕНИЕ');
  check('R2 8 строк, подзаголовок ПРАВИЛА:', lines.length === 8 && lines[4].classList.contains('rules-heading') && lines[4].textContent === 'ПРАВИЛА:', lines.length);
  const pens = [...D.querySelectorAll('#rulesText .rules-pen')].map(e => e.textContent);
  check('R3 красные «штраф» и «штрафа»', pens.join('|') === 'штраф|штрафа', pens.join('|'));
  check('R4 жирное «Кодексе»', D.querySelector('#rulesText strong').textContent === 'Кодексе');
  const ctlPending = () => [...D.querySelectorAll('#rulesOverlay .rules-controls')].every(e => e.classList.contains('pending'));
  check('R5 галочка и кнопка скрыты в начале', ctlPending());
  // v6.9.0: перед печатью — «запуск Системы» (с v7.4.8: 1,5 с чёрного экрана + ~1,45 с раскрытия, затем 1,8 с мигает курсор)
  const ov = D.getElementById('rulesOverlay');
  await new Promise(r => setTimeout(r, 400));
  check('R5a первый запуск: чёрный экран, окно скрыто, печать не идёт', ov.classList.contains('sys-boot-black') && D.querySelectorAll('#rulesText .rules-ch.on').length === 0);
  await new Promise(r => setTimeout(r, 1500));
  const win = ov.querySelector('.status-window');
  check('R5b затем окно раскрывается с помехами', !ov.classList.contains('sys-boot-black') && win.classList.contains('sys-boot-open') && win.querySelectorAll('.sb-slice').length === 3 && !!win.querySelector('.sb-noise')
    && D.querySelectorAll('#rulesText .rules-ch.on').length === 0);
  await new Promise(r => setTimeout(r, 1300));
  { const first = D.querySelector('#rulesText .rules-ch');
    check('R5d (v7.4.8) после раскрытия 1,8 с мигает курсор в начале первой строки, букв ещё нет',
      first.classList.contains('caret-pre') && D.querySelectorAll('#rulesText .rules-ch.caret-pre').length === 1 && D.querySelectorAll('#rulesText .rules-ch.on').length === 0
      && /\.rules-ch\.caret-pre::after \{[^}]*left: 0;[^}]*visibility: visible;[^}]*animation: rulesCaretBlink/.test(D.querySelectorAll('style')[0].textContent)); }
  await new Promise(r => setTimeout(r, 2000));
  check('R5c после стабилизации следов запуска нет, печать идёт', !win.classList.contains('sys-boot-open') && !win.querySelector('.sb-slice,.sb-noise') && win.querySelectorAll('[id="rulesText"]').length === 1);
  const on1 = D.querySelectorAll('#rulesText .rules-ch.on').length, all = D.querySelectorAll('#rulesText .rules-ch').length;
  check('R6 через 0,45 с печати (после курсора) напечатана часть текста, курсор в начале убран', on1 > 0 && on1 < all && !D.querySelector('#rulesText .caret-pre'), `${on1}/${all}`);
  D.getElementById('rulesText').click();
  check('R7 касание: весь текст и управление видны', D.querySelectorAll('#rulesText .rules-ch.on').length === all && !ctlPending());
  check('R8 «Принять» неактивна без галочки', D.getElementById('rulesAcceptBtn').disabled);
  D.querySelector('#rulesCheckboxRow .sound-checkbox-zone').click();
  D.getElementById('rulesAcceptBtn').click();
  check('R9 принятие: правила приняты, окно закрыто', E(w, 'data.rulesAcknowledged') === true && D.getElementById('rulesOverlay').style.display === 'none');
  // Полный хронометраж
  E(w, `showRulesOverlay('onboarding')`);
  const t0 = Date.now();
  await new Promise(res => { const iv = setInterval(() => { if (!ctlPending()) { clearInterval(iv); res(); } }, 50); });
  const dt = (Date.now() - t0) / 1000;
  check('R10 (v7.4.8) запуск Системы (1,5 + 1,45 с), курсор 1,8 с, печать 17,5 с и 6 пауз по 1,8 с — до галочки и кнопки ≈ 33,05 с', dt > 32.5 && dt < 33.8, dt.toFixed(1) + ' с');
  { // v7.4.8: числа хронометража, шестая пауза, появление галочки и кнопки 1 с; касание текста во время курсора — сразу всё
    const L = JSON.parse(E(w, 'JSON.stringify(RULES_LINES_ONBOARDING)'));
    const pauses = L.map((l, i) => l.pause ? i : -1).filter(i => i >= 0).join(',');
    const nums = E(w, '[BOOT_BLACK_MS, BOOT_OPEN_MS, RULES_START_PAUSE_MS, RULES_TYPE_TOTAL_MS, RULES_PAUSE_MS].join(",")');
    const fade = w.getComputedStyle(D.querySelector('#rulesOverlay .rules-controls')).transition;
    check('R10a (v7.4.8) хронометраж: чёрный экран 1500, раскрытие 1200, курсор 1800, печать 17500, пауза 1800 мс; паузы после строк 1–4, 6 (обратный отсчёт) и 8; галочка и кнопка — 1 с',
      nums === '1500,1200,1800,17500,1800' && pauses === '0,1,2,3,5,7' && /обратным отсчётом на экране\.$/.test(L[5].t) && /opacity 1s/.test(fade) && /transform 1s/.test(fade), `${nums} | ${pauses} | ${fade}`);
    E(w, `showRulesOverlay('onboarding')`);
    await new Promise(r => setTimeout(r, 3300));
    const pre = !!D.querySelector('#rulesText .caret-pre') && D.querySelectorAll('#rulesText .rules-ch.on').length === 0;
    D.getElementById('rulesText').click();
    const allN = D.querySelectorAll('#rulesText .rules-ch').length;
    check('R10b (v7.4.8) касание текста во время мигающего курсора: весь текст сразу, курсор снят, галочка и кнопка видны',
      pre && D.querySelectorAll('#rulesText .rules-ch.on').length === allN && !D.querySelector('#rulesText .caret-pre, #rulesText .caret') && !ctlPending(), String(pre));
  }
  // Архив
  E(w, `showRulesOverlay('archive')`);
  const aLines = [...D.querySelectorAll('#rulesText .rules-line')].map(l => l.textContent);
  check('R11 Архив: заголовок ПРАВИЛА, 3 абзаца, без «Слабость» и подзаголовка',
    D.getElementById('rulesHeader').textContent === 'ПРАВИЛА' && aLines.length === 3 && aLines[0].startsWith('Протокол задания') && !aLines.some(t => /Слабость|ПРАВИЛА:/.test(t)), aLines.length);
  check('R12a Архив: без «запуска Системы»', !ov.classList.contains('sys-boot-black') && !ov.querySelector('.status-window').classList.contains('sys-boot-open'));
  check('R12 Архив: без печати, «Закрыть» сразу видна', !D.getElementById('rulesText').classList.contains('rules-typing') && !ctlPending() && D.getElementById('rulesCloseBtn').style.display === 'block' && D.getElementById('rulesCheckboxRow').style.display === 'none');
  check('R13 Архив: «штраф» красный', D.querySelectorAll('#rulesText .rules-pen').length === 2);
  // Напоминания без «Система:»
  const pools = JSON.parse(E(w, 'JSON.stringify(SYSTEM_NOTICES)'));
  check('R14 в напоминаниях нет префикса «Система:»', !Object.values(pools).flat().some(t => t.startsWith('Система:')));
}

// 9. Уведомления при активации
function noticeFor(scroll, item) {
  const w = boot(); setup(w, `data.activeScroll='${scroll}'; data.consumables={'${item}':1}; data.level=30; data.dailyTargetLevel=30;`);
  E(w, `window.__n=[]; const _o=showNotice; showNotice=(m)=>window.__n.push(m); performUseItem('${item}');`);
  return new Promise(r => setTimeout(() => r(E(w,'window.__n.join(" / ")')), 900));
}

// ===== v7.4.10: ревизия текстов — окно нового ранга, описания титулов =====
async function textRevisionTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50));
  const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf-8');
  check('TX1 в приложении нет «признан… Системой» / «Система признаёт»', !/признан[а-яё]*\s+Систем|Систем[а-яё]*\s+призна/i.test(src));
  const descs = JSON.parse(E(w, 'JSON.stringify(Object.values(TITLES_DB).map(t => t.desc))'));
  const youRe = /(^|[^А-Яа-яЁё])(вы|вас|ваш[а-яё]*|вам|вами)(?![А-Яа-яЁё])/i;
  check('TX2 описания титулов — без «вы / вас / ваш»', descs.every(d => !youRe.test(d)), descs.filter(d => youRe.test(d)).join(' | '));
  check('TX3 Несокрушимый и Торговец Врат — новые тексты',
    E(w, 'TITLES_DB["Несокрушимый"].desc').startsWith('Пять тысяч отжиманий — тело закалено, воля не дрогнула. ')
    && E(w, 'TITLES_DB["Торговец Врат"].desc').startsWith('Пятьдесят проданных предметов — излишки обращены в выгоду. '));
  const EXP = { e: 'Базовая форма подтверждена. Открыт дальнейший Путь эволюции.', d: 'Первый этап эволюции. Базовая слабость преодолена.', c: 'Прогресс стал устойчивым.', b: 'Предел стандартной физической формы сломан.',
    a: 'Рубеж, до которого доходят немногие. Физические возможности вышли на пиковый уровень.', s: 'Игрок входит в категорию сильнейших.',
    national: 'Масштаб сил сопоставим с потенциалом целого государства.', sss: 'Предел человеческих возможностей оставлен позади.', monarch: 'Высшая точка развития.' };
  check('TX4 у каждого из девяти рангов своя строка окна (v7.6.0: и у E)', E(w, 'typeof RANK_POPUP_LINES === "undefined" ? "" : JSON.stringify(RANK_POPUP_LINES)') === JSON.stringify(EXP));
  E(w, 'window.__P = []; showSystemPopup = (t, m) => window.__P.push([t, m]); fxNotice = fn => fn(); fxLevelUp = () => {}');
  const up = (from) => { E(w, `window.__P = []; data.level = ${from}; data.exp = getExpToNext(${from}); checkLevelUp()`); return JSON.parse(E(w, 'JSON.stringify(window.__P)')).filter(p => /^Новый ранг/.test(p[0])); };
  const r10 = up(9), r30 = up(29), r40 = up(39), r100 = up(99), r15 = up(14);
  check('TX5 v7.6.0: повышение уровня окна «Новый ранг» не показывает и ранг не меняет (10-й, 30-й, 40-й, 100-й)',
    [r10, r30, r40, r100, r15].every(r => r.length === 0) && E(w, 'data.rank') === null && !E(w, 'data.codexUnlocked.some(c => /^rank_/.test(c))'), JSON.stringify([r10, r30, r40, r100, r15, E(w, 'data.rank')]));
  E(w, 'window.__P = []; data.level = 5; data.exp = 0; for (let l = 5; l < 32; l++) data.exp += getExpToNext(l); checkLevelUp()');
  const multi = JSON.parse(E(w, 'JSON.stringify(window.__P)')).filter(p => /^Новый ранг/.test(p[0]));
  check('TX6 v7.6.0: несколько уровней за раз — окна ранга нет', multi.length === 0 && E(w, 'data.rank') === null, JSON.stringify(multi));
}


// ===== v7.5.0: прогрессивный штраф, Сила, цены =====
async function penaltyV750Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const reset0 = () => E(w, `data.completed={}; data.isGoalMet=false; data.dailyNotices.complete=false; data.insurance=false; data.insuranceSourceId=null; data.activeScroll=null; data.pendingScroll=null;
    data.curseActiveToday=false; data.pendingCurse=false; data.streakShield=false; data.insuranceHoldScroll=null; data.expDebt=0; data.exp=100000; data.stats.str=10; data.equippedArtifacts=[null,null,null,null]; data.penaltyStreak=0`);
  const base = JSON.parse(E(w, 'typeof penaltyBasePct === "undefined" ? "[]" : JSON.stringify([1, 9, 10, 19, 20, 50, 100].map(l => Math.round(penaltyBasePct(l) * 1000) / 10))'));
  check('PN1 база штрафа (v7.5.8): 20% на 1–9, 21% на 10–19, 22% на 20, 25% на 50, 30% на 100', JSON.stringify(base) === '[20,20,21,21,22,25,30]', JSON.stringify(base));
  reset0(); E(w, 'data.level = 30');
  const seq = []; for (let i = 0; i < 10; i++) seq.push([E(w, "computePenaltyAndApply('2026-10-01').loss"), E(w, 'data.penaltyStreak')]);
  check('PN2 (v7.5.8) ступени подряд ×1 … ×5 шагом 0,5 (30-й уровень, 4500 до уровня, 23%): 1035 / 1552 / 2070 / 2587 / 3105 / 3622 / 4140 / 4657 / 5175 / 5175, счёт 1…10',
    JSON.stringify(seq) === '[[1035,1],[1552,2],[2070,3],[2587,4],[3105,5],[3622,6],[4140,7],[4657,8],[5175,8],[5175,8]]'   /* v7.5.10: тяжесть — не выше 8 шагов */, JSON.stringify(seq));
  reset0(); E(w, 'data.level = 30; data.stats.str = 70');
  const l70 = E(w, "computePenaltyAndApply('2026-10-01').loss"); reset0(); E(w, 'data.level = 30; data.stats.str = 210');
  const l210 = E(w, "computePenaltyAndApply('2026-10-01').loss"); reset0(); E(w, "data.level = 30; data.stats.str = 70; data.activeScroll = 'renunciation'");
  const lRen = E(w, "computePenaltyAndApply('2026-10-01').loss");
  check('PN3 Сила −0,15% за очко (70 → 23 − 9 = 14%: 630), минимум 5% (210 → 225), при Отречении Силы нет (1035)', l70 === 630 && l210 === 225 && lRen === 1035, [l70, l210, lRen].join(' / '));
  const curse = st => { reset0(); E(w, `data.level = 30; data.curseActiveToday = true; data.penaltyStreak = ${st}`); return E(w, "computePenaltyAndApply('2026-10-01').loss"); };
  const c = [curse(0), curse(1), curse(2), curse(4), curse(8), curse(12)];
  check('PN4 (v7.5.2, v7.5.8) Бремя: ступень × 3 — 30-й уровень: 3105 / 4657 / 6210 / 9315 / 15525 / 15525 при 0 / 1 / 2 / 4 / 8 / 12 штрафах подряд (потолок ×15)', c.join(' / ') === '3105 / 4657 / 6210 / 9315 / 15525 / 15525', c.join(' / '));
  { reset0(); E(w, "data.level = 30; data.curseActiveToday = true; data.penaltyStreak = 2; data.insurance = true; data.insuranceSourceId = 'rune_protection_absolute'");
    const ab = [E(w, "computePenaltyAndApply('2026-10-01')"), E(w, 'data.penaltyStreak')];
    reset0(); E(w, "data.level = 30; data.curseActiveToday = true; data.penaltyStreak = 2; data.insurance = true; data.insuranceSourceId = 'rune_protection'");
    const r = E(w, "computePenaltyAndApply('2026-10-01')"); const ord = [r.loss, r.halved, E(w, 'data.insurance'), E(w, 'data.penaltyStreak')];
    reset0(); E(w, "data.level = 30; data.curseActiveToday = true; data.penaltyStreak = 4; data.exp = 1000");
    const d = [E(w, "computePenaltyAndApply('2026-10-01').loss"), E(w, 'data.exp'), E(w, 'data.expDebt')];
    check('PN4a (v7.5.2) под Бременем: Абсолютная руна — штрафа нет, цепь 2; обычная — тратится впустую, штраф полный (6210), цепь 3; 9315 при 1000 опыта — 8315 в долг',
      ab[0] === 'protected' && ab[1] === 2 && ord[0] === 6210 && ord[1] === false && ord[2] === false && ord[3] === 3 && d[0] === 9315 && d[1] === 0 && d[2] === 8315, JSON.stringify([ab, ord, d])); }
  reset0(); E(w, "data.level = 30; data.penaltyStreak = 2; data.insurance = true; data.insuranceSourceId = 'rune_protection'");
  const half = [E(w, "computePenaltyAndApply('2026-10-01').loss"), E(w, 'data.penaltyStreak')];
  const prot = id => { reset0(); E(w, `data.level = 30; data.penaltyStreak = 2; data.insurance = true; data.insuranceSourceId = '${id}'`); return [E(w, "computePenaltyAndApply('2026-10-01')"), E(w, 'data.penaltyStreak')]; };
  const pc = prot('rune_protection_charged'), pa = prot('rune_protection_absolute');
  check('PN5 обычная руна: ½ увеличенного (1035 × 2 ÷ 2 = 1035) и +1; Надёжная и Абсолютная — штрафа нет, счёт не меняется',
    half[0] === 1035 && half[1] === 3 && pc[0] === 'protected' && pc[1] === 2 && pa[0] === 'protected' && pa[1] === 2, JSON.stringify([half, pc, pa]));
  const day = extra => { reset0(); E(w, `data.level = 30; data.penaltyStreak = 3; ${extra}; data.lastReset -= 86400000; checkMissedDays()`); return E(w, 'data.penaltyStreak'); };
  const dOk = day('data.isGoalMet = true'), dVeil = day("data.activeScroll = 'veil'; data.veilLifted = false"),
        dFr = day("data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 9 * 86400000"), dFail = day('');
  check('PN6 (v7.5.10) итог дня: выполнено — тяжесть 3 → 1 (−2 шага); Пелена и Заморозка — без изменений (3); провал — +1 (4)', dOk === 1 && dVeil === 3 && dFr === 3 && dFail === 4, [dOk, dVeil, dFr, dFail].join(' / '));
  reset0(); E(w, 'data.level = 30; data.exp = 100000; data.lastReset -= 3 * 86400000; checkMissedDays()');
  const lost = 100000 - E(w, 'data.exp'), st3 = E(w, 'data.penaltyStreak');
  check('PN7 три пропущенных дня: 1035 + 1552 + 2070 = 4657, счёт 3', lost === 4657 && st3 === 3, `${lost} / ${st3}`);
  reset0(); E(w, 'data.level = 30; data.exp = 300; data.penaltyStreak = 4'); const dl = E(w, "computePenaltyAndApply('2026-10-01').loss");
  check('PN8 нехватка опыта — в долг, потолка нет', dl === 3105 && E(w, 'data.exp') === 0 && E(w, 'data.expDebt') === 2805, `${dl} / ${E(w, 'data.expDebt')}`);
  // поле
  const old = SEED; SEED = JSON.stringify(Object.assign(JSON.parse(old), { penaltyStreak: -3 })); const wb = boot(); const v1 = E(wb, 'data.penaltyStreak');
  SEED = JSON.stringify(Object.assign(JSON.parse(old), { penaltyStreak: 2.7 })); const v2 = E(boot(), 'data.penaltyStreak');
  const o2 = JSON.parse(old); delete o2.penaltyStreak; SEED = JSON.stringify(o2); const v3 = E(boot(), 'data.penaltyStreak'); SEED = old;
  const si = E(w, `[sanitizeImportedData({ state: Object.assign({}, data, { penaltyStreak: 'abc' }), total: totalStats }).state.penaltyStreak,
    sanitizeImportedData({ state: Object.assign({}, data, { penaltyStreak: 3 }), total: totalStats }).state.penaltyStreak].join(',')`);
  check('PN9 поле penaltyStreak: испорченное → 0, дробное → целое, нет поля → 0; импорт бэкапа — проверка', v1 === 0 && v2 === 2 && v3 === 0 && si === '0,3', [v1, v2, v3, si].join(' / '));
  // строка в Статусе и окно штрафа
  const line = (th, n) => { E(w, `setTheme('${th}'); data.penaltyRun = ${n}; fillStatusBlock('st')`);   /* v7.5.10: «подряд» — penaltyRun */ const el = D.getElementById('stPStreak'); return el ? [el.style.display, el.textContent.trim(), w.getComputedStyle(el).color] : ['нет строки', '', '']; };
  const L = ['classic', 'system'].map(th => [line(th, 0), line(th, 1), line(th, 2), line(th, 5)]);
  check('PN10 «Штрафов подряд: N» в Статусе — скрыта при 0 и 1, видна с 2, оранжевая; обе темы',
    L.every(t => t[0][0] === 'none' && t[1][0] === 'none' && t[2][0] === 'block' && t[2][1] === 'Штрафов подряд: 2' && t[3][1] === 'Штрафов подряд: 5' && t[2][2].replace(/\s/g, '') === 'rgb(255,170,68)')
    && !D.getElementById('hdrPStreak'), JSON.stringify(L));
  E(w, 'showPenaltyBanner(810, 18, 1, 2, false, 2)'); const b2 = D.getElementById('penaltyContent').textContent;
  E(w, 'showPenaltyBanner(810, 18, 1, 2, false, 1)'); const b1 = D.getElementById('penaltyContent').textContent;
  check('PN11 окно штрафа: строка «Штрафов подряд: N» при 2 и больше', b2.includes('Штрафов подряд: 2') && !b1.includes('Штрафов подряд'));
  E(w, "document.getElementById('penaltyOverlay').style.display = 'none'; setTheme('classic')");
  // Сила и опыт
  reset0(); E(w, "data.activeTitle = 'Новичок'; data.stats.int = 10; data.expBoostToday = 0; data.isGoalMet = false");
  const ex = (str, id, ren) => E(w, `data.stats.str = ${str}; data.activeScroll = ${ren ? "'renunciation'" : 'null'}; getDynamicExp(80, 30, '${id}')`);
  const p10 = ex(10, 'pushups'), p70 = ex(70, 'pushups'), s10 = ex(10, 'steps'), s70 = ex(70, 'steps'), r70 = ex(70, 'pushups', true);
  check('PN12 Сила: силовые ×(1 + 0,15% за очко) — 70: ×1,09; шаги без бонуса; при Отречении бонуса нет',
    p70 === Math.floor(80 * 2.45 * 1.09) && p10 === Math.floor(80 * 2.45) && s70 === s10 && r70 === p10, [p10, p70, s10, s70, r70].join(' / '));
  const prices = E(w, `JSON.stringify(['rune_protection','rune_stability','rune_protection_charged','rune_cleansing','potion_restoration','rune_restoration_charged','rune_redemption','crystal_clarity'].map(k => SHOP_CATALOG[k] && SHOP_CATALOG[k].price))`);
  check('PN13 цены: 5000 / 7200 / 10600 / 2200 / 3000 / 5400 / 6600 / 15000; Кристалл Ясности — в Магазине с 40-го', prices === '[5000,7200,10600,2200,3000,5400,6600,15000]' && E(w, 'SHOP_CATALOG.crystal_clarity.level') === 40, prices);
  const pen = E(w, 'CODEX_CHAPTERS.penalty.content'), sts = E(w, 'CODEX_CHAPTERS.stats.content'), lore = E(w, 'STAT_LORE.str.text');
  check('PN14 тексты: глава «Наказание за Слабость» (с v7.6.16 — фраза об обмене уровня), «Характеристики», описание Силы',
    pen === 'Невыполнение дневного задания влечёт за собой штраф — часть накопленного опыта аннулируется. Чем выше уровень Игрока, тем тяжелее штраф; сила смягчает его. Каждый следующий провал обходится дороже предыдущего, а выполненное задание лишь постепенно снижает тяжесть штрафа. Если накопленного опыта недостаточно для покрытия штрафа — недостача становится долгом: весь новый опыт Игрока идёт на его погашение, пока долг не будет закрыт полностью. Если долг велик, Игрок может обменять его на понижение уровня, часть долга списывается, оплата за эту возможность производится кредитами. Система не прощает бездействия!'
    && sts.includes('Сила снижает тяжесть штрафа за невыполненное задание и увеличивает опыт за силовые упражнения.')
    && lore.endsWith('тем меньше опыта заберёт Система в наказание за пропущенный день или невыполненное задание, а силовые упражнения приносят больше опыта.'), pen);
}


// ===== v7.5.1: знак открытой пустой ячейки контура; «резонанс Аномалии» =====
async function contourMarkTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const st = (lv, eq) => { E(w, `data.level = ${lv}; data.inventory = Object.keys(ARTEFACTS); data.equippedArtifacts = ${JSON.stringify(eq)}; renderEquipment()`);
    return [...D.querySelectorAll('#eqSlots .eq-slot')].map(el => (el.classList.contains('locked') ? 'L' : el.classList.contains('filled') ? 'F' : 'E') + (el.querySelector('svg.eq-mark') ? '+' : '-')); };
  const r = [st(5, [null, null, null, null]), st(10, [null, null, null, null]), st(30, ['seal_growth', null, null, null]), st(50, ['seal_growth', null, null, null]), st(70, ['seal_growth', 'amulet_will', null, null]), st(70, ['seal_growth', 'amulet_will', 'crystal_speed', 'sphere_growth'])];
  check('CM1 знак только в открытых пустых ячейках (0–4 открыто, с артефактами и без); в заполненных и закрытых — нет',
    JSON.stringify(r) === JSON.stringify([['L-','L-','L-','L-'], ['E+','L-','L-','L-'], ['F-','E+','L-','L-'], ['F-','E+','E+','L-'], ['F-','F-','E+','E+'], ['F-','F-','F-','F-']]), JSON.stringify(r));
  st(30, [null, null, null, null]);
  const m = D.querySelector('#eqSlots .eq-slot svg.eq-mark'), ds = m ? [...m.querySelectorAll('path')].map(p => p.getAttribute('d')) : [];
  check('CM2 знак — шестигранник вершиной вверх и плюс, без касаний (pointer-events: none)',
    ds.length === 2 && ds[0] === 'M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z' && ds[1] === 'M50 32 V68 M32 50 H68' && w.getComputedStyle(m).pointerEvents === 'none', JSON.stringify(ds));
  E(w, 'window.__eq = []; openEquipOverlay = (h, b) => window.__eq.push(h)'); D.querySelector('#eqSlots .eq-slot:not(.filled):not(.locked)').click();
  check('CM3 касание пустой ячейки со знаком — по-прежнему окно выбора артефакта', E(w, 'window.__eq.length') === 1, E(w, 'JSON.stringify(window.__eq)'));
  const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf-8');
  check('CM4 «Зафиксирован резонанс Аномалии.» — с большой буквы в обоих местах, маленькой нет',
    (src.match(/Зафиксирован резонанс Аномалии\./g) || []).length === 2 && !/резонанс аномалии/.test(src));
}


// ===== v7.5.4: окно Реестра — полная высота, «Загрузка» с точками, цвет ранга, закрытие =====
// ===== v7.5.12: «Пробужденный» 3%, «Бегущий», тексты бега, окно штрафа и журнал, названия расходников, «штрафу» в задании дня =====
async function v7512Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  // Пробужденный
  const aw = E(w, `(() => { data.activeScroll = null; data.stats.int = 10; data.expBoostToday = 0; data.equippedArtifacts = [null,null,null,null]; data.isGoalMet = false;
    data.activeTitle = 'Новичок'; const a = getDynamicExp(1000, 1, 'press'); data.activeTitle = 'Пробужденный'; const b = getDynamicExp(1000, 1, 'press'); return [a, b, TITLES_DB['Пробужденный'].desc]; })()`);
  check('TT1 «Пробужденный»: +3% к опыту (1000 → 1030), описание «…увеличен на 3%.»', aw[0] === 1000 && aw[1] === 1030 && aw[2] === 'Первый ранг подтверждён испытанием. Весь получаемый опыт увеличен на 3%.', JSON.stringify(aw));
  // Бегущий: перенос
  const old = SEED;
  SEED = JSON.stringify(Object.assign(JSON.parse(old), { activeTitle: 'Странник', titlesUnlocked: ['Новичок', 'Странник'] })); const m1 = E(boot(), 'JSON.stringify([data.activeTitle, data.titlesUnlocked])');
  SEED = JSON.stringify(Object.assign(JSON.parse(old), { activeTitle: 'Вечный странник', titlesUnlocked: ['Новичок', 'Вечный странник'] })); const m2 = E(boot(), 'JSON.stringify([data.activeTitle, data.titlesUnlocked])'); SEED = old;
  const si = E(w, `JSON.stringify((({ activeTitle, titlesUnlocked }) => [activeTitle, titlesUnlocked])(sanitizeImportedData({ state: Object.assign({}, data, { activeTitle: 'Странник', titlesUnlocked: ['Новичок', 'Странник'] }), total: totalStats }).state))`);
  const bonus = E(w, `(() => { data.activeTitle = 'Бегущий'; return getDynamicExp(1000, 1, 'steps') - getDynamicExp(1000, 1, 'press') * 0 - 1000; })()`);
  const src = [...D.querySelectorAll('script')].map(x => x.textContent).join('\n').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  const leftover = (src.match(/"Странник"/g) || []).length;
  check('TT2 «Странник» и «Вечный странник» → «Бегущий» (активный и в списке; импорт бэкапа); бонус к бегу +10%; «Странник» в коде остался только в переносе',
    [m1, m2].every(m => { const [at, tl] = JSON.parse(m); return at === 'Бегущий' && tl.includes('Бегущий') && !tl.some(t => /странник/i.test(t)); })   /* список дополняется титулами по уровню */ && si === '["Бегущий",["Новичок","Бегущий"]]' && bonus === 100 && leftover === 0, JSON.stringify({ m1, m2, si, bonus, leftover }));
  const T = n => E(w, `TITLES_DB['${n}'].desc`), C = k => E(w, `CODEX_CHAPTERS.${k}.content`), CT = k => E(w, `CODEX_CHAPTERS.${k}.title`);
  check('TT3 тексты бега: «Бегущий», «Марафонец», «Покоритель горизонта» — описания и Кодекс дословно',
    T('Бегущий') === 'Сто тысяч шагов преодолено. Опыт за бег увеличен на 10%.'
    && T('Марафонец') === 'Полмиллиона шагов остались позади — выносливость закалена долгим путём. Опыт за бег увеличен на 20%, а награда в кредитах — на 10%.'
    && T('Покоритель горизонта') === 'Миллион шагов преодолён — горизонт, что казался недостижимым, остался позади. Опыт за бег увеличен на 30%, а награда в кредитах — на 20%.'
    && CT('title_vechny_strannik') === 'Бегущий' && C('title_vechny_strannik') === 'Титул преодолённого пути — сто тысяч шагов: расстояние, которое редко пробегают случайно. Бег отныне вознаграждается щедрее.'
    && C('title_marathoner') === 'Титул закалённой выносливости — полмиллиона шагов остались позади, путь, что закаляет не хуже самой суровой тренировки. Награда за бег растёт вместе с преодолённым расстоянием.'
    && C('title_horizon_conqueror') === 'Титул покорённой дали — миллион шагов, цифра, что для большинства остаётся абстракцией, не личным опытом. Здесь она преодолена. Награда за бег — самая высокая из возможных.',
    [T('Бегущий'), T('Марафонец'), T('Покоритель горизонта')].join(' | '));
  // окно штрафа и журнал
  const ban = (args) => { E(w, `data.notificationLog = []; showPenaltyBanner(${args})`); const t = D.getElementById('penaltyContent').textContent.replace(/\s+/g, ' '); const l = E(w, 'data.notificationLog[0] ? data.notificationLog[0].text : ""'); E(w, "document.getElementById('penaltyOverlay').style.display='none'"); return [t, l]; };
  const b1 = ban('7492, 135, 1, 0, false, 3, 2.5, 2492'), b2 = ban('3105, 69, 1, 0, false, 4, 3, 3105'), b3 = ban('1293, 28.8, 1, 0, true, 1, 2.5, 0'), b4 = ban('9315, 0, 3, 0, false, 3, 2, 4315'), b5 = ban('1035, 23, 1, 0, false, 1, 1, 0');
  check('PL1 окно штрафа: «Потеряно опыта: -7492 (-135%)», «Из них в долг: -2492 EXP»; при нуле опыта — «Весь потерянный опыт — в долг: -3105 EXP»; без долга — строки нет; несколько дней — «-9315», «Из них в долг: -4315 EXP»',
    b1[0].includes('Потеряно опыта: -7492 (-135%)') && b1[0].includes('Из них в долг: -2492 EXP') && b2[0].includes('Весь потерянный опыт — в долг: -3105 EXP') && !b2[0].includes('Из них')
    && !b3[0].includes('долг') && b4[0].includes('Потеряно опыта: -9315') && b4[0].includes('Из них в долг: -4315 EXP') && b5[0].includes('Потеряно опыта: -1035 (-23%)'), JSON.stringify([b1[0], b2[0], b4[0]]));
  check('PL2 журнал: запись штрафа дословно (долг, весь в долг, руна, несколько дней, без долга)',
    b1[1] === 'Штраф: потеряно опыта -7492 (-135%). Из них в долг: -2492 EXP. Тяжесть штрафа: ×2,5. Штрафов подряд: 3.'
    && b2[1] === 'Штраф: потеряно опыта -3105 (-69%). Весь потерянный опыт — в долг: -3105 EXP. Тяжесть штрафа: ×3. Штрафов подряд: 4.'
    && b3[1] === 'Штраф: потеряно опыта -1293 (-28,8%). Руна Защиты: штраф снижен вдвое. Тяжесть штрафа: ×2,5.'
    && b4[1] === 'Штраф: пропущено дней 3, потеряно опыта -9315. Из них в долг: -4315 EXP. Тяжесть штрафа: ×2. Штрафов подряд: 3.'
    && b5[1] === 'Штраф: потеряно опыта -1035 (-23%).', JSON.stringify([b1[1], b2[1], b3[1], b4[1], b5[1]]));
  // настоящий штраф при сбросе дня — запись не стирается очисткой журнала
  E(w, `data.completed = {}; data.isGoalMet = false; data.insurance = false; data.activeScroll = null; data.curseActiveToday = false; data.penaltyStreak = 0; data.penaltyRun = 0; data.level = 30; data.exp = 500; data.expDebt = 0;
    data.notificationLog = [{ time: '01:00', text: 'старое' }]; data.lastReset -= 86400000; checkMissedDays()`);
  await new Promise(r => setTimeout(r, 3300));
  const log = E(w, 'JSON.stringify(data.notificationLog.map(x => x.text))'), win = D.getElementById('penaltyContent').textContent.replace(/\s+/g, ' ');
  E(w, "closePenaltyOverlay()");
  check('PL3 настоящий штраф при сбросе дня (30-й ур., опыт 500): окно «-1035 (-23%)», «Из них в долг: -535 EXP»; журнал очищен сбросом, запись штрафа есть',
    win.includes('Потеряно опыта: -1035 (-23%)') && win.includes('Из них в долг: -535 EXP') && !log.includes('старое') && log.includes('Штраф: потеряно опыта -1035 (-23%). Из них в долг: -535 EXP.'), log + ' | ' + win);
  E(w, "data.notificationLog = []; data.exp = 100000; sysToolsAuthorized = true; applyPenaltyAction(); document.getElementById('penaltyOverlay').style.display = 'none'");
  const lg2 = E(w, 'data.notificationLog[0] ? data.notificationLog[0].text : ""');
  check('PL4 «Применить штраф сейчас» в Длани — тоже пишет в журнал', /^Штраф: потеряно опыта -\d+ \(-[\d,]+%\)\./.test(lg2), lg2);
  // названия расходников
  const nm = E(w, `JSON.stringify([
    namedUseNotice('rune_correction', 'Руна использована. Опыт восстановлен.'), namedUseNotice('rune_cleansing', 'Руна использована. Один штраф удалён из истории.'),
    namedUseNotice('potion_restoration', 'Зелье использовано. Восстановлено 900 EXP.'), namedUseNotice('rune_growth_charged', 'Руна использована. Получаемый опыт увеличен до следующего сброса.'),
    namedUseNotice('crystal_impulse', 'Кристалл использован. Получаемые опыт и кредиты увеличены до следующего сброса.'), namedUseNotice('shard_limit', 'Осколок использован. +1 использование Преодоления предела сегодня.'),
    namedUseNotice('tablet_of_reassessment', 'Скрижаль использована. Возвращено очков характеристик: 40.'), namedUseNotice('rune_redemption', 'Руна использована: восстановлено 55%.'),
    namedUseNotice('potion_restoration', 'Использование Зелья Восстановления невозможно: потерь опыта нет.')])`);
  const NM = JSON.parse(nm);
  check('UN1 название расходника в начале: Руна Исправления / Очищения / Роста / Искупления, Зелье Восстановления, Кристалл Импульса, Осколок Предела, Скрижаль Пересмотра; эффект прежний; отказы — без изменений',
    NM[0] === 'Руна Исправления использована. Опыт восстановлен.' && NM[1] === 'Руна Очищения использована. Один штраф удалён из истории.' && NM[2] === 'Зелье Восстановления использовано. Восстановлено 900 EXP.'
    && NM[3] === 'Руна Роста использована. Получаемый опыт увеличен до следующего сброса.' && NM[4] === 'Кристалл Импульса использован. Получаемые опыт и кредиты увеличены до следующего сброса.'
    && NM[5] === 'Осколок Предела использован. +1 использование Преодоления предела сегодня.' && NM[6] === 'Скрижаль Пересмотра использована. Возвращено очков характеристик: 40.'
    && NM[7] === 'Руна Искупления использована: восстановлено 55%.' && NM[8] === 'Использование Зелья Восстановления невозможно: потерь опыта нет.', nm);
  // настоящее использование: Руна Очищения
  E(w, "data.totalPenalties = 3; data.consumables.rune_cleansing = 1; data.notificationLog = []; window.__nt = []; const _sn = showNotice; displayNotificationNow = o => { window.__nt.push(o.body); logNotification(o.body); }; notificationQueue.length = 0; notificationActive = false; performUseItem('rune_cleansing')");
  await new Promise(r => setTimeout(r, 900)); E(w, 'processNotificationQueue()');
  const used = E(w, 'JSON.stringify([window.__nt, data.notificationLog.map(x => x.text)])');
  check('UN2 настоящее использование Руны Очищения: «Руна Очищения использована. Один штраф удалён из истории.» — и в уведомлении, и в журнале', used.includes('Руна Очищения использована. Один штраф удалён из истории.') && !/"Руна использована/.test(used), used);
}

// ===== v7.5.11: Длань — «Штрафов подряд» двигает и тяжесть; Статус при 14 подряд =====
async function v7511Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const SR = () => E(w, 'JSON.stringify([data.penaltyRun, data.penaltyStreak])');
  E(w, 'data.penaltyStreak = 0; data.penaltyRun = 0; sysToolsAuthorized = true; openSysTools()');
  E(w, 'sysPenaltyStreakChange(1); sysPenaltyStreakChange(1); sysPenaltyStreakChange(1); updateSysCurrent()'); const p3 = [SR(), D.getElementById('sysPSevV').textContent, D.getElementById('sysPStreakV').textContent];
  E(w, 'sysPenaltyStreakChange(-1); updateSysCurrent()'); const m1 = [SR(), D.getElementById('sysPSevV').textContent];
  E(w, 'data.penaltyStreak = 8; data.penaltyRun = 4; sysPenaltyStreakChange(1)'); const cap = SR();
  E(w, 'data.penaltyStreak = 0; data.penaltyRun = 2; sysPenaltyStreakChange(-1)'); const floor = SR();
  E(w, 'data.penaltyStreak = 3; data.penaltyRun = 0; sysPenaltyStreakChange(-1); updateSysCurrent()'); const zero = [SR(), D.getElementById('sysPStreakM').disabled];
  E(w, 'data.penaltyStreak = 2; data.penaltyRun = 10; updateSysCurrent(); sysPenaltyStreakChange(1)'); const top = [SR(), D.getElementById('sysPStreakP').disabled];
  E(w, 'data.penaltyStreak = 2; data.penaltyRun = 3; sysPenaltySevChange(1); sysPenaltySevChange(-1); sysPenaltySevChange(-1)'); const sevOnly = SR();
  check('DS1 Длань «Штрафов подряд»: «+» ×3 — 3 / ×2,5; «−» — 2 / ×2; при ×5 «+» — только подряд (5 / 8 шагов); тяжесть не ниже ×1 (2 → 1 / ×1); при 0 «−» неактивна и тяжесть не трогает; на 10 «+» неактивна; счётчик тяжести не трогает «подряд»',
    p3[0] === '[3,3]' && p3[1] === '×2,5' && p3[2] === '3' && m1[0] === '[2,2]' && m1[1] === '×2' && cap === '[5,8]' && floor === '[1,0]'
    && zero[0] === '[0,3]' && zero[1] === true && top[0] === '[10,2]' && top[1] === true && sevOnly === '[3,1]', JSON.stringify({ p3, m1, cap, floor, zero, top, sevOnly }));
  // Статус: 14 настоящих штрафов подряд
  E(w, `data.penaltyStreak = 0; data.penaltyRun = 0; data.exp = 1e7; data.insurance = false; data.curseActiveToday = false; data.activeScroll = null; for (let i = 0; i < 14; i++) computePenaltyAndApply('2026-10-01'); fillStatusBlock('st')`);
  const s14 = [D.getElementById('stPStreak').style.display, D.getElementById('stPStreak').textContent.trim(), D.getElementById('stPSev').textContent.trim()];
  E(w, 'updateSysCurrent()'); const d14 = D.getElementById('sysPStreakV').textContent;
  check('DS2 14 настоящих штрафов подряд: Статус — «Штрафов подряд: 14», «Тяжесть штрафа: ×5»; Длань — 14',
    s14[0] === 'block' && s14[1] === 'Штрафов подряд: 14' && s14[2] === 'Тяжесть штрафа: ×5' && d14 === '14', JSON.stringify([s14, d14]));
}

// ===== v7.5.10: тяжесть штрафа (выполненный день −2 шага) и «штрафов подряд» отдельно =====
async function v7510Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const reset0 = () => E(w, `data.completed={}; data.isGoalMet=false; data.dailyNotices.complete=false; data.insurance=false; data.insuranceSourceId=null; data.activeScroll=null; data.pendingScroll=null;
    data.curseActiveToday=false; data.pendingCurse=false; data.streakShield=false; data.insuranceHoldScroll=null; data.expDebt=0; data.exp=100000; data.stats.str=10; data.equippedArtifacts=[null,null,null,null]; data.level=30`);
  const SR = () => E(w, 'JSON.stringify([data.penaltyStreak, data.penaltyRun])');
  // выполненный день: −2 шага, подряд → 0
  const succ = [];
  E(w, 'data.penaltyStreak = 8; data.penaltyRun = 8');
  for (let i = 0; i < 5; i++) { reset0(); E(w, "applyPenaltyLogic('2026-10-01')".replace('applyPenaltyLogic', 'data.isGoalMet = true; applyPenaltyLogic')); succ.push(JSON.parse(SR())); }
  E(w, 'data.penaltyStreak = 1; data.penaltyRun = 1'); reset0(); E(w, "data.isGoalMet = true; applyPenaltyLogic('2026-10-01')"); const one = JSON.parse(SR());
  check('PS1 выполненный день: тяжесть 8 → 6 → 4 → 2 → 0 → 0 (×5 → ×4 → ×3 → ×2 → ×1), с 1 → 0; «подряд» → 0',
    JSON.stringify(succ) === '[[6,0],[4,0],[2,0],[0,0],[0,0]]' && JSON.stringify(one) === '[0,0]', JSON.stringify([succ, one]));
  // штраф: +1 шаг до 8, подряд +1 без потолка
  E(w, 'data.penaltyStreak = 0; data.penaltyRun = 0'); const pen = [];
  for (let i = 0; i < 10; i++) { reset0(); const r = E(w, "JSON.stringify((({ loss, mult, streak }) => [loss, mult, streak])(computePenaltyAndApply('2026-10-01')))"); pen.push(JSON.parse(r).concat(JSON.parse(SR()))); }
  check('PS2 штраф: тяжесть +1 шаг до ×5 (8 шагов), «подряд» +1 (без потолка); множитель этого штрафа — ×1 … ×5; потери 1035 … 5175',
    pen.map(x => x[1]).join(',') === '1,1.5,2,2.5,3,3.5,4,4.5,5,5' && pen.map(x => x[3]).join(',') === '1,2,3,4,5,6,7,8,8,8' && pen.map(x => x[4]).join(',') === '1,2,3,4,5,6,7,8,9,10'
    && pen.map(x => x[0]).join(',') === '1035,1552,2070,2587,3105,3622,4140,4657,5175,5175', JSON.stringify(pen));
  // сценарий: 3 провала, выполненный день, провал — ×1,5
  E(w, 'data.penaltyStreak = 0; data.penaltyRun = 0');
  for (let i = 0; i < 3; i++) { reset0(); E(w, "computePenaltyAndApply('2026-10-01')"); }
  reset0(); E(w, "data.isGoalMet = true; applyPenaltyLogic('2026-10-02')"); const mid = JSON.parse(SR());
  reset0(); const r4 = E(w, "JSON.stringify((({ loss, mult, streak }) => [loss, mult, streak])(computePenaltyAndApply('2026-10-03')))");
  check('PS3 3 провала → выполненный день → провал: тяжесть 3 → 1, подряд 3 → 0; следующий штраф ×1,5 (1552), подряд 1',
    JSON.stringify(mid) === '[1,0]' && r4 === '[1552,1.5,1]', JSON.stringify([mid, r4]));
  // Пелена / Заморозка / полная защита — без изменений
  const day = extra => { reset0(); E(w, `data.penaltyStreak = 5; data.penaltyRun = 5; ${extra}; data.lastReset -= 86400000; checkMissedDays()`); return SR(); };
  const dV = day("data.activeScroll = 'veil'; data.veilLifted = false"), dF = day("data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 9 * 86400000");
  reset0(); E(w, "data.penaltyStreak = 5; data.penaltyRun = 5; data.insurance = true; data.insuranceSourceId = 'rune_protection_charged'; computePenaltyAndApply('2026-10-01')"); const dP = SR();
  check('PS4 Пелена, Заморозка, полная защита руной — тяжесть и «подряд» без изменений (5 / 5)', dV === '[5,5]' && dF === '[5,5]' && dP === '[5,5]', [dV, dF, dP].join(' '));
  // поле penaltyRun: перенос и проверка
  const old = SEED; const o = JSON.parse(old); delete o.penaltyRun; o.penaltyStreak = 3; SEED = JSON.stringify(o); const m1 = E(boot(), 'JSON.stringify([data.penaltyStreak, data.penaltyRun])');
  SEED = JSON.stringify(Object.assign(JSON.parse(old), { penaltyStreak: 14, penaltyRun: 2.7 })); const m2 = E(boot(), 'JSON.stringify([data.penaltyStreak, data.penaltyRun])');
  SEED = JSON.stringify(Object.assign(JSON.parse(old), { penaltyRun: -4 })); const m3 = E(boot(), 'data.penaltyRun'); SEED = old;
  const si = E(w, `JSON.stringify([sanitizeImportedData({ state: Object.assign({}, data, { penaltyStreak: 4, penaltyRun: undefined }), total: totalStats }).state.penaltyRun,
    sanitizeImportedData({ state: Object.assign({}, data, { penaltyRun: 'x' }), total: totalStats }).state.penaltyRun, sanitizeImportedData({ state: Object.assign({}, data, { penaltyRun: 6, penaltyStreak: 20 }), total: totalStats }).state])`);
  const siP = JSON.parse(si);
  check('PS5 поле penaltyRun: старое сохранение без поля — берётся из цепи (3 / 3); тяжесть выше ×5 → 8, дробное → целое; отрицательное → 0; импорт бэкапа: нет поля — из цепи (4), испорчено — из цепи, 6 → 6, тяжесть 20 → 8',
    m1 === '[3,3]' && m2 === '[8,2]' && m3 === 0 && siP[0] === 4 && Number.isInteger(siP[1]) && siP[2].penaltyRun === 6 && siP[2].penaltyStreak === 8, JSON.stringify([m1, m2, m3, siP[0], siP[1], siP[2].penaltyRun, siP[2].penaltyStreak]));
  // Статус: две строки, обе темы
  const st = (th, sv, run) => { E(w, `setTheme('${th}'); data.penaltyStreak = ${sv}; data.penaltyRun = ${run}; fillStatusBlock('st')`);
    const a = D.getElementById('stPSev'), b = D.getElementById('stPStreak'); return [a.style.display, a.textContent.trim(), b.style.display, b.textContent.trim(), w.getComputedStyle(a).color.replace(/\s/g, '')]; };
  const S = ['classic', 'system'].map(th => [st(th, 3, 3), st(th, 1, 0), st(th, 0, 0), st(th, 0, 2)]);
  check('PS6 Статус: «Тяжесть штрафа: ×2,5» и «Штрафов подряд: 3»; ×1,5 без «подряд»; ×1 и 0 — ничего; «подряд» 2 при ×1 — только «подряд»; оранжевые, обе темы',
    S.every(t => t[0][0] === 'block' && t[0][1] === 'Тяжесть штрафа: ×2,5' && t[0][2] === 'block' && t[0][3] === 'Штрафов подряд: 3' && t[0][4] === 'rgb(255,170,68)'
      && t[1][0] === 'block' && t[1][1] === 'Тяжесть штрафа: ×1,5' && t[1][2] === 'none' && t[2][0] === 'none' && t[2][2] === 'none' && t[3][0] === 'none' && t[3][2] === 'block'), JSON.stringify(S));
  E(w, "setTheme('classic')");
  // окно штрафа
  E(w, 'showPenaltyBanner(2587, 57.5, 1, 0, false, 3, 2.5)'); const b1 = D.getElementById('penaltyContent').textContent.replace(/\s+/g, ' ');
  E(w, 'showPenaltyBanner(1035, 23, 1, 0, false, 1, 1)'); const b2 = D.getElementById('penaltyContent').textContent.replace(/\s+/g, ' ');
  E(w, "document.getElementById('penaltyOverlay').style.display = 'none'");
  check('PS7 окно штрафа: «Тяжесть штрафа: ×2,5» и «Штрафов подряд: 3»; при ×1 и одном штрафе — без этих строк',
    b1.includes('Тяжесть штрафа: ×2,5') && b1.includes('Штрафов подряд: 3') && !b2.includes('Тяжесть штрафа') && !b2.includes('Штрафов подряд'), b1 + ' | ' + b2);
  // Длань
  E(w, "reset0 = null; data.level = 37; data.exp = 5000; data.penaltyStreak = 0; data.penaltyRun = 0; data.insurance = false; data.curseActiveToday = false; data.activeScroll = null; sysToolsAuthorized = true; openSysTools()");
  const dl = () => [D.getElementById('sysPSevV').textContent, D.getElementById('sysPSevM').disabled, D.getElementById('sysPSevP').disabled, D.getElementById('sysPStreakV').textContent, D.getElementById('sysPStreakM').disabled, D.getElementById('sysPStreakReset').disabled, D.getElementById('sysPenInfo').textContent.includes('Ступень')];
  const d0 = dl(); const sev = [];
  for (let i = 0; i < 9; i++) { E(w, 'sysPenaltySevChange(1); updateSysCurrent()'); sev.push(D.getElementById('sysPSevV').textContent); }
  const dMax = dl(); E(w, 'sysPenaltyStreakChange(1); sysPenaltyStreakChange(1); updateSysCurrent()'); const dRun = dl();
  const info = D.getElementById('sysPenInfo').innerHTML.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  E(w, 'resetPenaltyStreakAction(); updateSysCurrent()'); const dReset = dl().concat([E(w, 'JSON.stringify([data.penaltyStreak, data.penaltyRun])')]);
  check('PS8 Длань: «Тяжесть штрафа» ×1 … ×5 (шаг 0,5, на ×1 «−» и на ×5 «+» неактивны), «Штрафов подряд» отдельно; «Ступень следующего штрафа» убрана; «Следующий штраф» — по тяжести (×5 → 115% или 6382); «Сбросить цепь штрафов» — оба к нулю, затем неактивна',
    d0.join() === '×1,true,false,0,true,true,false' && sev.join(' ') === '×1,5 ×2 ×2,5 ×3 ×3,5 ×4 ×4,5 ×5 ×5' && dMax[2] === true && dRun[3] === '2' && dRun[5] === false
    && /Следующий штраф: 115% или 6382 EXP/.test(info) && dReset[0] === '×1' && dReset[3] === '0' && dReset[5] === true && dReset[7] === '[0,0]', JSON.stringify({ d0, sev, dMax, dRun, info, dReset }));
  // тексты
  const cx = E(w, 'CODEX_CHAPTERS.penalty.content');
  check('PS9 Кодекс «Наказание за Слабость»: «…а выполненное задание лишь постепенно снижает тяжесть штрафа.»',
    cx.includes('Каждый следующий провал обходится дороже предыдущего, а выполненное задание лишь постепенно снижает тяжесть штрафа.') && !cx.includes('цепь обрывает'), cx);
}

// ===== v7.5.9: тексты без «фиксирует» (три места + Кодекс C-Ранг); Длань не меняет цели задания посреди цикла =====
async function v759Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const src = [...D.querySelectorAll('script')].map(x => x.textContent).join('\n');
  const rem = E(w, 'JSON.stringify([SYSTEM_NOTICES.reminder, SYSTEM_NOTICES.reminderFinal, SYSTEM_NOTICES.complete])');
  const [r1, r2, c] = JSON.parse(rem);
  check('FX1 напоминания: «Задание не выполнено. Время идёт.» и «Срок задания почти истёк.» вместо «Система фиксирует: …»; «Задание выполнено…» — без изменений',
    r1.includes('Задание не выполнено. Время идёт.') && r2.includes('Срок задания почти истёк.') && !r1.concat(r2).some(t => /фиксир/i.test(t))
    && c.includes('Задание выполнено. Система фиксирует прогресс.') && c.includes('Система фиксирует выполнение задания.'), rem);
  check('FX2 окно штрафа — «Дневное задание не выполнено.»; глава «C-Ранг» (v7.6.0) — «Устойчивый прогресс подтверждён испытанием. …»',
    src.includes('<div class="danger-text">Дневное задание не выполнено.</div>') && !src.includes('Система зафиксировала невыполнение задания.')
    && E(w, 'CODEX_CHAPTERS.rank_c.content').startsWith('Устойчивый прогресс подтверждён испытанием. Физическая выносливость'), E(w, 'CODEX_CHAPTERS.rank_c.content'));
  check('FX3 оставлены без изменений: темп, высокая нагрузка, перегрузка, Бремя Аномалии (2 места при запуске + отказ Шкатулки)',
    E(w, 'PACE_NOTICE').startsWith('Зафиксирован недопустимый темп.') && E(w, 'FZ_T70').startsWith('Зафиксирована высокая нагрузка.') && E(w, 'FZ_TBIG').startsWith('Зафиксирована перегрузка:')
    && (src.match(/Зафиксирован резонанс Аномалии\./g) || []).length === 2 && src.includes('Зафиксирован активный эффект резонанса Аномалии.'));
  // Длань
  const T = () => E(w, "JSON.stringify([data.level, data.dailyTargetLevel, getDynamicTarget(100, data.dailyTargetLevel, 'pushups')])");
  const line = () => D.getElementById('sysTargetNow').textContent.replace(/\s+/g, ' ').trim();
  E(w, "data.level = 20; data.exp = 0; data.dailyTargetLevel = 20; data.completed = {}; data.isGoalMet = false; sysToolsAuthorized = true; openSysTools()");
  const l0 = line(), t0 = JSON.parse(T());
  const res = {};
  for (const [name, code] of [['quickLevel', 'quickLevelAction()'], ['quickExp', 'data.exp = 2500; quickExpAction()'], ['addExp', "document.getElementById('sysExpInput').value = '50000'; addExpAction()"], ['setLevel', "document.getElementById('sysLevelInput').value = '40'; setLevelAction()"], ['setLower', "document.getElementById('sysLevelInput').value = '5'; setLevelAction()"]]) {
    E(w, `data.level = 20; data.exp = 0; data.dailyTargetLevel = 20; ${code}; updateSysCurrent()`); res[name] = [JSON.parse(T()), line()];
  }
  const okTools = Object.entries(res).every(([k, [t, l]]) => t[1] === 20 && t[2] === t0[2] && t[0] !== 20 && l === 'Цели задания: уровень 20, Выносливость 10 — обновятся при сбросе дня');
  check('DT1 Длань: «+1 уровень», «+1000 EXP», «Добавить EXP», «Установить уровень» (выше и ниже) — уровень меняется, цели задания прежние (уровень 20); строка «Цели задания: уровень 20 — обновятся при сбросе дня»; до этого — «Цели задания: уровень 20» без приписки',
    l0 === 'Цели задания: уровень 20, Выносливость 10' && okTools, JSON.stringify({ l0, res }));
  // выполненный день не «расвыполняется»
  E(w, "data.level = 20; data.exp = 0; data.dailyTargetLevel = 20; ['pushups','squats','pullups','press','steps'].forEach(id => { const base = {pushups:100,squats:120,pullups:40,press:100,steps:10000}[id]; data.completed[id] = getDynamicTarget(base, data.dailyTargetLevel, id); }); data.isGoalMet = false");
  const doneBefore = E(w, 'allQuestsDone()'); E(w, 'quickLevelAction(); quickLevelAction()'); const doneAfter = E(w, 'allQuestsDone()');
  check('DT2 выполненный день после «+1 уровень» ×2 остаётся выполненным (ложного штрафа в 05:00 не будет)', doneBefore === true && doneAfter === true, `${doneBefore} → ${doneAfter}`);
  // принудительный сброс — цели нового уровня
  E(w, "data.level = 20; data.exp = 0; data.dailyTargetLevel = 20; quickLevelAction(); forceFullResetAction(); updateSysCurrent()");
  const afterReset = JSON.parse(T()), lR = line();
  check('DT3 «Принудительный сброс дня» — цели нового уровня (21), строка без приписки', afterReset[0] === 21 && afterReset[1] === 21 && lR === 'Цели задания: уровень 21, Выносливость 10', JSON.stringify([afterReset, lR]));
  // v8.1.4: Выносливость в строке — запомненная при сбросе дня; изменили в Длани — приписка, после сброса — новое число без приписки
  E(w, "data.stats.sta = 210; updateSysCurrent()"); const lS = line();
  E(w, "forceFullResetAction(); updateSysCurrent()"); const lS2 = line();
  check('DT4 (v8.1.4) Выносливость изменена в Длани: «Выносливость 10 — обновятся при сбросе дня», после сброса — «Выносливость 210» без приписки',
    lS === 'Цели задания: уровень 21, Выносливость 10 — обновятся при сбросе дня' && lS2 === 'Цели задания: уровень 21, Выносливость 210', JSON.stringify([lS, lS2]));
}

// ===== v7.5.8: база 20%, лестница шагом 0,5 до ×5 =====
async function penaltyV758Tests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const m = E(w, 'JSON.stringify([0,1,2,3,4,5,6,7,8,9,14].map(penaltyStreakMult))');
  check('NL1 ступени цепи: 0…8 → ×1 / 1,5 / 2 / 2,5 / 3 / 3,5 / 4 / 4,5 / 5; 9 и 14 → ×5', m === '[1,1.5,2,2.5,3,3.5,4,4.5,5,5,5]', m);
  E(w, "data.level = 37; data.exp = 5000; data.expDebt = 0; data.stats.str = 10; data.penaltyStreak = 8; data.insurance = false; data.insuranceSourceId = null; data.curseActiveToday = false; data.activeScroll = null; data.equippedArtifacts = [null, null, null, null]; sysToolsAuthorized = true; openSysTools()");
  const t = D.getElementById('sysPenInfo').innerHTML.replace(/<br>|<\/div><div[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const r = E(w, "computePenaltyAndApply('2026-10-01').loss"), debt = E(w, 'data.expDebt');
  check('NL2 Длань на потолке (37-й уровень, цепь 8): «×5», «Следующий штраф: 115% или 6382 EXP», «Из них в долг: 1382 EXP»; настоящий штраф — 6382, долг 1382',
    D.getElementById('sysPSevV').textContent === '×5' && /Следующий штраф: 115% или 6382 EXP/.test(t) && /Из них в долг: 1382 EXP/.test(t) && r === 6382 && debt === 1382, t + ' | ' + r + ' / ' + debt);
}

// ===== v7.5.7: Длань — цепь «штрафов подряд», показ следующего штрафа (совпадает с настоящим) =====
async function sysPenaltyTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const info = () => D.getElementById('sysPenInfo').innerHTML.replace(/<br>|<\/div><div[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const btn = id => D.getElementById(id);
  E(w, "data.level = 37; data.exp = 5000; data.expDebt = 0; data.stats.str = 10; data.penaltyStreak = 0; data.penaltyRun = 0; data.insurance = false; data.insuranceSourceId = null; data.curseActiveToday = false; data.activeScroll = null; data.equippedArtifacts = [null, null, null, null]; sysToolsAuthorized = true; openSysTools()");
  const t0 = info();
  check('SP1 Длань (v7.5.10): тяжесть ×1, подряд 0 — уровень, «До следующего уровня», «Опыт», «Следующий штраф: 23% или 1276 EXP»; «−» у обоих и «Сбросить цепь» неактивны',
    t0 === 'Текущий уровень: 37 До следующего уровня: 5550 EXP Опыт: 5000 / 5550 EXP Следующий штраф: 23% или 1276 EXP'
    && btn('sysPStreakV').textContent === '0' && btn('sysPStreakM').disabled && btn('sysPStreakReset').disabled && !btn('sysPStreakP').disabled && btn('sysPSevV').textContent === '×1' && btn('sysPSevM').disabled, t0);
  const snap = () => E(w, "JSON.stringify([data.exp, data.expDebt, data.totalPenalties, data.consecutiveDays, Object.keys(data.history || {}).length, (data.penaltyStack || []).length])");
  const before = snap(), mults = [];
  for (let i = 0; i < 9; i++) { E(w, 'sysPenaltySevChange(1); updateSysCurrent()'); mults.push(btn('sysPSevV').textContent.slice(1)); }
  check('SP2 (v7.5.8, v7.5.10) «+» тяжести — ×1,5 ×1,5 / ×2 / ×2,5 / ×3 / ×3,5 / ×4 / ×4,5 / ×5 / ×5; штраф пересчитывается (×2,5 → 57,5% или 3191)', mults.join(' ') === '1,5 2 2,5 3 3,5 4 4,5 5 5' && snap() === before,
    mults.join(' '));
  E(w, 'data.penaltyStreak = 3; updateSysCurrent()'); const t3 = info();
  E(w, 'for (let i = 0; i < 12; i++) sysPenaltyStreakChange(1); updateSysCurrent()');
  const at10 = [E(w, 'data.penaltyRun'), btn('sysPStreakP').disabled, btn('sysPStreakM').disabled];
  E(w, 'data.penaltyRun = 14; updateSysCurrent(); sysPenaltyStreakChange(1); const a = data.penaltyRun; sysPenaltyStreakChange(-1); window.__p = [a, data.penaltyRun]; updateSysCurrent()');
  const over = E(w, 'window.__p'), overBtn = btn('sysPStreakP').disabled;
  E(w, 'resetPenaltyStreakAction(); updateSysCurrent()'); const afterReset = [E(w, 'data.penaltyRun + data.penaltyStreak'), btn('sysPStreakReset').disabled, btn('sysPStreakM').disabled];
  E(w, 'sysPenaltyStreakChange(-1); sysPenaltySevChange(-1)'); const notNeg = E(w, 'data.penaltyRun + data.penaltyStreak');
  check('SP3 (v7.5.10: «Штрафов подряд») пределы: «+» до 10 (на 10 неактивна), 14 от настоящих штрафов — «+» не прибавляет, «−» → 13; «Сбросить цепь» → 0 и неактивна; ниже 0 нет; опыт, долг, общее число штрафов, серия, Летопись — не тронуты',
    /Следующий штраф: 57,5% или 3191 EXP/.test(t3) && at10.join() === '10,true,false' && over.join() === '14,13' && overBtn && afterReset.join() === '0,true,true' && notNeg === 0 && snap() === before,
    JSON.stringify({ t3, at10, over, afterReset, notNeg, b: before, a: snap() }));
  const stLine = () => { E(w, "fillStatusBlock('st')"); const e = D.getElementById('stPStreak'); return e ? e.style.display + ':' + D.getElementById('stPStreakVal').textContent : 'нет'; };
  E(w, 'data.penaltyRun = 1; render()'); const st1 = stLine();
  E(w, 'sysPenaltyStreakChange(1)'); const st2 = stLine();
  check('SP4 строка «Штрафов подряд» в Статусе (при открытии Статуса): при 1 скрыта, после «+» (2) — видна, «2»', st1.startsWith('none') && st2 === 'block:2', st1 + ' / ' + st2);
  // совпадение показа с настоящим штрафом
  const cases = [
    { lv: 10, ps: 0 }, { lv: 37, ps: 2 }, { lv: 70, ps: 5 }, { lv: 37, ps: 3, str: 70 }, { lv: 37, ps: 1, amulet: true },
    { lv: 37, ps: 3, curse: true, exp: 1000 }, { lv: 37, ps: 2, renounce: true, str: 70, amulet: true },
    { lv: 37, ps: 3, rune: 'rune_protection' }, { lv: 37, ps: 3, rune: 'rune_protection_charged' }, { lv: 37, ps: 3, rune: 'rune_protection_absolute', curse: true },
    { lv: 37, ps: 3, rune: 'rune_protection', curse: true }, { lv: 37, ps: 3, rune: 'rune_protection', scroll: 'contract' }, { lv: 20, ps: 4, exp: 100 } ];
  const bad = []; let viewDebt = null, viewRune = null, viewVoid = null, viewCurse = null;
  for (const c of cases) {
    E(w, `data.level = ${c.lv}; data.exp = ${c.exp == null ? 2000 : c.exp}; data.expDebt = 0; data.stats.str = ${c.str || 10}; data.penaltyStreak = ${c.ps};
      data.curseActiveToday = ${!!c.curse}; data.activeScroll = ${c.renounce ? "'renunciation'" : c.scroll ? `'${c.scroll}'` : 'null'};
      data.equippedArtifacts = [${c.amulet ? "'amulet_will'" : 'null'}, null, null, null]; if (${c.amulet ? 1 : 0} && !data.inventory.includes('amulet_will')) data.inventory.push('amulet_will');
      data.insurance = ${!!c.rune}; data.insuranceSourceId = ${c.rune ? `'${c.rune}'` : 'null'}; data.insuranceHoldScroll = null; window.__pv = penaltyPreview(); updateSysCurrent();`);
    const pv = E(w, 'window.__pv'), txt = info(), runeKept = E(w, `JSON.stringify([data.insurance, data.insuranceSourceId, data.exp])`);
    const r = E(w, 'const r = computePenaltyAndApply(); window.__r = r; r === "protected" ? "protected" : JSON.stringify([r.loss, r.pct])');
    const exp = pv.rune && pv.rune.kind === 'full' ? 'protected' : JSON.stringify([pv.runeLoss, Math.round(pv.runePct * 1000) / 10]);
    const afterExp = E(w, 'data.exp'), afterDebt = E(w, 'data.expDebt');
    const startExp = c.exp == null ? 2000 : c.exp;
    const debtOk = r === 'protected' ? pv.debt === 0 : afterDebt === pv.debt && afterExp === Math.max(0, startExp - pv.runeLoss);
    if (r !== exp || !debtOk || JSON.parse(runeKept)[2] !== startExp) bad.push(JSON.stringify({ c, r, exp, pv, afterDebt }));
    if (c.lv === 20) viewDebt = txt; if (c.rune === 'rune_protection' && !c.curse && !c.scroll) viewRune = txt;
    if (c.rune === 'rune_protection' && c.curse) viewVoid = txt; if (c.curse && !c.rune) viewCurse = txt;
  }
  check('SP5 показ в Длани совпадает с настоящим штрафом (уровни 10 / 37 / 70 / 20, цепь 0–5, Сила 70, Амулет Воли, Бремя, Отречение, Руна Защиты, Надёжная, Абсолютная под Бременем, руна под Бременем, руна под Договором, долг); показ ничего не меняет',
    bad.length === 0, bad.join('\n'));
  check('SP6 строки руны, Бремени и долга: «Действует Руна Защиты: …% или … EXP»; «…: не сработает — Бремя Аномалии»; «(с Бременем Аномалии ×3)»; «Из них в долг: … EXP»',
    /Действует Руна Защиты: 28,8% или \d+ EXP/.test(viewRune) && /Действует Руна Защиты: не сработает — Бремя Аномалии/.test(viewVoid)
    && /\(с Бременем Аномалии ×3\)/.test(viewCurse) && /Из них в долг: \d+ EXP/.test(viewDebt) && !/в долг/.test(viewRune), JSON.stringify({ viewRune, viewVoid, viewCurse, viewDebt }));
  E(w, "data.insurance = true; data.insuranceSourceId = 'rune_protection_charged'; data.curseActiveToday = false; data.activeScroll = null; updateSysCurrent()");
  const tFull = info();
  E(w, 'data.totalPenalties = 7; data.penaltyStreak = 3; resetPenaltyCountAction()');
  const rc = E(w, 'JSON.stringify([data.totalPenalties, data.penaltyStreak])');
  const lbl = [...D.querySelectorAll('#sysToolsOverlay button')].map(b => b.textContent.trim());
  check('SP7 Надёжная — «штрафа не будет»; «Обнулить общее число штрафов» (бывшее «Обнулить счётчик штрафов») обнуляет только общее число, цепь не трогает',
    /Действует Руна Надёжной Защиты: штрафа не будет/.test(tFull) && rc === '[0,3]' && lbl.includes('Обнулить общее число штрафов') && !lbl.includes('Обнулить счётчик штрафов'), tFull + ' ' + rc);
}

// ===== v7.5.6: каталог Длани — «В Инвентаре: N»; описания ключей и шкатулок; окно предмета без «Эффект:» у ключей и шкатулок =====
async function catalogKeyBoxTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  E(w, "data.boxes = { box_basalt: 2 }; data.keys = { key_scarlet: 1 }; data.consumables = { rune_protection: 3, potion_restoration: 12, scroll_transfer: 1, bone_bead: 3, potion_restoration_full: 1 }; saveData(); openFullCatalog()");
  const q = id => { const c = D.querySelector(`#fullCatalogContent [data-cat-id="${id}"]`); const e = c && c.querySelector('.item-desc .cat-qty'); return e ? [e.textContent, e.classList.contains('zero'), e.querySelector('b') ? e.querySelector('b').textContent : null] : null; };
  const exp = { box_basalt: 2, box_onyx: 0, rune_protection: 3, potion_restoration: 12, rune_cleansing: 0, scroll_transfer: 1, scroll_freeze: 0, bone_bead: 3, potion_restoration_full: 1, key_scarlet: 1, key_shadow: 0 };
  const bad = Object.entries(exp).filter(([id, n]) => { const r = q(id); return !r || r[0] !== `В Инвентаре: ${n}` || r[1] !== (n === 0) || r[2] !== String(n); });
  const artNone = [...D.querySelectorAll('#fullCatalogContent [data-cat-id]')].filter(c => E(w, `!!ARTEFACTS['${c.dataset.catId}']`)).every(c => !c.querySelector('.cat-qty'));
  const allHave = [...D.querySelectorAll('#fullCatalogContent [data-cat-id]')].filter(c => !E(w, `!!ARTEFACTS['${c.dataset.catId}']`)).every(c => !!c.querySelector('.item-desc .cat-qty'));
  check('CQ1 каталог Длани: «В Инвентаре: N» у шкатулок, расходников, свитков, редких расходников, бусины и ключей (числа = Инвентарь, при 0 — тусклая); у артефактов строки нет',
    bad.length === 0 && artNone && allHave, JSON.stringify(bad.map(([id]) => [id, q(id)])));
  const card = D.querySelector('#fullCatalogContent [data-cat-id="rune_cleansing"]');
  E(w, "devAddItem('rune_cleansing')"); await wait(700);
  const after1 = q('rune_cleansing'), same1 = card === D.querySelector('#fullCatalogContent [data-cat-id="rune_cleansing"]');
  E(w, "devRemoveItem('rune_cleansing')"); await wait(700);
  const after0 = q('rune_cleansing');
  E(w, "devAddBox('box_onyx')"); await wait(700); const box1 = q('box_onyx');
  E(w, "devRemoveKey('key_scarlet')"); await wait(700); const key0 = q('key_scarlet');
  check('CQ2 после «+1» / «−1» число и яркость меняются на месте (карточка — тот же элемент): 0 → 1 → 0, шкатулка 0 → 1, ключ 1 → 0',
    same1 && after1 && after1[0] === 'В Инвентаре: 1' && !after1[1] && after0 && after0[0] === 'В Инвентаре: 0' && after0[1] && box1 && box1[0] === 'В Инвентаре: 1' && key0 && key0[0] === 'В Инвентаре: 0' && key0[1],
    JSON.stringify({ same1, after1, after0, box1, key0 }));
  E(w, "devAddKey('key_scarlet')"); await wait(700);
  const plusOff = id => { const b = D.querySelectorAll(`#fullCatalogContent [data-cat-id="${id}"] .item-btn-stack button`); return b[1] && b[1].disabled; };
  check('CQ3 бусина 3 из 3 и ключ 1 из 1: «+1» неактивна, строка «В Инвентаре: 3» / «1»', plusOff('bone_bead') && plusOff('key_scarlet') && q('bone_bead')[0] === 'В Инвентаре: 3' && q('key_scarlet')[0] === 'В Инвентаре: 1', JSON.stringify([q('bone_bead'), q('key_scarlet')]));
  const KD = {
    key_scarlet: 'Открывает Алую Шкатулку с редкими предметами.', key_crimson: 'Открывает Багровую Шкатулку с редкими предметами.',
    key_purple: 'Открывает Пурпурную Шкатулку с особо редкими предметами.', key_shadow: 'Открывает Шкатулку Теней с предметами высшей ценности.' };
  const BD = {
    box_basalt: 'Содержит 1–3 предмета базового уровня, иногда — кредиты.', box_onyx: 'Содержит 1–3 качественных предмета, иногда — кредиты.',
    box_obsidian: 'Содержит 1–4 предмета высокого качества, иногда — кредиты. Среди предметов могут быть ключи от запертых шкатулок.',
    box_dark_quartz: 'Содержит 2–5 предметов высокого качества, иногда — кредиты. Среди предметов — более сильные версии расходников, могут быть ключи от запертых шкатулок.',
    box_scarlet: 'Заперта. Для открытия нужен Алый ключ. Содержит 1–4 редких предмета, иногда — кредиты.',
    box_crimson: 'Заперта. Для открытия нужен Багровый ключ. Содержит 2–4 редких предмета, иногда — кредиты.',
    box_purple: 'Заперта. Для открытия нужен Пурпурный ключ. Содержит 2–5 особо редких предметов, иногда — кредиты.',
    box_shadow: 'Заперта. Для открытия нужен Ключ Теней. Содержит 3–5 предметов высшей ценности, иногда — кредиты.',
    box_anomaly: 'Содержимое непредсказуемо — ценная награда либо временное усложнение дневного задания.' };
  const catDesc = id => { const d = D.querySelector(`#fullCatalogContent [data-cat-id="${id}"] .item-desc`); return d ? d.firstChild.textContent : null; };
  const badCatK = Object.keys(KD).filter(id => catDesc(id) !== KD[id] + ' Расходуется при открытии.');
  const badCatB = Object.keys(BD).filter(id => catDesc(id) !== BD[id]);
  E(w, "document.getElementById('fullCatalogOverlay').style.display = 'none'; data.keys = { key_scarlet: 1, key_crimson: 1, key_purple: 1, key_shadow: 1 }; data.boxes = {}; Object.keys(BOX_CATALOG).forEach(b => data.boxes[b] = 1); openInv()");
  const invDesc = id => { const card = [...D.querySelectorAll('#invContent .item-card')].find(c => { const im = c.querySelector('img'); return im && im.getAttribute('onclick') && im.getAttribute('onclick').includes(`'${id}'`) && !c.dataset.catId; }); const d = card && card.querySelector('.item-desc'); return d ? d.textContent : null; };
  const badInvK = Object.keys(KD).filter(id => invDesc(id) !== KD[id] + ' Расходуется при открытии.');
  const badInvB = Object.keys(BD).filter(id => invDesc(id) !== BD[id]);
  check('CQ4 описания: четыре ключа («…» + «Расходуется при открытии.») и девять шкатулок — дословно в каталоге Длани и в Инвентаре',
    !badCatK.length && !badCatB.length && !badInvK.length && !badInvB.length, JSON.stringify({ badCatK, badCatB, badInvK, badInvB, ex: invDesc('key_scarlet') }));
  const pv = id => E(w, `itemPreviewText('${id}')`);
  const badPK = Object.keys(KD).filter(id => { const t = pv(id).split('\n'); return t[2] !== 'Применение: Расходуется при открытии шкатулки' || t[3] !== KD[id] || t.length !== 4 || /Эффект/.test(pv(id)); });
  const badPB = Object.keys(BD).filter(id => { const t = pv(id).split('\n'); return t[1] !== 'Тип: Награда' || t[2] !== 'Применение: Расходуется при открытии' || t[3] !== BD[id] || t.length !== 4 || /Эффект/.test(pv(id)); });
  check('KB1 окно предмета: ключ — «Применение: Расходуется при открытии шкатулки» + фраза без «Эффект:»; шкатулка — «Применение: Расходуется при открытии» + описание без «Эффект:» (все девять, без повтора «Содержит»)',
    !badPK.length && !badPB.length && pv('key_scarlet') === 'Ранг: B\nТип: Ключ\nПрименение: Расходуется при открытии шкатулки\nОткрывает Алую Шкатулку с редкими предметами.'
    && pv('box_basalt') === 'Ранг: E\nТип: Награда\nПрименение: Расходуется при открытии\nСодержит 1–3 предмета базового уровня, иногда — кредиты.', JSON.stringify({ badPK, badPB, k: pv('key_scarlet'), b: pv('box_basalt') }));
  check('KB2 у остальных предметов в окне предмета «Эффект:» остался (расходник, свиток, редкий расходник, артефакт)',
    ['rune_protection', 'scroll_transfer', 'bone_bead', 'crystal_speed'].every(id => /\nЭффект: /.test(pv(id))), ['rune_protection', 'scroll_transfer', 'bone_bead', 'crystal_speed'].map(pv).join(' | '));
}

async function registryTests() {
  const w = boot(); await new Promise(r => setTimeout(r, 50)); const D = w.document;
  E(w, `window.__lbRes = null; fetch = () => new Promise(res => { window.__lbRes = res; })`);
  E(w, "document.getElementById('progressOverlay').style.display = 'flex'; openLeaderboard()");
  const ld = D.querySelector('#leaderboardContent .lb-load'), dots = ld ? ld.querySelectorAll('.lb-dots i').length : 0;
  check('LB1 при открытии — «Загрузка» по центру с тремя точками-ячейками (без «...» в тексте), окно Реестра открыто',
    !!ld && ld.firstChild.textContent === 'Загрузка' && dots === 3 && D.getElementById('leaderboardOverlay').style.display === 'flex', ld ? ld.outerHTML : 'нет');
  const top = [104, 86, 63, 52, 45, 33, 24, 15, 5].map((lv, i) => ({ rank: i + 1, name: 'И' + i, level: lv, bestStreak: 3 }));
  E(w, `window.__lbRes({ json: () => Promise.resolve(${JSON.stringify({ ok: true, top, you: null })}) })`); await new Promise(r => setTimeout(r, 30));
  const ranks = [...D.querySelectorAll('#leaderboardContent .item-desc.rank')].map(e => [...e.classList].filter(c => c !== 'item-desc' && c !== 'rank').join(''));
  const lvls = [...D.querySelectorAll('#leaderboardContent .item-name')].map(e => (e.textContent.match(/(\d+) ур\./) || [])[1]).join(',');
  check('LB2 список встал на место «Загрузки»; v7.6.0: строки «ранга по уровню» нет (с v7.6.10 ранг — из ответа скрипта, строка .lb-rk)', !D.querySelector('#leaderboardContent .lb-load') && ranks.length === 0 && lvls === '104,86,63,52,45,33,24,15,5', ranks.join(',') + ' / ' + lvls);
  E(w, `fetch = () => Promise.resolve({ json: () => Promise.resolve({}) }); openLeaderboard()`); await new Promise(r => setTimeout(r, 30));
  const m1 = D.querySelector('#leaderboardContent .lb-msg');
  E(w, `fetch = () => Promise.resolve({ json: () => Promise.resolve({ ok: true, top: [], you: null }) }); openLeaderboard()`); await new Promise(r => setTimeout(r, 30));
  const m2 = D.querySelector('#leaderboardContent .lb-msg');
  check('LB3 ошибка — «Реестр сейчас недоступен.», пусто — «Реестр пока пуст.» (по центру, тексты прежние)', m1 && m1.textContent === 'Реестр сейчас недоступен.' && m2 && m2.textContent === 'Реестр пока пуст.', [m1 && m1.textContent, m2 && m2.textContent].join(' / '));
  const ov = D.getElementById('leaderboardOverlay'); ov.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const stillOpen = ov.style.display === 'flex'; ov.querySelector('.close-status').click();
  check('LB4 касание мимо окна не закрывает, «Закрыть» — закрывает', stillOpen && ov.style.display === 'none');
}

(async () => {
  for (const [sc, it] of [['contract','rune_burden_release'],['transfer','rune_burden_release'],['contract','rune_protection'],['transfer','rune_protection_charged'],['contract','rune_freedom'],['transfer','rune_freedom']]) {
    const n = await noticeFor(sc, it);
    check(`9 Уведомление ${it} при ${sc}`, sc==='contract' ? /^Активен Свиток Договора\./.test(n) : /^Активен Свиток Переноса\./.test(n), n);
  }
  await rulesTests();
  await designTests();
  await headerTests();
  await limitTintTests();
  await cleanupTests();
  await nameAndSpacingTests();
  await bootTests();
  await completeTests();
  await sceneTests();
  await limitActivateTests();
  await chipsTests();
  await creditIconTests();
  await runeBoltTests();
  await equipmentTests();
  await artifactPreviewTests();
  await boxOddsTests();
  await creditsFloorTests();
  await paceTests();
  await paceSectionTests();
  await effectsPanelTests();
  await renunciationTests();
  await contourNamingTests();
  await glitchTests();
  await v690Tests();
  await legendTests();
  await registry7610Tests();
  await contourDropTests();
  await effectSelectTests();
  await textRevisionTests();
  await penaltyV750Tests();
  await contourMarkTests();
  await registryTests();
  await catalogKeyBoxTests();
  await sysPenaltyTests();
  await penaltyV758Tests();
  await v759Tests();
  await v7510Tests();
  await v7511Tests();
  await v7512Tests();
  console.log(results.join('\n'));
  const failed = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - failed} OK, ${failed} FAIL`);
  process.exit(failed ? 1 : 0);
})();
