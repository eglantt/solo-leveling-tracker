const { JSDOM } = require('jsdom'); const fs = require('fs');
const path = require('path');
// v7.0.0: «node <набор> --system» — тот же набор в теме «Система» (по умолчанию — «Классика»)
const SYS_THEME = process.argv.includes('--system') || process.env.SL_THEME === 'system';
const html = fs.readFileSync(process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'index.html'), 'utf-8');
let SEED = null;
function boot() {
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
    beforeParse(w) {
      w.AudioContext = function(){ return { currentTime:0, destination:{}, state:'running', resume(){},
        createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},
        createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}} }; };
      w.fetch = () => Promise.resolve({ json: () => Promise.resolve({}) });
      w.crypto.randomUUID = () => 'u'; w.scrollTo = () => {};
      if (SEED) w.localStorage.setItem('sl_daily_v5_5_0', SEED);
    } });
  const w = dom.window;
  if (!SYS_THEME) w.eval("setTheme('classic')");   // v7.0.0: по умолчанию — классическая тема; механика проверяется в обеих (--system)
  w.eval(`window.__N=[]; showNotice=(m)=>window.__N.push(m);`);
  return w;
}
const E = (w, c) => w.eval(c);
{ const w0 = boot(); SEED = E(w0, `JSON.stringify(Object.assign({}, data, {level:25, exp:3000, rulesAcknowledged:true, playerName:'T', lastReset: getLastResetThreshold(Date.now()), dailyTargetLevel:25, dailyNotices:{morning:true, complete:false}}))`); w0.close(); }
function fresh(extra) {
  const w = boot();
  E(w, `data.completed={}; data.isGoalMet=false; data.dailyNotices={morning:true,complete:false}; data.insurance=false; data.insuranceSourceId=null;
    data.activeScroll=null; data.pendingScroll=null; data.curseActiveToday=false; data.pendingCurse=false; data.streakShield=false; data.streakShieldSourceId=null;
    data.targetDiscountToday=false; data.targetDiscountRate=0; data.targetDiscountSourceId=null; data.insuranceHoldScroll=null;
    data.exp=3000; data.expDebt=0; data.consecutiveDays=20; data.bestStreak=20; data.totalPenalties=3; data.penaltyStack=[]; data.history={};
    data.expBoostToday=0; data.creditBoostToday=0; data.extraLimitBreaksToday=0; data.consumables={}; data.freezeNextAvailableAt=null; ${extra||''}`);
  return w;
}
const use = (w, id) => { E(w, `window.__N=[]; data.consumables['${id}']=(data.consumables['${id}']||0)+1; performUseItem('${id}')`); return { notice: E(w,'window.__N.join(" / ")'), spent: E(w,`!data.consumables['${id}']`) }; };
const reset = w => E(w, `window.__B=null; forceFullResetAction()`);
const complete = w => {
  E(w, `document.querySelectorAll('.quest-item').forEach(i=>{ if(i.style.display==='none')return; const id=i.dataset.id; data.completed[id]=getDynamicTarget(parseInt(i.dataset.target),data.dailyTargetLevel,id)-1; })`);
  const ids = E(w, `Array.from(document.querySelectorAll('.quest-item')).filter(i=>i.style.display!=='none').map(i=>i.dataset.id)`);
  ids.forEach(id => E(w, `document.querySelector('.quest-item[data-id="${id}"] .add').click()`));
};
const J = (w, c) => E(w, `JSON.stringify(${c})`);
const fullLoss = w => E(w, `Math.floor(getExpToNext(data.level)*Math.max(0.05,0.20+Math.floor(data.level/10)*0.01-Math.max(0,data.stats.str-10)*0.0015)*[1,1.5,2,2.5,3,3.5,4,4.5,5][Math.min(8,data.penaltyStreak||0)]*(data.curseActiveToday?3:1)*(isArtifactEquipped("amulet_will")?0.85:1)+1e-6)`);

const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i !== undefined && !c ? '  → ' + i : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const warn = (w, id) => E(w, `getUseWarning('${id}')`);
const NAME = { rune_protection:'Руна Защиты', rune_protection_charged:'Руна Надёжной Защиты', rune_protection_absolute:'Руна Абсолютной Защиты',
  rune_return:'Руна Возврата', potion_growth:'Зелье Роста', rune_growth_charged:'Руна Роста', crystal_impulse:'Кристалл Импульса', crystal_clarity:'Кристалл Ясности' };
const GEN = { rune_protection:'Руны Защиты', rune_protection_charged:'Руны Надёжной Защиты', rune_protection_absolute:'Руны Абсолютной Защиты',
  rune_return:'Руны Возврата', potion_growth:'Зелья Роста', rune_growth_charged:'Руны Роста', crystal_impulse:'Кристалла Импульса', crystal_clarity:'Кристалла Ясности' };
const setIns = id => id ? `data.insurance=true; data.insuranceSourceId='${id}';` + (id==='rune_protection_absolute' ? ` data.streakShield=true; data.streakShieldSourceId='${id}';` : '') : '';
const failDayStatus = w => { reset(w); const h = JSON.parse(J(w,'data.history')); const k = Object.keys(h).sort().pop(); return h[k].status; };

(async () => {
// ===== A. Уровни защиты =====
const P = ['rune_protection','rune_protection_charged','rune_protection_absolute'];
const T = { rune_protection:1, rune_protection_charged:2, rune_protection_absolute:3 };
for (const a of P) for (const b of [null, ...P]) {
  const w = fresh(setIns(b));
  const wr = warn(w, a); const u = use(w, a);
  const label = `A ${NAME[a]} при ${b ? NAME[b] : 'без защиты'}`;
  if (!b) { check(label + ': активируется', u.spent && E(w,'data.insuranceSourceId') === a, u.notice); continue; }
  if (T[a] > T[b]) {
    check(label + ': поглощает (предупреждение)', wr === `${NAME[a]} поглотит действие ${GEN[b]}.`, wr);
    check(label + ': поглощает (результат)', u.spent && E(w,'data.insuranceSourceId') === a && u.notice.includes(`поглощено действие ${GEN[b]}`), u.notice);
    const st = failDayStatus(w);
    check(label + ': провал полностью защищён', st === 'protected', st);
  } else {
    const exp = T[a] < T[b] ? `Действует более сильная защита: ${NAME[b]}.` : (a === 'rune_protection_absolute' ? 'Использование Руны Абсолютной Защиты невозможно: защита от штрафа и защита серии дней уже действуют.' : `Использование ${a === 'rune_protection_charged' ? 'Руны Надёжной Защиты' : 'Руны Защиты'} невозможно: защита от штрафа уже действует.`);
    check(label + ': отказ, не тратится', !u.spent && u.notice === exp && E(w,'data.insuranceSourceId') === b, u.notice);
  }
}
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection'; data.activeScroll='contract';`);
  use(w,'rune_protection_absolute');
  check('A Абсолютная поглощает спящую руну (Договор)', E(w,'data.insuranceSourceId==="rune_protection_absolute" && getInsuranceHoldScroll()===null'));
  check('A … и защищает провал под Договором', failDayStatus(w) === 'protected'); }
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection'; data.curseActiveToday=true;`);
  use(w,'rune_protection_absolute');
  check('A Абсолютная поглощает подавленную руну (Бремя) и защищает', failDayStatus(w) === 'protected'); }
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection_charged'; data.penaltyStack=[{day:'2026-09-01',loss:400,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`);
  const wr = warn(w,'rune_protection_charged'); const u = use(w,'rune_protection_charged');
  check('A Усиленная при усиленной, но есть штраф: только возврат', u.spent && !E(w,'findReturnRecord(1)') && wr === 'Защита сейчас не может быть установлена: Руна Надёжной Защиты уже активна. Руна сработает только для возврата опыта.', wr); }
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection_absolute'; data.penaltyStack=[{day:'2026-09-01',loss:400,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`);
  const wr = warn(w,'rune_protection_charged'); const u = use(w,'rune_protection_charged');
  check('A Усиленная при Абсолютной, есть штраф: только возврат, Абсолютная цела', u.spent && E(w,'data.insuranceSourceId')==='rune_protection_absolute' && wr.includes('действует Руна Абсолютной Защиты'), wr); }

// ===== B. Усиленная: возврат при невозможной защите (3.4) =====
const B_CASES = [
  ['задание выполнено', '', 'задание уже выполнено', 'Использование Руны Надёжной Защиты невозможно: дневное задание выполнено.'],
  ['Бремя', 'data.curseActiveToday=true;', 'действует Бремя Аномалии', 'Обычная защита бессильна против Бремени Аномалии.'],
  ['Договор', "data.activeScroll='contract';", 'активен Свиток Договора', 'Активен Свиток Договора. Его условия не допускают обычной защиты от штрафа до следующего цикла.'],
  ['Перенос', "data.activeScroll='transfer'; data.transferExerciseId='steps'; data.transferStreakDays=1;", 'активен Свиток Переноса', 'Активен Свиток Переноса. Его условия не допускают обычной защиты от штрафа до следующего цикла.']];
for (const [label, extra, reason, refusal] of B_CASES) {
  let w = fresh(`data.penaltyStack=[{day:'2026-09-01',loss:500,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}]; ${extra}`); if (label === 'задание выполнено') complete(w);
  const expBefore = E(w,'data.exp'); const wr = warn(w,'rune_protection_charged'); const u = use(w,'rune_protection_charged');
  check(`B Усиленная, ${label}, штраф есть: предупреждение`, wr === `Защита сейчас не может быть установлена: ${reason}. Руна сработает только для возврата опыта.`, wr);
  check(`B Усиленная, ${label}, штраф есть: только возврат`, u.spent && !E(w,'data.insurance') && !E(w,'findReturnRecord(1)') && E(w,'data.exp') > expBefore && u.notice.includes(`Защита не установлена: ${reason}.`), u.notice);
  w = fresh(extra); if (label === 'задание выполнено') complete(w);
  const u2 = use(w,'rune_protection_charged');
  check(`B Усиленная, ${label}, штрафа нет: согласованный отказ`, !u2.spent && u2.notice === refusal, u2.notice);
}

// ===== C. Баннер штрафа (настоящий showPenaltyBanner) =====
const bannerText = w => E(w, `document.getElementById('penaltyContent').textContent.replace(/\\s+/g,' ').trim()`);
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection';`); reset(w); await sleep(3200);
  const t = bannerText(w);
  check('C Один день с Руной Защиты: фактический процент и строка руны', t.includes('(-11%)') && t.includes('Руна Защиты: штраф снижен вдвое.'), t); }
{ const w = fresh(`data.level=10; data.dailyTargetLevel=10; data.insurance=true; data.insuranceSourceId='rune_protection';`); reset(w); await sleep(3200);
  const t = bannerText(w); check('C Дробный процент с запятой (v7.5.8: 10,5% — 10-й уровень, 21% ÷ 2)', t.includes('(-10,5%)'), t); }
{ const w = fresh(); reset(w); await sleep(3200);
  const t = bannerText(w); check('C Один день без руны: полный процент, без строки руны', /\(-22%\)/.test(t) && !t.includes('Руна Защиты'), t); }
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection';`); E(w,'data.lastReset -= 2*86400000'); reset(w); await sleep(3200);
  const t = bannerText(w);
  check('C Три дня: без процента, дни и строка руны', !/%/.test(t) && t.includes('Пропущено дней: 3') && t.includes('Руна Защиты снизила штраф за один из дней вдвое.'), t); }

// ===== D. Усиления опыта: все 25 пар =====
const X = ['rune_return','potion_growth','rune_growth_charged','crystal_impulse','crystal_clarity'];
const R = { rune_return:0.10, potion_growth:0.10, rune_growth_charged:0.15, crystal_impulse:0.20, crystal_clarity:0.25 };
const setBoost = b => `data.expBoostToday=${R[b]}; data.expBoostSourceId='${b}';` + (b==='crystal_impulse' ? ` data.creditBoostToday=0.40; data.creditBoostSourceId='crystal_impulse';` : '');
for (const a of X) for (const b of X) {
  const label = `D ${NAME[a]} при ${NAME[b]}`;
  if (a === 'rune_return') {
    // без штрафа — отказ; со штрафом — только возврат
    let w = fresh(setBoost(b)); const u = use(w, a);
    const exp = R[b] === R.rune_return ? `Использование Руны Возврата невозможно: потерь опыта нет. Увеличение получаемого опыта уже действует: активен эффект ${GEN[b]}.`
                                    : `Использование Руны Возврата невозможно: потерь опыта нет. Действует более высокое увеличение получаемого опыта: активен эффект ${GEN[b]}.`;
    check(label + ', штрафа нет: отказ', !u.spent && u.notice === exp, u.notice);
    w = fresh(setBoost(b) + ` data.penaltyStack=[{day:'2026-09-01',loss:300,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`); const wr = warn(w, a); const u2 = use(w, a);
    const head = R[b] === R.rune_return ? 'Увеличение получаемого опыта уже действует' : 'Действует более высокое увеличение получаемого опыта';
    check(label + ', штраф есть: только возврат', u2.spent && !E(w,'findReturnRecord(1)') && E(w,'data.expBoostSourceId')===b
      && wr === `${head}: активен эффект ${GEN[b]}. Руна сработает только для возврата опыта.` && u2.notice === 'Руна Возврата использована. Опыт восстановлен.', wr + ' | ' + u2.notice);
    continue;
  }
  const w = fresh(setBoost(b)); const wr = warn(w, a); const u = use(w, a);
  if (R[a] > R[b]) {
    let expW = `${NAME[a]} поглотит действие ${GEN[b]}: получаемый опыт будет увеличен на ${Math.round(R[a]*100)}%`;
    if (b === 'crystal_impulse') expW += ', а увеличение получаемых кредитов на 40% исчезнет';
    check(label + ': поглощает (предупреждение)', wr === expW + '.', wr);
    check(label + ': поглощает (результат)', u.spent && E(w,'data.expBoostToday')===R[a] && E(w,'data.expBoostSourceId')===a
      && (b !== 'crystal_impulse' || E(w,'data.creditBoostToday')===0), J(w,'{e:data.expBoostToday,s:data.expBoostSourceId,c:data.creditBoostToday}'));
  } else {
    const exp = (R[a] === R[b] ? 'Действует равное увеличение получаемого опыта' : 'Действует более высокое увеличение получаемого опыта') + `: активен эффект ${GEN[b]}.`;
    check(label + ': отказ, не тратится', !u.spent && u.notice === exp && E(w,'data.expBoostSourceId')===b, u.notice);
  }
}
{ const w = fresh(); const u = use(w,'crystal_impulse');
  check('D Импульс без усилений: опыт +20%, кредиты +40%', u.spent && E(w,'data.expBoostToday')===0.2 && E(w,'data.creditBoostToday')===0.4); }
{ const w = fresh(`data.penaltyStack=[{day:'2026-09-01',loss:300,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`); const u = use(w,'rune_return');
  check('D Руна Возврата без усилений: возврат и +10%', u.spent && E(w,'data.expBoostToday')===0.1 && !E(w,'findReturnRecord(1)') && u.notice==='Руна Возврата использована. Потерянный опыт восстановлен, получаемый опыт увеличен до следующего сброса.', u.notice); }

// ===== DB. v8.2.34: расходник умножает фактическую награду =====
{ const w = fresh(); E(w, "data.activeTitle='Новичок'; data.equippedArtifacts=[null,null,null,null]; for (const k in data.stats) data.stats[k]=10;");
  const bad = [];
  for (const L of [1, 10, 40, 100]) for (const b of [80, 90, 120, 150]) {
    E(w, 'data.expBoostToday=0; data.expBoostSourceId=null;'); const e0 = E(w, `getDynamicExp(${b}, ${L}, 'steps')`);
    for (const k of X) { E(w, setBoost(k)); const e1 = E(w, `getDynamicExp(${b}, ${L}, 'steps')`), want = Math.floor(b * (1 + (L - 1) * 0.05) * (1 + R[k]) + 1e-9); if (e1 !== want || !(e1 > e0)) bad.push([L, b, k, e1, want]); }
  }
  check('DB1 награда на 1 / 10 / 40 / 100-м уровнях ×(1 + доля) у всех пяти расходников', !bad.length, JSON.stringify(bad.slice(0, 5)));
  E(w, "data.expBoostToday=0; data.activeTitle='Стремительный'; data.stats.int=40; data.stats.str=70; data.stats.sta=110;");
  const full = E(w, "[getDynamicExp(150,40,'steps'), getDynamicExp(80,40,'pushups')]"); E(w, setBoost('crystal_clarity'));
  const got = E(w, "[getDynamicExp(150,40,'steps'), getDynamicExp(80,40,'pushups')]");
  check('DB2 от награды с титулом, Интеллектом, Силой и Выносливостью: +25%', got.every((x, i) => Math.abs(x - full[i] * 1.25) <= 1.3), JSON.stringify([full, got]));
  E(w, "data.activeScroll='renunciation'"); const r1 = E(w, "getDynamicExp(80,40,'pushups')"); E(w, 'data.expBoostToday=0'); const r0 = E(w, "getDynamicExp(80,40,'pushups')");
  check('DB3 под Отречением расходник действует (+25%)', Math.abs(r1 - r0 * 1.25) <= 1.3, r0 + ' → ' + r1);
  const cl = JSON.parse(E(w, "JSON.stringify([expBoostClean(0.55,'crystal_clarity'), expBoostClean(0.2,'potion_growth'), expBoostClean(0.4,'crystal_impulse'), expBoostClean(0.35,'rune_growth_charged'), expBoostClean(0.15,'rune_return'), expBoostClean(true,null), expBoostClean(0.55,null), expBoostClean(0,'crystal_clarity'), expBoostClean('x',null), expBoostClean(NaN,'potion_growth')])"));
  check('DB4 старое действующее усиление — по новой таблице; без источника — не больше 25%', JSON.stringify(cl) === '[0.25,0.1,0.2,0.15,0.1,0.1,0.25,0,0,0]', JSON.stringify(cl));
  const imp = E(w, "(() => { const s = JSON.parse(JSON.stringify(data)); s.expBoostToday = 0.55; s.expBoostSourceId = 'crystal_clarity'; const c = sanitizeImportedData({ state: s, total: totalStats }); return c.state.expBoostToday; })()");
  check('DB5 импорт бэкапа до 8.2.34: Кристалл Ясности 55% → 25%', imp === 0.25, String(imp));
  const T = JSON.parse(E(w, "JSON.stringify(['potion_growth','rune_growth_charged','crystal_clarity','rune_return','crystal_impulse'].map(k => getConsumableInfo(k).desc))"));
  check('DB6 описания', T[0] === 'Увеличивает получаемый опыт на 10% до следующего сброса.' && T[1] === 'Увеличивает получаемый опыт на 15% до следующего сброса.' && T[2] === 'Увеличивает получаемый опыт на 25% до следующего сброса.'
    && T[3] === 'Полностью восстанавливает опыт от последнего штрафа и увеличивает получаемый опыт на 10% до следующего сброса.' && T[4] === 'Увеличивает получаемый опыт на 20% и получаемые кредиты на 40% до следующего сброса.', JSON.stringify(T)); }

// ===== TB. v8.2.35: титул и артефакты умножают фактическую награду =====
{ const w = fresh(); E(w, "data.expBoostToday=0; data.equippedArtifacts=[null,null,null,null]; for (const k in data.stats) data.stats[k]=10;");
  const TT = { 'Новичок': [0, ''], 'Пробужденный': [.03, ''], 'Целеустремлённый': [.05, ''], 'Бегущий': [.10, 'steps'], 'Стремительный': [.20, 'steps'], 'Покоритель горизонта': [.30, 'steps'], 'Неутомимый': [.10, 'pushups'], 'Несокрушимый': [.20, 'pushups'], 'Сокрушитель': [.30, 'pushups'], 'Непреклонный': [0, ''], 'Преодолевший предел': [0, ''], 'Покоритель предела': [0, ''], 'Торговец Врат': [0, ''] };
  const AA = [[[], 0], [['crystal_insight'], .08], [['crystal_shadow'], .05], [['crystal_insight', 'crystal_shadow'], .13], [['amulet_will', 'crystal_speed'], 0], [['amulet_continuity'], 0]];
  const bad = []; let n = 0;
  for (const L of [1, 10, 40, 70, 100]) for (const t in TT) for (const [ar, ab] of AA) for (const [id, b] of [['pushups', 80], ['squats', 90], ['steps', 150]]) for (const k of [0, .25]) {
    const d = !TT[t][1] || TT[t][1] === id ? TT[t][0] * (t === 'Целеустремлённый' && ar.includes('amulet_continuity') ? 1.5 : 1) : 0;
    const got = E(w, `data.activeTitle='${t}'; data.equippedArtifacts=${JSON.stringify([...ar, null, null, null, null].slice(0, 4))}; data.expBoostToday=${k}; getDynamicExp(${b}, ${L}, '${id}')`), want = Math.floor(b * (1 + (L - 1) * .05) * (1 + d + ab) * (1 + k) + 1e-9); n++; if (Math.abs(got - want) > 0) bad.push([L, t, ar.join('+'), id, k, got, want]);
  }
  check('TB1 все титулы × артефакты × расходник на 1 / 10 / 40 / 70 / 100-м уровнях: награда ×(1 + сумма) (' + n + ' сочетаний)', !bad.length, JSON.stringify(bad.slice(0, 4)));
  const r = JSON.parse(E(w, "data.expBoostToday=0; data.activeTitle='Целеустремлённый'; data.equippedArtifacts=['crystal_insight','crystal_shadow',null,null]; data.stats.int=50; data.stats.str=70; data.stats.sta=60; data.activeScroll='renunciation'; const rr=getDynamicExp(80,40,'pushups'); data.activeScroll=null; const aa=getDynamicExp(80,40,'pushups'); data.isGoalMet=true; const lim=getDynamicExp(80,40,'pushups'); data.isGoalMet=false; JSON.stringify([rr,aa,lim])"));
  const base = 1 + 39 * .05; check('TB2 Отречение: ни титула, ни артефактов; без него — с Интеллектом, Силой, Выносливостью; в Пределе — тоже множителем', r[0] === Math.floor(80 * base + 1e-9) && r[1] === Math.floor(80 * (base + .4) * 1.18 * 1.09 * 1.05 + 1e-9) && r[2] === Math.floor(80 * (base + .4 + 1) * 1.18 * 1.09 + 1e-9), JSON.stringify(r));
  check('TB3 Кодекс: «Преодолевший предел» — кредиты во время Преодоления предела', E(w, 'CODEX_CHAPTERS.title_preodolevshy_predel.content').endsWith('Кредиты во время Преодоления предела начисляются щедрее обычного.')); }

// ===== E. Заморозка =====
{ const w = fresh(); complete(w); const u = use(w,'scroll_freeze');
  check('E Заморозка после выполнения (без Предела): в очереди', u.notice === 'Заморозка вступит в силу со следующего цикла.' && E(w,'data.pendingScroll')==='freeze' && E(w,'data.activeScroll')===null, u.notice);
  E(w,'window.__N=[]'); const st = failDayStatus(w); await sleep(3300);
  check('E … выполненный день записан как выполненный', st === 'success', st);
  check('E … в первый замороженный день нет стартового уведомления', E(w,'data.activeScroll')==='freeze' && !E(w,'window.__N.join("|")').includes('Получено задание'), E(w,'window.__N.join(" | ")'));
  for (let i=0;i<5;i++) reset(w);
  E(w,'data.freezeEndTimestamp = Date.now()-1; window.__N=[]'); reset(w); await sleep(3300);
  const n = E(w,'window.__N.join(" | ")');
  check('E … после окончания: «Заморозка завершилась.» и стартовое уведомление', n.includes('Заморозка завершилась.') && !n.includes('Задание возобновлено') && n.includes('Получено задание на день'), n);
  check('E … флаг выполнения не пережил Заморозку', !E(w,'data.dailyNotices.complete') && !E(w,'allQuestsDone()')); }
{ const w = fresh(`data.completed={pushups:50};`); const u = use(w,'scroll_freeze');
  check('E Заморозка посреди задания: сразу', E(w,'data.activeScroll')==='freeze', u.notice);
  for (let i=0;i<6;i++) reset(w);
  E(w,'data.freezeEndTimestamp = Date.now()-1; window.__N=[]'); reset(w); await sleep(3300);
  const n = E(w,'window.__N.join(" | ")');
  check('E … после окончания: «Задание возобновлено», без стартового, прогресс цел', n.includes('Заморозка завершилась. Задание возобновлено.') && !n.includes('Получено задание') && E(w,'data.completed.pushups')===50, n); }
{ const w = fresh(`data.isGoalMet=true;`); use(w,'scroll_freeze');
  check('E Заморозка во время Предела: в очереди', E(w,'data.pendingScroll')==='freeze'); }

// ===== F. Скрижаль Пересмотра =====
// v8.1.3: цели дня от Скрижали не меняются (Выносливость для целей запомнена при сбросе дня) — предупреждения нет
{ const w = fresh(`data.stats.sta=30; data.completed={pushups:10};`); check('F Скрижаль (v8.1.3): прогресс есть, задание не выполнено — без предупреждения', warn(w,'tablet_of_reassessment') === ''); }
{ const w = fresh(`data.completed={pushups:10};`); E(w,'data.stats={str:10,agi:10,sta:10,int:10,per:10}'); check('F Скрижаль: очки не вложены — без предупреждения', warn(w,'tablet_of_reassessment') === ''); }

// ===== G. Осколки Предела =====
for (const id of ['shard_limit','shard_limit_double','rune_limit_charged']) {
  let w = fresh();
  check(`G ${id}: до выполнения — предупреждение`, warn(w,id) === 'Преодоление предела будет доступно только после выполнения задания. Неиспользованные попытки исчезнут с началом нового цикла.', warn(w,id));
  w = fresh(); complete(w); const u = use(w,id);
  check(`G ${id}: после выполнения — без предупреждения, хвост в уведомлении`, warn(w,id) === '' && u.notice.endsWith(' Неиспользованные попытки исчезнут с началом нового цикла.'), u.notice);
  w = fresh(`data.activeScroll='freeze'; data.freezeEndTimestamp = Date.now() + 3 * 86400000;`); const uf = use(w,id);
  const acc = { shard_limit: 'Осколок Предела', shard_limit_double: 'Сердце Предела', rune_limit_charged: 'Руну Преодоления Предела' }[id];
  check(`G ${id}: (v6.10.6) во время Заморозки — без предупреждения, отказ, предмет не тратится`, warn(w,id) === '' && !uf.spent && uf.notice === `Использовать ${acc} невозможно, пока действует эффект Свитка Заморозки.`, uf.notice);
}

// ===== H. Окно подтверждения =====
{ const w = fresh(`data.insurance=true; data.insuranceSourceId='rune_protection'; data.consumables={rune_protection_absolute:1};`);
  E(w,`useItem('rune_protection_absolute')`);
  const t = E(w,`document.getElementById('confirmContent').textContent`);
  check('H Предупреждение попадает в окно «ЗАПРОС РЕШЕНИЯ» вторым абзацем', t.includes('Использовать «Руна Абсолютной Защиты»?\n\nРуна Абсолютной Защиты поглотит действие Руны Защиты.'), t); }
{ const w = fresh(`data.consumables={potion_growth:1};`); E(w,`useItem('potion_growth')`);
  const t = E(w,`document.getElementById('confirmContent').textContent`);
  check('H Без предупреждения окно прежнее', t.includes('Использовать «Зелье Роста»?') && !t.includes('\n\n'), t); }


// ===== I. Этап 4: стопка штрафов, возврат, Искупление, Исправление =====
const DAY = 86400000;
// Подменённые часы приложения: сутки проматываются по одной, у каждого дня свой ключ в Летописи.
function clock(w) {
  E(w, `(()=>{ const R = Date; let off = 0; window.__adv = ms => { off += ms; };
    class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
    Date = D; })()`);
}
const nextDay = (w, outcome) => { if (outcome === 'success') complete(w); E(w, `window.__adv(${DAY}); checkMissedDays()`); };
const stack = w => JSON.parse(J(w, 'data.penaltyStack'));
const lastRec = w => { const st = stack(w); return st[st.length - 1]; };
const detail = (w, key) => E(w, `buildDayDetail('${key}', data.history['${key}'], false)`);
const tw = (extra) => { const w = fresh(extra); clock(w); return w; };

// --- стопка ---
{ const w = tw(); E(w, `window.__adv(${3*DAY}); checkMissedDays()`);
  const st = stack(w);
  check('I1 Три пропущенных дня — три записи с разными днями', st.length === 3 && new Set(st.map(r => r.day)).size === 3, J(w,'data.penaltyStack.map(r=>r.day)')); }
{ const w = tw(); nextDay(w,'fail'); nextDay(w,'success'); nextDay(w,'fail');
  check('I2 Успешный день между штрафами — старый штраф остаётся', stack(w).length === 2, stack(w).length); }
{ const w = tw(); nextDay(w,'fail'); const first = lastRec(w).day; for (let i=0;i<20;i++) nextDay(w,'fail');
  const st = stack(w);
  check('I3 21-й штраф вытесняет самый старый (помнит 20)', st.length === 20 && !st.some(r => r.day === first), st.length); }
{ const w = tw(); E(w,'applyPenaltyAction()');
  check('I4 Кнопка штрафа в Длани тоже создаёт запись', stack(w).length === 1); }

// --- доводка возврата ---
{ const w = tw(); nextDay(w,'fail'); const loss = lastRec(w).loss;
  const a = use(w,'potion_restoration'); const b = use(w,'potion_restoration_full');
  check('I5 Зелье 50% → Полное: доводит до 100%', a.spent && b.spent && lastRec(w).returned === loss && b.notice === `Зелье Полного Восстановления использовано. Восстановлено ${loss - Math.floor(loss*0.5)} EXP.`, a.notice + ' | ' + b.notice); }
{ const w = tw(); nextDay(w,'fail'); nextDay(w,'success'); nextDay(w,'fail');
  const [older] = stack(w);
  use(w,'potion_restoration_full'); const c = use(w,'crystal_restoration');
  const st = stack(w);
  check('I6 Полное → Кристалл: Кристалл переходит к более старому штрафу, в уведомлении дата', c.spent && st[0].returned === Math.floor(older.loss*0.7) && c.notice.includes('(штраф за '), c.notice); }
{ const w = tw(); nextDay(w,'fail'); nextDay(w,'fail'); use(w,'potion_restoration_full');
  const p = use(w,'potion_restoration');
  check('I7 Зелье, когда последний штраф уже возвращён: отказ, не тратится, старый не тронут',
    !p.spent && p.notice === 'Использование Зелья Восстановления невозможно: опыт за последний штраф уже возвращён, на более ранние штрафы зелье не действует.' && stack(w)[0].returned === 0, p.notice); }
{ const w = tw(); nextDay(w,'fail'); nextDay(w,'fail'); use(w,'potion_restoration');
  const st = stack(w);
  check('I8 Зелье работает только с последним штрафом', st[1].returned === Math.floor(st[1].loss*0.5) && st[0].returned === 0); }
{ const w = tw(); nextDay(w,'fail'); const loss = lastRec(w).loss; use(w,'potion_restoration'); const f = use(w,'rune_fate_cleansing');
  check('I9 Очищение Судьбы после Зелья доводит до 300%', lastRec(w).returned === loss*3 && f.notice.includes(`восстановлено ${loss*3 - Math.floor(loss*0.5)} EXP`), f.notice); }
{ const w = tw(); const p = use(w,'potion_restoration');
  check('I10 Штрафов нет: «Восстанавливать нечего»', !p.spent && p.notice === 'Использование Зелья Восстановления невозможно: потерь опыта нет.', p.notice); }

// --- Руна Искупления ---
{ const w = tw(`data.totalPenalties=0;`); nextDay(w,'fail'); const key = lastRec(w).day; const cnt = E(w,'data.totalPenalties');
  use(w,'potion_restoration'); const r = use(w,'rune_redemption');
  check('I11 Искупление после Зелья работает, счётчик −1', r.spent && E(w,'data.totalPenalties') === cnt - 1 && lastRec(w).fixedBy === 'redemption', r.notice);
  const d = detail(w, key);
  check('I12 Летопись после Искупления: своя строка, без «Снято штрафом», день засчитан',
    d.includes('Задание не выполнено, штраф отменён (Руна Искупления).') && !d.includes('Снято штрафом') && E(w,`data.history['${key}'].status`) === 'success', d);
  const r2 = use(w,'rune_redemption');
  check('I13 Повторное Искупление: отказ, не тратится', !r2.spent && r2.notice === 'Использование Руны Искупления невозможно: последний штраф уже исправлен.', r2.notice); }
{ const w = tw(); nextDay(w,'fail'); use(w,'rune_cleansing_full'); const cnt = E(w,'data.totalPenalties');
  const r = use(w,'rune_redemption');
  check('I14 Искупление после Руны Полного Очищения (счётчик 0) работает', cnt === 0 && r.spent && lastRec(w).fixedBy === 'redemption' && E(w,'data.totalPenalties') === 0, r.notice); }
{ const w = tw(); const r = use(w,'rune_redemption');
  check('I15 Искупление без штрафов: «штрафов нет»', !r.spent && r.notice === 'Использование Руны Искупления невозможно: штрафов нет.', r.notice); }

// --- Руна Исправления ---
{ const w = tw(`data.consecutiveDays=20; data.bestStreak=20;`); nextDay(w,'fail'); const key = lastRec(w).day; const cnt = E(w,'data.totalPenalties');
  for (let i=0;i<5;i++) nextDay(w,'success');
  const c = use(w,'rune_correction');
  check('I16 20 → штраф → 5 дней → Исправление: серия 26, лучшая 26, счётчик −1',
    E(w,'data.consecutiveDays') === 26 && E(w,'data.bestStreak') === 26 && E(w,'data.totalPenalties') === cnt - 1 && c.notice.includes('серия дней восстановлена: 26'), c.notice);
  const d = detail(w, key);
  check('I17 Летопись после Исправления: «засчитано Руной Исправления», без «Снято штрафом»', d.includes('Задание засчитано Руной Исправления.') && !d.includes('Снято штрафом'), d);
  const c2 = use(w,'rune_correction');
  check('I18 Повторное Исправление: отказ, не тратится', !c2.spent && c2.notice === 'Использование Руны Исправления невозможно: последний штраф уже исправлен.', c2.notice); }
{ const w = tw(`data.consecutiveDays=20; data.bestStreak=20;`);
  nextDay(w,'fail'); for (let i=0;i<3;i++) nextDay(w,'success'); nextDay(w,'fail'); for (let i=0;i<5;i++) nextDay(w,'success');
  use(w,'rune_correction'); const s1 = E(w,'data.consecutiveDays'); use(w,'rune_correction'); const s2 = E(w,'data.consecutiveDays');
  check('I19 Две полосы: Исправление Б → 9, Исправление А → 30', s1 === 9 && s2 === 30, `${s1}, ${s2}`); }
{ const w = tw(`data.consecutiveDays=20; data.bestStreak=20; data.streakShield=true; data.streakShieldSourceId='rune_stability';`);
  nextDay(w,'fail'); const s0 = E(w,'data.consecutiveDays'); use(w,'rune_correction');
  check('I20 Штраф при Руне Стабильности: серия не прерывалась, Исправление даёт +1', s0 === 20 && E(w,'data.consecutiveDays') === 21, `${s0} → ${E(w,'data.consecutiveDays')}`); }
{ const w = tw(`data.consecutiveDays=20; data.bestStreak=20;`); nextDay(w,'fail'); const loss = lastRec(w).loss;
  E(w,'data.completed={pushups:5}'); use(w,'scroll_freeze'); for (let i=0;i<7;i++) nextDay(w,'fail');
  const sBefore = E(w,'data.consecutiveDays'); const expBefore = E(w,'data.exp + 0');
  const c = use(w,'rune_correction');
  check('I21 Заморозка после штрафа: серия не склеивается, возврат и Летопись — да',
    E(w,'data.activeScroll') === null && stack(w).length === 1 && E(w,'data.consecutiveDays') === sBefore && stack(w)[0].returned === loss && stack(w)[0].fixedBy === 'correction'
    && c.notice.endsWith('Восстановление серии дней невозможно: её прервала Заморозка.'), c.notice); }
{ const w = tw(`data.consecutiveDays=20; data.bestStreak=20;`); nextDay(w,'fail'); for (let i=0;i<2;i++) nextDay(w,'success');
  const cnt = E(w,'data.totalPenalties'); use(w,'rune_redemption'); const c = use(w,'rune_correction'); const r = lastRec(w);
  check('I22 Искупление → Исправление: 100%, серия, счётчик уменьшен один раз',
    c.spent && r.returned === r.loss && r.fixedBy === 'correction' && E(w,'data.totalPenalties') === cnt - 1 && E(w,'data.consecutiveDays') === 23, c.notice + ' | ' + J(w,'{s:data.consecutiveDays,p:data.totalPenalties}')); }
{ const w = tw(); nextDay(w,'fail'); use(w,'rune_correction'); const r = use(w,'rune_redemption');
  check('I23 Исправление → Искупление: отказ, не тратится', !r.spent && r.notice === 'Использование Руны Искупления невозможно: последний штраф уже исправлен.', r.notice); }

// --- Договор при Бремени ---
const CW = 'Действует эффект «Бремя Аномалии»: нагрузка и штраф будут выше обычного.';   // v7.2.3
const CQ = 'Свиток вступит в силу со следующим циклом дневного задания.';
{ const w = fresh(`data.curseActiveToday=true;`); check('I24 Договор сразу при действующем Бремени — предупреждение', warn(w,'scroll_contract') === CW); }
{ const w = fresh(`data.pendingCurse=true;`); complete(w); check('I25 Договор в очередь при ожидающем Бремени — строка очереди и «Ожидает эффект…» (v7.2.3)', warn(w,'scroll_contract') === CQ + '\n\nОжидает эффект «Бремя Аномалии»: в следующем цикле нагрузка и штраф будут выше обычного.', warn(w,'scroll_contract')); }
{ const w = fresh(`data.curseActiveToday=true;`); complete(w); check('I26 Договор в очередь, Бремя только сегодня — только строка очереди (v7.2.3)', warn(w,'scroll_contract') === CQ, warn(w,'scroll_contract')); }
{ const w = fresh(`data.curseActiveToday=true; data.activeScroll='transfer';`); check('I27 Другой свиток активен — без предупреждения', warn(w,'scroll_contract') === ''); }
{ const w = fresh(); check('I28 Без Бремени — без предупреждения', warn(w,'scroll_contract') === ''); }

// --- перенос старых данных и импорт ---
{ const legacy = JSON.parse(SEED); delete legacy.penaltyStack; legacy.lastExpLoss = 400; legacy.history = { '2026-09-10': { status: 'penalty', donePercent: 0, expLost: 400 } };
  const saved = SEED; SEED = JSON.stringify(legacy); const w = boot(); SEED = saved;
  const st = JSON.parse(J(w,'data.penaltyStack'));
  check('I29 Старое сохранение: lastExpLoss → одна запись, поле убрано',
    st.length === 1 && st[0].loss === 400 && st[0].day === '2026-09-10' && st[0].streakHandled === true && E(w,"data.lastExpLoss === undefined"), J(w,'data.penaltyStack'));
  E(w,'data.consumables={rune_correction:1}; window.__N=[]'); const s0 = E(w,'data.consecutiveDays'); E(w,"performUseItem('rune_correction')");
  check('I30 … Исправление старой записи: опыт и Летопись, серия не меняется', E(w,'data.consecutiveDays') === s0 && E(w,"data.history['2026-09-10'].fixedBy") === 'correction', E(w,'window.__N.join("|")')); }
{ const w = fresh();
  const legacyBackup = { state: Object.assign(JSON.parse(SEED), { lastExpLoss: 250 }), total: {} };
  delete legacyBackup.state.penaltyStack;
  const clean = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData(${JSON.stringify(legacyBackup)}))`));
  const saved = SEED; SEED = JSON.stringify(clean.state); const w2 = boot(); SEED = saved;
  check('I31 Импорт старого бэкапа: потеря становится записью в стопке', JSON.parse(J(w2,'data.penaltyStack')).length === 1 && JSON.parse(J(w2,'data.penaltyStack'))[0].loss === 250, J(w2,'data.penaltyStack')); }


// ===== J. v6.6.11: «увеличение получаемого» вместо «усиления», кредиты значком (19 согласованных текстов) =====
{ const w = fresh(); const t = [
    ['J10 Зелье Роста', 'potion_growth', 'Зелье Роста использовано. Получаемый опыт увеличен до следующего сброса.'],
    ['J10 Руна Роста', 'rune_growth_charged', 'Руна Роста использована. Получаемый опыт увеличен до следующего сброса.'] ];
  for (const [label, id, exp] of t) { const w1 = fresh(); const u = use(w1, id); check(label, u.notice === exp, u.notice); }
  const w2 = fresh(); const u2 = use(w2, 'crystal_clarity'); check('J10 Кристалл Ясности', u2.notice === 'Кристалл Ясности использован. Получаемый опыт увеличен до следующего сброса.', u2.notice);
  const w3 = fresh(); const u3 = use(w3, 'crystal_impulse'); check('J11 Кристалл Импульса', u3.notice === 'Кристалл Импульса использован. Получаемые опыт и кредиты увеличены до следующего сброса.', u3.notice);
  const w4 = fresh(`data.penaltyStack=[{day:'2026-09-01',loss:300,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`);
  const u4 = use(w4, 'rune_return'); check('J12 Руна Возврата: возврат и увеличение', u4.notice === 'Руна Возврата использована. Потерянный опыт восстановлен, получаемый опыт увеличен до следующего сброса.', u4.notice);
  const w5 = fresh(`data.penaltyStack=[{day:'2026-09-01',loss:300,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false},{day:'2026-09-02',loss:300,returned:300,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`);
  const u5 = use(w5, 'rune_return'); check('J12 Руна Возврата: с датой штрафа', /^Руна Возврата использована\. Потерянный опыт восстановлен, получаемый опыт увеличен до следующего сброса \(штраф за [^)]+\)\.$/.test(u5.notice), u5.notice);
  const w6 = fresh(); const u6 = use(w6, 'rune_return'); check('J13 Руна Возврата: только увеличение', u6.notice === 'Руна Возврата использована. Получаемый опыт увеличен до следующего сброса.', u6.notice);
  const w7 = fresh(`data.expBoostToday=0.55; data.expBoostSourceId='crystal_clarity'; data.penaltyStack=[{day:'2026-09-01',loss:300,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];`);
  const u7 = use(w7, 'rune_return'); check('J Руна Возврата: только возврат (без изменений)', u7.notice === 'Руна Возврата использована. Опыт восстановлен.', u7.notice);
  const w8 = fresh(); E(w8, `window.__N=[]; useCreditBoostItem(0.35, 'Использовано', false, 'crystal_impulse'); useCreditBoostItem(0.35, 'Использовано', false, 'crystal_impulse')`);
  const n8 = JSON.parse(J(w8, 'window.__N'));
  check('J14 общая функция кредитов: успех', n8[0] === 'Использовано. Получаемые кредиты увеличены до следующего сброса.', n8[0]);
  check('J5 общая функция кредитов: отказ', n8[1] === 'Действует более высокое увеличение получаемых кредитов.', n8[1]);
  check('J15 описание Кристалла Импульса', E(w, "getConsumableInfo('crystal_impulse').desc") === 'Увеличивает получаемый опыт на 20% и получаемые кредиты на 40% до следующего сброса.');
  check('J16 описание Руны Возврата', E(w, "getConsumableInfo('rune_return').desc") === 'Полностью восстанавливает опыт от последнего штрафа и увеличивает получаемый опыт на 10% до следующего сброса.');
  // продажа: подтверждение и уведомление — значок вместо «кредитов»
  const w9 = fresh(`data.consumables={rune_protection:2};`);
  E(w9, `sellItem('rune_protection')`);
  const conf = w9.document.getElementById('confirmContent');
  check('J17 подтверждение продажи: значок, без «кредитов»', /^Продать «Руна Защиты» за \d+ \?$/.test(conf.querySelector('.danger-text').textContent.trim()) && !!conf.querySelector('.danger-text .cr-ic') && !conf.textContent.includes('кредит'),
    conf.querySelector('.danger-text').innerHTML);
  E(w9, `window.__N=[]; performSellItem('rune_protection')`);
  const sold = E(w9, 'window.__N[0]');
  check('J18 уведомление о продаже (метка → значок при выводе)', /^Продано: Руна Защиты\. \+\d+ ◈\.$/.test(sold) && E(w9, `creditsHtml(window.__N[0]).includes('cr-ic')`), sold);
  // v8.2.13: цена продажи — 25%, с «Торговцем Врат» — 40%
  {
    const ws = fresh(`data.consumables={rune_protection:3, rune_cleansing:2}; data.credits=0;`);
    const r1 = E(ws, `(()=>{ const c0=data.credits; performSellItem('rune_cleansing'); return data.credits-c0; })()`);
    E(ws, `data.titlesUnlocked.push('Торговец Врат'); data.activeTitle='Торговец Врат'; document.querySelectorAll('[data-consumable-id]').forEach(e => e.remove())`);   // Инвентарь после первой продажи — без вспышки-задержки
    const r2 = E(ws, `(()=>{ const c0=data.credits; performSellItem('rune_protection'); return data.credits-c0; })()`);
    E(ws, `sellItem('rune_protection')`);
    const cf = ws.document.querySelector('#confirmContent .danger-text').textContent.trim();
    const allInt = E(ws, `Object.values(SHOP_CATALOG).every(it => Number.isInteger(it.price*0.25) && Number.isInteger(it.price*0.4))`);
    check('SL1 (v8.2.13) продажа: 25% цены Магазина (Руна Очищения 2200 → 550), с титулом «Торговец Врат» — 40% (Руна Защиты 5000 → 2000), подтверждение с той же суммой, суммы целые у всех товаров',
      r1 === 550 && r2 === 2000 && /^Продать «Руна Защиты» за 2000 \?$/.test(cf) && allInt, JSON.stringify({ r1, r2, cf, allInt }));
    check('SL2 (v8.2.13) описание «Торговца Врат» — 40%', E(ws, 'TITLES_DB["Торговец Врат"].desc') === 'Пятьдесят проданных предметов — излишки обращены в выгоду. Выручка от продажи расходников увеличена до 40% от их стоимости в Магазине.');
    ws.close();
  }
  // v8.2.13: Базальтовая, Ониксовая, Обсидиановая, Тёмного Кварца — без повторов за открытие; Теней — как прежде (повторы возможны)
  {
    const wb = fresh(`data.level=60; data.stats.per=200;`);
    E(wb, `window.openInv = () => {}; window.render = () => {}; window.showNotice = () => {};`);
    const run = (box, n) => E(wb, `(()=>{ let dup=0, multi=0, items=0, key=${box==='box_shadow'?"'key_shadow'":'null'};
      for (let i=0;i<${n};i++){ data.consumables={}; data.keys={}; if (key) data.keys[key]=1; data.boxes={'${box}':1};
        performOpenBox('${box}'); const v=Object.entries(data.consumables).filter(([k])=>k!=='tablet_of_reassessment').map(([,c])=>c);
        items+=v.reduce((a,b)=>a+b,0); if (v.some(c=>c>1)) dup++; if (v.length>1) multi++; }
      return {dup, multi, items}; })()`);
    const R = {};
    for (const b of ['box_basalt','box_onyx','box_obsidian','box_dark_quartz']) R[b] = run(b, 400);
    const sh = run('box_shadow', 200);
    check('BU1 (v8.2.13) Базальтовая, Ониксовая, Обсидиановая, Тёмного Кварца: 400 открытий каждой (Восприятие 200) — ни одного повтора предмета за открытие, по нескольку предметов выпадает',
      Object.values(R).every(r => r.dup === 0 && r.multi > 50), JSON.stringify(R));
    check('BU2 (v8.2.13) Шкатулка Теней не менялась: повторы за открытие по-прежнему возможны', sh.dup > 0, JSON.stringify(sh));
    const cnt = E(wb, `(()=>{ let bad=0; for (let i=0;i<300;i++){ data.consumables={}; data.keys={}; data.boxes={box_dark_quartz:1}; performOpenBox('box_dark_quartz');
      const n=Object.entries(data.consumables).filter(([k])=>k!=='tablet_of_reassessment').reduce((a,[,c])=>a+c,0)+Object.keys(data.keys).length; if (n<2||n>5) bad++; } return bad; })()`);
    check('BU3 (v8.2.13) Тёмного Кварца — число предметов и ключей по-прежнему 2–5', cnt === 0, String(cnt));
    wb.close();
  }
  // сводка сохранения в Архиве
  E(w9, `data.credits=8420; data.consecutiveDays=12; backupModalStep='main'; renderBackupModal()`);
  const sum = [...w9.document.querySelectorAll('.backup-summary')].find(e => e.textContent.startsWith('Уровень'));
  check('J19 сводка Архива: значок, «серия дней N»', !!sum && !!sum.querySelector('.cr-ic') && /· 8420 · .* · серия дней 12$/.test(sum.textContent.replace(/\s+/g, ' ').trim()) && !sum.textContent.includes('кредит') && !sum.textContent.includes('дн.'),
    sum && sum.textContent);
  // экранирование в окне подтверждения
  E(w9, `showConfirm('<b id="evil2">x</b> за 5 ◈?', () => {})`);
  const c2 = w9.document.querySelector('#confirmContent .danger-text');
  check('J экранирование в окне подтверждения прежнее, значок на месте', !w9.document.getElementById('evil2') && c2.textContent.includes('<b id="evil2">x</b>') && !!c2.querySelector('.cr-ic'), c2.innerHTML);
  // не изменились
  check('J «Недостаточно кредитов.» осталось словом', /showNotice\("Недостаточно кредитов\.", 'warn', true\)/.test(html));
  check('J название «Руна Роста» (с v6.8.3, без «(усиленная)»)', E(w, "getConsumableInfo('rune_growth_charged').name") === 'Руна Роста');
  // сквозные проверки по всему коду
  const scripts = html.slice(html.indexOf('<script>'));
  const code = scripts.split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  check('J нигде нет «усиление опыта/кредитов» в текстах', !/[Уу]силени[ея] (опыта|кредитов)/.test(code));
  check('J нигде нет суммы со словом «кредитов»', !/(\$\{[^}]*\}|\d)\s*кредит/.test(code));
}


// ===== K. v6.8.3: переименование рун и осколка, пометка Летописи =====
{ const w = fresh();
  const nm = id => E(w, `getConsumableInfo('${id}').name`);
  const R = { rune_protection_charged:'Руна Надёжной Защиты', rune_growth_charged:'Руна Роста', rune_restoration_charged:'Руна Восстановления', rune_limit_charged:'Руна Преодоления Предела', shard_limit_double:'Сердце Предела',
              rune_protection:'Руна Защиты', rune_protection_absolute:'Руна Абсолютной Защиты', shard_limit:'Осколок Предела' };
  const badN = Object.entries(R).filter(([id, n]) => nm(id) !== n).map(([id]) => id + '=' + nm(id));
  check('K1 новые названия пяти предметов, прежние — у трёх', badN.length === 0, badN.join(', '));
  check('K1b (v9.2.9) уведомление — «Сердце Предела использовано. …»; свечение трёх кристаллов — в их цвет, 70%',
    E(w, "namedUseNotice('shard_limit_double', 'Сердце использовано. +2 использования Преодоления предела сегодня.')") === 'Сердце Предела использовано. +2 использования Преодоления предела сегодня.'
    && E(w, "['crystal_clarity','crystal_restoration','crystal_impulse'].map(i => GLOW_ITEMS[i]).join()") === '#1fd6aeb3,#ff6a24b3,#6a7cffb3' && !html.includes('Осколок Преодоления'));
  check('K2 родительный падеж', E(w, "ITEM_GENITIVE.rune_protection_charged") === 'Руны Надёжной Защиты' && E(w, "ITEM_GENITIVE.rune_growth_charged") === 'Руны Роста');
  const code = html.slice(html.indexOf('<script>')).split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  check('K3 в текстах не осталось «(усиленная)», «(усиленной)», «Двойного Предела»', !/\(усиленн|Двойного Предела/.test(code));
  // Летопись: какая руна предотвратила штраф
  const chron = (src) => { const w2 = fresh(`data.insurance = true; data.insuranceSourceId = '${src}'; ${src === 'rune_protection_absolute' ? "data.streakShield = true; data.streakShieldSourceId = 'rune_protection_absolute';" : ''}`);
    reset(w2); const k = E(w2, 'Object.keys(data.history).sort().pop()'); return [E(w2, `data.history['${k}'].status`), E(w2, `data.history['${k}'].protectedBy || ''`), E(w2, `(() => { const e = data.history['${k}']; return e.status === 'protected' ? (PROTECTING_RUNES.includes(e.protectedBy) ? 'Задание не выполнено, штраф предотвращён (' + getConsumableInfo(e.protectedBy).name + ').' : 'Задание не выполнено, штраф предотвращён.') : ''; })()`)]; };
  const c1 = chron('rune_protection_charged'), c2 = chron('rune_protection_absolute');
  check('K4 Летопись: штраф предотвращён Руной Надёжной Защиты — её название', c1[0] === 'protected' && c1[1] === 'rune_protection_charged', JSON.stringify(c1));
  check('K5 Летопись: штраф предотвращён Руной Абсолютной Защиты — её название', c2[0] === 'protected' && c2[1] === 'rune_protection_absolute', JSON.stringify(c2));
  check('K6 строка дня в Летописи', html.includes("? `Задание не выполнено, штраф предотвращён (${getConsumableInfo(entry.protectedBy).name}).`") && html.includes(": 'Задание не выполнено, штраф предотвращён.';"));
  const clean = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData({ state: Object.assign(JSON.parse(SEED_JSON), { history: {
    '2026-09-01': { status: 'protected', protectedBy: 'rune_protection_charged' }, '2026-09-02': { status: 'protected', protectedBy: 'evil' }, '2026-09-03': { status: 'protected' } } }), total: {} }))`.replace('SEED_JSON', JSON.stringify(SEED))));
  check('K7 бэкап: допустимая руна сохраняется, чужое значение и отсутствие — без поля',
    clean.state.history['2026-09-01'].protectedBy === 'rune_protection_charged' && !('protectedBy' in clean.state.history['2026-09-02']) && !('protectedBy' in clean.state.history['2026-09-03']));
  const w3 = fresh(`data.insurance = true; data.insuranceSourceId = 'rune_protection_charged';`);
  E(w3, `window.__N = []; showNotice = (m) => window.__N.push(m); applyPenaltyAction()`);
  check('K8 Длань: уведомление называет сработавшую руну', E(w3, 'window.__N[0]') === 'Штраф отменён — сработала Руна Надёжной Защиты.', E(w3, 'window.__N[0]'));
}

// ===== F. Свиток Сосредоточения (v7.2.0) =====
{
  const useF = (w, qid) => { E(w, `window.__N=[]; data.consumables.scroll_focus=(data.consumables.scroll_focus||0)+1; performUseItem('scroll_focus')`);
    const win = E(w, `document.getElementById('exerciseChoiceOverlay').style.display==='flex' ? document.getElementById('exerciseChoiceContent').textContent : ''`);
    if (qid && win) E(w, `runExerciseChoice('${qid}')`);
    return { win, notice: E(w,'window.__N.join(" / ")'), spent: E(w, '!data.consumables.scroll_focus') }; };
  const base = (w, qid, b) => E(w, `(() => { const a = data.activeScroll; data.activeScroll = null; const v = getDynamicTarget(${b}, data.dailyTargetLevel, '${qid}'); data.activeScroll = a; return v; })()`);
  const tgt = (w, qid, b) => E(w, `getDynamicTarget(${b}, data.dailyTargetLevel, '${qid}')`);
  const B = { pushups:100, squats:120, pullups:40, press:100, steps:10000 };
  { const w = fresh();
    check('F1 Магазин: 5-й уровень, 2400, описание', E(w, `SHOP_CATALOG.scroll_focus.level===5 && SHOP_CATALOG.scroll_focus.price===2400 && SHOP_CATALOG.scroll_focus.desc==="Повышает цель одного выбранного упражнения дневного задания на 50%. Остальные четыре остаются прежними и обязательны. За полное исполнение — доплата в размере награды за выбранное упражнение. При срыве — обычный штраф, без доплаты."`));
    check('F2 карточка: ранг D, Свиток', E(w, `ITEM_META.scroll_focus.rank==='D' && ITEM_META.scroll_focus.type==='Свиток' && ITEM_META.scroll_focus.usage==='Одноразовое использование'`));
    check('F3 Кодекс: глава и текст, на 25-м уровне открывается при запуске (v9.2.14 — с уведомлением)', E(w, `CODEX_CHAPTERS.scroll_focus.title==='Свиток Сосредоточения' && CODEX_CHAPTERS.scroll_focus.content.startsWith('Свиток Сосредоточения позволяет выбрать одно упражнение') && (scrollChapters(), data.codexUnlocked.includes('scroll_focus'))`));
    check('F4 шкатулки Оникса, Обсидиана, Тёмного Кварца — рядом со свитками', E(w, `['box_onyx','box_obsidian','box_dark_quartz'].every(b => BOX_LOOT_POOLS[b].includes('scroll_focus')) && Object.keys(BOX_LOOT_POOLS).filter(b => BOX_LOOT_POOLS[b].includes('scroll_focus')).length===3`));
    check('F5 иконки на месте (обычная и маленькая), в кэше воркера', ['items/scroll_focus','items-s/scroll_focus','items-s/mag_seal_focus'].every(n => fs.existsSync(path.join(__dirname,'..','icons',n+'.png')) && fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf-8').includes(`./icons/${n}.png`)));   // v9.2.0: большой картинки печати нет — рисует seals/
  }
  { const w = fresh();
    const r = useF(w, null);
    const btns = E(w, `Array.from(document.querySelectorAll('#exerciseChoiceContent button')).map(b=>b.textContent).join('|')`);
    check('F6 окно выбора: вопрос, пять упражнений, без предупреждения', r.win.includes('Какое упражнение усилить?') && btns === 'Отжимания|Приседания|Подтягивания|Пресс|Бег (шаги)|Отмена' && !r.win.includes('Бремя'), r.win + ' ' + btns);
    E(w, 'closeExerciseChoiceModal()');
    check('F7 отмена выбора — свиток не тратится', E(w, 'data.consumables.scroll_focus===1 && !data.activeScroll'));
  }
  { const w = fresh('data.curseActiveToday=true;'); const r = useF(w, null);
    check('F8 предупреждение о Бремени (действует)', r.win.includes('Действует эффект «Бремя Аномалии»: цель выбранного упражнения вырастет ещё на 40%.') && !r.win.includes('вступит в силу'), r.win); }
  { const w = fresh("data.pendingCurse=true; data.completed={pushups:9999};"); const r = useF(w, null);
    check('F9 очередь и ожидающее Бремя — две строки по порядку (v7.2.3)', (() => { const a = r.win.indexOf('Свиток вступит в силу со следующим циклом дневного задания.'), b = r.win.indexOf('Ожидает эффект «Бремя Аномалии»: в следующем цикле цель выбранного упражнения вырастет ещё на 40%.'); return a >= 0 && b > a; })(), r.win); }
  { const w = fresh('data.pendingCurse=true;'); const r = useF(w, null);
    check('F10 ожидающее Бремя при включении сразу — без предупреждения', !r.win.includes('Бремя'), r.win); }
  // включение сразу
  { const w = fresh(); const b = base(w,'pullups',40); const r = useF(w, 'pullups');
    check('F11 сразу: свиток действует, упражнение выбрано, списан', r.spent && E(w, `data.activeScroll==='focus' && data.focusExerciseId==='pullups' && !data.pendingScroll`));
    check('F12 уведомление', r.notice === 'Подтягивания — цель повышена на 50%. Награда — за полное исполнение.', r.notice);
    check('F13 цель выбранного ×1,5, остальные прежние', tgt(w,'pullups',40) === Math.floor(b*1.5) && ['pushups','squats','press','steps'].every(q => tgt(w,q,B[q]) === base(w,q,B[q])), tgt(w,'pullups',40)+' / '+b);
    E(w,'render()');
    check('F14 подсветка свитка — только у выбранного упражнения', E(w, `document.getElementById('pullups').classList.contains('scroll-tinted') && !['pushups','squats','press','steps'].some(q=>document.getElementById(q).classList.contains('scroll-tinted'))`));
    check('F15 полоска выбранного — в цвет свитка', E(w, `document.querySelector('.quest-item[data-id="pullups"] .qbar-fill').classList.contains('scroll-tinted') && !document.querySelector('.quest-item[data-id="press"] .qbar-fill').classList.contains('scroll-tinted')`));
    const eff = JSON.parse(J(w, `getActiveEffects().filter(e=>e.name.startsWith('Свиток Сосредоточения'))`));
    check('F16 панель: «Свиток Сосредоточения», печать, текст', eff.length===1 && eff[0].icon==='icons/items/mag_seal_focus.png' && eff[0].spinning && eff[0].text==='Цель упражнения «Подтягивания» повышена на 50%. Остальные четыре — без изменений. За полное исполнение — доплата в размере награды за это упражнение.', JSON.stringify(eff));
  }
  // в очередь
  { const w = fresh(); E(w, `data.completed.pushups = getDynamicTarget(100, data.dailyTargetLevel, 'pushups')`);
    const b = base(w,'squats',120); const r = useF(w, 'squats');
    check('F17 упражнение закрыто — в очередь, уведомление', r.spent && E(w, `data.pendingScroll==='focus' && !data.activeScroll && data.focusExerciseId==='squats'`) && r.notice === 'Свиток вступит в силу со следующим циклом дневного задания. Выбрано: Приседания.', r.notice);
    check('F18 сегодня цели не меняются', tgt(w,'squats',120) === b);
    const eff = JSON.parse(J(w, `getActiveEffects().filter(e=>e.name.startsWith('Свиток Сосредоточения'))`));
    check('F19 панель: «(ожидает)», искра, текст', eff.length===1 && eff[0].name==='Свиток Сосредоточения (ожидает)' && eff[0].isPending && eff[0].sparkCount===1 && eff[0].text==='Вступит в силу со следующим дневным заданием — цель упражнения «Приседания» вырастет на 50%, а за полное исполнение будет доплата.', JSON.stringify(eff));
    reset(w);
    check('F20 после сброса — действует на выбранное упражнение', E(w, `data.activeScroll==='focus' && data.focusExerciseId==='squats'`) && tgt(w,'squats',120) === Math.floor(base(w,'squats',120)*1.5));
  }
  { const w = fresh('data.isGoalMet=true;'); const r = useF(w, 'press');
    check('F21 Предел начат — в очередь', E(w, `data.pendingScroll==='focus'`), r.notice); }
  // отказы
  { const w = fresh("data.activeScroll='contract';"); const r = useF(w, 'press');
    check('F22 при другом свитке — отказ, не тратится, окна нет', !r.win && !r.spent && r.notice === 'Использование Свитка Сосредоточения невозможно: действует эффект Свитка Договора.', r.notice); }
  { const w = fresh("data.activeScroll='freeze'; data.freezeEndTimestamp=Date.now()+86400000;"); const r = useF(w, 'press');
    check('F23 при Заморозке — отказ', !r.spent && r.notice === 'Использование Свитка Сосредоточения невозможно: действует эффект Свитка Заморозки.', r.notice); }
  { const w = fresh("data.pendingScroll='veil'; data.completed.pushups=9999;"); const r = useF(w, 'press');
    check('F24 ждёт Пелена, свиток ушёл бы в очередь — отказ', !r.spent && r.notice === E(w,"VEIL_TEXTS.scrollBlocked('Свитка Сосредоточения')"), r.notice); }
  { const w = fresh("data.pendingScroll='veil';"); const r = useF(w, 'press');
    check('F25 ждёт Пелена, день не начат — включается сразу', r.spent && E(w, `data.activeScroll==='focus' && data.pendingScroll==='veil'`)); }
  // доплата
  { const w = fresh('data.exp=0;'); useF(w, 'pullups');
    const expR = E(w, `getDynamicExp(120, data.level, 'pullups')`); const credR = 60;
    const c0 = E(w, 'data.credits');
    E(w, 'window.__N=[]'); complete(w);
    const n = E(w, 'window.__N.join(" / ")');
    check('F26 день выполнен — доплата и уведомление', n.includes(`Условие Свитка Сосредоточения исполнено. Система повторно начисляет награду за упражнение «Подтягивания»: +${expR} EXP и +${credR} ◈.`), n);
    check('F27 кредиты: за день + доплата', E(w, 'data.credits') - c0 === E(w, 'data.creditsGainedToday') + credR, (E(w,'data.credits')-c0) + ' / ' + E(w,'data.creditsGainedToday'));
    check('F28 свиток действует до сброса, доплата один раз', E(w, `data.activeScroll==='focus' && data.focusRewardExp===0`));
    E(w, `document.getElementById('limitBreakBtn').disabled=false; document.getElementById('limitBreakBtn').click()`);
    E(w, `(() => { const b = document.querySelector('#confirmOverlay .confirm-btn-continue'); if (b && document.getElementById('confirmOverlay').style.display==='flex') b.click(); })()`);
    const lb = E(w, 'data.isGoalMet && data.limitBreakRoundPending');
    check('F29 Предел: выбранное упражнение снова +50%', lb && tgt(w,'pullups',40) === Math.floor(base(w,'pullups',40)*1.5), String(lb));
    E(w, 'window.__N=[]'); complete(w);
    check('F30 раунд Предела — без повторной доплаты', !E(w, 'window.__N.join(" ")').includes('Сосредоточения'));
    reset(w);
    check('F31 сброс снимает свиток', E(w, `!data.activeScroll && data.focusExerciseId===null`));
  }
  { const w = fresh(); useF(w, 'steps'); E(w, 'window.__N=[]');
    const st = failDayStatus(w);
    check('F32 провал — обычный штраф, без доплаты, свиток снят', st === 'penalty' && !E(w,'window.__N.join(" ")').includes('Сосредоточения') && E(w, `!data.activeScroll && data.focusExerciseId===null`), st); }
  { const w = fresh('data.curseActiveToday=true;'); useF(w, 'pullups');
    const raw = E(w, `Math.floor(40 * getTargetGrowthMultiplier(data.dailyTargetLevel) * (1 + Math.min(0.2, Math.max(0, (data.dailyTargetSta || 10) - 10) * 0.0005)) + 1e-9)`);   // v8.1.3
    check('F33 Бремя: ×1,4 и поверх ×1,5', tgt(w,'pullups',40) === Math.floor(Math.ceil(raw*1.4)*1.5), tgt(w,'pullups',40) + ' / ' + raw); }
  // руны
  { const w = fresh(); useF(w, 'press');
    const a = use(w, 'rune_protection'); check('F34 Руна Защиты — отказ', !a.spent && a.notice === 'Активен Свиток Сосредоточения. Его условия не допускают обычной защиты от штрафа до следующего цикла.', a.notice);
    const b = use(w, 'rune_freedom'); check('F35 Руна Освобождения — отказ', !b.spent && b.notice === 'Активен Свиток Сосредоточения. Его условия не допускают снижения нагрузки Руной Освобождения. Руну можно будет использовать после выполнения дневного задания.', b.notice);
    const c = use(w, 'rune_burden_release'); check('F36 Руна Снятия Бремени — отказ', !c.spent && c.notice === 'Активен Свиток Сосредоточения. Его условия не допускают снижения нагрузки Руной Снятия Бремени. Руну можно будет использовать после выполнения дневного задания.', c.notice);
    const d = use(w, 'rune_protection_charged'); check('F37 Руна Надёжной Защиты — отказ', !d.spent, d.notice);
    const e = use(w, 'rune_protection_absolute'); check('F38 Руна Абсолютной Защиты — действует', e.spent && E(w, `data.insuranceSourceId==='rune_protection_absolute'`), e.notice);
    complete(w);
    use(w, 'rune_freedom'); await sleep(700);   // карточка руны в Инвентаре — действие после вспышки (0,6 с)
    const fN = E(w, 'window.__N.filter(m => !/^Записано в Кодекс/.test(m)).join(" / ")');   // v8.2.15: запись Кодекса о титуле (серия 20 → «Целеустремлённый») — не про руну
    check('F39 после выполнения дня руна нагрузки доступна', fN === 'Руна Освобождения использована. Нагрузка на сегодня снижена.' && E(w, `data.targetDiscountSourceId==='rune_freedom'`), fN);
  }
  { const w = fresh(); use(w, 'rune_burden_release'); useF(w, 'pullups');
    const nd = (q, bb) => E(w, `(() => { const a = data.targetDiscountToday; data.targetDiscountToday = false; data.activeScroll = null; const v = getDynamicTarget(${bb}, data.dailyTargetLevel, '${q}'); data.targetDiscountToday = a; data.activeScroll = 'focus'; return v; })()`);
    check('F40 руна нагрузки, включённая до свитка, спит (цель без скидки)', E(w, 'isLoadRuneOnHold()') && tgt(w,'pullups',40) === Math.floor(nd('pullups',40)*1.5) && tgt(w,'press',100) === nd('press',100), tgt(w,'pullups',40) + ' / ' + nd('pullups',40));
    const eff = JSON.parse(J(w, `getActiveEffects().filter(e=>e.name.startsWith('Руна Снятия Бремени'))`));
    check('F41 панель: «приостановлено до окончания действия Свитка Сосредоточения»', eff.length===1 && eff[0].text === 'Действие руны приостановлено до окончания действия Свитка Сосредоточения.', JSON.stringify(eff));
    reset(w);
    check('F42 провал — спящая руна нагрузки переживает цикл', E(w, `data.targetDiscountSourceId==='rune_burden_release'`)); }
  { const w = fresh(); use(w, 'rune_protection'); useF(w, 'press');
    const st = failDayStatus(w);
    check('F43 Руна Защиты спит: провал — полный штраф, руна осталась', st === 'penalty' && E(w, `data.insurance && data.insuranceSourceId==='rune_protection'`), st); }
  { const w = fresh(); use(w, 'rune_protection'); useF(w, 'press'); complete(w);
    const eff = JSON.parse(J(w, `getActiveEffects().filter(e=>e.name.startsWith('Руна Защиты'))`));
    check('F44 день выполнен — Руна Защиты ждёт следующего цикла', E(w, `data.insurance && data.insuranceHoldScroll==='focus'`) && eff.length===1 && eff[0].text === 'Действие руны приостановлено Свитком Сосредоточения до следующего цикла.', JSON.stringify(eff));
    reset(w);
    check('F45 … и действует в следующем цикле', E(w, `data.insurance && getInsuranceHoldScroll()===null`)); }
  // данные
  { const w = fresh();
    const clean = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData({ state: Object.assign(JSON.parse(SEED_JSON), { focusExerciseId: 'squats', focusRewardExp: 50, insuranceHoldScroll: 'focus' }), total: {} }))`.replace('SEED_JSON', JSON.stringify(SEED))));
    const bad = JSON.parse(E(w, `JSON.stringify(sanitizeImportedData({ state: Object.assign(JSON.parse(SEED_JSON), { focusExerciseId: 'evil', focusRewardExp: -5 }), total: {} }))`.replace('SEED_JSON', JSON.stringify(SEED))));
    check('F46 бэкап: поля свитка сохраняются, мусор отбрасывается', clean.state.focusExerciseId==='squats' && clean.state.focusRewardExp===50 && clean.state.insuranceHoldScroll==='focus' && bad.state.focusExerciseId===null && bad.state.focusRewardExp===0, JSON.stringify([clean.state.focusExerciseId, bad.state.focusExerciseId, bad.state.focusRewardExp]));
  }
  { const old = JSON.parse(SEED); delete old.focusExerciseId; old.activeScroll = 'focus';
    const keep = SEED; SEED = JSON.stringify(old); const w = boot(); SEED = keep;
    check('F47 старое сохранение: поля по умолчанию, свиток без упражнения снят', E(w, `data.focusExerciseId===null && data.activeScroll===null && data.focusRewardExp===0`)); }
  { const w = fresh(); E(w, `data.level=6; data.consumables={}`); E(w, 'openInv()');
    check('F48 Инвентарь: в разделе «Свитки»', (() => { E(w, `data.consumables.scroll_focus=1; openInv()`); return E(w, `(() => { const t = document.getElementById('invContent') ? document.getElementById('invContent').innerHTML : document.body.innerHTML; const i = t.indexOf('Свиток Сосредоточения'); const sc = t.lastIndexOf('Свитки', i); const rs = t.lastIndexOf('Расходники', i); return i > 0 && sc > rs; })()`); })()); }
}

// ===== AB. v7.2.5: Абсолютная Защита под Бременем не «подавлена» в панели =====
{
  const prot = w => JSON.parse(J(w, `getActiveEffects().filter(e=>/Защит|Стабильн/.test(e.name)).map(e=>({n:e.name,t:e.text,s:!!e.isSuppressed}))`));
  const abs = l => l.find(e => e.n.startsWith('Руна Абсолютной Защиты'));
  const F = "data.activeScroll='focus'; data.focusExerciseId='pullups';";
  const cases = [
    ['AB1 Стабильность → Абсолютная, Бремя', `data.curseActiveToday=true;`, ['rune_stability','rune_protection_absolute']],
    ['AB2 то же + Свиток Сосредоточения', `data.curseActiveToday=true; ${F}`, ['rune_stability','rune_protection_absolute']],
    ['AB3 щит серии без источника (старое сохранение) + Абсолютная, Бремя + Сосредоточение', `data.curseActiveToday=true; data.streakShield=true; data.streakShieldSourceId=null; ${F}`, ['rune_protection_absolute']],
  ];
  for (const [n, extra, items] of cases) {
    const w = fresh(extra); items.forEach(id => use(w, id)); const l = prot(w); const a = abs(l);
    check(n + ': Абсолютная без «(подавлена)», с обычным описанием', a && a.n === 'Руна Абсолютной Защиты' && !a.s && !/подавляет/.test(a.t), JSON.stringify(l));
    check(n + ': Руна Стабильности в панели', l.some(e => e.n === 'Руна Стабильности'), JSON.stringify(l));
    check(n + ': провал — штрафа нет (день «защищён»)', failDayStatus(w) === 'protected');
  }
  { const w = fresh(`data.curseActiveToday=true; ${F}`); use(w, 'rune_protection_absolute'); const l = prot(w);
    check('AB4 только Абсолютная, Бремя + Сосредоточение: одна иконка без пометки', l.length === 1 && l[0].n === 'Руна Абсолютной Защиты' && !l[0].s, JSON.stringify(l)); }
  for (const id of ['rune_protection','rune_protection_charged']) {
    const w = fresh(setIns(id) + ' data.curseActiveToday=true;'); const a = prot(w).find(e => e.n.includes(NAME[id]));
    check(`AB5 ${NAME[id]} под Бременем — по-прежнему «(подавлена)»`, a && a.n === NAME[id] + ' (подавлена)' && a.s, JSON.stringify(a));
  }
}

// ===== AN. v8.1.1: открытие Шкатулки Аномалии — ожидание, бросок, резонанс с эффектом, уведомления после =====
{
  const prep = (w, roll) => E(w, `window.__S = []; const __ps = playSound; playSound = n => { window.__S.push(n); };
    window.__V = []; navigator.vibrate = p => { window.__V.push(JSON.stringify(p)); return true; };
    const __q = [${roll}], __r = Math.random; Math.random = () => __q.length ? __q.shift() : __r();
    data.boxes = { box_anomaly: 2 }; data.pendingCurse = false; data.curseActiveToday = false; saveData(); openInv();`);
  { const w = fresh(); prep(w, '0.9, 0.5');
    E(w, "window.__clk = 0; const n = document.createElement('div'); n.className = 'sys-notice'; n.addEventListener('click', () => { window.__clk++; n.remove(); }); document.body.appendChild(n);");
    E(w, 'window.__N = []; performOpenAnomalyBox(); performOpenAnomalyBox();');
    await sleep(800);
    check('AN1 до броска (0,8 с): шкатулка не потрачена, уведомлений нет, нажатия закрыты, очередь ждёт', E(w, "data.boxes.box_anomaly") === 2 && E(w, 'window.__N.length') === 0 && !!E(w, "document.querySelector('.anom-block')") && E(w, 'sealBusyUntil') > Date.now());
    check('AN2 висящее уведомление закрыто в момент открытия', E(w, 'window.__clk') === 1);
    check('AN3 голубая вспышка карточки — во время ожидания', E(w, "!!document.querySelector('[data-box-id=\"box_anomaly\"].item-flash')"));
    await sleep(1100);
    check('AN4 удачный исход после ожидания 1,6 с: одна шкатулка (повторное нажатие не сработало), предмет, уведомление, без звука проклятия и вибрации',
      E(w, "data.boxes.box_anomaly") === 1 && /^Получен предмет: /.test(E(w, 'window.__N.join(" / ")')) && !E(w, 'data.pendingCurse') && E(w, 'window.__S[0]') === 'anomalyBless' && !E(w, 'window.__S.includes("anomalyCurse")') && E(w, 'window.__V.length') === 0, J(w, '[window.__N, window.__S, data.boxes]'));
    check('AN5 после удачного исхода — нажатия и очередь свободны', !E(w, "document.querySelector('.anom-block')") && E(w, 'sealBusyUntil') === 0);
  }
  { const w = fresh(); prep(w, '0.1');
    E(w, 'window.__N = []; performOpenAnomalyBox();'); await sleep(1900);
    check('AN6 резонанс: в момент броска — Бремя записано и сохранено, звук проклятия и вибрация 200 · 80 · 300, уведомления ещё нет',
      E(w, 'data.pendingCurse') === true && JSON.parse(E(w, "localStorage.getItem('sl_daily_v5_5_0')")).pendingCurse === true && E(w, "data.boxes.box_anomaly") === 1
      && J(w, 'window.__S') === '["anomalyCurse"]' && J(w, 'window.__V') === '["[200,80,300]"]' && E(w, 'window.__N.length') === 0, J(w, '[window.__S, window.__V, window.__N]'));
    await sleep(1500);   // v8.2.8: середина эффекта (≈3,4 с из ≈6,3), а не за 0,9 с до конца — таймеры jsdom под нагрузкой запаздывают
    check('AN7 во время эффекта (≈3,4 с) уведомления нет, нажатия закрыты', E(w, 'window.__N.length') === 0 && !!E(w, "document.querySelector('.anom-block')"));
    for (let i = 0; i < 100 && E(w, 'anomBusy'); i++) await sleep(100);   // v8.2.8: ждать конца эффекта (до 10 с), а не фиксированные 1,4 с — таймеры jsdom под нагрузкой запаздывают
    await sleep(100);
    const n = E(w, 'window.__N.join(" / ")');
    check('AN8 после эффекта и паузы 1 с — уведомление о Бремени (текст прежний), звук проклятия один раз, глава Кодекса',
      /Шкатулка Аномалии открыта\. Возникший резонанс исказил расчёты Системы\. Действует эффект «Бремя Аномалии»: задание следующего цикла/.test(n) && J(w, 'window.__S.filter(x => x === "anomalyCurse")') === '["anomalyCurse"]' && E(w, "data.codexUnlocked.includes('anomaly_burden')"), n);
    check('AN9 после резонанса — слоёв эффекта нет, нажатия и очередь свободны', E(w, "document.querySelectorAll('.anom-fx').length") === 0 && !E(w, "document.querySelector('.anom-block')") && E(w, 'sealBusyUntil') === 0);
    E(w, 'window.__N = []; openAnomalyBox();');
    { E(w, 'data.pendingScroll = "contract"; render();');   // v8.2.16: искры ожидающего Бремени — красные, у свитка — голубые
      const rings = J(w, `[...document.querySelectorAll('#effectsRow .effect-icon-btn')].map(b => { const r = b.querySelector('.spark-ring-wrap'); const img = b.querySelector('img'); return r ? (/anomaly_burden/.test(img.getAttribute('src')) ? 'curse:' : 'other:') + (r.classList.contains('spark-red') ? 'red' : 'blue') : null; }).filter(Boolean)`);
      const css = [...w.document.querySelectorAll('style')].map(x => x.textContent).join('\n');
      check('SR1 ожидающее Бремя — красные искры (класс spark-red и правило #ff5555), ожидающий свиток — голубые', /"curse:red"/.test(rings) && /"other:blue"/.test(rings) && !/"other:red"/.test(rings)
        && /\.spark-ring-wrap\.spark-red \.head \{[^}]*background: #ff5555/.test(css) && /\.spark-ring-wrap\.spark-red \.trail \{[^}]*#ff5555/.test(css), rings);
      E(w, 'data.pendingScroll = null; render();'); }
    check('AN10 под ожидающим Бременем открыть нельзя — прежний отказ', /Открытие Шкатулки Аномалии заблокировано/.test(E(w, 'window.__N.join(" / ")')) && !E(w, "document.querySelector('.anom-block')"));
  }
}

console.log(results.join('\n'));
const nFail = results.filter(r => r.startsWith('FAIL')).length;
console.log(`\nИтого: ${results.length - nFail} OK, ${nFail} FAIL`);
process.exit(nFail ? 1 : 0);
})();
