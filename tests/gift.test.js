// v8.2.1: новогодний подарок — Подарочная Шкатулка: период 25.12–14.01, один раз за сезон, условие (выполненный день или уровень 2+),
// окно «ПОДАРОК СИСТЕМЫ» (только «Принять»), уведомление после, отметка (данные + отдельный ключ — бэкап не даёт второй подарок),
// Перерождение, испытание, открытие (состав без кредитов), свечение, Длань, Service Worker.
// Запуск: node gift.test.js [--system]
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path');
const SYS_THEME = process.argv.includes('--system');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
let SEED = null;
function boot(seed, giftKey) {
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
      if (giftKey) w.localStorage.setItem('sl_gift_v8', giftKey);
    } });
  const w = dom.window;
  if (!SYS_THEME) w.eval("setTheme('classic')");
  w.eval(`window.__N=[]; showNotice=(m)=>window.__N.push(m);`);
  return w;
}
const E = (w, c) => w.eval(c);
const tick = (ms) => new Promise(r => setTimeout(r, ms || 60));
{ const w0 = boot(); SEED = E(w0, `JSON.stringify(Object.assign({}, data, {level:3, exp:0, rulesAcknowledged:true, playerName:'T', lastReset: getLastResetThreshold(Date.now()), dailyTargetLevel:3, dailyNotices:{morning:true, complete:false}}))`); w0.close(); }
const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i !== undefined && !c ? '  → ' + i : ''));
const ov = w => w.document.getElementById('giftOv');

(async () => {
  { const w = boot();
    check('G1 версия 9.2.11', E(w, 'APP_VERSION') === '9.2.11' && /v9\.2\.11/.test(w.document.title));
    // G2 период
    const S = (y, m, d, h, mi) => E(w, `giftSeason(new Date(${y}, ${m}, ${d}, ${h || 0}, ${mi || 0}))`);
    check('G2 период: 24.12 — нет, 25.12 00:00 и 31.12 — сезон 2026, 01.01 и 14.01 23:59 — 2026, 15.01 — нет, июль — нет',
      S(2026, 11, 24, 23, 59) === 0 && S(2026, 11, 25) === 2026 && S(2026, 11, 31, 23, 59) === 2026 && S(2027, 0, 1) === 2026 && S(2027, 0, 14, 23, 59) === 2026 && S(2027, 0, 15) === 0 && S(2027, 6, 1) === 0,
      [S(2026, 11, 24, 23, 59), S(2026, 11, 25), S(2027, 0, 14, 23, 59), S(2027, 0, 15)]);
    // G3 каталог и описание
    const b = E(w, 'BOX_CATALOG.box_gift'), m = E(w, 'ITEM_META.box_gift');
    check('G3 шкатулка: название, описание, «Без ранга» / «Подарок» / «Расходуется при открытии»; не выпадает (нет в getAvailableBoxTiers), ключ не нужен',
      b.name === 'Подарочная Шкатулка' && b.desc === 'Подарочная шкатулка. Содержит редкие и ценные предметы. Расходуется при открытии.' && !b.requiresKey
      && m.rank === 'Без ранга' && m.type === 'Подарок' && m.usage === 'Расходуется при открытии' && E(w, "data.level=200; const r=!getAvailableBoxTiers().includes('box_gift'); data.level=3; r"));
    check('G3a окно предмета: «Ранг: Без ранга», «Тип: Подарок», «Применение: Расходуется при открытии», описание последней строкой',
      E(w, "itemPreviewText('box_gift')") === 'Ранг: Без ранга\nТип: Подарок\nПрименение: Расходуется при открытии\nПодарочная шкатулка. Содержит редкие и ценные предметы. Расходуется при открытии.', E(w, "itemPreviewText('box_gift')"));
    check('G3b состав: A без кредитов + Руна Исправления + Камень Расплаты (8.2.14)', JSON.stringify(E(w, 'GIFT_BOX_LOOT')) === JSON.stringify({ cr: 0, items: { crystal_clarity: 1, rune_protection_absolute: 1, rune_limit_charged: 1, crystal_restoration: 1, rune_burden_release: 1, scroll_freeze: 1, rune_correction: 1, stone_reckoning: 1 } }));   // v8.2.14: + Камень Расплаты
    // G4 условие
    check('G4 условие: уровень 1 без выполненного дня — нет; уровень 2 — да; уровень 1 с выполненным днём — да',
      E(w, "data.level=1; data.history={}; const a=giftEligible(); data.level=2; const b=giftEligible(); data.level=1; data.history={'2026-12-01':{status:'success'}}; const c=giftEligible(); data.level=3; [a,b,c].join()") === 'false,true,true');
    // G5 один раз за сезон
    check('G5 один раз за сезон: не получен — да; получен 2026 — нет; получен 2025 — да (новый сезон); вне периода — нет',
      E(w, "const g=giftSeason; giftSeason=()=>2026; data.giftNy=0; const a=giftDue(); data.giftNy=2026; const b=giftDue(); data.giftNy=2025; const c=giftDue(); giftSeason=()=>0; data.giftNy=0; const d=giftDue(); giftSeason=g; [a,b,c,d].join()") === 'true,false,true,false');
    // G6 условия показа (до этого — снять уведомления запуска: напоминание о задании зависит от часов, в которые идёт тест)
    E(w, "document.querySelectorAll('.sys-notice, .system-popup').forEach(e => e.remove()); notificationQueue.length = 0; notificationActive = false; pendingStartupNoticeAfterPenalty = false;");
    check('G6 окно ждёт: во время испытания (экран, итог, принятое) и при открытом окне — нет; когда ничего не открыто — да',
      E(w, "const r=[]; r.push(giftCanShow()); document.body.classList.add('exm'); r.push(giftCanShow()); document.body.classList.remove('exm'); data.examPost={step:'win'}; r.push(giftCanShow()); data.examPost=null; data.exam={st:'accepted'}; r.push(giftCanShow()); data.exam=null; openInv(); r.push(giftCanShow()); document.getElementById('invOverlay') && (document.getElementById('invOverlay').style.display='none'); document.querySelectorAll('.status-overlay').forEach(o=>o.style.display='none'); r.push(giftCanShow()); r.join()") === 'true,false,false,false,false,true',
      E(w, "giftCanShow()"));
    w.close(); }
  // G7 окно и «Принять»
  { const w = boot();
    E(w, "giftSeason = () => 2026; giftShow()");
    const o = ov(w);
    check('G7 окно: «ПОДАРОК СИСТЕМЫ», «С Новым годом, Игрок!», картинка шкатулки со свечением, кнопка «Принять» (одна)',
      o.style.display === 'flex' && /ПОДАРОК СИСТЕМЫ/.test(o.textContent) && w.document.getElementById('giftText').textContent === 'С Новым годом, Игрок!'
      && /box_gift\.png$/.test(o.querySelector('.gift-pic img').getAttribute('src')) && o.querySelector('.gift-pic img').classList.contains('gift-glow')
      && o.querySelectorAll('button').length === 1 && o.querySelector('button').textContent.trim() === 'Принять', o.textContent.slice(0, 120));
    o.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await tick(100);
    check('G7a касание мимо кнопки окно не закрывает', o.style.display === 'flex');
    const box0 = E(w, 'data.boxes.box_gift || 0');
    o.querySelector('button').click();
    check('G8 «Принять»: окно закрыто, шкатулка в Инвентаре, отметка сезона в данных и в отдельном ключе; уведомления ещё нет',
      o.style.display === 'none' && E(w, 'data.boxes.box_gift') === box0 + 1 && E(w, 'data.giftNy') === 2026 && w.localStorage.getItem('sl_gift_v8') === '2026'
      && !E(w, 'window.__N').includes('Получен предмет: Подарочная Шкатулка.') && JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).giftNy === 2026);
    await tick(2150);
    check('G8a через 2 с — уведомление «Получен предмет: Подарочная Шкатулка.»', E(w, 'window.__N').includes('Получен предмет: Подарочная Шкатулка.'), JSON.stringify(E(w, 'window.__N')));
    check('G8b второй подарок в том же сезоне не положен', E(w, 'giftDue()') === false);
    // G9 Инвентарь: первой среди шкатулок, свечение
    E(w, "data.boxes.box_onyx=2; data.boxes.box_rank_a=1; openInv()");
    const cards = [...w.document.querySelectorAll('#inventoryContent [data-box-id], [data-box-id]')].map(c => c.getAttribute('data-box-id'));
    const gImg = w.document.querySelector('[data-box-id="box_gift"] img');
    check('G9 Инвентарь: Подарочная Шкатулка первой среди шкатулок, иконка со свечением gift-glow', cards[0] === 'box_gift' && !!gImg && gImg.classList.contains('gift-glow'), JSON.stringify(cards));
    E(w, "document.querySelectorAll('.status-overlay').forEach(o=>o.style.display='none'); showItemPreview('box_gift','Подарочная Шкатулка')");
    const pg = w.document.getElementById('itemPreviewGlow');
    check('G9a окно предмета: копия-свечение gift-glow', !!pg && pg.className === 'gift-glow' && pg.style.display === 'block');
    E(w, "document.querySelectorAll('.status-overlay').forEach(o=>o.style.display='none'); openFullCatalog()");
    const cImg = [...w.document.querySelectorAll('.item-card')].find(c => /Подарочная Шкатулка/.test(c.textContent));
    check('G9b каталог Длани: есть, со свечением, кнопки «+1» / «−1»', !!cImg && cImg.querySelector('img').classList.contains('gift-glow') && /\+1/.test(cImg.textContent));
    E(w, "document.querySelectorAll('.status-overlay').forEach(o=>o.style.display='none')");
    // G10 открытие
    const before = E(w, 'JSON.stringify({c: data.consumables, cr: data.credits, n: data.boxes.box_gift})');
    E(w, "window.__N=[]; performOpenRankBox('box_gift')"); await tick(900);
    const bf = JSON.parse(before), c1 = E(w, 'data.consumables'), ids = ['crystal_clarity', 'rune_protection_absolute', 'rune_limit_charged', 'crystal_restoration', 'rune_burden_release', 'scroll_freeze', 'rune_correction'];
    check('G10 открытие: +1 каждого из 7 предметов, кредиты не меняются, шкатулка расходуется; уведомление без кредитов',
      ids.every(i => (c1[i] || 0) === (bf.c[i] || 0) + 1) && E(w, 'data.credits') === bf.cr && (E(w, 'data.boxes.box_gift') || 0) === bf.n - 1
      && E(w, 'window.__N').some(t => /^Получены предметы: Кристалл Ясности, Руна Абсолютной Защиты/.test(t) && /Руна Исправления/.test(t) && !/Кредиты/.test(t)), JSON.stringify(E(w, 'window.__N')));
    // G11 Перерождение отметку не сбрасывает
    E(w, 'rebirthApply({})');
    check('G11 Перерождение: отметка подарка остаётся', E(w, 'data.giftNy') === 2026 && E(w, 'giftDue()') === false);
    // G12 Длань
    E(w, 'giftSysSync()');
    const info = () => w.document.getElementById('sysGiftInfo').textContent;
    const i1 = info();
    E(w, 'giftSeason = () => 0; sysGiftShow()');
    const i2 = info(), due = E(w, 'giftDue()');
    E(w, 'giftForce = false; sysGiftReset()');
    check('G12 Длань: «получен (сезон 2026/27)», «Показать окно…» — подарок положен и вне периода (окно — после закрытия Длани), «Сбросить отметку» — данные и ключ',
      i1 === 'Новогодний подарок: получен (сезон 2026/27).' && /Окно подарка появится после закрытия Длани\./.test(i2) && due === true
      && info() === 'Новогодний подарок: не получен.' && E(w, 'data.giftNy') === 0 && w.localStorage.getItem('sl_gift_v8') === null, [i1, i2, info()]);
    check('G12a раздел «Подарки» в Длани с двумя кнопками', (() => { const t = [...w.document.querySelectorAll('.backup-section-title')].find(x => x.textContent === 'Подарки'); const sec = t && t.parentElement; return !!sec && /Показать окно подарка сейчас/.test(sec.textContent) && /Сбросить отметку подарка/.test(sec.textContent); })());
    w.close(); }
  // G13 бэкап не даёт второй подарок: данные без отметки, ключ — с отметкой
  { const seed = JSON.stringify(Object.assign(JSON.parse(SEED), { giftNy: 0 }));
    const w = boot(seed, '2026');
    check('G13 загрузка: отметка берётся и из отдельного ключа (импорт старого бэкапа не даёт второй подарок)', E(w, 'data.giftNy') === 2026 && E(w, 'giftSeason=()=>2026; giftDue()') === false);
    check('G13a импорт: отметка из бэкапа переносится, мусор отбрасывается', E(w, "sanitizeImportedData({state: Object.assign({}, data, {giftNy: 2025}), total: {}}).state.giftNy") === 2025 && E(w, "sanitizeImportedData({state: Object.assign({}, data, {giftNy: 'x'}), total: {}}).state.giftNy") === 0);
    w.close(); }
  // G14 Service Worker и иконки
  { const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf-8');
    const big = fs.readFileSync(path.join(ROOT, 'icons/items/box_gift.png')), small = fs.readFileSync(path.join(ROOT, 'icons/items-s/box_gift.png'));
    const dim = b => [b.readUInt32BE(16), b.readUInt32BE(20)].join('x');
    check('G14 иконки 256 и 128 px; обе в ASSET_FILES; CACHE_VERSION v8-2-3', dim(big) === '256x256' && dim(small) === '128x128'
      && sw.includes("'./icons/items/box_gift.png'") && sw.includes("'./icons/items-s/box_gift.png'") && /CACHE_VERSION = 'v9-2-11'/.test(sw), [dim(big), dim(small)]); }

  results.forEach(r => console.log(r));
  const f = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - f} OK, ${f} FAIL`);
  process.exit(f ? 1 : 0);
})();
