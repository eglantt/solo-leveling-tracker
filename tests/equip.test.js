// v9.0.0: экипировка — Доспех Монарха Теней (пять элементов) и Теневой меч: выдача и невозможность второго экземпляра, бонусы опыта по всем
// ступеням уровня, полный комплект (замена, а не сумма), резонанс, штраф и тяжесть, очки за уровень, Отречение, где видна, окно выдачи, Длань,
// Перерождение и Чаша, сохранение и бэкап. Фигура — только снимками в Chromium.
// Запуск: node equip.test.js [--system]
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
{ const w0 = boot(); SEED = E(w0, `JSON.stringify(Object.assign({}, data, {level:3, exp:0, rulesAcknowledged:true, playerName:'T', lastReset: getLastResetThreshold(Date.now()), dailyTargetLevel:3, dailyNotices:{morning:true, complete:false}}))`); w0.close(); }
const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i !== undefined && !c ? '  → ' + i : ''));

const ALL = "['armor_pauldrons','armor_greaves','armor_bracers','armor_breastplate','armor_helmet']";
const set = (w, have, on, v) => E(w, `data.gear = gearClean({ have: ${have}, on: ${on}, v: ${v === undefined ? 1 : v} })`);
const eq = (n, a, b) => check(n, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + ' ≠ ' + JSON.stringify(b));
const IDS = "['pushups','squats','pullups','press','steps']";

(async () => {
  { const w = boot(), $ = id => w.document.getElementById(id);
    check('EQ0 версия 9.2.22', E(w, 'APP_VERSION') === '9.2.22');
    // --- данные ---
    eq('EQ1 чистка данных: мусор, повторы, надетое без полученного — убраны; порядок — по рангам', E(w, "gearClean({have:['sword_shadow','x','armor_greaves','armor_greaves'],on:['armor_helmet','sword_shadow'],v:7})"), { have: ['armor_greaves', 'sword_shadow'], on: ['sword_shadow'], v: 0, r: 0, z: 0 });
    eq('EQ1a пусто и кривое — без ошибки', E(w, "[null,5,'a',[],{have:3}].map(x=>JSON.stringify(gearClean(x))).join('|')"), Array(5).fill('{"have":[],"on":[],"v":0,"r":0,"z":0}').join('|'));
    // --- проценты: все сочетания надетого × ступени уровня, против независимого расчёта ---
    { const one = [3,4,5,6,7,8], helm = [2,2,3,3,4,4], full = [8,10,12,14,16,18], L = [[1,0],[19,0],[20,1],[39,1],[40,2],[59,2],[60,3],[79,3],[80,4],[99,4],[100,5],[250,5]], A = E(w, ALL), ex = { armor_pauldrons: ['pushups'], armor_greaves: ['squats','steps'], armor_bracers: ['pullups'], armor_breastplate: ['press'] }; let bad = [], n = 0;
      for (let m = 0; m < 64; m++) { const on = A.filter((_, i) => m >> i & 1), sw = !!(m & 32); set(w, JSON.stringify(on.concat(sw ? ['sword_shadow'] : [])), JSON.stringify(on.concat(sw ? ['sword_shadow'] : [])));
        for (const [lv, k] of L) for (const x of ['pushups','squats','pullups','press','steps']) { n++; let p = on.length === 5 ? full[k] : on.reduce((s, g) => s + (g === 'armor_helmet' ? helm[k] : ex[g].includes(x) ? one[k] : 0), 0); if (sw && x !== 'steps') p += on.length === 5 ? 15 : 10; const g = E(w, `gearExpPct(${lv},'${x}')`); if (g !== p) bad.push([m, lv, x, g, p]); }
        if (E(w, 'gearCutPct()') !== (on.length === 5 ? 20 : on.length * 3) || E(w, 'gearPoints()') !== on.length) bad.push(['cut/pts', m]); }
      check(`EQ2 проценты опыта, защита и очки: ${n} сочетаний`, !bad.length, JSON.stringify(bad.slice(0, 4))); }
    // --- фактическая награда ---
    { const X = (gear, extra) => { set(w, gear, gear); return E(w, `(()=>{data.level=40; data.stats={str:30,agi:10,sta:10,int:20,per:10}; data.activeTitle='Новичок'; data.equippedArtifacts=[null,null,null,null]; data.expBoostToday=0; data.isGoalMet=false; data.activeScroll=null; ${extra || ''}; const r=${IDS}.map(i=>getDynamicExp(100,40,i)); data.activeScroll=null; data.isGoalMet=false; return r;})()`); };
      const base = X('[]'), M = E(w, "[1+39*0.05+10*0.01, 1+20*0.0015]"), want = (p, i) => Math.floor(100 * M[0] * (1 + p / 100) * (i < 4 ? M[1] : 1) + 1e-9);
      eq('EQ3 награда без экипировки — прежняя', base, [0,1,2,3,4].map(i => want(0, i)));
      eq('EQ3a полный комплект на 40-м: +12% ко всем', X(ALL), [12,12,12,12,12].map(want));
      eq('EQ3b с мечом (резонанс): +27% силовым, +12% бегу', X(ALL.replace(']', ",'sword_shadow']")), [27,27,27,27,12].map(want));
      eq('EQ3c наплечники: +5% только отжиманиям', X("['armor_pauldrons']"), [5,0,0,0,0].map(want));
      eq('EQ3d Свиток Отречения отключает опыт', X(ALL.replace(']', ",'sword_shadow']"), "data.activeScroll='renunciation'"), E(w, `(()=>{data.gear=gearClean({v:1});data.activeScroll='renunciation';const r=${IDS}.map(i=>getDynamicExp(100,40,i));data.activeScroll=null;return r;})()`));
      const p0 = X('[]', 'data.isGoalMet=true'), p1 = X(ALL, 'data.isGoalMet=true'); check('EQ3e действует и в раундах Предела', p1.every((v, i) => Math.abs(v / p0[i] - 1.12) < 0.01), p0 + ' → ' + p1); }
    // --- штраф ---
    { const F = (gear, extra) => { set(w, gear, gear); return E(w, `(()=>{data.level=40;data.stats.str=10;data.penaltyStreak=0;data.curseActiveToday=false;data.activeScroll=null;data.equippedArtifacts=[null,null,null,null];${extra || ''};const r=penaltyFraction();data.curseActiveToday=false;data.activeScroll=null;data.equippedArtifacts=[null,null,null,null];return +r.toFixed(6);})()`); }, b = F('[]');
      eq('EQ4 потери: 2 элемента −6%, полный −20%, меч не считается', [F("['armor_helmet','armor_greaves']"), F(ALL), F("['sword_shadow']")], [+(b * .94).toFixed(6), +(b * .8).toFixed(6), b]);
      eq('EQ4a после Амулета Воли; Отречение отключает', [F(ALL, "data.inventory=['amulet_will'];data.equippedArtifacts=['amulet_will',null,null,null]"), F(ALL, "data.activeScroll='renunciation'")], [+(b * .85 * .8).toFixed(6), b]);
      const chain = (gear, scr) => { set(w, gear, gear); return E(w, `(()=>{data.insurance=false;data.penaltyStreak=0;data.penaltyRun=0;data.exp=0;const r=[];for(let i=0;i<4;i++){data.activeScroll=${scr ? "'renunciation'" : 'null'};r.push(data.penaltyStreak);computePenaltyAndApply('2026-12-0'+(i+1));}data.activeScroll=null;return r.concat(data.penaltyRun);})()`); };
      eq('EQ5 тяжесть: без доспеха 0-1-2-3; полный — второй не тяжелее первого 0-0-1-2; четыре элемента и Отречение — как без него', [chain('[]'), chain(ALL), chain(ALL.replace(",'armor_helmet'", '')), chain(ALL, 1)], [[0,1,2,3,4],[0,0,1,2,4],[0,1,2,3,4],[0,1,2,3,4]]);
      eq('EQ5a цепь прервана и началась снова — тяжесть снова не растёт с первого', E(w, "(()=>{data.gear=gearClean({have:"+ALL+",on:"+ALL+",v:1});data.penaltyStreak=2;data.penaltyRun=0;computePenaltyAndApply('2026-12-09');return [data.penaltyStreak,data.penaltyRun]})()"), [2, 1]); }
    // --- очки за уровень ---
    { const P = (gear, scr) => { set(w, gear, gear); return E(w, `(()=>{data.inventory=[];data.equippedArtifacts=[null,null,null,null];data.activeScroll=${scr ? "'renunciation'" : 'null'};data.expDebt=0;data.level=12;data.statPoints=0;data.exp=getExpToNext(12);checkLevelUp();data.activeScroll=null;return data.level===13?data.statPoints:-1;})()`); };
      eq('EQ6 очки при повышении: 5 / 7 / 10; меч не даёт; под Отречением — начисляются', [P('[]'), P("['armor_helmet','armor_bracers']"), P(ALL), P("['sword_shadow']"), P(ALL, 1)], [5, 7, 10, 5, 10]); }
    // --- выдача ---
    { set(w, '[]', '[]'); E(w, "data.codexUnlocked=data.codexUnlocked.filter(c=>!/^gear/.test(c)); window.__N.length=0");
      eq('EQ7 второй экземпляр невозможен; глава — с первым элементом; уведомления', E(w, "[gearGive('armor_pauldrons'),gearGive('armor_pauldrons'),gearGive('нет'),data.gear.have.length,data.gear.on.length,data.codexUnlocked.includes('gear_parts')&&!data.codexUnlocked.includes('gear_armor'),data.codexUnlocked.includes('gear_sword')]"), [true, false, false, 1, 0, true, false]);
      await tick(1500); check('EQ7a (v9.2.0) отдельного «Получена экипировка» нет; «Записано в Кодекс» — один раз', !w.__N.some(m => /Получена экипировка/.test(m)) && w.__N.filter(m => m === 'Записано в Кодекс: Теневые доспехи').length === 1, w.__N);
      E(w, "['armor_greaves','armor_bracers','armor_breastplate'].forEach(x=>gearGive(x)); window.__N.length=0; gearGive('sword_shadow')"); check('EQ7b меч доспех не завершает', !w.__N.includes('Доспех Монарха Теней собран.'));
      E(w, "gearGive('armor_helmet')"); check('EQ7c пятый элемент получен — тайна не раскрыта', !/Монарха/.test(w.__N.join()) && !E(w, 'data.gear.r') && !E(w, "data.codexUnlocked.includes('gear_armor')"), w.__N); }
    { const R = { e: 'armor_pauldrons', d: 'armor_greaves', c: 'armor_bracers', b: 'armor_breastplate', a: 'armor_helmet', s: 'sword_shadow' }; let ok = true, inf = [];
      E(w, "flashThenRun=(s,f)=>f()");
      for (const [k, id] of Object.entries(R)) { set(w, '[]', '[]'); const g = E(w, `data.boxes={box_rank_${k}:2}; performOpenRankBox('box_rank_${k}'); const a=data.gear.have.join(); performOpenRankBox('box_rank_${k}'); [a,data.gear.have.join()]`); if (g[0] !== id || g[1] !== id) { ok = false; inf.push([k, g]); } }
      check('EQ8 шкатулка ранга E…S — свой предмет, вторая — ничего лишнего', ok, JSON.stringify(inf));
      { E(w, 'window.__cu=[...data.codexUnlocked]'); const N = k => { set(w, '[]', '[]'); E(w, `data.codexUnlocked=data.codexUnlocked.filter(c=>!/^gear/.test(c)); window.__N.length=0; data.boxes={box_rank_${k}:2}; performOpenRankBox('box_rank_${k}')`); const a = [...w.__N]; E(w, `window.__N.length=0; performOpenRankBox('box_rank_${k}')`); return [a, [...w.__N]]; }, r = N('b'), q = N('s');
        check('EQ8b (v9.2.0) экипировка — в списке первой, с пометкой цвета; затем глава; второй раз — список без неё', /^Получены предметы: %%Теневая кираса%%, .+, Кредиты \d+ ◈$/.test(r[0][0]) && r[0].length === 2 && r[0][1] === 'Записано в Кодекс: Теневые доспехи' && r[1].length === 1 && /^Получены предметы: /.test(r[1][0]) && !/кираса|%%/.test(r[1][0]) && /^Получены предметы: %%Теневой меч%%/.test(q[0][0]) && q[0][1] === 'Записано в Кодекс: Теневой меч', JSON.stringify([r, q[0]]));
        eq('EQ8c слова: один — «Получен предмет», несколько или ×N — «Получены предметы»; цвет в окне, в журнале без пометок', E(w, "[gotItems(['Руна Роста']),gotItems(['Руна Роста ×2']),gotItems(['А','Б']),noticeHtml('%%Теневая кираса%%, А'),stripNoticeMarkup('%%Теневая кираса%%, !!Б!!')]"), ['Получен предмет: Руна Роста', 'Получены предметы: Руна Роста ×2', 'Получены предметы: А, Б', '<span class="notice-gear">Теневая кираса</span>, А', 'Теневая кираса, Б']); E(w, 'data.codexUnlocked=__cu'); }
      set(w, '[]', '[]'); E(w, "['nl','sss','monarch'].concat([]).forEach(k=>{const id=Object.keys(BOX_CATALOG).find(b=>BOX_CATALOG[b].rankBox===k||b==='box_rank_'+k); if(id){data.boxes[id]=1;performOpenRankBox(id);}}); data.boxes.box_gift=1; performOpenRankBox('box_gift')");
      eq('EQ8a высшие ранги и Подарочная — без экипировки', E(w, 'data.gear.have'), []); }
    // --- где видна ---
    { set(w, '[]', '[]'); E(w, "openInv(); fillStatusBlock('st')");
      check('EQ9 ничего не получено — нигде не видна', !/Экипировка|Теневой|Монарха Теней/.test($('invContent').textContent) && $('gearSec').style.display === 'none' && !E(w, 'getActiveEffects().some(e=>e.isGear)'));
      E(w, 'ekOpen()'); check('EQ9a и окно не открывается', $('ekOv').style.display !== 'flex');
      set(w, "['armor_pauldrons','sword_shadow']", "['armor_pauldrons']"); E(w, "data.level=40; openInv(); fillStatusBlock('st')");
      const c = [...$('invContent').querySelectorAll('.gear-card')];
      check('EQ9b Инвентарь: раздел после титулов, две карточки без кнопок, надетое — ● и рамка', c.length === 2 && !c.some(x => x.querySelector('button')) && c[0].classList.contains('eq-on') && /●/.test(c[0].textContent) && !c[1].classList.contains('eq-on') && [...$('invContent').querySelectorAll('.section-title .nm')].map(x => x.textContent).slice(0, 2).join() === 'Титулы,Экипировка');
      check('EQ9c Статус: блок виден, 6 ячеек, 4 пустые, одна надета', !$('gearRow').querySelector('.no img') && $('gearSec').style.display === '' && $('gearRow').children.length === 6 && $('gearRow').querySelectorAll('.no').length === 4 && $('gearRow').querySelectorAll('.on').length === 1);
      eq('EQ9d окно предмета', E(w, "itemPreviewText('armor_greaves')"), 'Ранг: D\nТип: Доспех\nПрименение: Экипировка\nЭффект: Надетые поножи увеличивают опыт за приседания и бег на 5% и снижают потери от штрафа на 3%. При повышении уровня приносят дополнительное очко характеристик.');
      eq('EQ9e меч', E(w, "itemPreviewText('sword_shadow')"), 'Ранг: S\nТип: Оружие\nПрименение: Экипировка\nЭффект: Меч в руке Игрока увеличивает опыт за силовые упражнения на 10%.');
      eq('EQ9f остальные тексты (решение пользователя)', E(w, "['armor_pauldrons','armor_bracers','armor_breastplate','armor_helmet'].map(gearEffect)"), ['Надетые наплечники увеличивают опыт за отжимания на 5% и снижают потери от штрафа на 3%. При повышении уровня приносят дополнительное очко характеристик.', 'Надетые наручи увеличивают опыт за подтягивания на 5% и снижают потери от штрафа на 3%. При повышении уровня приносят дополнительное очко характеристик.', 'Надетая кираса увеличивает опыт за пресс на 5% и снижает потери от штрафа на 3%. При повышении уровня приносит дополнительное очко характеристик.', 'Надетый шлем увеличивает весь получаемый опыт на 3% и снижает потери от штрафа на 3%. При повышении уровня приносит дополнительное очко характеристик.']);
      eq('EQ9g описание комплекта', E(w, "itemPreviewText('armor_full')"), 'Полный комплект: опыт за все упражнения увеличен на 12%. Потери от штрафа снижены на 20%. Второй штраф подряд не тяжелее первого. При повышении уровня начисляется 5 дополнительных очков характеристик.');
      const FX = (h, s) => { set(w, h, h); return E(w, `(()=>{data.activeScroll=${s ? "'renunciation'" : 'null'}; const r=getActiveEffects().filter(e=>e.isGear).map(e=>[e.name,e.text,!!e.gearGlow,!!e.isSuppressed]); data.activeScroll=null; return r;})()`); };
const one = (n, o, p) => [n, `Опыт за ${o} увеличен на ${p}%. Потери от штрафа снижены на 3%. Очков характеристик при повышении уровня: +1.`, false, false];
      eq('EQ10 эффекты: каждый надетый элемент — своей иконкой', FX("['armor_pauldrons','armor_greaves','armor_bracers']"), [one('Теневые наплечники', 'отжимания', 5), one('Теневые поножи', 'приседания и бег', 5), one('Теневые наручи', 'подтягивания', 5)]);
      eq('EQ10a 5 из 5 и меч: светятся оба', FX(ALL.replace(']', ",'sword_shadow']")), [['Доспех Монарха Теней', 'Опыт за все упражнения увеличен на 12%. Потери от штрафа снижены на 20%. Второй штраф подряд не тяжелее первого. Очков характеристик при повышении уровня: +5.', true, false], ['Теневой меч', 'Опыт за силовые упражнения увеличен на 15%. Резонанс с Доспехом Монарха Теней.', true, false]]);
      const pc = on => { set(w, on, on); E(w, "window.__activeEffectsSignature=''; render()"); return w.document.querySelectorAll('#effectsRow .gear-part').length; };
      eq('EQ10d тише — отдельные элементы и меч без резонанса', [pc("['armor_helmet','armor_greaves','sword_shadow']"), pc(ALL), pc(ALL.replace(']', ",'sword_shadow']"))], [3, 0, 0]);
      const sp = FX("['armor_helmet','sword_shadow']", 1); check('EQ10b Отречение: оба подавлены, без свечения; меч без резонанса — 10%', sp.length === 2 && sp.every(x => x[3] && !x[2] && /\(подавлен\)/.test(x[0])) && /10%\./.test(sp[1][1]), JSON.stringify(sp));
      set(w, ALL, ALL); E(w, 'render()'); const s1 = E(w, 'window.__activeEffectsSignature'); set(w, ALL.replace(']', ",'sword_shadow']"), ALL.replace(']', ",'sword_shadow']")); E(w, 'render()');
      check('EQ10c панель: две фиолетовые точки, перерисовалась', w.document.querySelectorAll('#effectsRow .eff-dot.gr').length === 2 && w.document.querySelectorAll('#effectsRow .gear-glow').length === 2 && s1 !== E(w, 'window.__activeEffectsSignature')); }
    // --- окно ---
    { set(w, "['armor_pauldrons','armor_helmet']", '[]'); E(w, "data.level=5; ekOpen()"); await tick(30);
      check('EQ11 окно: 6 ячеек, 4 пустые, «Надето предметов 0», выбран полученный', $('ekOv').style.display === 'flex' && w.document.querySelectorAll('#ekOv .ek-b').length === 6 && w.document.querySelectorAll('#ekOv .ek-b.no').length === 4 && $('ekNm').textContent === 'Надето предметов' && $('ekN').textContent === '0' && !w.document.querySelector('#ekOv .ek-b.no img, #ekOv .ek-b.no[aria-label]') && /\+3% опыта за отжимания/.test($('ekT').textContent) && /−3% потерь от штрафа, \+1 очко характеристик за уровень/.test($('ekT').textContent));
      $('ekBtn').click(); check('EQ11a «Надеть» — надето, записано, число 1, кнопка «СНЯТЬ»', E(w, "gearOn('armor_pauldrons')") && JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).gear.on.join() === 'armor_pauldrons' && $('ekN').textContent === '1' && $('ekBtn').textContent === 'СНЯТЬ');
      E(w, "ekPick('sword_shadow')"); $('ekBtn').click(); check('EQ11b пустая ячейка: касание ничего не делает', E(w, 'Ek.sel') === 'armor_pauldrons' && !E(w, "gearOn('sword_shadow')")); $('ekBtn').click();
      await tick(250); check('EQ11c без 3D — текст вместо фигуры, окно работает', /Фигура недоступна на этом устройстве\./.test($('ekLoad').textContent), $('ekLoad') && $('ekLoad').textContent);
      E(w, "ekPick('armor_pauldrons')"); $('ekBtn').click(); check('EQ11d «Снять» — снято, предмет остался', !E(w, "gearOn('armor_pauldrons')") && E(w, "gearHas('armor_pauldrons')")); E(w, 'ekClose()'); await tick(30); check('EQ11e закрыто, экран виден', $('ekOv').style.display === 'none' && !w.document.body.classList.contains('ek-open')); }
    // --- v9.1.0: тайна доспеха ---
    { const text = () => { E(w, "openInv(); fillStatusBlock('st'); openCodex(); render(); ekPaint()"); const c = w.document.body.cloneNode(true); c.querySelectorAll('script, style, #sysToolsOverlay').forEach(e => e.remove()); return c.innerHTML + E(w, "GEAR_IDS.map(itemPreviewText).join()+GEAR_IDS.filter(gearHas).map(gearCard).join()+getActiveEffects().map(e=>e.name+e.text+e.icon).join()"); };
      const six = ALL.replace(']', ",'sword_shadow']"), L4 = "['armor_pauldrons','armor_greaves','armor_bracers','armor_breastplate','sword_shadow']", SECRET = /Монарха Теней|резонанс|armor_full|при полном|С полным/i;
      E(w, `data.level=40; data.gear=gearClean({have:${six},on:[],v:1,r:0,z:0}); gearChapterSync(); document.getElementById('effectsRow').innerHTML=''; ekRes(false); document.getElementById('ekZb').textContent=''; window.__N.length=0`);
      let t = text(); check('EQ20 всё получено, ничего не надето — имени доспеха, картинки и резонанса нет нигде', !SECRET.test(t), (t.match(new RegExp('.{40}(' + SECRET.source + ').{20}', 'i')) || [''])[0]);
      const wear = ids => ids.forEach(id => E(w, `ekPick('${id}'); if(!gearOn('${id}')) ekToggle()`));
      wear(['armor_pauldrons', 'armor_greaves', 'armor_bracers', 'armor_breastplate', 'sword_shadow']); t = text();
      check('EQ20a четыре элемента и меч — по-прежнему тайна, уведомлений нет', !SECRET.test(t) && !w.__N.length && E(w, "document.getElementById('ekN').textContent") === '5', w.__N.join() + (t.match(SECRET) || ''));
      wear(['armor_helmet']);
      eq('EQ21 впервые все пять (с мечом): уведомления по порядку, один раз', [...w.__N], ['Доспех Монарха Теней собран.', 'Записано в Кодекс: Доспех Монарха Теней', 'Запись в Кодексе дополнена: Теневой меч.']);
      check('EQ21a в окне — имя без числа, раскрытие записано, главы на месте', $('ekNm').textContent === 'Доспех Монарха Теней' && $('ekN').textContent === '' && $('ekZb').textContent === 'РЕЗОНАНС' && JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).gear.r === 1
        && E(w, "data.codexUnlocked.filter(c=>/^gear/.test(c)).join()") === 'gear_parts,gear_sword,gear_armor', E(w, 'data.codexUnlocked.join()'));
      E(w, 'openCodex()'); check('EQ21b глава о мече — со вторым абзацем, описание меча — с 15%', /между ними возникает резонанс/.test($('codexContent').textContent) && /на 10%, а при полном Доспехе Монарха Теней — на 15%\./.test(E(w, "gearEffect('sword_shadow')")));
      E(w, 'ekSetTap()'); check('EQ21c касание имени — превью', $('itemPreviewOverlay').style.display === 'flex' && $('itemPreviewName').textContent === 'Доспех Монарха Теней'); E(w, "document.getElementById('itemPreviewOverlay').style.display='none'");
      E(w, "window.__N.length=0; ekPick('armor_helmet'); ekToggle()"); check('EQ22 снял шлем — «Надето предметов 5», имени в окне и в эффектах нет, глава осталась', $('ekNm').textContent === 'Надето предметов' && $('ekN').textContent === '5' && !E(w, "getActiveEffects().some(e=>/Монарха/.test(e.name))") && E(w, "data.codexUnlocked.includes('gear_armor')"));
      E(w, 'ekToggle()'); check('EQ22a снова все пять — уведомлений больше нет', !w.__N.length, w.__N.join());
      E(w, 'sysGearSync()'); const s1 = $('sysGearRev').textContent; E(w, 'sysGearHide()');
      check('EQ23 Длань «Скрыть доспех снова»: снято, не раскрыт, главы — как до раскрытия, предметы на месте', s1 === 'Доспех: раскрыт.' && $('sysGearRev').textContent === 'Доспех: не раскрыт.' && $('sysGearHideBtn').disabled && E(w, 'data.gear.on.length') === 0 && E(w, 'data.gear.have.length') === 6 && E(w, "data.codexUnlocked.filter(c=>/^gear/.test(c)).join()") === 'gear_parts,gear_sword');
      E(w, "window.__N.length=0"); wear(['armor_pauldrons', 'armor_greaves', 'armor_bracers', 'armor_breastplate', 'armor_helmet']); eq('EQ24 без меча — только о доспехе', [...w.__N], ['Доспех Монарха Теней собран.', 'Записано в Кодекс: Доспех Монарха Теней']);
      w.__N.length = 0; wear(['sword_shadow']); eq('EQ24a меч последним — первый резонанс', [...w.__N], ['Запись в Кодексе дополнена: Теневой меч.']);
      // переход с 9.0.x: полей r и z нет
      const mig = (on, codex) => { const g = E(w, `JSON.stringify(Object.assign({}, data, { gear: { have: ${six}, on: ${on}, v: 1 }, codexUnlocked: ['daily_quota','gear_armor','gear_sword','shop'] }))`); const x = boot(g); const q = [E(x, 'data.gear.r'), E(x, 'data.gear.z'), E(x, "data.codexUnlocked.slice(0,data.codexUnlocked.indexOf('shop')+1).join()")]; x.close(); return q; };
      eq('EQ25 переход: надеты не все — тайна возвращена, глава заменена на том же месте', mig(L4), [0, 0, 'daily_quota,gear_parts,gear_sword,shop']);
      eq('EQ25a переход: надеты все шесть — раскрыт', mig(six), [1, 1, 'daily_quota,gear_parts,gear_armor,gear_sword,shop']);
      E(w, "document.querySelectorAll('.status-overlay').forEach(o=>o.style.display='none')"); }
    // --- v9.2.0: смена строк под фигурой (фигура и анимации — заглушки) ---
    { const an0 = w.Element.prototype.animate; w.Element.prototype.animate = () => ({ cancel() {}, onfinish: null });
      E(w, `window.__sc=Ek.sc; data.gear=gearClean({have:GEAR_IDS,on:GEAR_IDS,v:1,r:1,z:1}); Ek.sc={S:{res:true},put(){},takeSword(){},set(){},start(){},stop(){},front(){},snapshot(){return ''}}; Ek.tell=null; Ek.hold=false; ekOpen(); ekPick('armor_helmet'); window.__N.length=0`);
      const gn = () => w.__N.filter(t => /Доспех|Кодекс/.test(t));   // напоминания о задании — не сюда
      const lay = id => w.document.querySelectorAll('#' + id + ' .ekx').length, hid = id => $(id).classList.contains('ekx-h');
      check('EQ26 при открытии строки сразу на месте, без анимации', !lay('ekS') && !lay('ekZ') && !hid('ekS') && $('ekNm').textContent === 'Доспех Монарха Теней' && $('ekZ').classList.contains('on'));
      E(w, 'ekToggle(); Ek.sc.S.res=false; ekRes(false)');
      check('EQ26a снял — обе строки меняются слоем, верный текст уже в строке', lay('ekS') === 1 && lay('ekZ') === 1 && hid('ekS') && $('ekNm').textContent === 'Надето предметов' && $('ekN').textContent === '5');
      await tick(2300); check('EQ26b через 2 с слоёв нет, строки видны', !lay('ekS') && !lay('ekZ') && !hid('ekS') && !hid('ekZ'));
      E(w, 'ekToggle()'); await tick(1100); check('EQ26c надел не впервые — строка пуста до света, «6» не мелькает', hid('ekS') && lay('ekS') === 0);
      E(w, "ekEv('full')"); await tick(500); check('EQ26d со светом — имя', lay('ekS') === 1 && $('ekNm').textContent === 'Доспех Монарха Теней'); E(w, 'ekToggle(); ekToggle()'); check('EQ26e быстрые нажатия — слоёв не больше одного, строка ждёт имени', lay('ekS') <= 1 && hid('ekS'));
      E(w, 'ekClose()'); await tick(30); check('EQ26f закрыл посреди — слоёв нет, имя на месте, уведомлений нет', !lay('ekS') && !hid('ekS') && $('ekNm').textContent === 'Доспех Монарха Теней' && !gn().length, w.__N.join());
      E(w, `data.gear=gearClean({have:GEAR_IDS,on:GEAR_IDS.filter(i=>i!=='armor_helmet'&&i!=='sword_shadow'),v:1,r:0,z:0}); Ek.sc.S.res=false; ekOpen(); ekPick('armor_helmet'); ekToggle(); ekEv('full')`);
      await tick(3300); const early = gn().length; await tick(2200); eq('EQ26g впервые: уведомления — через 2 с после имени', [early, ...gn()], [0, 'Доспех Монарха Теней собран.', 'Записано в Кодекс: Доспех Монарха Теней']);
      E(w, "ekClose(); Ek.sc=window.__sc; Object.values(Ek.tm||{}).forEach(clearTimeout)"); w.Element.prototype.animate = an0; await tick(30); }
    // --- окно выдачи ---
    { const go = (rank, v, have) => { set(w, have || '[]', '[]', v); E(w, `data.rank=${rank ? `'${rank}'` : 'null'}; giftCanShow=()=>true; giftDue=()=>false; gearQuiet=0; gearOpen=false; const D0=Date.now; Date.now=()=>D0()+60000; for(let i=0;i<4;i++) gearTick(); Date.now=D0;`); return $('gearOv').style.display === 'flex'; };
      check('EQ12 без ранга — окна нет, отметка ставится', !go(null, 0) && E(w, 'data.gear.v') === 1);
      check('EQ12a ранг C, отметка стоит — окна нет', !go('c', 1));
      const open = go('c', 0), names = $('gearOvL').textContent; check('EQ12b ранг C — три предмета и тексты', open && names === 'Теневые наплечникиТеневые поножиТеневые наручи' && $('gearOvA').textContent === 'За подтверждённые ранги Игроку положена экипировка:' && $('gearOvB').textContent === 'Экипировка доступна в Статусе Игрока.', names);
      check('EQ12c до «Принять» отметки нет (перезапуск — окно снова)', E(w, 'data.gear.v') === 0 && E(w, 'data.gear.have.length') === 0);
      E(w, "data.codexUnlocked=data.codexUnlocked.filter(c=>!/^gear/.test(c)); window.__N.length=0"); $('gearOv').querySelector('button').click(); await tick(2200);
      check('EQ12d «Принять» — выдано, не надето, глава, повторно не появляется', E(w, 'data.gear.have.join()') === 'armor_pauldrons,armor_greaves,armor_bracers' && !E(w, 'data.gear.on.length') && E(w, 'data.gear.v') === 1 && E(w, "data.codexUnlocked.includes('gear_parts')") && w.__N.join() === 'Записано в Кодекс: Теневые доспехи', w.__N);
      check('EQ12e ранг Shadow Monarch — все шесть', go('monarch', 0) && E(w, 'gearList.length') === 6); w.__N.length = 0; E(w, "data.codexUnlocked=data.codexUnlocked.filter(c=>!/^gear/.test(c)); gearAccept()"); await tick(2200);
      eq('EQ12f две главы, имя доспеха не названо', [...w.__N], ['Записано в Кодекс: Теневые доспехи', 'Записано в Кодекс: Теневой меч']); }
    // --- Длань ---
    { set(w, '[]', '[]'); E(w, "data.level=40; data.codexUnlocked=data.codexUnlocked.filter(c=>!/^gear/.test(c)); window.__N.length=0; sysGearSync()");
      E(w, "flashThenRun=(s,f)=>f(); openFullCatalog()"); const C = $('fullCatalogContent'), card = id => C.querySelector(`[data-cat-id="${id}"]`), st = id => card(id).querySelector('.cat-qty').textContent + [...card(id).querySelectorAll('button')].map(b => b.textContent + (b.disabled ? '×' : '')).join('');
      check('EQ13 каталог: «Экипировка» — последний раздел, шесть карточек', [...C.querySelectorAll('.section-title .nm')].pop().textContent === 'Экипировка' && E(w, "GEAR_IDS.every(x=>!!document.querySelector('#fullCatalogContent [data-cat-id=\"'+x+'\"]'))") && !C.querySelector('[data-cat-id="armor_full"]'));
      eq('EQ13 состояния: не получены', E(w, 'GEAR_IDS').map(st), ['Не получены.-1×+1', 'Не получены.-1×+1', 'Не получены.-1×+1', 'Не получена.-1×+1', 'Не получен.-1×+1', 'Не получен.-1×+1']);
      card('armor_breastplate').querySelectorAll('button')[1].click(); check('EQ13a «+1» — тихо, с главой, второй нельзя', st('armor_breastplate') === 'Получена.-1+1×' && !w.__N.length && E(w, "data.codexUnlocked.includes('gear_parts')") && E(w, "devGear('armor_breastplate',true); data.gear.have.length") === 1);
      E(w, "gearSet({on:['armor_breastplate']}); updateCatalogCard('armor_breastplate'); sysGearSync()"); check('EQ13b «Надета.»; прибавки в Длани; строк с предметами в ней больше нет', st('armor_breastplate') === 'Надета.-1+1×' && /пресс \+5%/.test($('sysGearInfo').textContent) && !$('sysGearRows'), $('sysGearInfo').textContent);
      card('armor_breastplate').querySelector('img').click(); check('EQ13b1 картинка — превью', $('itemPreviewOverlay').style.display === 'flex' && /Надетая кираса/.test($('itemPreviewMeta').textContent)); E(w, "document.getElementById('itemPreviewOverlay').style.display='none'");
      card('armor_breastplate').querySelector('button').click(); check('EQ13c «−1» — снята, глава убрана', st('armor_breastplate') === 'Не получена.-1×+1' && !E(w, 'data.gear.have.length+data.gear.on.length') && !E(w, "data.codexUnlocked.includes('gear_parts')"));
      E(w, 'sysGearAll(true)'); check('EQ13d «Выдать всё» — шесть по одной', E(w, 'data.gear.have.length') === 6 && $('sysGearAll').disabled); E(w, 'sysGearAll(false)'); check('EQ13e «Забрать всё»', E(w, 'data.gear.have.length') === 0 && $('sysGearNone').disabled);
      E(w, "data.rank=null; sysGearShow(); gearShow()"); check('EQ13f окно выдачи из Длани без ранга — все шесть', E(w, 'gearOpen && gearList.length === 6')); E(w, "gearOpen=false; gearForce=false; document.getElementById('gearOv').style.display='none'");
E(w, "document.querySelectorAll('.status-overlay').forEach(o=>o.style.display='none')"); }
    // --- Перерождение, Чаша ---
    { const RB = o => { E(w, `data.gear=gearClean({have:${ALL},on:${ALL},v:1}); gearChapterSync(); rebirthApply(${o})`); return E(w, "[data.gear.have.length,data.gear.on.length,data.gear.v,data.gear.r,data.codexUnlocked.filter(c=>/^gear/.test(c)).join()]"); };
      eq('EQ14 Перерождение: без галочки и Чаша — экипировка надета, глава на месте', RB('{}'), [5, 5, 1, 1, 'gear_parts,gear_armor']); eq('EQ14a с галочкой — забрана с главой', RB('{gear:true}'), [0, 0, 1, 0, '']);
      check('EQ14b галочка в Длани', !!$('sysRb_gear')); }
    // --- бэкап ---
    { const S = E(w, "(()=>{data.gear=gearClean({have:['armor_helmet','sword_shadow'],on:['sword_shadow'],v:1}); return JSON.stringify(data)})()");
      eq('EQ15 импорт: экипировка из бэкапа; старый бэкап — пусто, без отметки', E(w, `(()=>{const f=sanitizeImportedData, s=JSON.parse(${JSON.stringify(S)}); const g=x=>{const r=f({state:x,total:totalStats}); return (r.state||r.data||r).gear;}; let a; try{a=g(s);}catch(e){a=String(e);} delete s.gear; let b; try{b=g(s);}catch(e){b=String(e);} return [a,b];})()`), [{ have: ['armor_helmet', 'sword_shadow'], on: ['sword_shadow'], v: 1, r: 0, z: 0 }, { have: [], on: [], v: 0, r: 0, z: 0 }]);
      const w2 = boot(S); eq('EQ15a перезапуск — на месте', E(w2, 'data.gear'), { have: ['armor_helmet', 'sword_shadow'], on: ['sword_shadow'], v: 1, r: 0, z: 0 }); w2.close(); }
    check('EQ16 тексты: «часть доспеха» и дробных процентов нет', !/часть доспеха/i.test(E(w, "JSON.stringify([GEAR,CODEX_CHAPTERS.gear_armor,CODEX_CHAPTERS.gear_sword])")) && ![5, 25, 45, 65, 85, 105].some(l => E(w, `data.level=${l}; GEAR_IDS.map(gearEffect).join()+gearSetText()`).match(/\d,\d+%/)));
    w.close(); }
  console.log(results.join('\n')); const f = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - f} OK, ${f} FAIL`); process.exit(f ? 1 : 0);
})();
