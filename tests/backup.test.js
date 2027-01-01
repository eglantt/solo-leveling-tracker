const { JSDOM } = require('jsdom'); const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf-8');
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
  if (process.env.SL_THEME !== 'system') w.eval("setTheme('classic')");   // v7.0.0: набор написан под классическую тему; тема «Система» — theme.test.js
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
const N = w => E(w, 'window.__N.join(" / ")');
const freshB = s => { const w = fresh(s); w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; return w; };   // в настоящих браузерах есть всегда, в jsdom — нет
(async () => {
// ===== v6.10.3: счётчик бусины при полном запасе =====
{ const w = fresh('data.level = 45; data.consumables.bone_bead = 3; data.beadStreak = 1;'); complete(w); await sleep(4700);
  check('F1 запас 3: выполненный день счётчик не двигает и держит на нуле, бусины нет', E(w, 'data.beadStreak') === 0 && E(w, 'data.consumables.bone_bead') === 3 && !N(w).includes('Колокол Спокойствия')); }
{ const w = fresh('data.level = 55; data.consumables.bone_bead = 3; data.beadStreak = 0;');   // v7.6.0: каждый 2-й день — с 50-го уровня
  complete(w); reset(w); E(w, 'data.consumables.bone_bead = 2');
  complete(w); const a = E(w, 'data.consumables.bone_bead'), s1 = E(w, 'data.beadStreak'); reset(w);
  complete(w);
  check('F2 50-й уровень и выше: после траты снова полный порог (2 дня)', a === 2 && s1 === 1 && E(w, 'data.consumables.bone_bead') === 3, `${a}/${s1}/${E(w, 'data.consumables.bone_bead')}`); }
{ const w = fresh();
  const r = J(w, `(() => { data.level = 100; data.consumables.bone_bead = 3; data.beadStreak = 0; data.activeScroll = null;
    const full = [1, 2, 3].map(() => grantBoneBead() || data.beadStreak);
    data.consumables.bone_bead = 2; let n = 1; while (!grantBoneBead()) n++; return { full, n }; })()`);
  check('F3 100-й уровень: при полном запасе счётчик стоит, после траты — 2 дня (v7.6.0)', r === JSON.stringify({ full: [0, 0, 0], n: 2 }), r); }
{ const w = fresh('data.level = 45; data.consumables.bone_bead = 1; data.beadStreak = 1;');
  E(w, "devAddItem('bone_bead'); devAddItem('bone_bead')"); await sleep(900); E(w, "flashThenRun && 0"); E(w, 'data.consumables.bone_bead = 3'); complete(w);
  check('F4 запас стал 3 через Длань при набранном счётчике — на ближайшем выполненном дне счётчик обнуляется', E(w, 'data.beadStreak') === 0 && E(w, 'data.consumables.bone_bead') === 3); }
// ===== v6.10.3: подписанный бэкап .slbackup =====
const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8');
{ const w = freshB('data.level = 37; data.credits = 1234;');
  const code = E(w, 'buildSignedBackupCode()');
  const inner = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  check('K1 код бэкапа: base64 от {fmt, payload, sig}, payload — данные, подпись совпадает', inner.fmt === 'slb1' && JSON.parse(inner.payload).state.level === 37 && inner.sig === E(w, `backupSigOf(${JSON.stringify(inner.payload)})`) && /^[0-9a-f]{28}$/.test(inner.sig), inner.sig);
  check('K2 файл и код — одно и то же; имя .slbackup', /new Blob\(\[buildSignedBackupCode\(\)\]/.test(html) && /const base64Code = buildSignedBackupCode\(\);/.test(html) && /\.slbackup`;/.test(html) && E(w, 'buildBackupFilename()').endsWith('.slbackup'));
  check('K3 подписанный бэкап разбирается в те же данные', J(w, `parseBackupText(${JSON.stringify(code)}).state.credits`) === '1234');
  const tampered = Buffer.from(JSON.stringify(Object.assign({}, inner, { payload: inner.payload.replace('"level":37', '"level":99') })), 'utf8').toString('base64');
  check('K4 подменённая цифра при прежней подписи — отказ', E(w, `parseBackupText(${JSON.stringify(tampered)}) === null`) && inner.payload.includes('"level":37'));
  const unsigned = Buffer.from(inner.payload, 'utf8').toString('base64');   // подпись снята, остались голые данные
  check('K5 v7.6.13: подпись снята — отказ (старый формат не принимается)', E(w, `parseBackupText(${JSON.stringify(unsigned)}) === null`));
  const legacyJson = inner.payload, legacyPretty = JSON.stringify(JSON.parse(inner.payload), null, 2);
  check('K6 v7.6.13: старые .json (в том числе с отступами) и старые коды — отказ при любой дате', E(w, `parseBackupText(${JSON.stringify(legacyPretty)}) === null && parseBackupText(${JSON.stringify(legacyJson)}) === null && parseBackupText(${JSON.stringify(unsigned)}) === null`));
  E(w, `window.__realNow = Date.now; Date.now = () => new Date(2026, 10, 5, 23, 59).getTime();`);
  check('K7 v7.6.13: и «до 5 ноября» по часам устройства — тоже отказ (константы срока нет)', E(w, `parseBackupText(${JSON.stringify(legacyPretty)}) === null`) && !/LEGACY_BACKUP_UNTIL/.test(html));
  E(w, `Date.now = () => new Date(2026, 10, 6, 0, 1).getTime();`);
  check('K8 подписанный — принимается при любой дате', E(w, `parseBackupText(${JSON.stringify(code)}).state.level`) === 37);
  E(w, `Date.now = window.__realNow;`);
  check('K9 мусор и испорченный base64 — отказ', E(w, `parseBackupText('привет') === null && parseBackupText('@@@###') === null && parseBackupText('') === null && parseBackupText(${JSON.stringify(code.slice(0, -12))}) === null`));
  check('K10 v7.6.13: выбор файла — .slbackup (без .json)', /accept="\.slbackup,application\/octet-stream,text\/plain"/.test(html) && !/accept="[^"]*\.json/.test(html));
  // вставка кода и выбор файла — через настоящие обработчики
  E(w, `backupModalStep = 'importCodeInput'; renderBackupModal(); document.getElementById('importCodeInputField').value = ${JSON.stringify(code)}; submitImportCode();`);
  check('K11 вставка подписанного кода — переход к подтверждению импорта', E(w, 'backupModalStep') === 'importConfirm' && E(w, 'pendingImport && pendingImport.state.level') === 37);
  E(w, `window.__N = []; pendingImport = null; backupModalStep = 'importCodeInput'; renderBackupModal(); document.getElementById('importCodeInputField').value = ${JSON.stringify(tampered)}; submitImportCode();`);
  check('K12 вставка подменённого кода — отказ с прежним текстом', E(w, 'pendingImport') === null && N(w).includes('Ошибка: неверный код бэкапа или данные повреждены.'), N(w));
  E(w, `window.__N = []; pendingImport = null; handleBackupFileSelected({ target: { files: [new File([${JSON.stringify(code)}], 'b.slbackup')], value: '' } });`);
  await sleep(100);
  check('K13 файл .slbackup — принимается', E(w, 'pendingImport && pendingImport.state.level') === 37);
  E(w, `window.__N = []; pendingImport = null; handleBackupFileSelected({ target: { files: [new File([${JSON.stringify(tampered)}], 'b.slbackup')], value: '' } });`);
  await sleep(100);
  check('K14 изменённый файл — отказ (v7.6.13: текст под лор)', E(w, 'pendingImport') === null && N(w).includes('Ошибка: файл повреждён или не является бэкапом Системы.'), N(w));
  E(w, `window.__N = []; pendingImport = null; handleBackupFileSelected({ target: { files: [new File([${JSON.stringify(legacyPretty)}], 'old.json')], value: '' } });`);
  await sleep(100);
  check('K15 v7.6.13: старый файл .json — отказ с общим текстом', E(w, 'pendingImport') === null && N(w).includes('Ошибка: файл повреждён или не является бэкапом Системы.'), N(w)); }

// ===== v6.10.4: Длань — опыт, кредиты, уровень =====
{ const w = freshB('data.level = 20; data.exp = 1500; data.expDebt = 0; data.credits = 500; data.totalPenalties = 2; data.consecutiveDays = 7; data.beadStreak = 1;');
  const D = w.document;
  const run = (fn, field, v) => { D.getElementById(field).value = String(v); E(w, fn + '(); updateSysCurrent()'); };
  run('subExpAction', 'sysExpInput', 1000);
  check('Y1 отнять EXP 1000 при 1500 → 500; уровень, долг, штрафы, серия, счётчик бусины — без изменений',
    E(w, 'data.exp') === 500 && E(w, 'data.level') === 20 && E(w, 'data.expDebt') === 0 && E(w, 'data.totalPenalties') === 2 && E(w, 'data.consecutiveDays') === 7 && E(w, 'data.beadStreak') === 1);
  E(w, 'data.exp = 300'); run('subExpAction', 'sysExpInput', -1000);
  check('Y2 (v9.2.15) минус не принимается: «−1000» — ничего; 1000 при 300 → 0, долг не создаётся', E(w, 'data.exp') === 300 && (run('subExpAction', 'sysExpInput', 1000), E(w, 'data.exp') === 0 && E(w, 'data.expDebt') === 0));
  E(w, 'data.exp = 0; data.expDebt = 300'); run('addExpAction', 'sysExpInput', 1000);
  check('Y3 добавить EXP при долге 300: +1000 → долг 0, опыт +700', E(w, 'data.expDebt') === 0 && E(w, 'data.exp') === 700);
  E(w, 'data.exp = 0; data.expDebt = 300'); run('addExpAction', 'sysExpInput', 200);
  check('Y4 добавить EXP 200 при долге 300 → долг 100, опыт 0', E(w, 'data.expDebt') === 100 && E(w, 'data.exp') === 0);
  E(w, 'data.expDebt = 0; data.exp = 0; data.level = 20'); run('addExpAction', 'sysExpInput', E(w, 'getExpToNext(20)') + 5);
  check('Y5 добавить EXP поднимает уровень', E(w, 'data.level') === 21);
  E(w, 'data.credits = 500'); run('subCreditsAction', 'sysCreditsInput', 300);
  const c1 = E(w, 'data.credits'); E(w, 'data.credits = 100'); run('subCreditsAction', 'sysCreditsInput', 300);
  const c2 = E(w, 'data.credits'); run('addCreditsAction', 'sysCreditsInput', -250); run('addCreditsAction', 'sysCreditsInput', '2.5'); run('addCreditsAction', 'sysCreditsInput', '1e5'); const c3 = E(w, 'data.credits'); run('addCreditsAction', 'sysCreditsInput', 250);
  check('Y6 кредиты: отнять 300 при 500 → 200, при 100 → 0, «−250», «2.5», «1e5» — ничего, 250 → +250', c1 === 200 && c2 === 0 && c3 === 0 && E(w, 'data.credits') === 250, `${c1}/${c2}/${E(w, 'data.credits')}`);
  { const F = { sysExpInput: '0/9999999', sysLevelInput: '1/999', sysCreditsInput: '0/9999999', fzSetInput: '0/100' };
    check('Y6a (v9.2.15) границы стрелок и цифровая клавиатура у всех четырёх полей; других числовых полей нет', Object.keys(F).every(i => { const e = D.getElementById(i); return e.min + '/' + e.max === F[i] && e.step === '1' && e.getAttribute('inputmode') === 'numeric'; }) && D.querySelectorAll('input[type=number]').length === 4);
    const bi = (d, t) => { const ev = new w.Event('beforeinput', { cancelable: true }); ev.data = d; ev.inputType = t || 'insertText'; D.getElementById('sysExpInput').dispatchEvent(ev); return ev.defaultPrevented; };
    check('Y6b минус, запятая, точка, «e» не вводятся, цифры и удаление — да', ['-', ',', '.', 'e', '+', '-5'].every(d => bi(d)) && !bi('7') && !bi(null, 'deleteContentBackward') && bi(null, 'insertFromDrop'));
    const e = D.getElementById('sysLevelInput'); e.value = '12345'; e.dispatchEvent(new w.Event('input')); const a = e.value; e.value = '-7'; e.dispatchEvent(new w.Event('input')); check('Y6c длина — по наибольшему; прорвавшийся минус — возврат к прежнему', a === '123' && e.value === '123', a + ' ' + e.value);
    const L = E(w, 'data.level'); run('setLevelAction', 'sysLevelInput', 0); run('setLevelAction', 'sysLevelInput', -11); check('Y6d уровень 0 и −11 — ничего', E(w, 'data.level') === L); }
  const before = E(w, 'JSON.stringify([data.exp, data.credits, data.level])');
  D.getElementById('sysExpInput').value = ''; D.getElementById('sysCreditsInput').value = 'abc';
  E(w, 'subExpAction(); addExpAction(); subCreditsAction(); addCreditsAction()');
  check('Y7 пустое поле и не-число — ничего не происходит', E(w, 'JSON.stringify([data.exp, data.credits, data.level])') === before);
  E(w, 'data.level = 37; data.exp = 980; data.expDebt = 0; data.credits = 8420; updateSysCurrent()');
  check('Y8 строки: опыт как в шапке, уровень, баланс со значком', D.getElementById('sysExpNow').textContent === `980 / ${E(w, 'getExpToNext(37)')} EXP`
    && D.getElementById('sysLevelNow').textContent === 'Уровень 37' && D.getElementById('sysCreditsNow').textContent.trim().startsWith('8420') && !!D.querySelector('#sysCreditsNow .cr-ic'));
  E(w, 'data.expDebt = 450; updateSysCurrent()');
  check('Y9 строка опыта при долге — как в шапке', D.getElementById('sysExpNow').textContent === 'Долг −450 EXP');
  E(w, 'data.expDebt = 0');
  const btns = [...D.querySelectorAll('.sys-btn-pair:not(.sys-regime-pair)')].map(r => [...r.querySelectorAll('button')].map(b => b.textContent.trim()).join(' | '));
  check('Y10 пары кнопок в одну строку: «Отнять EXP | Добавить EXP», «Отнять ◈ | Добавить ◈» (значок кредитов)',
    btns[0] === 'Отнять EXP | Добавить EXP' && btns[1] === 'Отнять | Добавить' && D.querySelectorAll('.sys-btn-pair:not(.sys-regime-pair)')[1].querySelectorAll('.cr-ic').length === 2
    && w.getComputedStyle(D.querySelector('.sys-btn-pair')).display === 'flex' && /\.sys-btn-pair \.backup-action-btn \{ flex: 1 1 0; min-width: 0; white-space: nowrap;/.test([...D.querySelectorAll('style')].map(x => x.textContent).join('')), btns.join(' // '));
  E(w, `sysToolsAuthorized = true; document.getElementById('sysLevelInput').value = '12'; window.__btn = document.createElement('button'); sysToolsFlashThenRun(window.__btn, setLevelAction)`);
  await sleep(500);
  check('Y11 после «Установить уровень» строки обновились', E(w, 'data.level') === 12 && D.getElementById('sysLevelNow').textContent === 'Уровень 12'); }

// ===== v6.10.5: строки Длани — по правому краю, цвета как в шапке =====
{ const w = freshB('data.level = 37; data.exp = 980; data.expDebt = 0; data.credits = 8420;'); const D = w.document, cs = el => w.getComputedStyle(el);
  E(w, 'updateSysCurrent()');
  const rgb = el => cs(el).color.replace(/\s/g, '');
  check('Z1 строки по правому краю', ['sysExpNow', 'sysLevelNow', 'sysCreditsNow'].every(id => cs(D.getElementById(id)).textAlign === 'right'));
  check('Z2 опыт — мятный, кредиты — золотые', ['#88ffcc', 'rgb(136,255,204)'].includes(rgb(D.querySelector('#sysExpNow .sv'))) && ['#ffd700', 'rgb(255,215,0)'].includes(rgb(D.querySelector('#sysCreditsNow .sv'))));
  E(w, 'data.expDebt = 450; updateSysCurrent()');
  check('Z3 долг — красный', ['#ff5555', 'rgb(255,85,85)'].includes(rgb(D.querySelector('#sysExpNow .sv'))) && D.querySelector('#sysExpNow .sv').textContent === 'Долг −450 EXP');
  E(w, 'data.expDebt = 0');
  const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  // v7.6.0: цвет — по рангу Игрока (data.rank), не по уровню; без ранга — как E
  const want = { 9: [null, 'e'], 10: ['d', 'd'], 20: ['c', 'c'], 30: ['b', 'b'], 40: ['a', 'a'], 50: ['s', 's'], 60: ['national', 'national'], 80: ['sss', 'sss'], 99: ['monarch', 'monarch'], 100: [null, 'e'] };
  const bad = Object.entries(want).filter(([lv, [r, rk]]) => { E(w, `data.level = ${lv}; data.rank = ${JSON.stringify(r)}; updateSysCurrent()`); const v = D.querySelector('#sysLevelNow .sv.lvl'); return !v || !v.classList.contains('rk-' + rk) || v.textContent !== String(lv); }).map(x => x[0]);
  check('Z4 уровень — в цвет ранга Игрока (v7.6.0: ранг отдельно от уровня), цвет только у числа', bad.length === 0 && D.querySelector('#sysLevelNow .sl').textContent === 'Уровень' && /\.sys-current \.sv\.lvl \{ color: var\(--rk\); \}/.test(css) && /\.sys-current \.sl \{[^}]*color: #88ddff;/.test(css), bad.join(','));
  E(w, `sysToolsAuthorized = true; data.level = 49; data.rank = 'b'; document.getElementById('sysLevelInput').value = '50'; sysToolsFlashThenRun(document.createElement('button'), setLevelAction)`);
  await sleep(500);
  check('Z5 после «Установить уровень» число обновлено, цвет — прежнего ранга (v7.6.0: уровень ранг не меняет)', D.querySelector('#sysLevelNow .sv.lvl').classList.contains('rk-b') && D.querySelector('#sysLevelNow .sv.lvl').textContent === '50'); }

// ===== v6.10.7: Архив — «Настройки» после «Уведомлений», перед «Экспортом» =====
{ const w = freshB('data.soundEnabled = true; data.notificationsEnabled = true;'); const D = w.document;
  E(w, "backupModalStep = 'main'; renderBackupModal()");
  const titles = [...D.querySelectorAll('#backupOverlay .backup-section-title, .backup-section-title')].map(t => t.textContent.trim());
  const arch = titles.slice(titles.indexOf('Версия'));
  const want = ['Версия', 'Правила', 'Игрок', 'Уведомления', 'Настройки', 'Экспорт', 'Импорт', 'Опасная зона'];
  check('A1 порядок разделов Архива', JSON.stringify(arch.slice(0, 8)) === JSON.stringify(want), arch.join(' | '));
  check('A2 раздел «Настройки» ровно один', titles.filter(t => t === 'Настройки').length === 1);
  const rows = () => [...D.querySelectorAll('.backup-section')].find(sec => sec.querySelector('.backup-section-title') && sec.querySelector('.backup-section-title').textContent.trim() === 'Настройки');
  const txt = () => [...rows().querySelectorAll('.backup-summary span')].map(x => x.textContent).join(' | ');
  const t0 = txt();
  E(w, 'toggleSound()'); const t1 = txt(); const snd = E(w, 'data.soundEnabled');
  E(w, 'toggleNotifications()'); const t2 = txt(); const ntf = E(w, 'data.notificationsEnabled');
  check('A3 галочки «Настроек» работают и меняют текст', t0 === 'Звуковые сигналы Системы: включены. | Уведомления Системы: включены. | Всплывающая шкала усталости: включена. | Оформление' && snd === false && t1.startsWith('Звуковые сигналы Системы: выключены.')
    && ntf === false && t2.includes('Уведомления Системы: выключены.'), `${t0} → ${t1} → ${t2}`); }

// ===== v6.11.0: уведомление в оформлении Системы; v7.0.0: тема «Система» — основная, «Классика» — по выбору =====
{ const raw = () => { const keep = process.env.SL_THEME; process.env.SL_THEME = 'system'; const w = boot(); if (keep === undefined) delete process.env.SL_THEME; else process.env.SL_THEME = keep; return w; };   // запуск без перевода в классику
  const savedSeed = SEED; SEED = null; const wn = raw(); SEED = savedSeed;
  check('N1 новый игрок — тема «Система»', E(wn, 'data.theme') === 'system' && E(wn, 'isSysTheme()') === true && wn.document.body.classList.contains('theme-sys'));
  const legacy = JSON.parse(SEED); delete legacy.theme; legacy.systemDesign = false; SEED = JSON.stringify(legacy); const wl = raw(); SEED = savedSeed;
  check('N2 сохранение прежних версий (поля нет, временный переключатель выключен) — «Система»; старое поле убрано', E(wl, 'data.theme') === 'system' && E(wl, "'systemDesign' in data") === false);
  const cls = JSON.parse(SEED); cls.theme = 'classic'; SEED = JSON.stringify(cls); const wc = raw(); SEED = savedSeed;
  check('N2а выбранная «Классика» сохраняется между запусками', E(wc, 'data.theme') === 'classic' && !wc.document.body.classList.contains('theme-sys'));
  const san = st => JSON.parse(J(wn, `sanitizeImportedData({ state: ${JSON.stringify(st)}, total: {} })`)).state;
  const base = JSON.parse(SEED);
  const i1 = san(Object.assign({}, base, { theme: 'classic' })), i2 = san(Object.assign({}, base, { theme: 'yes' })), i3 = san((() => { const x = Object.assign({}, base); delete x.theme; x.systemDesign = false; return x; })());
  check('N3 бэкап: «Классика» сохраняется; мусор, отсутствие поля и старые бэкапы → «Система»', i1.theme === 'classic' && i2.theme === 'system' && i3.theme === 'system' && !('systemDesign' in i3), `${i1.theme}/${i2.theme}/${i3.theme}`); }
{ const w = freshB('data.curseActiveToday = false; data.notificationsEnabled = true;'); const D = w.document;
  const show = (body, extra) => { E(w, `document.querySelectorAll('.sys-notice,.system-popup').forEach(n => n.remove()); displayNotificationNow(Object.assign({ body: ${JSON.stringify(body)}, tone: 'info', skipLog: false }, ${JSON.stringify(extra || {})}))`); return D.querySelector('.sys-notice') || D.querySelector('.system-popup'); };
  let p = show('Получен предмет: Руна Роста');
  check('N4 «Классика» — прежнее уведомление', p.classList.contains('system-popup') && !D.querySelector('.sys-notice'));
  E(w, "setTheme('system')");
  p = show('Получен предмет: Руна Роста');
  check('N5 «Система» — окно Системы: рамка, фон, панель, табличка, текст', p.classList.contains('sys-notice') && p.classList.contains('sn-blue') && !D.querySelector('.system-popup')
    && p.querySelectorAll(':scope > svg.sf-under').length === 1 && p.querySelectorAll(':scope > svg.sf-over').length === 2 && !!p.querySelector(':scope > svg.sf-over.sf-near') && !!p.querySelector(':scope > .sf-screen > .sf-base') && !p.querySelector('.sf-shim')
    && p.querySelector('.sn-tt').textContent === 'УВЕДОМЛЕНИЕ' && !!p.querySelector('.sn-ic svg') && p.querySelector('.sf-panel > .gp-inner .sn-body').textContent === 'Получен предмет: Руна Роста'
    && p.querySelectorAll('.sf-energy').length === 2 && !p.dataset.glitch);
  check('N6 журнал — прежний текст', E(w, 'data.notificationLog[0].text') === 'Получен предмет: Руна Роста');
  p.click();
  check('N7 касание — плавный уход, окно освобождается, затем удаляется', p.classList.contains('sn-out') && E(w, 'notificationActive') === false);
  await sleep(420);
  check('N8 … и удалено из страницы', !p.isConnected);
  E(w, 'data.curseActiveToday = true');
  p = show('Получен предмет: Руна Роста');
  check('N9 Бремя — всё окно красное, «наводка», 3 полосы среза и помехи', p.classList.contains('sn-red') && p.dataset.sfScheme === 'red' && p.dataset.glitch === 'anomaly'
    && p.querySelectorAll('.sf-panel > .gp-slice').length === 3 && !!p.querySelector(':scope > .gp-noise'));
  check('N10 сбой начинается после развёртки окна', !p.classList.contains('glitch'));
  await sleep(760);
  const fxA = [...p.classList].filter(c => c.startsWith('gfx-')).sort().join(',');
  check('N11 … затем сбой всего окна: все пять приёмов', p.classList.contains('glitch') && fxA === 'gfx-flicker,gfx-noise,gfx-shake,gfx-slice,gfx-split', fxA);
  p.click();
  check('N12 закрытие останавливает таймеры сбоя', p._glitchStopped === true && p._glitchTimers.length === 0);
  p = show(E(w, 'PACE_NOTICE'), { tone: 'warn' });
  check('N13 темп во время Бремени — красное', p.classList.contains('sn-red') && p.dataset.glitch === 'anomaly');
  E(w, 'data.curseActiveToday = false');
  p = show(E(w, 'PACE_NOTICE'), { tone: 'warn' });
  check('N14 темп без Бремени — всё окно оранжевое, без срезов, оранжевый текст', p.classList.contains('sn-orange') && p.dataset.glitch === 'pace' && !p.querySelector('.gp-slice')
    && !!p.querySelector(':scope > .gp-noise') && p.querySelector('.sn-body').classList.contains('tone-warn'));
  await sleep(760);
  const fxP = [...p.classList].filter(c => c.startsWith('gfx-')).sort().join(',');
  check('N15 … сбой: расслоение и помехи', fxP === 'gfx-noise,gfx-split', fxP);
  await sleep(700);
  check('N16 … всплеск снят, повторов нет', !p.classList.contains('glitch') && p._glitchTimers.length === 0);
  p = show(E(w, 'SYSTEM_NOTICES.complete[0]'), { check: true });
  check('N17 выполнение дня — чекбокс внутри панели, зелёный', !!p.querySelector('.sf-panel > .gp-inner > .notice-check') && !p.querySelector('.notice-check.red'));
  E(w, 'data.curseActiveToday = true'); p = show(E(w, 'SYSTEM_NOTICES.complete[0]'), { check: true });
  check('N18 … под Бременем — красная галочка', !!p.querySelector('.sf-panel > .gp-inner > .notice-check.red'));
  E(w, 'data.curseActiveToday = false; data.notificationsEnabled = false; window.__q = 0; const _pq = processNotificationQueue;');
  E(w, "document.querySelectorAll('.sys-notice').forEach(n => n.remove()); displayNotificationNow({ body: 'x', tone: 'info', skipLog: true })");
  check('N19 уведомления выключены — окна нет', !D.querySelector('.sys-notice'));
  E(w, 'data.notificationsEnabled = true');
  const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/:is\(#([\w-]+), \[data-gid="\1"\]\)/g, '#$1');
  check('N20 появление — развёртка; размер рамки без учёта анимации (offsetWidth)', /\.sys-notice \{[^}]*animation: snUnfold \.65s[^}]*backwards/.test(css) && /const w = win\.offsetWidth, s = Math\.min\(w, /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf-8')));
  // выбор оформления в Архиве → Настройки
  E(w, "setTheme('system'); backupModalStep = 'main'; openBackupModal()");
  const seg = () => [...D.querySelectorAll('#backupContent .theme-row .theme-seg button')];
  const st = () => seg().map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join('|');
  const lbl = D.querySelector('#backupContent .theme-row span').textContent, t0 = st();
  seg()[1].click(); await sleep(1500); const t1 = st(), th1 = E(w, 'data.theme'), body1 = D.body.classList.contains('theme-sys'), open1 = D.getElementById('backupOverlay').style.display;
  seg()[0].click(); await sleep(1500); const t2 = st(), th2 = E(w, 'data.theme'), body2 = D.body.classList.contains('theme-sys');
  check('N21 Архив → Настройки: «Оформление» — «Система» / «Классика», тема меняется на месте (через сбой, v7.1.11–7.1.12), Архив остаётся открытым',
    lbl === 'Оформление' && t0 === 'Система*|Классика' && t1 === 'Система|Классика*' && th1 === 'classic' && body1 === false && open1 === 'flex' && t2 === 'Система*|Классика' && th2 === 'system' && body2 === true,
    `${lbl} ${t0} → ${t1} (${th1}) → ${t2} (${th2})`);
  check('N22 выбор темы сохраняется', JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).theme === 'system' && !D.querySelector('#backupContent .sound-checkbox-zone[onclick*="Design"]')); }
// ===== v7.0.3: Длань — раздел «Характеристики» =====
{ const w = fresh('data.stats = { str: 12, agi: 10, sta: 18, int: 10, per: 15 }; data.statPoints = 5;'); const D = w.document;
  E(w, 'sysToolsAuthorized = true; openSysTools()');
  const secs = [...D.querySelectorAll('#sysToolsOverlay .backup-section-title')].map(t => t.textContent);
  const rows = [...D.querySelectorAll('#sysToolsOverlay .sys-stat-row:not(.sys-stat-step)')].filter(r => !r.closest('.backup-section').textContent.includes('Штрафы') && !r.closest('.backup-section').textContent.includes('Испытание ранга') && !r.closest('#sysGearRows'))   /* v9.0.0: строки «Экипировки» не считаются; v7.5.7: в разделе «Штрафы» — своя строка цепи; v7.6.0: в «Испытании ранга» — строка ранга */.map(r => r.querySelector('.ssn').textContent + '=' + r.querySelector('.ssv').textContent);
  check('S1 раздел «Характеристики» — сразу после «Кредитов»; шаг 1 / 10; шесть строк: свободные очки и пять характеристик с текущими значениями',
    secs.indexOf('Характеристики') === secs.indexOf('Кредиты') + 1 && [...D.querySelectorAll('#sysStatStep button')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join('|') === '1*|10'
    && rows.join(' ') === 'Свободные очки=5 Сила=12 Ловкость=10 Выносливость=18 Интеллект=10 Восприятие=15', rows.join(' '));
  check('S2 «−» выключен на нижней границе (характеристика 10, свободные очки 0), «Вернуть всё» — включён, пока есть вложенные очки',
    D.getElementById('sysStatM_agi').disabled && !D.getElementById('sysStatM_str').disabled && !D.getElementById('sysStatM_free').disabled && !D.getElementById('sysStatsRefundBtn').disabled);
  const tap = async (k, dir) => { E(w, `sysToolsFlashThenRun(document.createElement('button'), () => sysStatChange('${k}', ${dir}))`); await sleep(450); };
  await tap('str', 1); await tap('free', 1);
  const a = [E(w, 'data.stats.str'), E(w, 'data.statPoints'), D.getElementById('sysStatV_str').textContent];
  E(w, 'setSysStatStep(10)'); await tap('per', 1); await tap('free', -1); await tap('free', -1);
  const b = [E(w, 'data.stats.per'), E(w, 'data.statPoints'), D.getElementById('sysStatM_free').disabled, D.querySelector('#sysStatStep button.on').textContent];
  await tap('sta', -1);
  const c = [E(w, 'data.stats.sta')];
  check('S3 шаг 1: «+» у Силы → 13, свободные очки не тратятся (+1 у очков → 6); строка обновилась', a.join() === '13,6,13', a.join());
  check('S4 шаг 10: Восприятие 15 → 25; свободные очки 6 → 0 (не ниже нуля), «−» у них выключается', b.join() === '25,0,true,10', b.join());
  check('S5 характеристика не опускается ниже 10: Выносливость 18, «−» с шагом 10 → 10', c.join() === '10', c.join());
  E(w, 'data.stats = { str: 13, agi: 10, sta: 18, int: 12, per: 25 }; data.statPoints = 4; updateSysStats()');
  E(w, `sysToolsFlashThenRun(document.createElement('button'), refundStatsAction)`); await sleep(450);
  check('S6 «Вернуть всё в свободные очки»: характеристики — к 10, вложенное (3+8+2+15=28) — в свободные очки (4+28=32); кнопка выключается',
    J(w, 'data.stats') === '{"str":10,"agi":10,"sta":10,"int":10,"per":10}' && E(w, 'data.statPoints') === 32 && D.getElementById('sysStatsRefundBtn').disabled);
  // v8.1.3: Выносливость для целей запоминается при сбросе дня — изменение в Длани цели дня не трогает
  E(w, 'data.stats.sta = 210; render()'); const t210 = E(w, "document.querySelector('.quest-item[data-id=\"pullups\"] .target').textContent");
  E(w, 'data.stats.sta = 10; render()'); const t10 = E(w, "document.querySelector('.quest-item[data-id=\"pullups\"] .target').textContent");
  check('S7 (v8.1.3) Выносливость из Длани не меняет цели текущего дня', t210 === t10, `${t210} / ${t10}`);
  check('S8 сохраняется', JSON.parse(w.localStorage.getItem('sl_daily_v5_5_0')).statPoints === 32); }

// ===== v7.0.5: каталог Длани и Магазин не пересобирают окно после нажатия =====
{ const w = fresh('data.level = 40; data.credits = 100000; data.consumables = { rune_cleansing: 1, bone_bead: 2 }; data.boxes = {}; data.keys = {};'); const D = w.document;
  E(w, 'sysToolsAuthorized = true; openSysTools(); openFullCatalog()');
  const card = id => D.querySelector(`#fullCatalogContent [data-cat-id="${id}"]`);
  const btns = id => [...card(id).querySelectorAll('.item-btn-stack button')].map(b => b.disabled ? 'off' : 'on').join('/');
  const c0 = card('rune_cleansing'), img0 = c0.querySelector('img'), n0 = D.querySelectorAll('#fullCatalogContent .item-card').length;
  E(w, "devRemoveItem('rune_cleansing'); devRemoveItem('rune_cleansing')"); await sleep(700);
  const a = [E(w, 'data.consumables.rune_cleansing || 0'), btns('rune_cleansing')];
  E(w, "devAddItem('rune_cleansing')"); await sleep(700);
  const flash1 = c0.className;
  E(w, "devAddItem('rune_cleansing')"); const flashAgain = c0.classList.contains('item-flash-gold'); await sleep(700);
  const b = [E(w, 'data.consumables.rune_cleansing'), btns('rune_cleansing')];
  check('C1 «−1» дважды подряд при 1 шт.: 0 (не в минус), «−1» гаснет; «+1» — снова горит', a.join() === '0,off/on' && b.join() === '2,on/on', `${a.join()} → ${b.join()}`);
  check('C2 каталог не пересобирается: та же карточка, та же картинка, столько же карточек', card('rune_cleansing') === c0 && c0.querySelector('img') === img0 && D.querySelectorAll('#fullCatalogContent .item-card').length === n0);
  check('C3 вспышка проигрывается и при повторном нажатии (прежняя снимается)', flash1.includes('item-flash-gold') && flashAgain);
  E(w, "devAddBox('box_basalt')"); await sleep(700); const bx1 = btns('box_basalt');
  E(w, "devRemoveBox('box_basalt')"); await sleep(700); const bx2 = btns('box_basalt');
  E(w, "devAddKey('key_scarlet')"); await sleep(700); const k1 = btns('key_scarlet');
  E(w, "devRemoveKey('key_scarlet')"); await sleep(700); const k2 = btns('key_scarlet');
  E(w, "devAddItem('bone_bead')"); await sleep(700); const bd = [E(w, 'data.consumables.bone_bead'), btns('bone_bead')];
  check('C4 кнопки на месте: шкатулка (+1 → «−1» горит, −1 → гаснет), ключ (есть — «+1» гаснет, нет — «−1» гаснет), бусина на 3 — «+1» гаснет',
    bx1 === 'on/on' && bx2 === 'off/on' && k1 === 'on/off' && k2 === 'off/on' && bd.join() === '3,on/off', [bx1, bx2, k1, k2, bd.join()].join(' '));
  check('C5 в каталоге не осталось вызовов пересборки после нажатия', !/openFullCatalog\(\)/.test(['devAddItem', 'devRemoveItem', 'devAddBox', 'devRemoveBox', 'devAddKey', 'devRemoveKey'].map(f => w[f].toString()).join('')));
  E(w, "document.getElementById('fullCatalogOverlay').style.display = 'none'; openShop()");
  const sc0 = D.querySelector('#shopContent .item-card'), bal0 = D.getElementById('shopBalance').textContent, id0 = sc0.dataset.shopId, pr = E(w, `SHOP_CATALOG['${id0}'].price`);
  E(w, `buyItem('${id0}')`); await sleep(700);
  check('C6 Магазин: после покупки обновился баланс, список товаров тот же (не пересобран)',
    D.querySelector('#shopContent .item-card') === sc0 && D.getElementById('shopBalance').textContent.includes(String(100000 - pr)) && bal0.includes('100000'), D.getElementById('shopBalance').textContent); }

console.log(results.join('\n'));
console.log(`Итого: ${results.filter(r => r.startsWith('OK')).length} OK, ${results.filter(r => r.startsWith('FAIL')).length} FAIL`);
process.exit(0);
})();
