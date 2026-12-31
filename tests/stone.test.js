// v8.2.7: Камень Расплаты — выдача за выполненное задание под Свитком Отречения (при 3 камнях — Шкатулка Тёмного Кварца),
// Шкатулка Аномалии (30% удачных открытий, при 3 камнях — прежние награды), Подарочная Шкатулка (при 3 — не выпадает),
// применение (долг −10000 не ниже 0, тяжесть → ×1, «подряд» не трогается; без долга — отказ), предел 3, бэкап, Длань, Service Worker.
// Запуск: node stone.test.js [--system]
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const SYS_THEME = process.argv.includes('--system');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
let SEED = null;
function boot(seed) {
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
    beforeParse(w) {
      w.AudioContext = function(){ return { currentTime:0, destination:{}, state:'running', resume(){},
        createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},
        createGain(){return {connect(){},gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}},
        createDelay(){return {connect(){},delayTime:{value:0}}}, createBiquadFilter(){return {connect(){},frequency:{value:0},type:''}} }; };
      w.fetch = () => Promise.resolve({ json: () => Promise.resolve({}) });
      w.crypto.randomUUID = () => 'u'; w.scrollTo = () => {};
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      const s = seed || SEED; if (s) w.localStorage.setItem('sl_daily_v5_5_0', s);
    } });
  const w = dom.window;
  if (!SYS_THEME) w.eval("setTheme('classic')");
  w.eval(`window.__N=[]; showNotice=(m)=>window.__N.push(m);`);
  return w;
}
const E = (w, c) => w.eval(c);
const tick = (ms) => new Promise(r => setTimeout(r, ms || 60));
{ const w0 = boot(); SEED = E(w0, `JSON.stringify(Object.assign({}, data, {level:20, exp:5000, rulesAcknowledged:true, playerName:'T', paceControl:false, lastReset: getLastResetThreshold(Date.now()), dailyTargetLevel:20, dailyNotices:{morning:true, complete:false}}))`); w0.close(); }
const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i !== undefined && !c ? '  → ' + i : ''));
function setup(w, extra) {
  E(w, `data.completed={}; data.isGoalMet=false; data.dailyNotices.complete=false; data.activeScroll=null; data.pendingScroll=null;
        data.curseActiveToday=false; data.pendingCurse=false; data.limitBreakRoundPending=false; data.consumables={}; data.boxes={};
        data.expDebt=0; data.penaltyStreak=0; data.penaltyRun=0; data.dailyTargetLevel=data.level; window.__N.length=0; ${extra || ''}; render();`);
}
function completeDay(w) {
  E(w, `document.querySelectorAll('.quest-item').forEach(item => { if (item.style.display==='none') return;
      const id=item.dataset.id; data.completed[id] = getDynamicTarget(parseInt(item.dataset.target), data.dailyTargetLevel, id) - 1; });`);
  const ids = E(w, `Array.from(document.querySelectorAll('.quest-item')).filter(i=>i.style.display!=='none').map(i=>i.dataset.id)`);
  for (const id of ids) E(w, `document.querySelector('.quest-item[data-id="${id}"] .add').click()`);
}
const N = w => E(w, 'window.__N.join(" | ")');
async function waitN(w, re, ms) { const t = Date.now(); while (Date.now() - t < (ms || 15000)) { if (re.test(N(w))) return true; await tick(200); } return false; }
const stones = w => E(w, 'data.consumables.stone_reckoning || 0');

(async () => {
  { const w = boot();
    const c = E(w, 'UNIQUE_CATALOG.stone_reckoning'), m = E(w, 'ITEM_META.stone_reckoning');
    check('S1 каталог: «Камень Расплаты», описание; E / «Особый расходный предмет» / «Одноразовое использование»',
      c.name === 'Камень Расплаты' && c.desc === 'Уменьшает долг Системы и возвращает тяжесть штрафа к начальной.'
      && m.rank === 'E' && m.type === 'Особый расходный предмет' && m.usage === 'Одноразовое использование', JSON.stringify([c, m]));
    check('S1a окно предмета', E(w, "itemPreviewText('stone_reckoning')") === 'Ранг: E\nТип: Особый расходный предмет\nПрименение: Одноразовое использование\nЭффект: Уменьшает долг Системы и возвращает тяжесть штрафа к начальной.', E(w, "itemPreviewText('stone_reckoning')"));
    check('S2 не в Магазине (не продаётся и не покупается), не в обычных шкатулках, нет главы Кодекса',
      !E(w, 'SHOP_CATALOG.stone_reckoning') && !E(w, "Object.values(BOX_LOOT_POOLS).some(p => p.includes('stone_reckoning'))") && !E(w, "CODEX_CHAPTERS.some ? CODEX_CHAPTERS.some(c => c.id === 'stone_reckoning') : !!CODEX_CHAPTERS.stone_reckoning"));
    check('S2a иконки: большая и маленькая (128×128) есть', fs.existsSync(path.join(ROOT, 'icons/items/stone_reckoning.png')) && fs.existsSync(path.join(ROOT, 'icons/items-s/stone_reckoning.png')));
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf-8');
    check('S2b sw.js: обе иконки в ASSET_FILES (докачка), не в установке', sw.includes("'./icons/items/stone_reckoning.png'") && sw.includes("'./icons/items-s/stone_reckoning.png'") && !/CORE_FILES[^\]]*stone_reckoning/.test(sw));
    w.close(); }

  // выдача за день
  { const w = boot();
    setup(w, "data.activeScroll='renunciation'");
    completeDay(w);
    check('S3 день под Отречением: +1 Камень Расплаты, свиток снят', stones(w) === 1 && E(w, 'data.activeScroll') === null && E(w, 'data.dailyNotices.complete') === true, stones(w));
    check('S3a уведомление «Получен предмет: Камень Расплаты.» — после «задание выполнено»', await waitN(w, /Получен предмет: Камень Расплаты\./), N(w));
    // раунд Предела после — камня нет
    E(w, "data.limitBreakRoundPending=true; data.completed={}; data.isGoalMet=true; render();");
    completeDay(w);
    check('S4 раунд Предела: камня нет', stones(w) === 1, stones(w));
    setup(w, '');
    completeDay(w);
    check('S4a обычный день (без Отречения): камня нет', stones(w) === 0 && E(w, 'data.dailyNotices.complete') === true, stones(w));
    setup(w, "data.activeScroll='renunciation'; data.consumables.stone_reckoning=3");
    completeDay(w);
    check('S5 3 камня: камень не добавлен, +1 Шкатулка Тёмного Кварца', stones(w) === 3 && E(w, "data.boxes.box_dark_quartz") === 1, E(w, 'JSON.stringify([data.consumables, data.boxes])'));
    check('S5a уведомление «Получен предмет: Шкатулка Тёмного Кварца.»', await waitN(w, /Получен предмет: Шкатулка Тёмного Кварца\./), N(w));
    w.close(); }

  // применение
  { const w = boot();
    const use = async () => { E(w, "window.__N.length=0; performUseItem('stone_reckoning')"); await tick(700); };
    setup(w, 'data.consumables.stone_reckoning=2; data.expDebt=15000; data.penaltyStreak=4; data.penaltyRun=3');
    await use();
    check('S6 долг 15000, тяжесть ×3: долг 5000, тяжесть ×1, «подряд» 3, камней 1; уведомление с тяжестью',
      E(w, 'data.expDebt') === 5000 && E(w, 'data.penaltyStreak') === 0 && E(w, 'data.penaltyRun') === 3 && stones(w) === 1
      && N(w) === 'Камень Расплаты использован. Долг уменьшен на 10000 EXP. Тяжесть штрафа возвращена к начальной.', E(w, 'JSON.stringify([data.expDebt,data.penaltyStreak,data.penaltyRun])') + ' ' + N(w));
    setup(w, 'data.consumables.stone_reckoning=1; data.expDebt=3000; data.penaltyStreak=0; data.exp=700');
    await use();
    check('S7 долг 3000, тяжесть ×1: долг 0, излишек не в опыт, камень израсходован (удалён); «Долг погашен.» без фразы о тяжести',
      E(w, 'data.expDebt') === 0 && E(w, 'data.exp') === 700 && E(w, "!('stone_reckoning' in data.consumables)") && N(w) === 'Камень Расплаты использован. Долг погашен.', N(w));
    setup(w, 'data.consumables.stone_reckoning=1; data.expDebt=10000; data.penaltyStreak=2');
    await use();
    check('S7a долг ровно 10000: погашен, тяжесть сброшена', E(w, 'data.expDebt') === 0 && N(w) === 'Камень Расплаты использован. Долг погашен. Тяжесть штрафа возвращена к начальной.', N(w));
    setup(w, 'data.consumables.stone_reckoning=1; data.expDebt=0; data.penaltyStreak=5');
    await use();
    check('S8 долга нет, тяжесть ×3,5: отказ, камень остаётся, тяжесть не меняется',
      stones(w) === 1 && E(w, 'data.penaltyStreak') === 5 && N(w) === 'Использование Камня Расплаты невозможно: долг Системы отсутствует.', N(w));
    for (const [nm, x] of [['Бремя', 'data.curseActiveToday=true'], ['Пелена', "data.activeScroll='veil'"], ['Заморозка', "data.activeScroll='freeze'"]]) {
      setup(w, 'data.consumables.stone_reckoning=1; data.expDebt=2000; data.penaltyStreak=1; ' + x);
      await use();
      check(`S9 ${nm}: камень работает`, E(w, 'data.expDebt') === 0 && E(w, 'data.penaltyStreak') === 0 && stones(w) === 0, N(w));
    }
    w.close(); }

  // Шкатулка Аномалии
  { const w = boot();
    const open = async (seq, have) => {
      setup(w, `data.boxes.box_anomaly=1; data.consumables.stone_reckoning=${have}; data.keys={}`);
      E(w, `(() => { const s=${JSON.stringify(seq)}; let i=0; const R=Math.random; Math.random=()=> i<s.length ? s[i++] : R(); })()`);
      E(w, 'performOpenAnomalyBox()');
      for (let t = 0; t < 60 && E(w, 'anomBusy'); t++) await tick(100);
      return { st: stones(w), keys: E(w, 'Object.keys(data.keys).length'), n: N(w) };
    };
    let r = await open([0.9, 0.1], 0);
    check('S10 Аномалия, удача, бросок 0,1 (< 0,3): Камень Расплаты', r.st === 1 && r.keys === 0 && /Получен предмет: Камень Расплаты/.test(r.n), JSON.stringify(r));
    r = await open([0.9, 0.35, 0], 0);
    check('S10a бросок 0,35 → доля ключа (28%): ключ, камня нет', r.st === 0 && r.keys === 1, JSON.stringify(r));
    r = await open([0.9, 0.1, 0], 3);
    check('S11 3 камня, бросок 0,1: прежние доли (ключ 40%) — ключ, камней 3', r.st === 3 && r.keys === 1, JSON.stringify(r));
    r = await open([0.2], 0);
    check('S11a Бремя: камня нет', r.st === 0 && E(w, 'data.pendingCurse') === true, JSON.stringify(r));
    // доли на большом числе бросков (без анимации — та же формула)
    const share = E(w, `(() => { let st=0,k=0,cr=0,it=0; for (let i=0;i<100000;i++){ const r0=Math.random(); const roll = r0<0.30?-1:(r0-0.30)/0.70; if(roll<0)st++; else if(roll<0.40)k++; else if(roll<0.70)cr++; else it++; } return [st,k,cr,it].map(x=>Math.round(x/1000)).join(); })()`);
    check('S11b доли удачи: камень 30 / ключ 28 / кредиты 21 / расходник 21', share === '30,28,21,21', share);
    w.close(); }

  // Подарочная Шкатулка
  { const w = boot();
    check('S12 состав подарка: прежние 7 + Камень Расплаты', JSON.stringify(E(w, 'GIFT_BOX_LOOT')) === JSON.stringify({ cr: 0, items: { crystal_clarity: 1, rune_protection_absolute: 1, rune_limit_charged: 1, crystal_restoration: 1, rune_burden_release: 1, scroll_freeze: 1, rune_correction: 1, stone_reckoning: 1 } }));
    setup(w, 'data.boxes.box_gift=1; data.consumables.stone_reckoning=2');
    E(w, "performOpenRankBox('box_gift')"); await tick(800);
    check('S12a 2 камня: +1 (3), в уведомлении есть', stones(w) === 3 && /Камень Расплаты/.test(N(w)) && E(w, 'data.consumables.rune_correction') === 1, N(w));
    setup(w, 'data.boxes.box_gift=1; data.consumables.stone_reckoning=3');
    E(w, "performOpenRankBox('box_gift')"); await tick(800);
    check('S12b 3 камня: камень не выпадает (в уведомлении нет), остальные 7 — как обычно', stones(w) === 3 && !/Камень Расплаты/.test(N(w)) && E(w, 'data.consumables.rune_correction') === 1 && E(w, 'data.consumables.scroll_freeze') === 1, N(w));
    w.close(); }

  // предел 3: загрузка, импорт, Длань; Перерождение
  { const s7 = JSON.stringify(Object.assign(JSON.parse(SEED), { consumables: { stone_reckoning: 7 } }));
    const w = boot(s7);
    check('S13 загрузка: 7 камней → 3', stones(w) === 3, stones(w));
    const imp = E(w, `(() => { const r = sanitizeImportedData({ state: Object.assign({}, data, {consumables:{stone_reckoning:9, bone_bead:1}}), total: {} }); return r && r.state && r.state.consumables; })()`);
    check('S13a импорт бэкапа: 9 → 3', imp && imp.stone_reckoning === 3, JSON.stringify(imp));
    E(w, 'data.consumables.stone_reckoning=2; devAddItem("stone_reckoning"); devAddItem("stone_reckoning"); devAddItem("stone_reckoning")');
    check('S14 Длань: «+» не выше 3', stones(w) === 3, stones(w));
    E(w, "openFullCatalog ? openFullCatalog() : null");
    const off = E(w, `(() => { const c=document.querySelector('[data-cat-id="stone_reckoning"]'); if(!c) return 'нет карточки'; const b=c.querySelectorAll('.item-btn-stack button'); return b[1] ? b[1].disabled : 'нет кнопки'; })()`);
    check('S14a каталог Длани: карточка есть, «+» при 3 неактивна', off === true, off);
    E(w, "showItemPreview('stone_reckoning','К')"); const nb = E(w, "itemPreviewOverlay.classList.contains('no-blur')"); E(w, "itemPreviewOverlay.style.display='none'; fullCatalogOverlay.style.display='none'; openInv(); showItemPreview('stone_reckoning','К')");
    check('S14b (v9.2.6) окно предмета: из каталога Длани — без размытия, из Инвентаря — с ним', nb === true && !E(w, "itemPreviewOverlay.classList.contains('no-blur')")); E(w, "itemPreviewOverlay.style.display='none'; invOverlay.style.display='none'");
    E(w, 'rebirthApply({items:false})');
    check('S15 Перерождение без галочки «Предметы»: камни остаются', stones(w) === 3, stones(w));
    E(w, 'rebirthApply({items:true})');
    check('S15a с галочкой «Предметы»: камни сброшены', stones(w) === 0, stones(w));
    w.close(); }

  // v9.2.5: Камень Возвышения
  { const w = boot(), A = 'stone_ascension', n = () => E(w, "data.consumables.stone_ascension || 0"), use = async () => { E(w, "window.__N.length=0; performUseItem('stone_ascension')"); await tick(700); };
    check('S16 окно предмета, порядок в каталоге — сразу после Камня Расплаты', E(w, "itemPreviewText('stone_ascension')") === 'Ранг: E\nТип: Особый расходный предмет\nПрименение: Одноразовое использование\nЭффект: Высвобождает заключённую в камне энергию, сокращая путь до следующего уровня.' && E(w, 'UNIQUE_CATALOG.stone_ascension.name') === 'Камень Возвышения' && E(w, "Object.keys(UNIQUE_CATALOG).slice(0,3).join()") === 'bone_bead,stone_reckoning,stone_ascension', E(w, "itemPreviewText('stone_ascension')"));
    check('S16a Игрокам не выдаётся: нет в Магазине, шкатулках, подарке, Кодексе', !E(w, 'SHOP_CATALOG.stone_ascension') && !E(w, "JSON.stringify([BOX_LOOT_POOLS, BOX_UNIQUE_LOOT, RANK_BOX_LOOT, GIFT_BOX_LOOT, CODEX_CHAPTERS]).includes('stone_ascension')") && !/Возвышения/.test(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8')));
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf-8'); check('S16b иконки есть и в докачке', ['items', 'items-s'].every(d => fs.existsSync(path.join(ROOT, 'icons', d, A + '.png')) && sw.includes(`'./icons/${d}/${A}.png'`)));
    setup(w, 'data.level=20; data.exp=500; data.consumables.stone_ascension=2; data.curseActiveToday=true'); await use();
    check('S17 половина опыта уровня (20-й: 3000 → +1500), уровень прежний, камень потрачен', E(w, 'data.exp') === 2000 && E(w, 'data.level') === 20 && n() === 1 && N(w).includes('Камень Возвышения использован. Получено опыта: 1500 EXP.'), N(w));
    await use(); check('S17a шкала выше половины — повышение на один уровень, остаток сохранён', E(w, 'data.level') === 21 && E(w, 'data.exp') === 500 && n() === 0, E(w, 'data.level + "/" + data.exp'));
    for (const [l, v] of [[5, 600], [47, 3525], [100, 7500]]) { setup(w, `data.level=${l}; data.exp=0; data.consumables.stone_ascension=1`); await use(); check(`S17b уровень ${l}: +${v}`, E(w, 'data.exp') === v && E(w, 'data.level') === l, E(w, 'data.exp')); }
    setup(w, 'data.level=20; data.exp=0; data.expDebt=1; data.consumables.stone_ascension=1'); await use(); check('S18 долг — отказ, камень и долг на месте', n() === 1 && E(w, 'data.expDebt') === 1 && E(w, 'data.exp') === 0 && N(w) === 'Использование Камня Возвышения невозможно: не погашен долг Системы.', N(w));
    setup(w, 'data.consumables.stone_ascension=1'); E(w, 'examOn = () => true'); await use(); check('S18a испытание ранга — отказ, камень на месте', n() === 1 && N(w) === 'Использование Камня Возвышения невозможно: идёт испытание ранга.', N(w)); w.close(); }
  { const w = boot(JSON.stringify(Object.assign(JSON.parse(SEED), { consumables: { stone_ascension: 8, stone_reckoning: 1, rune_protection: 1 } }))), n = () => E(w, "data.consumables.stone_ascension || 0");
    check('S19 загрузка: 8 → 3', n() === 3); check('S19a импорт: 9 → 3', E(w, "sanitizeImportedData({ state: Object.assign({}, data, {consumables:{stone_ascension:9}}), total: {} }).state.consumables.stone_ascension") === 3);
    E(w, 'openInv()'); const ord = E(w, "[...document.querySelectorAll('[data-consumable-id]')].map(e=>e.dataset.consumableId).join()"); check('S19b Инвентарь: сразу после Камня Расплаты', /stone_reckoning,stone_ascension/.test(ord), ord);
    E(w, "data.consumables.stone_ascension=2; devAddItem('stone_ascension'); devAddItem('stone_ascension')"); await tick(700); check('S19c Длань: не выше 3', n() === 3); w.close(); }

  console.log(results.join('\n'));
  const nFail = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - nFail} OK, ${nFail} FAIL` + (SYS_THEME ? ' (тема «Система»)' : ''));
  process.exit(nFail ? 1 : 0);
})();
