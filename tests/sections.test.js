// v9.2.18: разделы Инвентаря и каталога Длани (раскрытие касанием) и титул «Стремительный» (перенос с «Марафонец»).
// Движение и размеры — только в Chromium (в jsdom нет animate): здесь — раскладка, состояние, сохранение места, классы фона.
// Запуск: node sections.test.js [--system]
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
const J = (w, c) => JSON.parse(w.eval(`JSON.stringify(${c})`));
(async () => {
  const w = boot(), D = w.document, $ = id => D.getElementById(id);
  E(w, "data.level=40; data.inventory=['crystal_speed','amulet_will']; data.boxes={box_basalt:22,box_onyx:18}; data.keys={}; data.consumables={rune_cleansing:5,scroll_contract:2}; openInv()");
  const heads = id => [...$(id).querySelectorAll('.acS')].map(s => s.dataset.s + ':' + s.querySelector('.ct').textContent), open = id => [...$(id).querySelectorAll('.acS.op')].map(s => s.dataset.s).join();
  const sec = (id, n) => [...$(id).querySelectorAll('.acS')].find(s => s.dataset.s === n), tap = (id, n) => sec(id, n).firstChild.click();
  check('AC1 порядок и число — наименования, а не штуки; пустой раздел — «пусто»', heads('invContent').slice(-5).join() === 'Артефакты:2,Шкатулки:2,Ключи:пусто,Свитки:1,Расходники:1', heads('invContent').join());
  check('AC2 первый вход — всё свёрнуто; карточки закрытого раздела не показаны', open('invContent') === '' && w.getComputedStyle(sec('invContent', 'Шкатулки').lastChild).display === 'none');
  check('AC3 картинки в заголовке: не больше четырёх, по карточкам', sec('invContent', 'Шкатулки').querySelectorAll('.th img').length === 2 && [...$('invContent').querySelectorAll('.th')].every(t => t.children.length <= 4));
  tap('invContent', 'Ключи'); check('AC4 пустой раздел не открывается', open('invContent') === '');
  tap('invContent', 'Шкатулки'); tap('invContent', 'Расходники');
  check('AC5 открыть можно сколько угодно; aria-expanded', open('invContent') === 'Шкатулки,Расходники' && sec('invContent', 'Расходники').firstChild.getAttribute('aria-expanded') === 'true' && w.getComputedStyle(sec('invContent', 'Расходники').lastChild).display !== 'none');
  $('invContent').parentElement.scrollTop = 77; E(w, 'data.consumables.rune_cleansing=4; openInv()');
  check('AC6 пересборка открытого окна: разделы и прокрутка на месте', open('invContent') === 'Шкатулки,Расходники' && $('invContent').parentElement.scrollTop === 77 && !$('invContent').style.minHeight);
  E(w, 'data.consumables.rune_cleansing=0; openInv()'); check('AC7 последний предмет израсходован — «пусто» и закрыт, сосед открыт', open('invContent') === 'Шкатулки' && sec('invContent', 'Расходники').classList.contains('em'));
  await tick(); check('AC8 под окном: главный экран не рисуется', D.body.classList.contains('acc-open') && !D.body.classList.contains('acc-cat'));
  E(w, 'closeInv()'); await tick(); check('AC9 после закрытия главный экран вернулся', !D.body.classList.contains('acc-open'));
  E(w, 'openInv()'); check('AC10 повторный вход: открыто то же, прокрутка сверху', open('invContent') === 'Шкатулки' && $('invContent').parentElement.scrollTop === 0);
  tap('invContent', 'Шкатулки'); check('AC11 повторное касание закрывает', open('invContent') === ''); E(w, 'closeInv()');
  E(w, 'openFullCatalog()'); await tick();
  const n = [...$('fullCatalogContent').querySelectorAll('.acS')].every(s => +s.querySelector('.ct').textContent === s.querySelectorAll('.item-card').length);
  check('AC12 каталог: число наименований, без картинок; окно Длани под ним не рисуется', n && !$('fullCatalogContent').querySelector('.th') && D.body.classList.contains('acc-cat'));
  tap('fullCatalogContent', 'Свитки'); const card = D.querySelector('#fullCatalogContent [data-cat-id="scroll_freeze"]'); E(w, "flashThenRun=(s,f)=>f(); devAddItem('scroll_freeze')");
  check('AC13 «+1»: та же карточка, раздел открыт; разделы окон независимы', card === D.querySelector('#fullCatalogContent [data-cat-id="scroll_freeze"]') && open('fullCatalogContent') === 'Свитки' && E(w, 'Acc.W.inv.open.size') === 0);
  $('fullCatalogOverlay').style.display = 'none'; await tick(); check('AC14 каталог закрыт — классов фона нет', !D.body.classList.contains('acc-open') && !D.body.classList.contains('acc-cat'));
  const bd = id => w.getComputedStyle($(id)).background; check('AC15 фон без размытия — только у двух окон', /0?\.82/.test(bd('invOverlay')) && /0?\.82/.test(bd('fullCatalogOverlay')) && !/0?\.82/.test(bd('shopOverlay')), bd('invOverlay') + ' | ' + bd('shopOverlay'));
  w.close();
  // титул
  const old = JSON.parse(SEED); old.titlesUnlocked = ['Новичок', 'Бегущий', 'Марафонец']; old.activeTitle = 'Марафонец'; old.codexUnlocked = ['daily_quota', 'title_marathoner'];
  const w2 = boot(JSON.stringify(old)); const q = J(w2, "[data.activeTitle, data.titlesUnlocked, data.codexUnlocked.filter(x => x === 'title_marathoner').length]");
  check('ST1 «Марафонец» → «Стремительный»: активный и в списке, глава одна', q[0] === 'Стремительный' && q[1].includes('Стремительный') && !q[1].includes('Марафонец') && q[2] === 1, JSON.stringify(q));
  const im = J(w2, `(() => { const s = sanitizeImportedData({ state: ${JSON.stringify(old)}, total: {} }); const c = s.cleanState || s.state || s; return [c.activeTitle, c.titlesUnlocked]; })()`);
  check('ST2 то же при импорте бэкапа', im[0] === 'Стремительный' && im[1].includes('Стремительный') && !im[1].includes('Марафонец'), JSON.stringify(im));
  check('ST3 500 000 шагов дают титул; прежнее имя в коде — только в переносе', E(w2, "TITLES_DB['Стремительный'] && !TITLES_DB['Марафонец'] && TITLE_CODEX_MAP['Стремительный'] === 'title_marathoner' && TITLE_PRIORITY.includes('Стремительный')") && (html.match(/Марафонец/g) || []).length === 3);
  w2.close();
  // v9.2.22: выбор титула
  { const w3 = boot(SEED), set = (un, ac) => E(w3, `totalStats.pushups = totalStats.steps = 0; data.titlesUnlocked = ${JSON.stringify(un)}; data.activeTitle = '${ac}'; window.__n = []; showSystemPopup = (t, m) => __n.push(t + ' | ' + m); fxNotice = f => f()`), get = n => { E(w3, `unlockTitle('${n}')`); return [E(w3, 'data.activeTitle'), E(w3, '__n[0]')]; };
    const line = ' Выбрать титул можно в Инвентаре.'; let a;
    set(['Новичок', 'Целеустремлённый'], 'Целеустремлённый'); a = get('Неутомимый'); check('ST4 менее полезный не сменяет активный, в уведомлении — где выбрать', a[0] === 'Целеустремлённый' && a[1].endsWith('увеличен на 15%.' + line), a);
    set(['Новичок', 'Целеустремлённый'], 'Целеустремлённый'); a = get('Стремительный'); check('ST5 более полезный становится активным, строки нет', a[0] === 'Стремительный' && !a[1].includes(line), a);
    set(['Новичок', 'Бегущий', 'Непреклонный'], 'Непреклонный'); a = get('Покоритель горизонта'); check('ST6 выбранный вручную новый не сменяет', a[0] === 'Непреклонный' && a[1].endsWith(line), a);
    set(['Новичок'], 'Новичок'); a = get('Непреклонный'); check('ST7 после «Новичка» — любой', a[0] === 'Непреклонный', a);
    set(['Новичок', 'Неутомимый'], 'Неутомимый'); E(w3, 'awakenedGrant()'); const b = J(w3, '[data.activeTitle, data.titlesUnlocked]'); set(['Новичок', 'Неутомимый', 'Непреклонный'], 'Непреклонный'); E(w3, 'awakenedGrant()'); const c = E(w3, 'data.activeTitle');
    check('ST8 «Пробужденный»: сменяет менее полезный, «Новичок» уходит, выбранный вручную остаётся', b[0] === 'Пробужденный' && !b[1].includes('Новичок') && c === 'Непреклонный', [b, c]);
    set(['Новичок', 'Торговец Врат', 'Неутомимый', 'Целеустремлённый', 'Стремительный'], 'Неутомимый'); E(w3, 'openInv()');
    const names = [...w3.document.querySelectorAll('#invContent .acS[data-s="Титулы"] .item-name')].map(x => x.textContent.replace(' ●', '')); check('ST9 Инвентарь: самый полезный — сверху', names.join() === 'Стремительный,Целеустремлённый,Неутомимый,Торговец Врат,Новичок', names);
    check('ST10 порядок — все титулы по разу', E(w3, 'TITLE_PRIORITY.slice().sort().join() === Object.keys(TITLES_DB).sort().join()')); w3.close(); }
  results.forEach(r => console.log(r)); const f = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - f} OK, ${f} FAIL`); process.exit(f ? 1 : 0);
})();
