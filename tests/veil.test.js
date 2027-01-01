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
// одно упражнение выполнено (отжимания)
const complete1 = w => E(w, "data.completed.pushups = getDynamicTarget(100, data.dailyTargetLevel, 'pushups'); render();");
const J = (w, c) => E(w, `JSON.stringify(${c})`);
const fullLoss = w => E(w, `Math.floor(getExpToNext(data.level)*Math.max(0.05,0.20+Math.floor(data.level/10)*0.01-Math.max(0,data.stats.str-10)*0.0015)*[1,1.5,2,2.5,3,3.5,4,4.5,5][Math.min(8,data.penaltyStreak||0)]*(data.curseActiveToday?3:1)*(isArtifactEquipped("amulet_will")?0.85:1)+1e-6)`);

const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i !== undefined && !c ? '  → ' + i : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const N = w => E(w, 'window.__N.join(" / ")');
// бусина: «потрачена» — если стало на одну меньше (без подкладывания лишней)
const useB = w => { let b = E(w, 'data.consumables.bone_bead || 0'); if (!b) { E(w, 'data.consumables.bone_bead = 1'); b = 1; }
  E(w, "window.__N = []; flashThenRun = (sel, fn) => fn(); performUseItem('bone_bead')"); return { notice: N(w), spent: E(w, 'data.consumables.bone_bead || 0') === b - 1 }; };
const lastDay = w => { const k = Object.keys(E(w, 'data.history')).sort().pop(); return E(w, `data.history['${k}'].status`); };
(async () => {
// ===== v6.10.0 / v6.10.2: Колокол Спокойствия и «Пелена покоя» =====
// --- предмет и тексты ---
{ const w = fresh();
  check('B1 предмет: название, ранг E, тип, не продаётся и не выпадает из шкатулок',
    E(w, "getConsumableInfo('bone_bead').name") === 'Колокол Спокойствия' && E(w, "ITEM_META.bone_bead.rank") === 'E' && E(w, "ITEM_META.bone_bead.type") === 'Особый расходный предмет'
    && E(w, "!SHOP_CATALOG.bone_bead") && !require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8').match(/"box_[a-z_]+": \[[^\]]*bone_bead/));
  check('B2 описание (v6.10.2)', E(w, "getConsumableInfo('bone_bead').desc") === 'Следующий цикл проходит без задания: наград и штрафа нет, серия дней не прерывается и не растёт. Может быть получен за выполненное дневное задание.');
  const pv = E(w, "itemPreviewText('bone_bead')");
  check('B3 превью: «Одноразовое использование», без строки перерыва', pv.includes('Применение: Одноразовое использование') && !pv.includes('Перерыв') && pv.includes('Эффект: Следующий цикл проходит без задания'), pv);
  const fw = J(w, "[1,14,22,24,38,101].map(h => formatWaitRu(h * 3600000))");
  check('B5 формат ожидания: часы до суток, дальше дни и часы', fw === JSON.stringify(['1 час', '14 часов', '22 часа', '1 день', '1 день и 14 часов', '4 дня и 5 часов']), fw);
  check('B7 глава Кодекса (v9.2.16)', E(w, "CODEX_CHAPTERS.bone_bead.content") === 'Колокол Спокойствия — особый предмет, который Игрок может получить за выполненное дневное задание. Его звон накладывает на следующий дневной цикл Пелену покоя: в этот день Система не назначает упражнений, не выдаёт наград и не начисляет штраф, а серия не прерывается и не растёт — Игрок может восстановить силы. Чем дальше путь Игрока, тем реже такие колокола можно будет найти.');
  check('B7a панель: описания «действует» и «ожидает» (v6.10.2)', E(w, 'VEIL_TEXTS.descActive') === 'Действует эффект «Пелена покоя»: задание не назначено, наград и штрафа нет, серия дней не прерывается и не растёт.'
    && E(w, 'VEIL_TEXTS.descPending') === 'Эффект «Пелена покоя» наступит с началом следующего цикла: задания не будет, наград и штрафа нет, серия дней не прерывается и не растёт.'); }
// --- получение: порог по рангу, «подряд без штрафа» ---
{ const w = fresh();
  const need = J(w, `(() => { const r = []; for (const lv of [1, 39, 40, 49, 50, 79, 80, 99, 100, 140]) { data.level = lv; data.beadStreak = 0; data.consumables.bone_bead = 0; data.activeScroll = null; let n = 1; while (!grantBoneBead()) n++; r.push(n); } return r; })()`);
  check('C1 порог (v7.6.0): до 49-го уровня каждый день, с 50-го — каждый 2-й', need === '[1,1,1,1,2,2,2,2,2,2]', need); }
{ const w = fresh("data.level = 1; data.codexUnlocked = data.codexUnlocked.filter(c => c !== 'bone_bead'); data.consumables.bone_bead = 0; data.beadStreak = 0; render();");
  complete(w); await sleep(4700);
  check('C2 E–B: бусина за выполненный день, уведомление, глава Кодекса', E(w, 'data.consumables.bone_bead') === 1 && N(w).includes('Получен предмет: Колокол Спокойствия') && E(w, "data.codexUnlocked.includes('bone_bead')") && E(w, 'data.beadStreak') === 0, N(w)); }
{ const w = fresh('data.level = 55; data.consumables.bone_bead = 0; data.beadStreak = 0;');
  complete(w); const a1 = E(w, 'data.consumables.bone_bead'), s1 = E(w, 'data.beadStreak'); reset(w);
  complete(w); const a2 = E(w, 'data.consumables.bone_bead');
  check('C3 50-й уровень и выше (v7.6.0): за первый день нет, за второй подряд — есть', a1 === 0 && s1 === 1 && a2 === 1 && E(w, 'data.beadStreak') === 0, `${a1}/${s1}/${a2}`); }
{ const w = fresh('data.level = 55; data.consumables.bone_bead = 0; data.beadStreak = 0;');
  complete(w); reset(w); reset(w);
  check('C4 штраф обнуляет счётчик', lastDay(w) === 'penalty' && E(w, 'data.beadStreak') === 0); }
{ const w = fresh("data.level = 55; data.consumables.bone_bead = 0; data.beadStreak = 0;");
  complete(w); reset(w); E(w, "data.insurance = true; data.insuranceSourceId = 'rune_protection_charged'"); reset(w);
  check('C5 срыв, прикрытый руной, тоже обнуляет', lastDay(w) === 'protected' && E(w, 'data.beadStreak') === 0); }
{ const w = fresh("data.level = 55; data.consumables.bone_bead = 1; data.beadStreak = 0;");
  complete(w); useB(w); reset(w); const s0 = E(w, 'data.beadStreak');
  reset(w); const sAfterVeil = E(w, 'data.beadStreak');
  complete(w);
  check('C6 Пелена (не снята) счётчик не трогает: путь к бусине продолжается', s0 === 1 && sAfterVeil === 1 && lastDay(w) === 'veil' && E(w, 'data.consumables.bone_bead') === 1 && E(w, 'data.beadStreak') === 0, `${s0}/${sAfterVeil}`); }
{ const w = fresh("data.level = 55; data.consumables.bone_bead = 1; data.beadStreak = 0;");
  complete(w); useB(w); reset(w); await sleep(3200); E(w, 'liftVeil()'); await sleep(4800);
  const before = E(w, 'data.consumables.bone_bead'); complete(w); await sleep(4700);
  check('C7 снятая и выполненная Пелена: шага нет, бусины нет', E(w, 'data.beadStreak') === 1 && E(w, 'data.consumables.bone_bead') === before, `${E(w, 'data.beadStreak')}`);
  const exp = E(w, 'data.exp'); reset(w);
  check('C7a … и день — успех, серия +1', lastDay(w) === 'success'); }
{ const w = fresh("data.level = 55; data.consumables.bone_bead = 1; data.beadStreak = 0;");
  complete(w); useB(w); reset(w); await sleep(3200); E(w, 'liftVeil()'); await sleep(4800); reset(w);
  check('C8 снятая и не выполненная Пелена: без штрафа и без сброса счётчика', lastDay(w) === 'veil' && E(w, 'data.beadStreak') === 1); }
{ const w = fresh("data.level = 55; data.consumables.bone_bead = 0; data.beadStreak = 0;");
  complete(w); reset(w);
  E(w, "data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 3 * 86400000; data.freezeStartTimestamp = Date.now();"); reset(w); reset(w);
  check('C9 Заморозка счётчик не трогает', E(w, 'data.beadStreak') === 1); }
{ const w = fresh("data.level = 1; data.consumables.bone_bead = 3; data.beadStreak = 0;"); complete(w); await sleep(4700);
  check('C10 запас полный: бусины нет, счётчик всё равно заново, без уведомления', E(w, 'data.consumables.bone_bead') === 3 && E(w, 'data.beadStreak') === 0 && !N(w).includes('Колокол Спокойствия')); }
{ const w = fresh("data.level = 55; data.consumables.bone_bead = 0; data.beadStreak = 0;");
  complete(w); reset(w); reset(w); const s0 = E(w, 'data.beadStreak');
  E(w, "data.consumables.rune_correction = 1"); use(w, 'rune_correction');
  check('C11 исправление дня руной счётчик не возвращает', s0 === 0 && E(w, 'data.beadStreak') === 0 && lastDay(w) === 'success'); }
// v8.2.15: отказы — «Использование … невозможно: …»
const VBF = g => `Использование Свитка ${g} невозможно: с началом следующего цикла наступит эффект «Пелена покоя».`;
const SG = { scroll_contract: 'Свитка Договора', scroll_renunciation: 'Свитка Отречения', scroll_transfer: 'Свитка Переноса', scroll_freeze: 'Свитка Заморозки' };
// --- использование ---
{ const w = fresh('data.consumables.bone_bead = 1;'); const u = useB(w);
  check('U1 использование: ожидает следующего цикла, текст, бусина потрачена', E(w, 'data.pendingScroll') === 'veil' && u.spent && u.notice === 'Колокол Спокойствия использован. Пелена покоя наступит с началом следующего цикла.', u.notice);
  const r = [["data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 1e8;", 'Использование Колокола Спокойствия невозможно: действует эффект Свитка Заморозки.'],
    ['data.pendingCurse = true;', 'Резонанс Аномалии препятствует активации Колокола Спокойствия до начала следующего цикла.'], ["data.pendingScroll = 'contract';", 'Использование Колокола Спокойствия невозможно: ожидает эффект Свитка Договора.'], ["data.pendingScroll = 'veil';", 'Использование Колокола Спокойствия невозможно: эффект «Пелена покоя» уже ожидает начала следующего цикла.'], ["data.pendingScroll = 'freeze';", 'Использование Колокола Спокойствия невозможно: ожидает эффект Свитка Заморозки.']];
  const bad = r.filter(([setup, txt]) => { const x = fresh('data.consumables.bone_bead = 1; ' + setup); const v = useB(x); return v.spent || v.notice !== txt; }).map(x => x[1]);
  check('U2 отказы и их тексты, бусина не тратится', bad.length === 0, bad.join(' | '));
  const y = fresh("data.consumables.bone_bead = 1; data.activeScroll = 'contract';"); const vy = useB(y);
  check('U3 при действующем свитке — можно, эффект ожидает', vy.spent && E(y, 'data.pendingScroll') === 'veil' && E(y, 'data.activeScroll') === 'contract');
  // v9.2.17: действующее Бремя не мешает; шкатулка Аномалии — закрыта, пока Пелена ждёт или действует
  { const T = (q, id) => E(q, `getDynamicTarget(100, data.dailyTargetLevel, '${id || 'pushups'}')`), b = fresh('data.consumables.bone_bead = 1; data.curseActiveToday = true;'), t0 = T(b), v = useB(b);
    check('U5 под действующим Бременем — можно: ожидает, сегодняшнее Бремя без облегчений', v.spent && v.notice === 'Колокол Спокойствия использован. Пелена покоя наступит с началом следующего цикла.' && E(b, 'data.pendingScroll') === 'veil' && E(b, 'data.curseActiveToday') === true && T(b) === t0, v.notice);
    const d0 = E(b, 'dateKeyFromTimestamp(data.lastReset)'); reset(b); await sleep(300); const h = JSON.parse(E(b, 'JSON.stringify(data.history)'));
    check('U5a день Бремени сорван — штраф, как обычно; назавтра Пелена, Бремени нет и не отложено', Object.values(h).some(e => e.status === 'penalty') && E(b, 'isVeilActive()') === true && !E(b, 'data.curseActiveToday') && !E(b, 'data.pendingCurse'), JSON.stringify(h)); b.close();
    const box = (q, x) => { E(q, `data.boxes = { box_anomaly: 2 }; ${x || ''}; window.__C = 0; const c0 = showConfirm; showConfirm = () => { window.__C++; }; window.__N = []; openAnomalyBox(); showConfirm = c0;`); return [E(q, 'window.__C'), E(q, 'window.__N.join(" / ")'), E(q, 'data.boxes.box_anomaly')].join('|'); };
    const TXT = '0|Звон Колокола Спокойствия препятствует открытию Шкатулки Аномалии, пока Пелена покоя не рассеется.|2', p = fresh(), o1 = box(p, "data.pendingScroll = 'veil'"); E(p, 'performOpenAnomalyBox()'); await sleep(2200);
    check('U6 Пелена ожидает — шкатулка Аномалии закрыта, не тратится (и в миг открытия)', o1 === TXT && E(p, 'data.boxes.box_anomaly') === 2 && !E(p, 'data.pendingCurse'), o1); p.close();
    const a = fresh("data.activeScroll = 'veil'; data.veilLifted = false;"), o2 = box(a), o3 = box(a, 'data.veilLifted = true'); check('U6a действует — закрыта; остаточный эффект — можно', o2 === TXT && o3 === '1||2', o2 + ' ' + o3);
    const o4 = box(a, 'data.veilLifted = false; data.activeScroll = null; data.curseActiveToday = true'); check('U6b отказ под Бременем — прежний', o4 === '0|Зафиксирован активный эффект резонанса Аномалии. Открытие Шкатулки Аномалии заблокировано Системой в целях безопасности.|2', o4);
    E(a, "data.curseActiveToday = false; data.activeScroll = 'veil'; data.veilLifted = true; data.pendingCurse = true"); reset(a); await sleep(300); check('U6c Бремя, полученное при остаточном эффекте, приходит следующим циклом', E(a, 'data.curseActiveToday') === true && !E(a, 'data.pendingCurse')); a.close(); }
  // v7.1.1: при ожидающей Пелене свиток, который ушёл бы в очередь, — отказ с её названием
  const z = fresh("data.pendingScroll = 'veil';"); complete1(z); const vz = use(z, 'scroll_contract');
  check('U4 свиток в очередь при ожидающей Пелене — отказ с её названием', !vz.spent && vz.notice === VBF('Договора') && E(z, 'data.pendingScroll') === 'veil', vz.notice); }
// --- v7.1.1: свитки, включающиеся сразу, при ожидающей Пелене ---
{ const VB = VBF('Отречения');
  const pick = w => E(w, "showExerciseChoice = (ids, cb) => { window.__CH = ids; cb(ids[0]); }");
  // Договор: сразу
  { const w = fresh('data.consumables.bone_bead = 1;'); useB(w); const v = use(w, 'scroll_contract');
    check('SV1 Договор после бусины, ничего не выполнено — включается сразу', v.spent && E(w, 'data.activeScroll') === 'contract' && E(w, 'data.pendingScroll') === 'veil' && v.notice.includes('Цели повышены'), v.notice);
    complete(w); await sleep(4700);
    check('SV2 … выполнен — бонус Договора', N(w).includes('Договор исполнен'), N(w));
    reset(w);
    check('SV3 … после сброса — Пелена, свиток снят, день успешен', E(w, 'data.activeScroll') === 'veil' && E(w, 'data.pendingScroll') === null && lastDay(w) === 'success' && E(w, 'isVeilActive()')); }
  { const w = fresh("data.pendingScroll = 'veil';"); use(w, 'scroll_contract'); const s0 = E(w, 'data.consecutiveDays'); reset(w);
    check('SV4 Договор не выполнен — штраф, затем Пелена', lastDay(w) === 'penalty' && E(w, 'data.activeScroll') === 'veil' && E(w, 'data.consecutiveDays') === 0, `${lastDay(w)} ${E(w,'data.activeScroll')}`); }
  // Перенос
  { const w = fresh("data.pendingScroll = 'veil'; data.transferStreakDays = 0;"); pick(w); E(w, "data.consumables.scroll_transfer = 1; window.__N = []; performUseItem('scroll_transfer')");
    check('SV5 Перенос при ожидающей Пелене — выбор упражнения и включение', E(w, 'data.activeScroll') === 'transfer' && E(w, '!data.consumables.scroll_transfer') && E(w, 'data.pendingScroll') === 'veil' && E(w, 'data.transferStreakDays') === 1, N(w));
    complete(w); reset(w);
    check('SV6 … после сброса — Пелена, день успешен, выбор упражнения снят', E(w, 'data.activeScroll') === 'veil' && lastDay(w) === 'success' && E(w, 'data.transferExerciseId') === null);
    reset(w);
    check('SV6a … день Пелены без Переноса — счётчик «подряд» обнулён', E(w, 'data.transferStreakDays') === 0 && lastDay(w) === 'veil'); }
  { const w = fresh("data.pendingScroll = 'veil';"); pick(w); complete1(w); const v = use(w, 'scroll_transfer');
    check('SV7 Перенос: упражнение выполнено — прежний отказ', !v.spent && v.notice === 'Использование Свитка Переноса невозможно: уже есть выполненные упражнения.', v.notice); }
  // Отречение
  { const w = fresh("data.pendingScroll = 'veil';"); const v = use(w, 'scroll_renunciation');
    check('SV8 Отречение при ожидающей Пелене, ничего не выполнено — включается сразу', v.spent && E(w, 'data.activeScroll') === 'renunciation' && E(w, 'data.pendingScroll') === 'veil', v.notice);
    reset(w); check('SV9 … после сброса — Пелена', E(w, 'data.activeScroll') === 'veil'); }
  { const w = fresh("data.pendingScroll = 'veil';"); complete1(w); const v = use(w, 'scroll_renunciation');
    check('SV10 Отречение: упражнение выполнено — отказ с Пеленой, не тратится', !v.spent && v.notice === VB && E(w, 'data.activeScroll') === null && E(w, 'data.pendingScroll') === 'veil', v.notice); }
  // Предел
  { const w = fresh("data.pendingScroll = 'veil'; data.isGoalMet = true;");
    const a = use(w, 'scroll_contract'), b = use(w, 'scroll_renunciation');
    check('SV11 идёт Преодоление предела — Договор и Отречение: отказ с Пеленой', !a.spent && !b.spent && a.notice === VBF('Договора') && b.notice === VB, a.notice + ' | ' + b.notice); }
  // Заморозка
  { const w = fresh("data.pendingScroll = 'veil';"); const v = use(w, 'scroll_freeze');
    check('SV12 Заморозка при ожидающей Пелене — отказ, не тратится', !v.spent && v.notice === VBF('Заморозки') && E(w, 'data.pendingScroll') === 'veil' && !E(w, 'data.freezeNextAvailableAt'), v.notice); }
  // свиток уже действует
  { const w = fresh("data.activeScroll = 'contract'; data.pendingScroll = 'veil';");
    const bad = ['scroll_contract', 'scroll_renunciation', 'scroll_transfer', 'scroll_freeze'].filter(id => { const x = fresh("data.activeScroll = 'contract'; data.pendingScroll = 'veil';"); const v = use(x, id); return v.spent || v.notice !== `Использование ${SG[id]} невозможно: действует эффект Свитка Договора.`; });
    check('SV13 свиток уже действует и ждёт Пелена — «Использование … невозможно: действует эффект Свитка Договора.»', bad.length === 0, bad.join(',')); }
  // предупреждение о Бремени
  { const w = fresh("data.pendingScroll = 'veil'; data.curseActiveToday = true;");
    check('SV14 окно Договора: Договор сразу при Бремени и ожидающей Пелене — предупреждение', E(w, "getUseWarning('scroll_contract')") === 'Действует эффект «Бремя Аномалии»: нагрузка и штраф будут выше обычного.');
    const w2 = fresh("data.pendingScroll = 'veil';"); complete1(w2);
    check('SV15 … Договор ушёл бы в очередь — без предупреждения', E(w2, "getUseWarning('scroll_contract')") === ''); }
  // прежнее без Пелены
  { const w = fresh(); complete1(w); const v = use(w, 'scroll_contract');
    check('SV16 без Пелены: Договор после выполненного упражнения по-прежнему встаёт в очередь', v.spent && E(w, 'data.pendingScroll') === 'contract' && E(w, 'data.activeScroll') === null); }
}
{ const w = fresh('data.level = 85; data.consumables.bone_bead = 2;'); complete(w); useB(w); reset(w);
  const during = useB(w);
  check('U5 во время Пелены — «Активация … будет доступна через …»', !during.spent && /^Активация Колокола Спокойствия будет доступна через /.test(during.notice), during.notice);
  reset(w); const after = useB(w);
  check('U6 паузы ранга нет: на следующий обычный день можно сразу (даже SSS)', after.spent && E(w, 'data.pendingScroll') === 'veil'); }
// --- досрочное снятие и блок ---
{ const w = fresh('data.consumables.bone_bead = 1;'); complete(w); useB(w); reset(w); await sleep(3200);
  E(w, `window.__C = null; showConfirm = (m, ok) => { window.__C = m; window.__OK = ok; }; onVeilTap()`);
  check('L1 касание пелены — подтверждение (текст без изменений)', E(w, 'window.__C') === 'Действует эффект «Пелена покоя». Снять его досрочно? Задание станет доступно до сброса: при выполнении Игрок получит награду, при невыполнении штрафа не будет. Колокол не возвращается.');
  E(w, 'window.__N = []; window.__OK()');
  check('L2 блок активации: до границы 05:00 после следующего цикла', E(w, 'data.beadBlockUntil === getNextCleanReset(Date.now()) + 86400000'));
  check('L3 снятие: пелена уходит, бусина рассыпается пылью (30)', E(w, "document.getElementById('veilOverlay').classList.contains('leaving')") && E(w, "document.querySelectorAll('#effectsRow .bead-eff .bdp').length") === 30);
  await sleep(4800);
  check('L4 уведомление после снятия — с фразой о двух днях', N(w).includes('Пелена покоя снята. Задание доступно до сброса. Следующая активация Колокола Спокойствия будет доступна через два дня.') && !N(w).includes(E(w, 'STARTUP_NOTICE_TEXT')), N(w));
  E(w, 'data.consumables.bone_bead = 1'); reset(w);
  const blocked = useB(w);
  check('L5 на следующий день активация закрыта', !blocked.spent && /^Активация Колокола Спокойствия будет доступна через /.test(blocked.notice), blocked.notice);
  E(w, 'const _now = data.beadBlockUntil + 60000; Date.now = () => _now;');
  const open = useB(w);
  check('L6 после границы блока — снова можно', open.spent); }
{ const w = fresh('data.consumables.bone_bead = 1;'); complete(w); useB(w);
  check('L7 без снятия блока нет', E(w, 'data.beadBlockUntil') === null); }
// --- день Пелены без снятия ---
{ const w = fresh('data.level = 1; data.consumables.bone_bead = 1; data.beadStreak = 0;'); complete(w); useB(w); E(w, 'window.__N = []'); reset(w); await sleep(3200);
  check('P1 сброс: наступает Пелена без уведомления о задании', E(w, 'data.activeScroll') === 'veil' && !N(w).includes(E(w, 'STARTUP_NOTICE_TEXT')));
  check('P2 пелена: 40 звёзд, переливы; полоса «Пелена покоя рассеется через»', E(w, "document.querySelectorAll('#veilStars i').length") === 40 && E(w, "!!document.querySelector('#veilOverlay .vo-shim')")
    && (E(w, 'updateTimerInner()'), E(w, "document.querySelector('#resetTimerContainer .reset-label').innerHTML")) === 'Пелена покоя<br class="br-narrow"> рассеется через');
  check('P3 панель: «Колокол Спокойствия», 14 искорок', E(w, "window.__activeEffectsCache.some(e => e.name === 'Колокол Спокойствия' && e.text === VEIL_TEXTS.descActive)") && E(w, "document.querySelectorAll('#effectsRow .bead-eff .bsp').length") === 14);
  const add = E(w, "(() => { const b = document.querySelector('.quest-item[data-id=\"pushups\"] .add'); b.onclick({ target: b }); return data.completed.pushups || 0; })()");
  check('P4 «+» в обход пелены не засчитывается', add === 0, add);
  const exp = E(w, 'data.exp'), pen = E(w, 'data.totalPenalties'), streak = E(w, 'data.consecutiveDays'), beads = E(w, 'data.consumables.bone_bead');
  E(w, 'window.__N = []'); reset(w); await sleep(3200);
  check('P5 конец Пелены: день «Пелена покоя», ни награды, ни штрафа, серия на месте, бусины нет, затем обычное задание',
    lastDay(w) === 'veil' && E(w, 'data.exp') === exp && E(w, 'data.totalPenalties') === pen && E(w, 'data.consecutiveDays') === streak && E(w, 'data.consumables.bone_bead') === beads && N(w).includes(E(w, 'STARTUP_NOTICE_TEXT')));
  complete(w); await sleep(4700);
  check('P6 следующий обычный выполненный день бусину снова даёт', E(w, 'data.consumables.bone_bead') === beads + 1); }
{ const w = fresh('data.consumables.bone_bead = 1;'); complete(w); useB(w); E(w, 'data.pendingCurse = true;'); reset(w);
  check('P7 Бремя, выпавшее при ожидающей Пелене, ждёт её окончания', E(w, 'data.activeScroll') === 'veil' && !E(w, 'data.curseActiveToday') && E(w, 'data.pendingCurse'));
  reset(w); check('P8 после Пелены Бремя наступает', E(w, 'data.curseActiveToday') === true); }
{ const w = fresh('data.consumables.bone_bead = 1;'); complete(w); useB(w); reset(w); await sleep(3200); E(w, 'liftVeil()'); await sleep(4800);
  const add = E(w, "(() => { const b = document.querySelector('.quest-item[data-id=\"pushups\"] .add'); b.onclick({ target: b }); return data.completed.pushups || 0; })()");
  check('P9 после снятия «+» засчитывается; след и полоса «До сброса без штрафа»', add > 0 && E(w, "document.querySelector('.quest-list').classList.contains('veil-trace')")
    && (E(w, 'updateTimerInner()'), E(w, "document.querySelector('#resetTimerContainer .reset-label').innerHTML")) === 'До сброса без штрафа', add); }
// --- метка на старых штрафах ---
{ const mk = (status) => { const w = fresh("data.penaltyStack = [{ day: '2026-09-01', loss: 100, returned: 0, fixedBy: null, brokeStreak: true, streakBefore: 5, streakHandled: false, chainBroken: false }];"); return w; };
  const w = mk(); E(w, "data.consumables.bone_bead = 1"); complete(w); useB(w); reset(w); reset(w);
  check('G1 день Пелены не ставит метку на старых штрафах (Руна Исправления сможет склеить серию)', lastDay(w) === 'veil' && E(w, 'data.penaltyStack[0].chainBroken') === false && E(w, 'canGlueStreak(data.penaltyStack[0])') === true);
  const w2 = mk(); E(w2, "data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 3 * 86400000; data.freezeStartTimestamp = Date.now();"); reset(w2);
  check('G2 Заморозка метку по-прежнему ставит', E(w2, 'data.penaltyStack[0].chainBroken') === true); }
// --- Летопись, бэкап, Длань, старое сохранение ---
{ const w = fresh();
  check('B31 Летопись: статус «Пелена покоя» допустим в бэкапе, пункт легенды', E(w, "sanitizeImportedData.toString()").includes("'frozen', 'veil'")
    && E(w, "[...document.querySelectorAll('#legendBody > span')].some(s => s.textContent.trim() === 'Пелена покоя' && s.querySelector('.cal-swatch').getAttribute('style').includes('#b8ccff'))"));
  const clean = JSON.parse(J(w, `sanitizeImportedData({ state: Object.assign(JSON.parse(${JSON.stringify(SEED)}), { history: { '2026-09-01': { status: 'veil' } }, beadStreak: -3, beadBlockUntil: 'x', veilLifted: true, activeScroll: null }), total: {} })`));
  check('B32 бэкап: день «veil» сохраняется, неверный счётчик → 0, неверный блок → null, «снята» без Пелены → нет', clean.state.history['2026-09-01'].status === 'veil' && clean.state.beadStreak === 0 && clean.state.beadBlockUntil === null && clean.state.veilLifted === false);
  E(w, "data.consumables.bone_bead = 3; openFullCatalog()");
  const card = E(w, "(() => { const c = document.querySelector('[data-cat-id=\"bone_bead\"]'); return c ? [...c.querySelectorAll('button')].map(b => b.textContent + (b.disabled ? ':off' : ':on')).join(',') : null; })()");
  E(w, "devAddItem('bone_bead')");
  check('B33 Длань: «+1» неактивна на 3, больше 3 не добавить', card === '-1:on,+1:off' && E(w, 'data.consumables.bone_bead') === 3, card);
  E(w, "sysToolsAuthorized = true; data.beadBlockUntil = Date.now() + 1e7; openSysTools()");
  check('B34 Длань: «Сбросить паузу Колокола Спокойствия» снимает блок после снятия', !E(w, "document.getElementById('resetBeadPauseBtn').disabled") && (E(w, "data.beadBlockUntil = null; openSysTools()"), E(w, "document.getElementById('resetBeadPauseBtn').disabled")));
  const legacy = JSON.parse(SEED); legacy.beadAvailableAt = Date.now() + 5e8; delete legacy.beadStreak; delete legacy.beadBlockUntil; legacy.consumables = { bone_bead: 9 };
  const saved = SEED; SEED = JSON.stringify(legacy); const w2 = boot(); SEED = saved;
  check('B35 сохранение 6.10.0: прежняя пауза снята, счётчик 0, блока нет, запас обрезан до 3', E(w2, "data.beadAvailableAt === undefined") && E(w2, 'data.beadStreak') === 0 && E(w2, 'data.beadBlockUntil') === null && E(w2, 'data.consumables.bone_bead') === 3);
  const u = useB(w2);
  check('B36 после перехода бусину можно использовать сразу', u.spent); }

// ===== v6.10.6: дневные эффекты во время Пелены покоя и Заморозки =====
const warn = (w, id) => E(w, `getUseWarning('${id}')`);
const HOLD = { potion_growth: ['Зелье Роста', 'Зелья Роста'], rune_growth_charged: ['Руна Роста', 'Руны Роста'], rune_return: ['Руна Возврата', 'Руны Возврата'], crystal_clarity: ['Кристалл Ясности', 'Кристалла Ясности'],
  crystal_impulse: ['Кристалл Импульса', 'Кристалла Импульса'], rune_freedom: ['Руна Освобождения', 'Руны Освобождения'], rune_burden_release: ['Руна Снятия Бремени', 'Руны Снятия Бремени'] };
const live = (w, id) => ['rune_freedom', 'rune_burden_release'].includes(id) ? E(w, 'data.targetDiscountToday === true') : E(w, 'data.expBoostToday > 0');
const intoVeil = async (setup) => { const w = fresh('data.consumables.bone_bead = 1; ' + (setup || '')); complete(w); useB(w); reset(w); await sleep(3200); return w; };
for (const [id, [nm, gen]] of Object.entries(HOLD)) {
  const w = await intoVeil();
  const u = use(w, id);
  const txt = `Эффект ${gen} начнёт действовать после окончания или досрочного снятия Пелены покоя.`;
  check(`H ${nm}: во время Пелены — уведомление ожидания`, u.spent && u.notice === txt, u.notice);
  check(`H ${nm}: в панели «(ожидает)», с искрой, текст ожидания`, E(w, `window.__activeEffectsCache.some(e => e.name === '${nm} (ожидает)' && e.isPending && e.sparkCount === 1 && e.text === ${JSON.stringify(txt)})`));
  reset(w);
  check(`H ${nm}: Пелена закончилась — эффект не сгорел и действует (без «ожидает»)`, live(w, id) && E(w, `window.__activeEffectsCache.some(e => e.name === '${nm}')`));
  reset(w);
  check(`H ${nm}: на сбросе следующего цикла — сгорел`, !live(w, id));
}
{ const w = await intoVeil(); use(w, 'potion_growth'); E(w, 'liftVeil()'); await sleep(4800);
  check('H досрочное снятие: ожидающий эффект сразу активен', E(w, "window.__activeEffectsCache.some(e => e.name === 'Зелье Роста')") && E(w, "!window.__activeEffectsCache.some(e => /ожидает/.test(e.name) && /Зелье/.test(e.name))"));
  const before = E(w, 'data.exp'); complete(w); const got = E(w, 'data.exp') - before;
  reset(w);
  check('H после снятия задание выполнено — опыт с увеличением; на сбросе сгорел', got > 0 && E(w, 'data.expBoostToday') === 0); }
{ const w = await intoVeil(); use(w, 'rune_burden_release'); E(w, 'liftVeil()'); await sleep(4800);
  const tWith = E(w, "getDynamicTarget(100, data.dailyTargetLevel, 'pushups')"); reset(w);
  check('H после снятия руна нагрузки активна (цель снижена), задание не выполнено — сгорела', E(w, 'data.targetDiscountToday') === false && tWith < E(w, "getDynamicTarget(100, data.dailyTargetLevel, 'pushups')")); }
{ const w = await intoVeil(); use(w, 'rune_growth_charged'); const warnTxt = warn(w, 'crystal_clarity'); use(w, 'crystal_clarity');
  check('H старшинство во время Пелены: Ясность поглощает ожидающую Руну Роста с прежним предупреждением', /поглотит действие Руны Роста/.test(warnTxt) && E(w, 'data.expBoostSourceId') === 'crystal_clarity', warnTxt); }
{ const w = fresh('data.consumables.bone_bead = 1;'); complete(w); use(w, 'potion_growth'); useB(w); reset(w);
  check('H эффект, использованный в день перед Пеленой, сгорает на своём сбросе', E(w, 'data.activeScroll') === 'veil' && E(w, 'data.expBoostToday') === 0); }
// --- расходники предела ---
for (const [id, acc] of [['shard_limit', 'Осколок Предела'], ['shard_limit_double', 'Сердце Предела'], ['rune_limit_charged', 'Руну Преодоления Предела']]) {
  const w = await intoVeil(); const u = use(w, id);
  check(`H ${id}: во время Пелены — отказ, не тратится`, !u.spent && u.notice === `Использовать ${acc} невозможно, пока действует эффект «Пелена покоя».`, u.notice);
  E(w, 'liftVeil()'); await sleep(4800); E(w, `data.consumables.${id} = 0`); complete(w); const u2 = use(w, id);
  check(`H ${id}: после досрочного снятия — работает`, u2.spent);
}
{ const w = fresh("data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 3 * 86400000;");
  const u = use(w, 'shard_limit');
  check('H расходник предела при Заморозке — отказ', !u.spent && u.notice === 'Использовать Осколок Предела невозможно, пока действует эффект Свитка Заморозки.', u.notice);
  const w2 = fresh("data.pendingScroll = 'freeze';"); complete(w2); const u2 = use(w2, 'shard_limit');
  check('H при ожидающей (ещё не наступившей) Заморозке — как обычно', u2.spent); }
// --- Заморозка: вид ожидания, механика прежняя ---
{ const w = fresh("data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 3 * 86400000; data.freezeStartTimestamp = Date.now();");
  const u = use(w, 'crystal_impulse');
  const txt = 'Эффект Кристалла Импульса начнёт действовать после окончания или досрочного снятия Заморозки.';
  check('H Заморозка: уведомление и панель — ожидание', u.spent && u.notice === txt && E(w, `window.__activeEffectsCache.some(e => e.name === 'Кристалл Импульса (ожидает)' && e.isPending && e.text === ${JSON.stringify(txt)})`), u.notice);
  reset(w);
  check('H Заморозка: эффект доживает до конца Заморозки (не сгорает в замороженные дни)', E(w, 'data.expBoostToday') > 0 && E(w, 'data.creditBoostToday') > 0); }
// --- руны защиты и Стабильности переживают Пелену ---
{ const w = await intoVeil(); use(w, 'rune_protection'); use(w, 'rune_stability'); reset(w);
  check('H руна защиты и Руна Стабильности переживают Пелену', E(w, 'data.insurance') === true && E(w, 'data.streakShield') === true && E(w, 'data.activeScroll') === null); }
// ===== SQ. v7.2.1: свитки во время Пелены и её остаточного эффекта — только в очередь, с причиной =====
{
  const Q = 'Свиток вступит в силу со следующим циклом дневного задания.';
  const PRE = { active: 'Действует эффект «Пелена покоя». ', trace: 'Действует остаточный эффект «Пелены покоя». ' };
  const veilState = (st, extra) => fresh(`data.activeScroll='veil'; data.veilLifted=${st === 'trace'}; data.pendingScroll=null; ${extra || ''} render();`);
  const useFocus = (w, q) => { E(w, `window.__N=[]; data.consumables.scroll_focus=(data.consumables.scroll_focus||0)+1; performUseItem('scroll_focus')`);
    const win = E(w, `document.getElementById('exerciseChoiceContent').textContent`); E(w, `runExerciseChoice('${q}')`);
    return { win, notice: N(w), spent: E(w, '!data.consumables.scroll_focus') }; };
  for (const st of ['active', 'trace']) {
    const L = st === 'active' ? 'Пелена' : 'остаточный эффект';
    for (const [id, sc] of [['scroll_renunciation', 'renunciation'], ['scroll_contract', 'contract']]) {
      const w = veilState(st); const u = use(w, id);
      check(`SQ ${L}: ${sc} — в очередь, причина в уведомлении`, u.spent && u.notice === PRE[st] + Q && E(w, `data.activeScroll==='veil' && data.pendingScroll==='${sc}'`), u.notice);
      reset(w);
      check(`SQ ${L}: ${sc} — действует после сброса`, E(w, `data.activeScroll==='${sc}' && !data.pendingScroll`), J(w, '[data.activeScroll, data.pendingScroll]'));
    }
    { const w = veilState(st); const u = useFocus(w, 'pullups');
      check(`SQ ${L}: Сосредоточение — в очередь, причина и выбор`, u.spent && u.notice === PRE[st] + Q + ' Выбрано: Подтягивания.' && E(w, `data.activeScroll==='veil' && data.pendingScroll==='focus' && data.focusExerciseId==='pullups'`), u.notice);
      reset(w);
      check(`SQ ${L}: Сосредоточение — действует после сброса на выбранное упражнение`, E(w, `data.activeScroll==='focus' && data.focusExerciseId==='pullups'`)); }
    { const w = veilState(st); const u = use(w, 'scroll_freeze');
      check(`SQ ${L}: Заморозка — в очередь, причина`, u.spent && u.notice === PRE[st] + 'Заморозка вступит в силу со следующего цикла.' && E(w, `data.activeScroll==='veil' && data.pendingScroll==='freeze'`), u.notice);
      reset(w);
      check(`SQ ${L}: Заморозка — после сброса 7 циклов`, E(w, `data.activeScroll==='freeze' && data.freezeEndTimestamp > Date.now() + 5*86400000`)); }
    { const w = veilState(st); E(w, `data.consumables.scroll_transfer=1; window.__N=[]; performUseItem('scroll_transfer')`);
      const n = N(w);
      check(`SQ ${L}: Перенос — отказ, не тратится, окна выбора нет`, n === (st === 'active' ? 'Использование Свитка Переноса невозможно, пока действует эффект «Пелена покоя».' : 'Использование Свитка Переноса невозможно, пока действует остаточный эффект «Пелены покоя».') &&
        E(w, `data.consumables.scroll_transfer===1 && document.getElementById('exerciseChoiceOverlay').style.display!=='flex' && data.activeScroll==='veil'`), n); }
    { const w = veilState(st, "data.pendingScroll='contract';"); const u = use(w, 'scroll_renunciation');
      check(`SQ ${L}: в очереди уже свиток — прежний отказ`, !u.spent && u.notice === 'Использование Свитка Отречения невозможно: ожидает эффект Свитка Договора.', u.notice); }
    { const w = veilState(st, 'data.pendingCurse=true;');
      E(w, `data.consumables.scroll_focus=1; performUseItem('scroll_focus')`);
      const lines = J(w, "[...document.querySelectorAll('#exerciseChoiceContent .exc-warn')].map(d => d.textContent)");
      check(`SQ ${L}: окно Сосредоточения — причина очереди, затем ожидающее Бремя (v7.2.3)`, lines === JSON.stringify([PRE[st] + 'Свиток вступит в силу со следующим циклом дневного задания.', 'Ожидает эффект «Бремя Аномалии»: в следующем цикле цель выбранного упражнения вырастет ещё на 40%.']), lines);
      check(`SQ ${L}: окно Договора — причина очереди, затем ожидающее Бремя (v7.2.3)`, warn(w, 'scroll_contract') === PRE[st] + 'Свиток вступит в силу со следующим циклом дневного задания.\n\nОжидает эффект «Бремя Аномалии»: в следующем цикле нагрузка и штраф будут выше обычного.', warn(w, 'scroll_contract')); }
  }
  // настоящий путь: бусина → Пелена → снятие → свиток в очередь; день следа без штрафа
  { const w = await intoVeil(); const u1 = use(w, 'scroll_contract');
    check('SQ живой путь: при Пелене Договор в очередь', u1.notice === PRE.active + Q, u1.notice);
    E(w, `data.pendingScroll=null; data.consumables.scroll_contract=0`);
    E(w, 'liftVeil()'); await sleep(4800);
    const u2 = use(w, 'scroll_contract');
    check('SQ живой путь: после снятия — в очередь, причина «остаточный эффект»', u2.notice === PRE.trace + Q && E(w, `data.veilLifted && data.pendingScroll==='contract'`), u2.notice);
    reset(w);
    check('SQ живой путь: день следа без штрафа, затем действует Договор', lastDay(w) !== 'penalty' && E(w, `data.activeScroll==='contract'`), lastDay(w)); }
  { const w = fresh(); const u = use(w, 'scroll_contract');
    check('SQ без Пелены — как раньше (сразу)', E(w, `data.activeScroll==='contract'`) && u.notice === 'Цели повышены. Награда — за полное исполнение.', u.notice); }
}

// ===== v7.2.3: строки окон свитков (очередь и Бремя), руны при Пелене / Заморозке =====
{
  const Q = 'Свиток вступит в силу со следующим циклом дневного задания.', QF = 'Заморозка вступит в силу со следующего цикла.';
  const PRE = { active: 'Действует эффект «Пелена покоя». ', trace: 'Действует остаточный эффект «Пелены покоя». ', none: '' };
  const BF = 'цель выбранного упражнения вырастет ещё на 40%.', BC = 'нагрузка и штраф будут выше обычного.';
  const st0 = { active: "data.activeScroll='veil'; data.veilLifted=false;", trace: "data.activeScroll='veil'; data.veilLifted=true;", none: 'data.isGoalMet=true;' };
  const mk = (st, extra) => { const w = fresh(`${st0[st]} ${extra || ''}`); E(w, 'render()'); return w; };
  const focusLines = w => { E(w, `data.consumables.scroll_focus=1; performUseItem('scroll_focus')`);
    return JSON.parse(J(w, "document.getElementById('exerciseChoiceOverlay').style.display==='flex' ? [...document.querySelectorAll('#exerciseChoiceContent .exc-warn')].map(d => d.textContent) : null")); };
  const L = { active: 'Пелена', trace: 'остаточный эффект', none: 'очередь без Пелены' };
  for (const st of ['active', 'trace', 'none']) {
    // Договор и Отречение: окно = строка очереди; результат — в очереди
    for (const [id, sc] of [['scroll_contract', 'contract'], ['scroll_renunciation', 'renunciation']]) {
      const w = mk(st); const ww = warn(w, id); use(w, id);
      check(`V3 ${L[st]}: окно ${sc} — строка очереди; свиток действительно в очереди`, ww === PRE[st] + Q && E(w, `data.pendingScroll==='${sc}'`), ww);
    }
    { const w = mk(st); const ww = warn(w, 'scroll_freeze'); use(w, 'scroll_freeze');
      check(`V3 ${L[st]}: окно Заморозки — строка очереди; Заморозка в очереди`, ww === PRE[st] + QF && E(w, `data.pendingScroll==='freeze'`), ww); }
    { const w = mk(st); const lines = focusLines(w); E(w, `runExerciseChoice('squats')`);
      check(`V3 ${L[st]}: окно выбора Сосредоточения — строка очереди; свиток в очереди`, JSON.stringify(lines) === JSON.stringify([PRE[st] + Q]) && E(w, `data.pendingScroll==='focus'`), JSON.stringify(lines)); }
    // ожидающее Бремя — вторая строка (у Отречения и Заморозки её нет)
    { const w = mk(st, 'data.pendingCurse=true;');
      const f = focusLines(w);
      check(`V3 ${L[st]}: ожидающее Бремя — Сосредоточение: очередь, затем «Ожидает…»`, JSON.stringify(f) === JSON.stringify([PRE[st] + Q, 'Ожидает эффект «Бремя Аномалии»: в следующем цикле ' + BF]), JSON.stringify(f));
      check(`V3 ${L[st]}: ожидающее Бремя — Договор: очередь, затем «Ожидает…»`, warn(w, 'scroll_contract') === PRE[st] + Q + '\n\nОжидает эффект «Бремя Аномалии»: в следующем цикле ' + BC, warn(w, 'scroll_contract'));
      check(`V3 ${L[st]}: ожидающее Бремя — у Отречения и Заморозки строки Бремени нет`, warn(w, 'scroll_renunciation') === PRE[st] + Q && warn(w, 'scroll_freeze') === PRE[st] + QF, warn(w, 'scroll_renunciation') + ' | ' + warn(w, 'scroll_freeze')); }
    // отказ — строк нет
    { const w = mk(st, "data.pendingScroll='contract';");
      check(`V3 ${L[st]}: в очереди уже свиток — окна без строк`, ['scroll_contract', 'scroll_renunciation', 'scroll_freeze'].every(id => warn(w, id) === '') && E(w, "scrollWindowLines('scroll_focus').length === 0")); }
  }
  // включается сразу — строк очереди нет
  { const w = fresh(); const ww = ['scroll_contract', 'scroll_renunciation', 'scroll_freeze'].map(id => warn(w, id)); const f = focusLines(w);
    check('V4 включается сразу — ни строки очереди, ни Бремени', ww.every(x => x === '') && JSON.stringify(f) === '[]', JSON.stringify([ww, f])); }
  { const w = fresh('data.curseActiveToday=true;'); const f = focusLines(w); E(w, `runExerciseChoice('pullups')`);
    check('V4 действующее Бремя, сразу — Сосредоточение: «Действует…», свиток действует', JSON.stringify(f) === JSON.stringify(['Действует эффект «Бремя Аномалии»: ' + BF]) && E(w, `data.activeScroll==='focus'`), JSON.stringify(f));
    const w2 = fresh('data.curseActiveToday=true;'); const ww = warn(w2, 'scroll_contract'); use(w2, 'scroll_contract');
    check('V4 действующее Бремя, сразу — Договор: «Действует…», без строки очереди; действует', ww === 'Действует эффект «Бремя Аномалии»: ' + BC && E(w2, `data.activeScroll==='contract'`), ww); }
  { const w = fresh('data.pendingCurse=true;'); const f = focusLines(w);
    check('V4 ожидающее Бремя, свиток сразу — строки Бремени нет', JSON.stringify(f) === '[]' && warn(w, 'scroll_contract') === '', JSON.stringify(f) + ' | ' + warn(w, 'scroll_contract')); }
  { const w = fresh(); complete1(w); const ww = warn(w, 'scroll_contract'); const f = focusLines(w);
    check('V4 закрыто одно упражнение — очередь без Пелены (без начала «Действует…»)', ww === Q && JSON.stringify(f) === JSON.stringify([Q]), ww + ' | ' + JSON.stringify(f));
    check('V4 Заморозка при закрытом упражнении включается сразу — строк нет', warn(w, 'scroll_freeze') === ''); }
  { const w = fresh('data.freezeNextAvailableAt = Date.now() + 5*86400000; data.activeScroll=\'veil\';');
    check('V4 Заморозка на перерыве — окно без строк', warn(w, 'scroll_freeze') === '', warn(w, 'scroll_freeze')); }

  // ---- руны: отказ при ожидающем Бремени во время Пелены / следа / Заморозки ----
  const HOLDS = { veil: ["data.activeScroll='veil'; data.veilLifted=false;", 'Обычная защита бессильна против эффекта «Бремя Аномалии», который наступит после окончания Пелены покоя.'],
    trace: ["data.activeScroll='veil'; data.veilLifted=true;", 'Обычная защита бессильна против эффекта «Бремя Аномалии», который наступит в следующем цикле.'],
    freeze: ["data.activeScroll='freeze'; data.freezeEndTimestamp = Date.now() + 3*86400000;", 'Обычная защита бессильна против эффекта «Бремя Аномалии», который наступит после окончания Заморозки.'] };
  const STACK = "data.penaltyStack=[{day:'2026-09-01',loss:400,returned:0,fixedBy:null,brokeStreak:true,streakBefore:0,streakHandled:false,chainBroken:false}];";
  for (const [h, [setup, txt]] of Object.entries(HOLDS)) {
    for (const id of ['rune_protection', 'rune_protection_charged']) {
      const w = fresh(setup + ' data.pendingCurse=true;'); const ww = warn(w, id); const u = use(w, id);
      check(`V5 ${h}: ${id} при ожидающем Бремени — отказ, не тратится, защиты нет`, !u.spent && u.notice === txt && ww === '' && E(w, '!data.insurance'), u.notice);
    }
    { const w = fresh(setup + ' data.pendingCurse=true; ' + STACK); const ww = warn(w, 'rune_protection_charged'); const exp0 = E(w, 'data.exp'); const u = use(w, 'rune_protection_charged');
      check(`V5 ${h}: Руна Надёжной Защиты при возврате — окно «использована», только возврат`, ww === 'Защита сейчас не может быть использована: ожидает эффект «Бремя Аномалии». Руна сработает только для возврата опыта.'
        && u.spent && !E(w, 'data.insurance') && E(w, 'data.exp') > exp0, ww); }
  }
  { const w = fresh("data.activeScroll='veil'; data.veilLifted=false;"); const u = use(w, 'rune_protection');
    check('V5 Пелена без Бремени — Руна Защиты действует, как раньше', u.spent && E(w, 'data.insurance === true'), u.notice); }
  { const w = fresh('data.pendingCurse=true;'); const u = use(w, 'rune_protection');
    check('V5 обычный день, Бремя ожидает — Руна Защиты действует, как раньше', u.spent && E(w, 'data.insurance === true'), u.notice); }
  { const w = fresh("data.activeScroll='veil'; data.veilLifted=false; data.pendingCurse=true;"); use(w, 'rune_protection_absolute');
    check('V5 Руна Абсолютной Защиты при Пелене и ожидающем Бремени — действует', E(w, "data.insurance === true && data.insuranceSourceId === 'rune_protection_absolute'")); }
  { const w = fresh('data.curseActiveToday=true;');
    check('V5 Бремя уже действует — прежний текст', use(w, 'rune_protection').notice === 'Обычная защита бессильна против Бремени Аномалии.'); }
  { const w = fresh("data.activeScroll='veil'; data.veilLifted=false; data.pendingCurse=true;"); use(w, 'rune_protection_charged'); reset(w);
    check('V5 руна не потрачена → на сбросе после Пелены защиты нет, Бремя наступило', E(w, 'data.curseActiveToday === true && !data.insurance && data.consumables.rune_protection_charged === 1')); }

  // ---- руны: предупреждение о свитке-«сделке» в очереди ----
  const DEAL = { contract: 'Свитка Договора', focus: 'Свитка Сосредоточения' };
  for (const [sc, gen] of Object.entries(DEAL)) {
    const prot = `Ожидает эффект ${gen}: при его действии обычная защита от штрафа будет приостановлена.`;
    const load = `Ожидает эффект ${gen}: при его действии снижение нагрузки начнёт действовать только после выполнения дневного задания.`;
    for (const st of ['active', 'trace']) {
      const w = fresh(`${st0[st]} data.pendingScroll='${sc}'; data.focusExerciseId='pullups';`);
      check(`V6 ${L[st]}, в очереди ${sc}: Руна Защиты и Надёжной Защиты — предупреждение`, warn(w, 'rune_protection') === prot && warn(w, 'rune_protection_charged') === prot, warn(w, 'rune_protection'));
      const u = use(w, 'rune_protection');
      check(`V6 ${L[st]}, в очереди ${sc}: руна используется (тратится, защита стоит)`, u.spent && E(w, 'data.insurance === true'), u.notice);
      const lf = warn(w, 'rune_freedom'), lb = warn(w, 'rune_burden_release');
      check(`V6 ${L[st]}, в очереди ${sc}: руны нагрузки — ${st === 'active' ? 'предупреждение' : 'без предупреждения (след)'}`, st === 'active' ? (lf === load && lb === load) : (lf === '' && lb === ''), lf + ' | ' + lb);
    }
    { const w = fresh(`${st0.active} data.pendingScroll='${sc}'; data.focusExerciseId='pullups'; data.insurance=true; data.insuranceSourceId='rune_protection';`);
      check(`V6 в очереди ${sc}, обычная защита уже стоит: Надёжная — поглощение + предупреждение`, warn(w, 'rune_protection_charged') === 'Руна Надёжной Защиты поглотит действие Руны Защиты.\n\n' + prot, warn(w, 'rune_protection_charged')); }
  }
  { const w = fresh(`${st0.active} data.pendingScroll='contract'; data.targetDiscountRate=0.25; data.targetDiscountToday=true; data.targetDiscountSourceId='rune_burden_release';`);
    check('V6 скидка уже не ниже — у Руны Освобождения предупреждения нет', warn(w, 'rune_freedom') === ''); }
  { const w = fresh(st0.active);
    check('V6 Пелена без свитка в очереди — у рун предупреждений нет', ['rune_protection', 'rune_protection_charged', 'rune_freedom', 'rune_burden_release'].every(id => warn(w, id) === '')); }
  { const w = fresh("data.pendingScroll='freeze'; data.isGoalMet=true;");
    check('V6 без Пелены (обычный день), в очереди Заморозка — предупреждений нет', ['rune_protection', 'rune_freedom'].every(id => warn(w, id) === '')); }
  { const w = fresh(`${st0.active} data.pendingScroll='contract';`); use(w, 'rune_protection'); reset(w);
    check('V6 после Пелены действует Договор — руна действительно спит', E(w, "data.activeScroll==='contract' && data.insurance === true && getInsuranceHoldScroll() === 'contract'")); }
}

// ===== v7.5.15: стартовое уведомление в цикл Пелены покоя и в дни Заморозки =====
{ const VT = 'Действует эффект «Пелена покоя»: задание на день не назначено, наград и штрафа нет, серия дней не прерывается.';
  const ST = 'Получено задание на день. Невыполнение приведёт к !!штрафу!!.';
  // Пелена после выполненного дня
  { const w = fresh("data.pendingScroll = 'veil';"); complete(w); E(w, 'window.__N = []'); reset(w); await sleep(3200);
    const n1 = E(w, 'window.__N.slice()'); E(w, 'window.__N = []; checkMissedDays()'); await sleep(3200); const n2 = E(w, 'window.__N.slice()');
    check('ST1 цикл Пелены: стартовое уведомление дословно (без «Получено задание…»), повторное открытие — без повтора',
      E(w, "data.activeScroll") === 'veil' && E(w, 'VEIL_TEXTS.startup') === VT && n1.includes(VT) && !n1.includes(ST) && !n2.includes(VT), JSON.stringify([n1, n2])); }
  // Пелена после невыполненного дня — после окна штрафа
  { const w = fresh("data.pendingScroll = 'veil';"); E(w, 'window.__N = []'); reset(w); await sleep(3200); const n1 = E(w, 'window.__N.slice()');
    E(w, 'closePenaltyOverlay()'); await sleep(3200); const n2 = E(w, 'window.__N.slice()');
    check('ST2 цикл Пелены после штрафа: уведомление — после закрытия окна штрафа', E(w, "data.activeScroll") === 'veil' && !n1.includes(VT) && n2.includes(VT), JSON.stringify([n1, n2])); }
  // Заморозка: N дней с сегодняшним, склонение
  { const w = fresh();
    const r = J(w, `[5, 3, 1, 0, 6].map(k => { data.activeScroll = 'freeze'; data.freezeEndTimestamp = getNextCleanReset(Date.now()) + k * 86400000; return startupNoticeText(); })`);
    const exp = ['6 дней', '4 дня', '2 дня', '1 день', '7 дней'].map(t => 'Действует эффект Свитка Заморозки: задание на день не назначено. До окончания\u00a0—\u00a0' + t.replace(' ', '\u00a0') + '.');
    check('ST3 Заморозка: «До окончания — N дней» (с сегодняшним; последний день — «1 день»), склонение', r === JSON.stringify(exp), r); }
  // Заморозка: при открытии в её день
  { const w = fresh("data.activeScroll = 'freeze'; data.freezeEndTimestamp = Date.now() + 4 * 86400000; data.freezeStartTimestamp = Date.now();");
    E(w, 'window.__N = []'); reset(w); await sleep(3200); const n = E(w, 'window.__N.slice()');
    const t = n.find(x => x.startsWith('Действует эффект Свитка Заморозки: задание на день не назначено. До окончания\u00a0—\u00a0')) || '';
    check('ST4 день Заморозки: стартовое уведомление с остатком дней, без «Получено задание…»', E(w, "data.activeScroll") === 'freeze' && /—\u00a0[1-7]\u00a0(день|дня|дней)\.$/.test(t) && !n.includes(ST), JSON.stringify(n)); }
  // день включения Свитка Заморозки — без стартового сообщения
  { const w = fresh(); const u = use(w, 'scroll_freeze'); E(w, 'checkMissedDays()'); await sleep(3200);   // и повторное открытие в тот же день
    check('ST5 день включения Заморозки: стартового сообщения нет (и при повторном открытии)', E(w, "data.activeScroll") === 'freeze' && !N(w).includes('Действует эффект Свитка Заморозки'), u.notice + ' | ' + N(w)); }
  // флаг morning в Заморозку не трогается; повтор в тот же день — нет; следующий день — снова; окончание — как раньше
  { const w = fresh("data.pendingScroll = 'freeze';"); complete(w); E(w, 'window.__N = []'); reset(w); await sleep(3200);
    const d1 = E(w, 'window.__N.slice()'), m1 = E(w, 'data.dailyNotices.morning');
    E(w, 'window.__N = []; checkMissedDays()'); await sleep(3200); const again = E(w, 'window.__N.slice()');
    // тестовый «сброс» часы не двигает: начало дня после него — то же; «вчера» — отметка на сутки раньше
    E(w, 'window.__N = []; data.dailyNotices.frz -= 86400000'); reset(w); await sleep(3200); const d2 = E(w, 'window.__N.slice()');
    E(w, 'window.__N = []; data.freezeEndTimestamp = Date.now() - 1000;'); reset(w); await sleep(3200); const end = E(w, 'window.__N.slice()');
    const F = x => x.some(y => y.startsWith('Действует эффект Свитка Заморозки'));
    check('ST7 Заморозка из очереди: сообщение в 1-й и 2-й её день, без повтора в тот же день; morning не трогается; окончание — «Заморозка завершилась.» и «Получено задание…»',
      F(d1) && d1.some(y => /—\u00a07\u00a0дней\.$/.test(y)) && m1 === false && !F(again) && F(d2) && end.includes('Заморозка завершилась.') && end.includes(ST) && !F(end), JSON.stringify({ d1, m1, again, d2, end })); }
  // обычный день — прежнее
  { const w = fresh(); complete(w); E(w, 'window.__N = []'); reset(w); await sleep(3200); const n = E(w, 'window.__N.slice()');
    check('ST6 обычный день: «Получено задание на день…» как раньше', n.includes(ST) && !n.some(x => x.startsWith('Действует эффект')), JSON.stringify(n)); }
}


console.log(results.join('\n'));
console.log(`Итого: ${results.filter(r => r.startsWith('OK')).length} OK, ${results.filter(r => r.startsWith('FAIL')).length} FAIL`);
process.exit(0);
})();
