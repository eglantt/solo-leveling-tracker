// v8.2.0: окно «ТЕХНИКА ВЫПОЛНЕНИЯ» (открытие по названию упражнения, цвет состояния, отказы), Пелена / Заморозка:
// заголовок задания, кнопки таймера и трека видны, но не действуют; файлы tech/ в Service Worker.
// Фигуру (3D, WebGL) тестовый браузер не рисует — её проверяют снимки в Chromium; здесь — логика окна.
// Запуск: node tech.test.js [--system]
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
        createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}} }; };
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
{ const w0 = boot(); SEED = E(w0, `JSON.stringify(Object.assign({}, data, {level:10, exp:0, rulesAcknowledged:true, playerName:'T', lastReset: getLastResetThreshold(Date.now()), dailyTargetLevel:10, dailyNotices:{morning:true, complete:false}, setTimer:true, runUnit:'km'}))`); w0.close(); }
function fresh(extra) {
  const w = boot();
  E(w, `data.activeScroll=null; data.pendingScroll=null; data.curseActiveToday=false; data.veilLifted=false; data.setTimer=true; data.runUnit='km'; ${extra || ''}; render();`);
  return w;
}
const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i !== undefined && !c ? '  → ' + i : ''));
const ov = w => w.document.getElementById('techOverlay');
const tapName = (w, id) => w.document.querySelector(`.quest-item[data-id="${id}"] .quest-name`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

(async () => {
  // TQ1 версия
  { const w = fresh();
    check('TQ1 версия 8.2.33 (APP_VERSION и заголовок)', E(w, 'APP_VERSION') === '8.2.33' && /v8\.2\.33/.test(w.document.title));
    // TQ2 разметка окна
    const o = ov(w), hd = o && o.querySelector('.status-header'), cl = o && o.querySelector('.close-status');
    check('TQ2 окно: заголовок «ТЕХНИКА ВЫПОЛНЕНИЯ», поле, «Загрузка...», кнопка «ЗАКРЫТЬ»; кнопок ракурса нет',
      !!o && !!hd && /ТЕХНИКА ВЫПОЛНЕНИЯ/.test(hd.textContent) && !!o.querySelector('#tqStage') && /Загрузка/.test(o.querySelector('.tq-load').textContent)
      && o.querySelectorAll('.tq-dots i').length === 3 && !!cl && cl.textContent.trim() === 'ЗАКРЫТЬ' && !o.querySelector('.tq-cams'));
    // TQ3 касание названия — окно с названием из карточки, «Загрузка...»; файлы техники в тестовом браузере не грузятся
    // (jsdom без загрузки ресурсов — событий нет: имитируем ошибку сети у скриптов tech/) → текст отказа
    { const ap = w.document.head.appendChild.bind(w.document.head);
      w.document.head.appendChild = el => { if (el.tagName === 'SCRIPT' && /\/tech\//.test(el.src)) { w.__techTried = (w.__techTried || 0) + 1; setTimeout(() => el.onerror && el.onerror(), 5); return el; } return ap(el); }; }
    tapName(w, 'squats');
    const st = w.document.getElementById('tqStage');
    check('TQ3 касание «Приседания» — окно открыто, название из карточки, «Загрузка...», главный экран скрыт (tq-open)',
      ov(w).style.display === 'flex' && w.document.getElementById('tqName').textContent === 'Приседания' && st.classList.contains('tq-loading') && w.document.body.classList.contains('tq-open'),
      [ov(w).style.display, w.document.getElementById('tqName').textContent, st.className]);
    await tick(400);
    check('TQ4 файлы не загрузились — «Не удалось загрузить анимацию техники. Проверьте подключение к сети.», «Загрузка...» скрыта',
      st.classList.contains('tq-err') && !st.classList.contains('tq-loading') && w.document.getElementById('tqMsg').textContent === 'Не удалось загрузить анимацию техники. Проверьте подключение к сети.',
      [st.className, w.document.getElementById('tqMsg').textContent]);
    check('TQ4a текст отказа без 3D — «Анимация техники недоступна на этом устройстве.»', E(w, 'TECH_TEXTS.nogl') === 'Анимация техники недоступна на этом устройстве.');
    // TQ5 закрытие кнопкой
    ov(w).querySelector('.close-status').click(); await tick();
    check('TQ5 «ЗАКРЫТЬ» — окно закрыто, главный экран снова виден', ov(w).style.display === 'none' && !w.document.body.classList.contains('tq-open'));
    // TQ6 касание мимо окна
    tapName(w, 'pushups'); await tick(400);
    ov(w).dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await tick();
    check('TQ6 касание мимо окна закрывает его', ov(w).style.display === 'none');
    // TQ7 касание внутри окна не закрывает
    tapName(w, 'pullups'); await tick(400);
    w.document.getElementById('tqName').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await tick();
    check('TQ7 касание внутри окна не закрывает его; название «Подтягивания»', ov(w).style.display === 'flex' && w.document.getElementById('tqName').textContent === 'Подтягивания');
    E(w, 'closeTechnique()'); w.close(); }
  // TQ8 цвет: обычный / Бремя / экран испытания
  { const w = fresh();
    const win = () => ov(w).querySelector('.status-window'), st = () => w.document.getElementById('tqStage');
    tapName(w, 'press');
    const blue = !win().classList.contains('tq-red') && !win().classList.contains('tq-gold') && !win().classList.contains('exgv');
    E(w, 'closeTechnique(); data.curseActiveToday = true; render();'); tapName(w, 'press');
    const red = win().classList.contains('tq-red') && st().classList.contains('tq-red') && !win().classList.contains('exgv') && E(w, 'techTint()') === 'red';
    E(w, "closeTechnique(); document.body.classList.add('exm');"); tapName(w, 'press');
    const gold = win().classList.contains('exgv') && win().classList.contains('tq-gold') && !win().classList.contains('tq-red') && E(w, 'techTint()') === 'gold';
    check('TQ8 цвет: обычный — голубой; Бремя — красный (tq-red); экран испытания — золото (exgv), и под Бременем тоже', blue && red && gold, [blue, red, gold]);
    E(w, 'closeTechnique()'); w.close(); }
  // TQ9 касание названия в карточке испытания
  { const w = fresh();
    E(w, `document.body.classList.add('exm'); const c = document.createElement('div'); c.className = 'ex-card'; c.id = 'exk_steps'; c.innerHTML = '<div class="quest-name">Бег</div>'; document.querySelector('.quest-list').appendChild(c);`);
    w.document.querySelector('#exk_steps .quest-name').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    check('TQ9 карточка испытания: касание «Бег» — окно техники бега', ov(w).style.display === 'flex' && w.document.getElementById('tqName').textContent === 'Бег');
    E(w, 'closeTechnique()'); w.close(); }
  // TQ10 Пелена / Заморозка: окно не открывается, заголовок, кнопки таймера и трека видны, но не действуют
  for (const [k, setup, title] of [['veil', "data.activeScroll='veil'; data.veilLifted=false;", 'ПЕЛЕНА ПОКОЯ'], ['freeze', "data.activeScroll='freeze'; data.freezeEndTimestamp=Date.now()+6*864e5;", 'ЗАМОРОЗКА']]) {
    const w = fresh(setup);
    tapName(w, 'squats');
    const t = w.document.querySelector('.quest-panel .title').textContent;
    const sx = [...w.document.querySelectorAll('.quest-item:not([data-id="steps"]) .sx-btn')], gp = w.document.querySelector('.quest-item[data-id="steps"] .gp-btn');
    const vis = sx.length === 4 && sx.every(b => b.style.display !== 'none') && !!gp && gp.style.display !== 'none';
    sx[0].click(); gp.click();
    const sxL = w.document.getElementById('sxLayer'), gpL = w.document.getElementById('gpLayer');
    const dead = !(sxL && sxL.classList.contains('on')) && !(gpL && gpL.classList.contains('on')) && !E(w, 'Track.live()');
    check(`TQ10 ${k === 'veil' ? 'Пелена покоя' : 'Заморозка'}: окно техники не открывается; заголовок «${title}»; кнопки таймера и трека видны, но не действуют`,
      ov(w).style.display !== 'flex' && t === title && vis && dead, JSON.stringify({ ov: ov(w).style.display, t, vis, dead }));
    E(w, "data.activeScroll=null; render();");
    check(`TQ10a ${k}: эффект снят — заголовок снова «ЕЖЕДНЕВНОЕ ЗАДАНИЕ»`, w.document.querySelector('.quest-panel .title').textContent === 'ЕЖЕДНЕВНОЕ ЗАДАНИЕ');
    w.close(); }
  // TQ11 экран испытания: заголовок испытания главнее
  { const w = fresh("data.activeScroll='freeze';");
    E(w, "document.body.classList.add('exm'); document.querySelector('.quest-panel .title').textContent = 'ИСПЫТАНИЕ РАНГА'; render();");
    check('TQ11 экран испытания: заголовок «ИСПЫТАНИЕ РАНГА» не перезаписывается', w.document.querySelector('.quest-panel .title').textContent === 'ИСПЫТАНИЕ РАНГА'); w.close(); }
  // TQ12 стили: правила внутри окна — через :is(#techOverlay, [data-gid="techOverlay"]); правила «Системы» — в блоке темы
  { const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
    const lines = css.split('\n').filter(l => /techOverlay|tq-/.test(l) && /\{/.test(l) && !/^\s*\/\*/.test(l) && !/^\s*@keyframes/.test(l));
    const bad = lines.filter(l => /#techOverlay/.test(l) && !/:is\(#techOverlay, \[data-gid="techOverlay"\]\)/.test(l));
    const themeAt = css.indexOf('ТЕМА «СИСТЕМА»');
    const sysOutside = css.split('\n').map((l, i) => [l, css.split('\n').slice(0, i).join('\n').length]).filter(([l, p]) => /body\.theme-sys/.test(l) && /tq-|techOverlay/.test(l) && p < themeAt);
    check('TQ12 стили окна техники: правила по id — через :is(#techOverlay, [data-gid]); правила «Системы» — в блоке темы', lines.length >= 15 && !bad.length && !sysOutside.length, JSON.stringify({ n: lines.length, bad: bad.slice(0, 2), sys: sysOutside.length })); }
  // TQ13 файлы модуля и Service Worker
  { const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf-8');
    const list = (sw.match(/const TECH_FILES = \[([\s\S]*?)\];/) || [])[1] || '', files = [...list.matchAll(/'\.\/(tech\/[^']+)'/g)].map(m => m[1]);
    const core = (sw.match(/const CORE_FILES = \[([\s\S]*?)\];/) || [])[1] || '';
    const need = ['tech/three.min.js', 'tech/model.js', 'tech/body.js', 'tech/pose.js', 'tech/view.js', 'tech/tech.js'];
    check('TQ13 sw.js: TECH_FILES — все файлы модуля, существуют, не в установке (CORE_FILES); CACHE_VERSION v8-2-33',
      need.every(f => files.includes(f) && fs.existsSync(path.join(ROOT, f))) && files.length === need.length && !/tech\//.test(core) && /CACHE_VERSION = 'v8-2-33'/.test(sw), JSON.stringify(files));
    check('TQ13a лицензия three.js (MIT) рядом с файлом; three.min.js — r182 с пометкой @license', /MIT License/.test(fs.readFileSync(path.join(ROOT, 'tech/LICENSE-three.txt'), 'utf-8')) && /@license[\s\S]{0,200}MIT/.test(fs.readFileSync(path.join(ROOT, 'tech/three.min.js'), 'utf-8').slice(0, 400)));
    const mj = fs.readFileSync(path.join(ROOT, 'tech/model.js'), 'utf-8'), bin = Buffer.from((mj.match(/self\.SL_BODY = "([A-Za-z0-9+\/=]+)";/) || [])[1] || '', 'base64');
    // TQ13c: из файла (file://) модули и fetch не грузятся — техника подключается только обычными скриптами
    const all = ['index.html', 'tech/body.js', 'tech/pose.js', 'tech/view.js', 'tech/tech.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf-8')).join('\n');
    check('TQ13c без модулей и fetch: нет import / export / import.meta / fetch в файлах техники, загрузка — techLoad по порядку', !/^\s*(import|export)\s/m.test(all.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n').replace(/<script[\s\S]*?<\/script>/g, m => /tech/.test(m) ? m : '')) && !/import\(|import\.meta|fetch\(/.test(['tech/body.js', 'tech/pose.js', 'tech/view.js', 'tech/tech.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf-8')).join('\n')) && /TECH_SCRIPTS = \['three\.min\.js', 'model\.js', 'body\.js', 'pose\.js', 'view\.js', 'tech\.js'\]/.test(all));
    { const ps = fs.readFileSync(path.join(__dirname, '..', 'tech', 'pose.js'), 'utf8'), vs = fs.readFileSync(path.join(__dirname, '..', 'tech', 'view.js'), 'utf8');
      check('TQ13d кадр бега (8.2.19): по горизонтали — по корпусу, запас впереди 3% ширины окна (RUN_LEAD 0.03), только у бега (Tr — только для steps); вид берёт центр из frameC, расстояние — прежнее', /RUN_LEAD = 0\.03/.test(ps) && /const Tr = ex === 'steps' \? trunkCycle\(b, T\) : null/.test(ps) && /if \(!bx\.Tr\) return q\.C;/.test(ps) && /frameC\(box, aa % 360, ee, TAN_V, this\.cam\.aspect, dist\)/.test(vs) && /dm = Math\.max\(dm, fitView\(box/.test(vs)); }
    { const ps = fs.readFileSync(path.join(__dirname, '..', 'tech', 'pose.js'), 'utf8');
      check('TQ13e руки и темп бега (8.2.21, сборка 133): четыре положения −19/16/83/25, 1/22/81/22, −26/7/82/8, −45/11/71/15; поворот плечевого пояса ±20°; сгиб запястья при беге 21°; темп 158 шагов в минуту', /\{ sf: -19, sa: 16, el: 83, fr: 25 \},\s*\{ sf: 1, sa: 22, el: 81, fr: 22 \},\s*\{ sf: -26, sa: 7, el: 82, fr: 8 \},\s*\{ sf: -45, sa: 11, el: 71, fr: 15 \}/.test(ps) && /const RUN_TW = 20;/.test(ps) && /steps: \{ L: HP\(\{ wf: 21,/.test(ps) && /light: \{ spm: 158,/.test(ps));
      check('TQ13f приседания (сборка 134, 8.2.22; шея и голова — 8.2.23; руки вверху и время фаз — 8.2.29, сборка 134a): верх 180/0/1/−10, шея 0, голова 0, руки 4/8/172 (8.2.29, сборка 134a); середина 92/33/21/−13, шея −6, голова −2, руки 41/3/149; низ 59/36/35/−20, шея −12, голова −3, руки 83/−4/161 (шея и голова раздельно — 8.2.23); стопы 22 см, носки 10°, колени наружу 10°; положения рассчитываются при запуске (sqInit в initPoses)', /\{ kn: 180, sh: 0, ln: 1, pt: -10, nk: 0, hh: 0, a: 4, c: 8, el: 172 \},\s*\{ kn: 92, sh: 33, ln: 21, pt: -13, nk: -6, hh: -2, a: 41, c: 3, el: 149 \},\s*\{ kn: 59, sh: 36, ln: 35, pt: -20, nk: -12, hh: -3, a: 83, c: -4, el: 161 \}/.test(ps) && /const SQ_FEET = \{ w: 22, toe: 10, ko: 10 \};/.test(ps) && /function initPoses\(b\) \{ sqInit\(b\);/.test(ps) && /const SQUAT = \{ T: \[1\.1, 0\.2, 1\.2, 0\.4\] \};/.test(ps));
      check('TQ13g подъём ключиц (8.2.24; приседания — 8.2.25): приседания 15° при руке на 90°, подтягивания 50° в висе / 6° вверху, пресс 40° во всех фазах', /const CLAV = \{ squat: 15, pullHang: 50, pullTop: 6, press: 40 \};/.test(ps) && /clavUp\(b, CLAV\.squat \* /.test(ps) && /lerp\(CLAV\.pullHang, CLAV\.pullTop, s\)/.test(ps) && /clavUp\(b, CLAV\.press\);/.test(ps));
      check('TQ13h пресс (8.2.27): перекат без проскальзывания — путь таза считается при запуске сцены (pressInit в initPoses: PRESS_ROLL по точкам опоры, pressDz(P) в pressAt)', /let PRESS_HZ = null, PRESS_ROLL = null, PRESS_DZ = 0;/.test(ps) && /function pressInit\(b\) \{/.test(ps) && /PRESS_ROLL = T; PRESS_DZ = 0; b\.reset\(\);/.test(ps) && /b\.moveRoot\(V\(0, 0, PRESS_HZ \+ pressDz\(P\) - H\.z\)\)/.test(ps) && /function initPoses\(b\) \{ sqInit\(b\); pressInit\(b\); /.test(ps));
      check('TQ13i подтягивания (8.2.28, сборка 135a): три положения, голеностоп +45°, разворот +8°, колени и стопы 20 см, локти −11 / 59 / 49°, тело позади 0 / 14 / 16 см, хват 60 см; полюс локтя — общий с pullHands', /gz: 0\.30 \}/.test(ps) && /\{ lb: 2, bz: 0, hd: 0, hf: 5, kn: 172, ft: 135, fr: 8, fi: 0, kg: 20, ag: 20, ew: -11 \}/.test(ps) && /\{ lb: 7, bz: 14, hd: -6, hf: 1, kn: 172, ft: 135, fr: 8, fi: 0, kg: 20, ag: 20, ew: 59 \}/.test(ps) && /\{ lb: 12, bz: 16, hd: -12, hf: -4, kn: 174, ft: 135, fr: 8, fi: 0, kg: 20, ag: 20, ew: 49 \}/.test(ps) && (ps.match(/pullPole\(sg\)/g) || []).length === 2 && !/V\(sg, -0\.45, 0\.2\)/.test(ps));
      { const swt = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), tv = (swt.match(/const TECH_VERSION = '([^']+)'/) || [])[1], ti = (ps.match(/const TECH_ID = '([^']+)'/) || [])[1];
        check('TQ13j перекат пресса (8.2.30): путь таза запоминается на устройстве до следующего обновления техники — метка TECH_ID совпадает с TECH_VERSION в sw.js, таблица берётся только при той же метке и том же положении таза, запись и чтение — в try (без хранилища — расчёт каждый раз)', !!tv && tv === ti && /PRESS_CACHE = 'sl_tech_press_roll'/.test(ps) && /c\.id === TECH_ID && c\.hz === hz/.test(ps) && /const got = pressCacheGet\(PRESS_HZ\);\s*if \(got\) \{ PRESS_ROLL = got; b\.reset\(\); return; \}/.test(ps) && /b\.reset\(\); pressCachePut\(PRESS_HZ, T\);/.test(ps) && /function pressCacheGet\(hz\) \{\s*try \{/.test(ps) && /function pressCachePut\(hz, t\) \{ try \{/.test(ps), 'TECH_VERSION ' + tv + ', TECH_ID ' + ti); } }
    { const vw = fs.readFileSync(path.join(__dirname, '..', 'tech', 'view.js'), 'utf8'), ps2 = fs.readFileSync(path.join(__dirname, '..', 'tech', 'pose.js'), 'utf8');
      check('TQ13k облёт (8.2.31): у отжиманий, пресса, приседаний и подтягиваний камера вращается вокруг неподвижной точки (orbitPivot, запоминается с меткой TECH_ID), бег — прежний кадр; нижняя граница — у отжиманий и пресса только 0,1 м над полом (8.2.32), −5° у остальных, камера не ниже 0,1 м над полом',
        /const ORBIT_PIVOT = \{ pushups: true, squats: true, press: true, pullups: true \};/.test(ps2) && /function orbitPivot\(bx, tanV, aspect\)/.test(ps2)
        && /const EL_MIN = \{ pushups: -90, press: -90 \}, EL_LOW = -5, EL_MAX = 70, FLOOR_GAP = 0\.1;/.test(vw) && /this\.el = Math\.max\(this\.elMin\(\), Math\.min\(EL_MAX,/.test(vw)
        && /if \(this\.el < this\.elMin\(\)\) this\.el = this\.elMin\(\);/.test(vw) && /\(FLOOR_GAP - C\.y\) \/ dist/.test(vw) && /if \(box\.orbit\.C\) C = box\.orbit\.C;/.test(vw)
        && /const ORBIT_CACHE = 'sl_tech_orbit';/.test(vw) && /c\.id === NS\.TECH_ID/.test(vw) && /function orbitPut\(k, q\) \{ try \{/.test(vw) && !/-5, Math\.min\(70,/.test(vw)); }
    { const ps3 = fs.readFileSync(path.join(__dirname, '..', 'tech', 'pose.js'), 'utf8');
      check('TQ13l отжимания (8.2.33): подбор локтя — только расчётом места локтя (elbowOf), рука выставляется один раз после подбора, а не на каждой пробе',
        /function elbowOf\(b, s, W\)/.test(ps3) && /const el = elbowOf\(b, s, W\);/.test(ps3)
        && /m = \(lo \+ hi\) \/ 2; fl\(el\(V\(sg \* m, 1, -1\)\.normalize\(\)\)\) < 15/.test(ps3)
        && /\n    armIK\(b, s, W, V\(sg \* m, 1, -1\)\.normalize\(\)\);/.test(ps3) && !/E = armIK\(b, s, W, V\(sg \* m, 1, -1\)/.test(ps3)); }
    check('TQ13b модель model.js: подпись «SLTB», заголовок с костями и системой кистей; кисти с пальцами (8.2.18): 76 костей, пять пальцев по три кости и пястные, без костей варежки и её сетки, вершины кистей — с handFrom', bin.slice(0, 4).toString() === 'SLTB' && (() => { const n = bin.readUInt32LE(4), h = JSON.parse(bin.slice(8, 8 + n).toString()), names = new Set(h.bones.map(x => x.n));
      const fing = ['L', 'R'].every(s => [1, 2, 3, 4, 5].every(f => [1, 2, 3].every(k => names.has(`finger${f}-${k}.${s}`))) && [1, 2, 3, 4].every(k => names.has(`metacarpal${k}.${s}`)));
      return h.bones.length === 76 && fing && !h.bones.some(x => /^fing\d/.test(x.n)) && !!h.hands.L && !!h.arrays['hi.pos'] && !h.arrays['mitB.pos'] && h.handFrom > 0 && h.handFrom < h.arrays['hi.pos'][2] / 3; })()); }

  results.forEach(r => console.log(r));
  const f = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - f} OK, ${f} FAIL`);
  process.exit(f ? 1 : 0);
})();
