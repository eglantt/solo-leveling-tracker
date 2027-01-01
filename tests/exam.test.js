// v7.6.1: Испытание ранга — предложение, окна, этапы, время, оценка, награда, провал, засчитанный день, Летопись, шкатулки, бэкап.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const { TextEncoder, TextDecoder } = require('util');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf-8');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('OK   ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail !== undefined ? '  → ' + detail : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function boot(seed) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
    beforeParse(w) {
      w.AudioContext = function(){ return { currentTime:0, destination:{}, state:'running', resume(){},
        createOscillator(){return {connect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},type:''}},
        createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}} }; };
      w.fetch = () => Promise.resolve({ json: () => Promise.resolve({}) });
      w.crypto.randomUUID = () => 'uuid-test';
      w.scrollTo = () => {};
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
      if (seed) w.localStorage.setItem('sl_daily_v5_5_0', seed);
    }
  });
  const w = dom.window;
  if (process.env.SL_THEME !== 'system') w.eval("setTheme('classic')");
  return w;
}
const E = (w, c) => w.eval(c);
const J = (w, c) => JSON.parse(E(w, `JSON.stringify(${c})`));
const CLR = `notificationQueue.length = 0; document.querySelectorAll('.sys-notice,.system-popup').forEach(n => n.remove()); notificationActive = false;`;
const HIDE = `document.querySelectorAll('.status-overlay').forEach(o => o.style.display = 'none');`;

(async () => {
  const w0 = boot(); await sleep(200);
  const SEED = E(w0, `JSON.stringify(Object.assign({}, data, { rulesAcknowledged: true, playerName: 'T', level: 12, exp: 0, dailyTargetLevel: 12, lastReset: getLastResetThreshold(Date.now()), tnAdj: 30 }))`);
  w0.close();
  const mk = async (extra) => { const w = boot(SEED); await sleep(300); E(w, CLR + HIDE + (extra || '')); return w; };
  // базовое состояние для условий: шкала 80%, до сброса больше 6 часов
  const ready = `data.tnAdj = 30; data.exp = Math.ceil(getExpToNext(data.level) * 0.8); data.expDebt = 0; data.exam = null; data.examPost = null; data.examLastOffer = null; data.examDelayUntil = null; data.examNarrow = false;
    data.curseActiveToday = false; data.pendingCurse = false; data.activeScroll = null; data.pendingScroll = null; examDeadlineTs = () => Date.now() + 6 * 3600000;`;

  // ---- условия и допуск ----
  let w = await mk(ready);
  check('X1 условия выполнены — предложение можно выдать', E(w, 'examCanOffer()') === true, JSON.stringify(J(w, 'examConds()')));
  const fails = {
    bar: 'data.exp = Math.floor(getExpToNext(data.level) * 0.69)', debt: 'data.expDebt = 10', curse: 'data.curseActiveToday = true', pcurse: 'data.pendingCurse = true',
    scroll: "data.activeScroll = 'contract'", pscroll: "data.pendingScroll = 'veil'", delay: 'data.examDelayUntil = data.lastReset + 86400000',
    gap: 'data.examLastOffer = data.lastReset - 2 * 86400000', time: 'examDeadlineTs = () => Date.now() - 1', tn: 'data.tnAdj = 0' };
  const bad = Object.entries(fails).filter(([k, c]) => { E(w, ready + c); return E(w, 'examCanOffer()') !== false; }).map(x => x[0]);
  check('X2 каждое условие закрывает предложение: шкала < 70%, долг, Бремя (и ждущее), свиток (и ждущий), задержка, < 3 циклов, < 6 часов до сброса, ТН', bad.length === 0, bad.join(','));
  E(w, ready + 'data.examLastOffer = data.lastReset - 3 * 86400000');
  check('X3 через 3 цикла после прошлого предложения — можно', E(w, 'examCanOffer()') === true);
  E(w, ready + 'data.tnAdj = 300; data.tn = { pushups: 0, squats: 0, pullups: 0, press: 0, steps: 0 }; data.rank = null');
  check('X4 допуск: 300 ТН без ранга — до C (прыжок), после провала — сужение до ближайшего (E)', E(w, 'examAdmission()') === 'c' && (E(w, 'data.examNarrow = true; examAdmission()') === 'e'), E(w, 'examAdmission()'));
  E(w, ready + "data.examNarrow = false; data.rank = 's'; data.level = 60; data.tnAdj = 5000; data.rankHoldDays = 19");
  check('X5 National: выдержка в S 19 из 20 — допуска нет, 20 — есть; прыжка в группу 3 нет', E(w, 'examAdmission()') === null && E(w, 'data.rankHoldDays = 20; examAdmission()') === 'national'
    && E(w, "data.rank = 'a'; examAdmission()") === 's');
  w.close();

  // ---- предложение и окна ----
  w = await mk(ready);
  E(w, 'examOffer(false)');
  const l1 = J(w, "[...document.querySelectorAll('#exC1 .ex-line')].map(e => e.textContent)");
  check('X6 предложение: окно 1 с допуском и сроком', E(w, 'exOv1.style.display') === 'flex' && l1[0] === 'Открыт доступ к Испытанию ранга.' && l1[1] === 'Допуск: ранг E.' && /^Принять предложение можно до \d\d:\d\d\.$/.test(l1[2]) && E(w, 'data.exam.st') === 'offered', JSON.stringify(l1));
  check('X6a глава «Испытание ранга» — после окна 1 (не поверх него)', !J(w, 'data.codexUnlocked').includes('rank_trial'));
  E(w, 'examGo(2)');
  const c2 = E(w, 'exC2.textContent');
  check('X7 окно 2: условия дословно, «штраф» красным жирным', /Испытание включает пять этапов: отжимания, приседания, подтягивания, пресс и бег\. Порядок этапов определяет Игрок\./.test(c2)
    && /На всё испытание отводится 5 часов с момента начала\./.test(c2) && /40 секунд работы и 4 минуты отдыха\./.test(c2) && /после последнего раунда на это отводится 90 секунд\./.test(c2) && /не завершённое за 5 часов/.test(c2) && !!w.document.querySelector('#exC2 .ex-pen'), c2.slice(0, 80));
  E(w, 'examDecline()');
  check('X8 отказ от предложения — без штрафа, следующее не раньше чем через 3 цикла', E(w, 'data.exam') === null && E(w, 'data.examLastOffer') === E(w, 'data.lastReset') && E(w, 'examCanOffer()') === false && E(w, 'data.exp') === E(w, 'Math.ceil(getExpToNext(data.level) * 0.8)'));
  E(w, ready + 'examOffer(false); examGo(2); examAccept()');
  check('X9 «Принять» → окно 3: [Начать] [Подготовиться], ниже красная [Отказаться]', E(w, 'data.exam.st') === 'accepted' && E(w, 'exOv3.style.display') === 'flex'
    && E(w, "[...document.querySelectorAll('#exC3 .ex-pair button')].map(b => b.textContent).join('|')") === 'Начать|Подготовиться' && !!w.document.querySelector('#exC3 .ex-col button.ex-red'));
  E(w, 'examPrepare()'); await sleep(100);
  check('X10 «Подготовиться» → значок на главной', E(w, "exIcon.classList.contains('on')") && E(w, 'exOv3.style.display') === 'none');
  E(w, 'examRefuseAsk(true)');
  const loss70 = E(w, 'Math.round(getExpToNext(data.level) * 0.7)');
  check('X11 окно 4: штраф точным числом EXP, задержка 5 дней; «Вернуться» → окно 3', new RegExp(`Штраф: -${loss70} EXP\\.`).test(E(w, 'exC4.textContent')) && /не ранее чем через 5 дней/.test(E(w, 'exC4.textContent'))
    && (E(w, 'examRefuseBack(true); exOv3.style.display') === 'flex'));
  const saved = w.localStorage.getItem('sl_daily_v5_5_0'); w.close();
  w = boot(saved); await sleep(1200);
  check('X12 перезапуск с принятыми условиями — значок на главной', E(w, "exIcon.classList.contains('on')") && E(w, 'data.exam.st') === 'accepted');
  // срок старта истёк — «Срок упущен»
  E(w, CLR + HIDE + 'data.exp = 100; data.expDebt = 0; data.exam.dl = Date.now() - 1000'); await sleep(300);
  const toN = E(w, 'getExpToNext(data.level)');
  check('X13 срок старта истёк — «Срок упущен»: штраф 100%, нехватка в долг, задержка 7 дней, сужение', E(w, 'exPenOverlay.style.display') === 'flex' && /Итог: Срок упущен/.test(E(w, 'exPenContent.textContent'))
    && E(w, 'data.exp') === 0 && E(w, 'data.expDebt') === toN - 100 && E(w, 'data.examDelayUntil') === E(w, 'data.lastReset') + 7 * 86400000 && E(w, 'data.examNarrow') === true
    && /Испытание не начато в отведённый срок\. Допуск аннулирован\./.test(E(w, 'exPenContent.textContent')) && /Из них в долг: -\d+ EXP/.test(E(w, 'exPenContent.textContent')), E(w, 'exPenContent.textContent'));
  check('X14 штраф испытания не меняет тяжесть, «штрафов подряд» и серию; запись в журнале', E(w, 'data.penaltyStreak') === 0 && E(w, 'data.penaltyRun') === 0
    && /^Испытание ранга провалено: срок упущен\. Потеряно опыта: -\d+\. Из них в долг: -\d+ EXP\.$/.test(E(w, 'data.notificationLog[0].text')), E(w, 'data.notificationLog[0].text'));
  E(w, "showNotice('Тест уведомления', 'info')");
  check('X15 уведомления, пока открыт итог, копятся', E(w, 'exHeldN.length') >= 1 && E(w, "notificationQueue.every(q => q.body !== 'Тест уведомления')"));
  E(w, 'closeExamPenalty()'); await sleep(300);
  check('X16 после итога — выходят', E(w, 'exHeldN.length') === 0 && E(w, 'data.examPost') === null);
  w.close();

  // ---- v7.6.6: сворачивание предложения в значок, срок предложения, глава после закрытия окон ----
  w = await mk(ready);
  const click = sel => E(w, `document.querySelector('${sel}').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
  E(w, 'examOffer(false)'); click('#exC1 .ex-line');
  check('X8f v7.6.6: касание по окну предложения (не по кнопкам) — окно свёрнуто, значок, глава не открыта', E(w, 'exOv1.style.display') === 'none' && E(w, 'data.exam.st') === 'offered' && E(w, 'data.exam.min') === true
    && (await sleep(60), E(w, "exIcon.classList.contains('on')")) && !J(w, 'data.codexUnlocked').includes('rank_trial'));
  E(w, 'examIconTap()'); await sleep(320);
  check('X8g значок свёрнутого предложения — снова окно предложения', E(w, 'exOv1.style.display') === 'flex' && E(w, 'data.exam.min') === false && E(w, "exIcon.classList.contains('on')") === false);
  click('#exOv1');
  check('X8h касание мимо окна (по затемнению) — тоже свёрнуто', E(w, 'exOv1.style.display') === 'none' && E(w, 'data.exam.min') === true);
  await sleep(60); E(w, 'examIconTap()'); await sleep(320);
  click('#exC1 button');
  check('X8i касание по кнопке «Условия» не сворачивает — открыты «Условия»', E(w, 'exOv2.style.display') === 'flex' && E(w, 'data.exam.min') === false, JSON.stringify(J(w, "[exOv1.style.display, exOv2.style.display, data.exam && data.exam.min, document.querySelector('#exC1 button') && document.querySelector('#exC1 button').textContent]")));
  click('#exC2 .ex-p'); click('#exOv2');
  check('X8j «Условия» касанием не сворачиваются; глава до закрытия окон не открыта', E(w, 'exOv2.style.display') === 'flex' && !J(w, 'data.codexUnlocked').includes('rank_trial'));
  E(w, 'examAccept()'); await sleep(400);
  check('X8k после «Принять» (открыто окно «Начать / Подготовиться») глава ещё ждёт', E(w, 'exOv3.style.display') === 'flex' && !J(w, 'data.codexUnlocked').includes('rank_trial'));
  click('#exC3 .ex-line');
  check('X8l касание по окну «Начать / Подготовиться» — как «Подготовиться»: значок', E(w, 'exOv3.style.display') === 'none' && E(w, 'data.exam.st') === 'accepted' && (await sleep(60), E(w, "exIcon.classList.contains('on')")));
  await sleep(450);
  check('X8m окна закрыты — глава «Испытание ранга» открыта', J(w, 'data.codexUnlocked').includes('rank_trial'));
  await sleep(4700);
  check('X8m2 уведомление о главе вышло после закрытия окон', J(w, '[currentNotificationBody].concat(notificationQueue.map(q => q.body), data.notificationLog.map(l => l.text))').some(b => /Записано в Кодекс: Испытание ранга/.test(b || '')), JSON.stringify(J(w, 'data.notificationLog.map(l => l.text)')));
  w.close();
  w = await mk(ready + 'examOffer(false); examCollapse(1);');
  let sv0 = w.localStorage.getItem('sl_daily_v5_5_0'); w.close();
  w = boot(sv0); await sleep(1500);
  check('X8n перезапуск: свёрнутое предложение — значок, без окна', E(w, "exIcon.classList.contains('on')") && E(w, 'exOv1.style.display') !== 'flex' && E(w, 'data.exam.min') === true);
  E(w, CLR + 'data.notificationLog = []; data.exam.dl = Date.now() - 1'); await sleep(300);
  check('X8o срок свёрнутого предложения истёк при открытом приложении — значка нет, штрафа нет, запись в журнале', E(w, 'data.exam') === null && !E(w, "exIcon.classList.contains('on')")
    && E(w, 'data.notificationLog[0].text') === 'Срок предложения испытания ранга истёк.' && E(w, 'data.examDelayUntil') === null);
  E(w, CLR + HIDE + ready + 'data.notificationLog = []; examOffer(false); examGo(2); data.exam.dl = Date.now() - 1; examAccept()');
  check('X8p «Принять» после срока — не принято, окна закрыты, запись в журнале, без штрафа «Срок упущен»', E(w, 'data.exam') === null && E(w, 'exOv2.style.display') === 'none'
    && E(w, 'data.notificationLog[0].text') === 'Срок предложения испытания ранга истёк.' && E(w, 'exPenOverlay.style.display') !== 'flex');
  E(w, CLR + HIDE + ready + 'data.notificationLog = []; examOffer(false); data.exam.dl = Date.now() - 1; examResolveExpired()');
  check('X8q при запуске в тот же день — запись о сроке предложения', E(w, 'data.exam') === null && E(w, 'data.notificationLog[0].text') === 'Срок предложения испытания ранга истёк.');
  E(w, "data.exam = { st: 'running', adm: 'e', cyc: data.lastReset, dl: Date.now() + 7200000, vt: 0, vAt: Date.now(), sp: 1, act: null, S: {}, rest: 240, fin: 90, tot: 18000 }; EX_IDS.forEach(id => { data.exam.S[id] = { st: 'idle', t0: 0, vals: [null, null, null, null], steps: 0, re: 1, auto: false }; }); sysToolsAuthorized = true; openSysTools(); updateSysCurrent()");
  check('X8r Длань: «Испытание: идёт, … из 05:00:00»', /идёт, \d\d:\d\d:\d\d из 05:00:00/.test(w.document.body.textContent), (w.document.body.textContent.match(/Испытание: [^\n]{0,40}/) || [''])[0]);
  E(w, 'data.exam = null'); w.close();

  // ---- v7.6.4: отдых по высшему рангу допуска, срок, старое испытание ----
  w = await mk('');
  check('X8a v7.6.4: отдых по группе высшего ранга допуска — E–C 240, B–S 270, National–Monarch 300', JSON.stringify(J(w, "PLAYER_RANKS.map(r => EX_REST(r))")) === '[240,240,240,270,270,270,300,300,300]');
  check('X8b v7.6.4: начать — не позже чем за 6 часов до сброса; на испытание — 5 часов', E(w, 'getNextCleanReset(data.lastReset) - examDeadlineTs()') === 6 * 3600000 && E(w, 'EX_TOTAL') === 18000
    && /^До сброса больше 6 часов/.test(J(w, 'examConds()').find(c => c.k === 'time').t));
  const condTxt = adm => { E(w, `data.exam = { st: 'offered', adm: '${adm}', cyc: data.lastReset, dl: Date.now() + 7200000 }; examFill(2)`); return E(w, 'exC2.textContent'); };
  check('X8c v7.6.4: «Условия» — отдых по высшему рангу допуска (прыжок D | B — 4 минуты 30 секунд)', /40 секунд работы и 4 минуты отдыха\./.test(condTxt('c')) && /40 секунд работы и 4 минуты 30 секунд отдыха\./.test(condTxt('b'))
    && /40 секунд работы и 5 минут отдыха\./.test(condTxt('monarch')));
  E(w, "data.exam = { st: 'running', adm: 'b', cyc: data.lastReset, dl: Date.now() + 7200000, vt: 0, vAt: Date.now(), sp: 1, act: null, S: {} }; EX_IDS.forEach(id => { data.exam.S[id] = { st: 'idle', t0: 0, vals: [null, null, null, null], steps: 0, re: 1, auto: false }; }); examNormalize()");
  check('X8d v7.6.4: испытание, начатое до 7.6.4 (без отдыха в сохранении), доигрывается по прежним числам: 30 с, 30 с, 3 часа', E(w, 'exRest()') === 30 && E(w, 'exFin()') === 30 && E(w, 'exTot()') === 10800 && E(w, 'exStrengthLen()') === 290 && E(w, "data.exam.rest === undefined"));
  E(w, "data.exam.rest = 270; examNormalize()");
  check('X8e v7.6.4: начатое в 7.6.4 — 270 / 90 / 5 часов, этап силового упражнения 980 с', E(w, 'exRest()') === 270 && E(w, 'exFin()') === 90 && E(w, 'exTot()') === 18000 && E(w, 'exStrengthLen()') === 10 + 160 + 810 + 90);
  E(w, 'data.exam = null'); w.close();

  // ---- экран испытания и этапы ----
  w = await mk(ready + 'examOffer(false); examGo(2); examAccept(); examStart();');
  await sleep(1300);
  check('X17 «Начать» → экран испытания: заголовок, «До конца испытания», допуск, пять карточек; Магазин и Инвентарь погашены, Архив — нет',
    E(w, "document.body.classList.contains('exm')") && E(w, "document.querySelector('.quest-panel .title').textContent") === 'ИСПЫТАНИЕ РАНГА' && /^0[45]:\d\d:\d\d$/.test(E(w, 'exTimer.textContent'))
    && E(w, "document.querySelectorAll('.ex-card').length") === 5 && E(w, "[...document.querySelectorAll('.sub-menu-grid button.ex-off')].map(b => b.textContent.trim()).join(',')") === 'МАГАЗИН,ИНВЕНТАРЬ', E(w, 'exTimer.textContent'));
  check('X18 Архив во время испытания: импорт и «Сбросить всё» заблокированы, тема — только во время этапа', (() => { E(w, 'openBackupModal()'); const imp = E(w, "[...document.querySelectorAll('#backupContent button')].find(b => b.textContent === 'Выбрать файл').disabled"),
    rst = E(w, "document.querySelector('#backupContent .reset-all').disabled"), th = E(w, "document.querySelector('#backupContent .theme-seg button').disabled"); E(w, 'closeBackupModal()'); return imp && rst && !th; })());
  E(w, "examBegin('pushups')");
  check('X19a v7.7.2: на открытом слое этапа шкала усталости — как на главном экране: 19 без внесения — не видна; после внесения (4 с) — видна поверх слоя; 4 с прошли — гаснет; 75 — видна',
    E(w, "data.fatigue = emptyFatigue(); data.fatigue.fast = 19; data.fatigue.t = Date.now(); fzPopUntil = 0; fzDraw(false); !fzBar.classList.contains('on') && fzBar.classList.contains('fz-ex')")
    && E(w, "fzPopUntil = Date.now() + FZ.popMs; fzDraw(false); fzBar.classList.contains('on') && fzBar.classList.contains('fz-ex')")
    && E(w, "fzPopUntil = Date.now() - 1; fzDraw(false); !fzBar.classList.contains('on')")
    && E(w, "data.fatigue.fast = 75; data.fatigue.t = Date.now(); fzDraw(false); const r = fzBar.classList.contains('on'); data.fatigue = emptyFatigue(); fzPopUntil = 0; fzDraw(false); r"));
  E(w, 'examLayer(false)');
  check('X19b на экране испытания без открытого этапа — обычное правило (без повторений и ниже 70 — не видна)', E(w, "data.fatigue = emptyFatigue(); fzPopUntil = 0; fzDraw(false); !fzBar.classList.contains('on') && !fzBar.classList.contains('fz-ex')"));
  E(w, 'examLayer(true)');
  check('X19 «Начать этап» → слой этапа; остальные карточки неактивны', E(w, "exLayer.classList.contains('on')") && E(w, "exk_squats.classList.contains('ex-lock')") && /Этап идёт/.test(E(w, 'exk_pushups.textContent')));
  E(w, 'data.exam.S.pushups.t0 -= 55'); await sleep(250);
  E(w, "exFzAddCalls = 0; const oF = fzAdd; fzAdd = function () { exFzAddCalls++; return oF.apply(this, arguments); }; examAdd(10); examAdd(5); examAdd(-1)");
  check('X20 отдых раунда 1: ввод +1 +5 +10 / −1 −5 −10; шкала усталости — да', J(w, 'data.exam.S.pushups.vals')[0] === 14 && E(w, 'exFzAddCalls') === 2 && /Отдых/.test(E(w, "exLayer.querySelector('.lb').textContent")));
  E(w, 'data.exam.S.pushups.t0 -= 220'); await sleep(250);
  check('X20a v7.6.4: отдых 4 мин (допуск E) — ввод открыт до конца отдыха (275 с этапа)', E(w, 'data.exam.rest') === 240 && E(w, 'data.exam.fin') === 90 && E(w, 'data.exam.tot') === 18000 && E(w, "exPhase('pushups').ph") === 'rest' && E(w, "exPhase('pushups').len") === 240 && E(w, 'examAdd(1); data.exam.S.pushups.vals[0]') === 15);
  E(w, 'examAdd(-1); data.exam.S.pushups.t0 -= 20'); await sleep(250);
  check('X21 не внесённый раунд — 0; во время работы ввод заблокирован', J(w, 'data.exam.S.pushups.vals')[0] === 14 && E(w, "exLayer.querySelector('[data-in]').disabled") === true && E(w, 'examAdd(5); data.exam.S.pushups.vals[1]') === null);
  E(w, 'data.exam.S.pushups.t0 -= 40'); await sleep(250);
  check('X22 отдых раунда 2 — раунд 2 засчитан нулём, если пропущен ввод; «Завершить» — только в окне после 4-го раунда', J(w, 'data.exam.S.pushups.vals')[1] === null && E(w, "exFinBtn.disabled") === true);
  const tn0 = E(w, 'data.tn.pushups'), st0 = E(w, 'totalStats.pushups');
  E(w, 'data.exam.S.pushups.t0 -= 590'); await sleep(300);
  check('X22a v7.6.4: после 4-го раунда — 90 с на ввод', E(w, "exPhase('pushups').ph") === 'fin' && E(w, "exPhase('pushups').len") === 90 && E(w, "exPhase('pushups').el") > 30);
  E(w, 'data.exam.S.pushups.t0 -= 100'); await sleep(300);
  check('X23 окно ввода истекло — этап закрыт сам; раунды без ввода — 0; повторения в ТН и «Прогресс»', E(w, 'data.exam.S.pushups.st') === 'done' && J(w, 'data.exam.S.pushups.vals').join(',') === '14,0,0,0'
    && Math.abs(E(w, 'data.tn.pushups') - tn0 - 0.14 * E(w, 'data.tnMul')) < 1e-9 && E(w, 'totalStats.pushups') === st0 + 14 && /Раунды: 14 · 0 · 0 · 0/.test(E(w, 'exk_pushups.textContent')));
  // бег, карманный режим, ускоритель
  E(w, "data.examAccel = true; examBegin('steps')"); E(w, 'data.exam.S.steps.t0 -= 12'); await sleep(300);
  check('X24a v7.7.2: карманный режим — как на главном экране: 19 без внесения — нет; после внесения — видна поверх него',
    E(w, "data.fatigue = emptyFatigue(); data.fatigue.fast = 19; data.fatigue.t = Date.now(); fzPopUntil = 0; fzDraw(false); !fzBar.classList.contains('on') && fzBar.classList.contains('fz-ex')")
    && E(w, "fzPopUntil = Date.now() + FZ.popMs; fzDraw(false); fzBar.classList.contains('on') && fzBar.classList.contains('fz-ex')") && w.getComputedStyle(w.document.getElementById('fzBar')).zIndex === '1955');
  check('X24 бег: карманный режим включается сам на старте; ускоритель виден и приглушён', E(w, "exPocket.classList.contains('on')") && E(w, "exAcc.classList.contains('on')") && E(w, "exAcc.classList.contains('dim')"));
  const v0 = E(w, 'examNow()'); E(w, "document.querySelector('#exAcc button[data-v=\"20\"]').click()"); E(w, 'data.exam.vAt -= 1000'); const v1 = E(w, 'examNow()');
  check('X25 ×20: за 1 с проходит 20 с испытания, без скачка при переключении', v1 - v0 > 19 && v1 - v0 < 21.5, v1 - v0);
  E(w, "openBackupModal()"); await sleep(250);
  check('X26 ускоритель прячется под открытым окном', E(w, "exAcc.classList.contains('on')") === false);
  E(w, 'closeBackupModal(); examSetSpeed(1); examPocket(false)');
  E(w, 'data.exam.S.steps.t0 -= 1210'); await sleep(250);
  E(w, 'examAdd(500); examAdd(500); examAdd(500); examAdd(500); examAdd(100); examAdd(-10)');
  check('X27 бег: ввод шагов +10 +100 +500 / −…; «Завершить этап» доступно', E(w, 'data.exam.S.steps.steps') === 2090 && E(w, 'exFinBtn.disabled') === false);
  await sleep(150);
  check('X27a v7.6.3: пока закрыты не все этапы, «Отказаться от испытания» доступна', E(w, 'exRefuseBtn.disabled') === false);
  E(w, 'examFinish()');
  // сброс дня снимает галочку ускорителя (проверка через examAtReset)
  check('X28 галочка ускорителя снимается при сбросе дня', (() => { E(w, 'data.examAccel = true; examAtReset({ status: "success" })'); return E(w, 'data.examAccel') === false; })());
  // оценка
  E(w, `['squats', 'pullups', 'press'].forEach((id, i) => { const s = data.exam.S[id]; s.st = 'done'; s.vals = [[13, 13, 12, 12], [3, 3, 3, 3], [10, 10, 10, 10]][i]; }); data.exam.S.pushups.vals = [8, 8, 7, 7]; data.exam.S.steps.steps = 2300;`);
  E(w, 'examRefuseSync()');
  { const xp0 = E(w, 'data.exp'), d0 = E(w, 'data.examDelayUntil');
    E(w, 'examRefuseAsk(false)'); const ov4 = E(w, "exOv4.style.display");
    E(w, 'examRefused()');
    check('X28a v7.6.3: все этапы закрыты — «Отказаться от испытания» заблокирована, окно отказа не открывается, штрафа нет', E(w, 'exRefuseBtn.disabled') === true && ov4 !== 'flex' && E(w, 'data.exp') === xp0 && E(w, 'data.examDelayUntil') === d0 && E(w, "data.exam && data.exam.st") === 'running', JSON.stringify([ov4, xp0, E(w, 'data.exp')])); }
  const sc = J(w, 'examScore()');
  check('X29 оценка: по упражнению — ранг по нормативу; среднее вниз; «слабейшее + 1»; допуск', JSON.stringify(sc.per) === '[1,1,1,1,1]' && sc.res === 1 && sc.ok === true, JSON.stringify(sc));
  E(w, "data.exam.adm = 'c'; data.exam.S.pushups.vals = [15, 15, 15, 15]; data.exam.S.squats.vals = [19, 19, 18, 18]; data.exam.S.pullups.vals = [3, 3, 3, 3]; data.exam.S.press.vals = [16, 16, 16, 16]; data.exam.S.steps.steps = 2700");
  const sc2 = J(w, 'examScore()');
  check('X30 «слабейшее + 1»: подтягивания на E держат итог на D', JSON.stringify(sc2.per) === '[3,3,1,3,3]' && sc2.avg === 2 && sc2.weak === 2 && sc2.res === 2, JSON.stringify(sc2));
  E(w, "data.exam.S.pullups.vals = [5, 5, 4, 4]");
  const sc3 = J(w, 'examScore()');
  check('X31 прыжок в пределах допуска: без ранга, допуск до C, все на C → C', sc3.res === 3 && sc3.ok, JSON.stringify(sc3));
  // успех с прыжком
  E(w, CLR + 'data.level = 12; data.exp = getExpToNext(12) - 50; data.expDebt = 0; data.boxes = {}; data.titlesUnlocked = ["Новичок"]; data.activeTitle = "Новичок"; examEvaluate()'); await sleep(2300);
  check('X32 «Система оценивает результат…» → ранг C, шкатулки за E, D, C, опыт 30% только за итоговый', E(w, 'data.rank') === 'c' && JSON.stringify(J(w, 'data.boxes')) === '{"box_rank_e":1,"box_rank_d":1,"box_rank_c":1}'
    && E(w, 'data.examPost.xp') === E(w, 'Math.round(getExpToNext(12) * 0.3)') && E(w, 'data.exam') === null, JSON.stringify(J(w, '[data.rank, data.boxes, data.examPost]')));
  { const xp0 = E(w, 'data.exp'); E(w, 'examRefuseAsk(false); examRefused()');
    check('X32a v7.6.3: после итога (окно ранга) кнопка отказа заблокирована, нажатие не даёт штрафа', E(w, 'exRefuseBtn.disabled') === true && E(w, 'data.exp') === xp0 && E(w, 'data.examPost.kind') === 'ok' && E(w, "exOv4.style.display") !== 'flex'); }
  await sleep(4000);
  const c5 = E(w, 'exC5.textContent').replace(/\s+/g, ' ');
  check('X33 окно ранга: «Ранг подтверждён: C-Rank», строка ранга, «Награда:», три шкатулки и опыт', E(w, 'exOv5.style.display') === 'flex' && /Ранг подтверждён: C-Rank/.test(c5) && /Прогресс стал устойчивым\./.test(c5)
    && /Шкатулка ранга E.*Шкатулка ранга D.*Шкатулка ранга C/.test(c5) && /\+\d+ EXP/.test(c5), c5);
  E(w, "window.__lv = []; const oLU = levelUpFx; levelUpFx = function () { window.__lv.push(Date.now()); return oLU.apply(this, arguments); }; window.__t0 = Date.now(); examRankClose()"); await sleep(1200);
  check('X33a v7.6.3: сразу после окна ранга LEVEL UP нет и глав ещё нет (пауза 2 с)', E(w, '__lv.length') === 0 && !J(w, 'data.codexUnlocked').includes('rank_c'));
  await sleep(1200);
  check('X33b через 2 с — LEVEL UP (уровень вырос), очередь строго: Кодекс E, D, C → титул → «Достигнут …-й уровень.»', E(w, '__lv.length') === 1 && E(w, '__lv[0] - __t0') >= 1950 && E(w, '__lv[0] - __t0') < 2600
    && (() => { const q = J(w, '[currentNotificationBody].concat(notificationQueue.map(x => x.body))').filter(Boolean).join(' | '); return /^Записано в Кодекс: E-Ранг \| Записано в Кодекс: D-Ранг \| Записано в Кодекс: C-Ранг \| Новый титул: Пробужденный.*Достигнут \d+-й уровень\./.test(q); })(), JSON.stringify(J(w, '[__lv.map(t => t - __t0), currentNotificationBody, notificationQueue.map(x => x.body)]')));
  check('X34 после окна: главы E, D, C и «Пробужденный» вместо «Новичка»', ['rank_e', 'rank_d', 'rank_c', 'title_probuzhdenny'].every(c => J(w, 'data.codexUnlocked').includes(c)) && JSON.stringify(J(w, 'data.titlesUnlocked')) === '["Пробужденный"]' && E(w, 'data.activeTitle') === 'Пробужденный');
  E(w, CLR + 'examAsk()'); for (let q = 0; q < 24 && E(w, 'exOv6.style.display') !== 'flex'; q++) { await sleep(500); E(w, CLR); }   // v9.2.7: сначала перенос повторений и уведомление
  check('X35 вопрос о дневном задании (с Пределом с 3-го уровня)', E(w, 'exOv6.style.display') === 'flex' && /Испытание ранга пройдено\. Повторения засчитаны, но дневное задание ещё не выполнено\. Его можно закрыть испытанием: штрафа и награды за невыполненные упражнения не будет, серия дней сохранится, Преодоление предела станет доступно\./.test(E(w, 'exC6.textContent')));
  E(w, 'data.consecutiveDays = 4; data.beadStreak = 0; data.consumables.bone_bead = 0; data.penaltyStreak = 4; data.penaltyRun = 2; examAnswer(true)'); await sleep(1200);
  check('X36 «Засчитать испытание»: день закрыт без награды; галочки, кнопки заблокированы; Предел доступен', E(w, 'data.isGoalMet') && E(w, 'data.examCredited') && E(w, "document.body.classList.contains('exm')") === false
    && E(w, "document.querySelector('.quest-item[data-id=\"pushups\"] .add').disabled") && E(w, "document.querySelector('.quest-item[data-id=\"pushups\"] .qcheck').classList.contains('done')") && E(w, 'allQuestsDone()'));
  E(w, 'data.lastReset -= 86400000; checkMissedDays()');
  const key = E(w, 'Object.keys(data.history).sort().pop()'), h = J(w, `data.history['${key}']`);
  check('X37 при сбросе: «выполнено» 100%, отметка испытания; серия +1, тяжесть −2 шага, «подряд» 0; бусины нет', h.status === 'success' && h.donePercent === 100 && h.exam && h.exam.ok && h.exam.rank === 'c'
    && E(w, 'data.consecutiveDays') === 5 && E(w, 'data.penaltyStreak') === 2 && E(w, 'data.penaltyRun') === 0 && (E(w, 'data.consumables.bone_bead') || 0) === 0 && E(w, 'data.examCredited') === false, JSON.stringify(h));
  check('X38 выдержка в ранге: рабочий день +1', E(w, 'data.rankHoldDays') === 1);
  E(w, HIDE + 'openChronicle()');
  check('X39 Летопись: клетка жёлтая, мини-шестигранник; подсказка «Испытание ранга пройдено. Подтверждён ранг C.»; две строки в «Обозначениях»',
    E(w, "document.querySelectorAll('.day-cell.exam-ok .cal-ex.ok').length") >= 1 && E(w, `buildDayDetail('${key}', data.history['${key}'], false)`).includes('Испытание ранга пройдено. Подтверждён ранг C.')
    && /Испытание ранга пройдено/.test(E(w, 'legendBody.textContent')) && E(w, "[...legendBody.children].filter(c => /Испытание ранга/.test(c.textContent)).length") === 2);
  // шкатулка ранга
  E(w, HIDE + 'data.credits = 0; data.consumables = {}; openInv(); performOpenRankBox("box_rank_c")'); await sleep(800);
  check('X40 шкатулка ранга C: 7000 кредитов и фиксированный набор', E(w, 'data.credits') === 7000 && JSON.stringify(J(w, 'data.consumables')) === '{"tablet_of_reassessment":1,"rune_protection_absolute":1,"shard_limit_double":1,"rune_redemption":1,"scroll_freeze":1}' && !E(w, 'data.boxes.box_rank_c'));
  check('X41 шкатулки ранга: при повышении уровня не выпадают; ранги NL / SSS / Monarch; одна иконка', !J(w, 'getAvailableBoxTiers()').some(id => /^box_rank/.test(id))
    && E(w, "ITEM_META.box_rank_national.rank + ITEM_META.box_rank_sss.rank + ITEM_META.box_rank_monarch.rank") === 'NLSSSMonarch' && E(w, "iconS('box_rank_sss')") === 'icons/items-s/box_rank.png'
    && /^Ранг: Monarch/.test(E(w, "itemPreviewText('box_rank_monarch')")));
  { const ga = id => E(w, `glowAttrs('${id}')`);
    const css = [...w.document.querySelectorAll('style')].map(x => x.textContent).join('\n');
    check('X41a v7.6.5: шкатулки ранга светятся ровно (без пульсации), Shadow Monarch — шире; Шкатулка Аномалии пульсирует, как раньше',
      /class="item-icon-img rank-glow"/.test(ga('box_rank_sss')) && !/pulse-glow-special/.test(ga('box_rank_sss')) && /rank-glow rank-glow-m/.test(ga('box_rank_monarch')) && /pulse-glow-special/.test(ga('crystal_clarity')) && ga('box_anomaly') === ' class="item-icon-img anom-glow"'
      && /\.rank-glow \{ filter: drop-shadow\(0 0 6px var\(--glow\)\) drop-shadow\(0 0 12px var\(--glow\)\)/.test(css) && /\.rank-glow\.rank-glow-m \{ filter: drop-shadow\(0 0 10px var\(--glow\)\) drop-shadow\(0 0 22px var\(--glow\)\)/.test(css));
    E(w, HIDE + "showItemPreview('box_rank_monarch', 'Шкатулка ранга Shadow Monarch')");
    check('X41b v7.6.5: окно предмета — копия-свечение без пульсации; её правило действует и на уходящей копии окна (data-gid)',
      E(w, "itemPreviewGlow.className") === 'rank-glow rank-glow-m' && /\.item-preview-box img:is\(#itemPreviewGlow, \[data-gid="itemPreviewGlow"\]\) \{ position: absolute !important/.test(css));
    { E(w, "showItemPreview('box_anomaly','Шкатулка Аномалии')"); const a = E(w, "[itemPreviewGlow.className, itemPreviewGlow.style.display, itemPreviewGlow.src === itemPreviewImg.src].join()"); E(w, "showItemPreview('box_basalt','Б')");
      check('X-AN (v9.2.1) Шкатулка Аномалии: в окне предмета светится сама шкатулка, у обычной — нет', a === 'anom-glow-p,block,true' && E(w, "itemPreviewGlow.style.display") === 'none', a); E(w, "itemPreviewOverlay.style.display='none'"); }
    E(w, HIDE);
    check('X41c v7.6.5: значок испытания в Летописи — только контур, внутри квадратика (2 px от рамки, 9 px)', /fill="none" stroke="#40ffaa"/.test(E(w, "calExHex('#40ffaa')")) && /fill="none" stroke="rgba\(170,190,215,\.45\)"/.test(E(w, 'calExHex(null)'))
      && /\.day-cell \.cal-ex \{ position: absolute; top: 2px; left: 2px; width: 9px; height: 9px;/.test(css)); }
  w.close();

  // ---- провалы ----
  w = await mk(ready + 'examOffer(false); examGo(2); examAccept(); examStart();'); await sleep(1300);
  E(w, CLR + 'data.exp = getExpToNext(data.level); examRefuseAsk(false)');
  check('X42 отказ с экрана испытания: окно 4 с «Продолжить испытание»', /Продолжить испытание/.test(E(w, 'exC4.textContent')));
  const before = E(w, 'data.exp'); E(w, 'examRefused()');
  check('X43 «Отказ»: штраф 70%, задержка 5 дней; окно провала', E(w, 'data.exp') === before - E(w, 'Math.round(getExpToNext(data.level) * 0.7)') && E(w, 'data.examDelayUntil') === E(w, 'data.lastReset') + 5 * 86400000 && /Итог: Отказ/.test(E(w, 'exPenContent.textContent')));
  E(w, 'closeExamPenalty()'); await sleep(1300);
  check('X44 после окна провала — сбой и главная', E(w, "document.body.classList.contains('exm')") === false && E(w, 'data.examToday.kind') === 'refuse');
  E(w, ready + 'examOffer(false); examGo(2); examAccept(); examStart();'); await sleep(1300);
  E(w, CLR + 'data.exam.vt = 3 * 3600 + 1'); await sleep(300);
  check('X44a v7.6.4: после 3 часов испытание идёт (на всё — 5 часов)', E(w, "data.exam && data.exam.st") === 'running' && /^01:59:\d\d$/.test(E(w, 'exTimer.textContent')), E(w, 'exTimer.textContent'));
  E(w, CLR + 'data.exam.vt = 5 * 3600 + 1'); await sleep(300);
  check('X45 5 часов истекли — «Не выполнено» (70%, 5 дней)', /Итог: Не выполнено/.test(E(w, 'exPenContent.textContent')) && /Испытание не завершено за отведённое время\. Оценка не проводилась\./.test(E(w, 'exPenContent.textContent')));
  E(w, 'closeExamPenalty()'); await sleep(1300);
  E(w, ready + 'examOffer(false); examGo(2); examAccept(); examStart();'); await sleep(1300);
  E(w, CLR + 'data.isGoalMet = false; data.completed = {}; sysExamEnd("low")'); await sleep(2500);
  check('X46 «Не пройдено»: 25%, 3 дня; после окна — вопрос «Испытание ранга завершено…»', /Итог: Не пройдено/.test(E(w, 'exPenContent.textContent')) && /Порог следующего ранга не достигнут\. Форма не подтверждена: \S/.test(E(w, 'exPenContent.textContent'))
    && E(w, 'data.examDelayUntil') === E(w, 'data.lastReset') + 3 * 86400000);
  E(w, 'closeExamPenalty()'); await sleep(600);
  check('X47 вопрос после «Не пройдено»', E(w, 'exOv6.style.display') === 'flex' && /^Испытание ранга завершено\./.test(E(w, 'exC6 .textContent'.replace(' ', '')).trim()));
  E(w, 'examAnswer(false)'); await sleep(1300);
  check('X48 «Продолжить задание» — обычный день', E(w, 'data.isGoalMet') === false && E(w, 'data.examCredited') === false);
  w.close();

  // ---- v9.2.7: повторения испытания — в дневное задание ----
  { const ST = (o, xtra) => `data.exam.S = {}; EX_IDS.forEach(id => data.exam.S[id] = { st: 'idle', re: 1, vals: [null, null, null, null], cut: [0, 0, 0, 0], steps: 0, t0: 0 }); ${Object.entries(o).map(([k, v]) => k === 'steps' ? `Object.assign(data.exam.S.steps, { st: 'done', steps: ${v} });` : `Object.assign(data.exam.S.${k}, { st: 'done', vals: [${v}, 0, 0, 0] });`).join(' ')} ${xtra || ''}`;
    const T = id => E(w, `getDynamicTarget(parseInt(document.querySelector('.quest-item[data-id="${id}"]').dataset.target), data.dailyTargetLevel, '${id}')`);
    const N = () => J(w, 'window.__M'), start = async x => { w = await mk(ready + 'examOffer(false); examGo(2); examAccept(); examStart();'); await sleep(1300); E(w, CLR + `window.__M = []; const en0 = enqueueNotification; enqueueNotification = p => { __M.push(p.body); }; data.isGoalMet = false; data.examCredited = false; data.dayDone = 0; data.dailyNotices.complete = false; data.completed = {}; Object.keys(totalStats).forEach(k => { if (typeof totalStats[k] === 'number') totalStats[k] = 0; }); data.credits = 0; data.exp = 0; data.level = 12; data.consumables = {}; data.stats.agi = 10; ${x || ''}`); };
    const TXT = 'Повторения испытания засчитаны в дневное задание.';
    // не дотянул
    await start("data.completed = { pushups: 40, press: 100000 }"); const tP = T('pushups');
    E(w, ST({ pushups: tP - 40, squats: 20, press: 30, steps: 2200 }, "data.exam.act = 'pullups'; data.exam.S.pullups.vals = [9, null, null, null];") + 'window.__tn = JSON.stringify(data.tnToday); examFail("low", examScore())');
    check('X90 «не пройдено»: до закрытия окна провала в задание ничего не идёт, повторения запомнены', E(w, 'data.completed.pushups') === 40 && JSON.stringify(J(w, 'data.examPost.reps')) === JSON.stringify({ pushups: tP - 40, squats: 20, press: 30, steps: 2200 }), JSON.stringify(J(w, 'data.examPost')));
    const debt0 = E(w, 'data.expDebt'), pos0 = E(w, 'xpPos()'); E(w, HIDE + 'closeExamPenalty()'); await sleep(700);
    const xp = E(w, 'data.expGainedToday'), cr = E(w, 'data.credits');
    check('X91 перенос: начатое закрыто, другое прибавлено, закрытое раньше не тронуто, незавершённый этап не идёт', E(w, 'data.completed.pushups') === tP && E(w, 'data.completed.squats') === 20 && E(w, 'data.completed.press') === 100000 && E(w, 'data.completed.steps') === 2200 && !E(w, 'data.completed.pullups'), JSON.stringify(J(w, 'data.completed')));
    check('X91a награда — за одно закрытое, обычная; долг гасится; «Прогресс», ТН и усталость не удвоены', xp > 0 && cr > 0 && E(w, 'xpPos()') - pos0 === xp && debt0 > 0 && E(w, 'totalStats.pushups') === 0 && E(w, 'JSON.stringify(data.tnToday) === __tn'), JSON.stringify([xp, cr, debt0]));
    check('X91b одно уведомление с итогом, без «выполнено на N%»', N().filter(m => m.startsWith(TXT)).join() === `${TXT} Выполнено: отжимания. Награда: +${xp}\u00a0EXP, +${cr}\u00a0◈.` && !N().some(m => /выполнено на/.test(m)), JSON.stringify(N()));
    await sleep(2500); check('X92 потом — вопрос с новым текстом; «Засчитать»: день закрыт, награда за закрытое остаётся', E(w, 'exOv6.style.display') === 'flex' && /^\s*Испытание ранга завершено\. Повторения засчитаны, но дневное задание ещё не выполнено\./.test(E(w, 'exC6.textContent')) && !E(w, 'data.examPost.reps'), E(w, 'exC6.textContent'));
    E(w, 'examAnswer(true)'); await sleep(900); check('X92a второй раз не переносится', E(w, 'data.examCredited') === true && E(w, 'data.completed.squats') === 20 && E(w, 'data.credits') === cr); w.close();
    // отказ: завершённые этапы — в задание, вопроса нет
    await start(); E(w, ST({ squats: 33 }) + "examFail('refuse')"); E(w, HIDE + 'closeExamPenalty()'); await sleep(1300);
    check('X93 отказ: повторения в задании, вопроса нет, уведомление без списка', E(w, 'data.completed.squats') === 33 && E(w, 'exOv6.style.display') !== 'flex' && E(w, 'data.examPost') === null && N().includes(TXT), JSON.stringify(N())); w.close();
    // всё закрылось: обычный выполненный день
    await start("data.consecutiveDays = 2"); E(w, ST(Object.fromEntries(['pushups', 'squats', 'pullups', 'press', 'steps'].map(i => [i, T(i) + 7]))) + "examFail('time')"); E(w, HIDE + 'closeExamPenalty()'); await sleep(1300);
    check('X94 закрылись все пять: день выполнен по-обычному (бусина, отметка дня), лишнее сверх цели не пишется', E(w, 'allQuestsDone()') && E(w, 'dayDoneNow()') && !E(w, 'data.isGoalMet') && E(w, 'data.dailyNotices.complete') && E(w, 'data.completed.pushups') === T('pushups') && /Выполнено: отжимания, приседания, подтягивания, пресс, бег\./.test(N().join('|')), JSON.stringify([N(), J(w, 'data.completed')]));
    check('X94a уведомление о переносе — раньше уведомлений дня', N().findIndex(m => m.startsWith(TXT)) >= 0 && !N().slice(0, N().findIndex(m => m.startsWith(TXT))).some(m => /бусина|Задание/.test(m)), JSON.stringify(N())); w.close();
    // не переносится
    for (const [n, x] of [['задание выполнено', "EX_IDS.forEach(i => data.completed[i] = 1e6)"], ['раунд Предела', "data.isGoalMet = true; data.limitBreakRoundPending = true; data.completed = { squats: 5 }"]]) {
      await start(x); const c0 = E(w, 'JSON.stringify(data.completed)'); E(w, ST({ squats: 40, press: 40 }) + "examFail('refuse')"); E(w, HIDE + 'closeExamPenalty()'); await sleep(1300);
      check(`X95 ${n}: в счётчики ничего, уведомления нет`, E(w, 'JSON.stringify(data.completed)') === c0 && !N().some(m => m.startsWith(TXT)) && E(w, 'data.examPost') === null, JSON.stringify(N())); w.close(); }
    await start("data.activeScroll = 'transfer'; data.transferExerciseId = 'squats'"); E(w, ST({ squats: 40, press: 21 }) + "examFail('refuse')"); E(w, HIDE + 'closeExamPenalty()'); await sleep(900); check('X95a снятое Переносом — пропускается', !E(w, 'data.completed.squats') && E(w, 'data.completed.press') === 21); w.close();
    // перезапуск и сброс дня до переноса
    await start(); E(w, ST({ squats: 44 }) + 'examFail("low", examScore()); saveData()'); const sv = E(w, "localStorage.getItem(STORAGE_KEY)"); w.close();
    w = boot(sv); await sleep(300); E(w, CLR + HIDE); for (let q = 0; q < 24 && !E(w, 'data.completed.squats'); q++) { await sleep(500); E(w, CLR + "document.querySelectorAll('.status-overlay:not(#exOv6)').forEach(o => o.style.display = 'none')"); }
    check('X96 закрыто на окне провала: перенос после перезапуска, один раз', E(w, 'data.completed.squats') === 44 && !(E(w, 'data.examPost') && E(w, 'data.examPost.reps')), JSON.stringify(J(w, 'data.examPost'))); w.close();
    { const o = JSON.parse(sv); o.lastReset -= 86400000; w = boot(JSON.stringify(o)); await sleep(400); const h = J(w, 'data.history'), k = Object.keys(h).sort()[0] || ''; const kk = E(w, `dateKeyFromTimestamp(${o.lastReset})`);
      check('X97 наступил новый день: повторения — в уходящий (журнал дня), новое задание с нуля', !(E(w, 'data.completed.squats') > 0) && !!h[kk] && !(J(w, 'data.examPost') || {}).reps, JSON.stringify([kk, h[kk], J(w, 'data.completed')])); w.close(); }
    { const o = JSON.parse(sv); o.lastReset -= 86400000; o.examPost.reps = { pushups: 1e4, squats: 1e4, pullups: 1e4, press: 1e4, steps: 1e5 }; w = boot(JSON.stringify(o)); await sleep(400); const e = J(w, 'data.history')[E(w, `dateKeyFromTimestamp(${o.lastReset})`)] || {};
      check('X97a и закрывает его: в Летописи «выполнено», без штрафа', e.status === 'success' && e.donePercent === 100, JSON.stringify(e)); w.close(); }
    // v9.2.15: на вопрос не ответили до смены дня
    const LAST = (o, n) => (J(w, 'data.history')[E(w, `dateKeyFromTimestamp(${o.lastReset + (n || 0) * 86400000})`)] || {});
    { const o = JSON.parse(sv); o.lastReset -= 86400000; o.consecutiveDays = 7; o.exp = 500; o.expDebt = 0; w = boot(JSON.stringify(o)); await sleep(400); const e = LAST(o);
      check('X99 вопрос без ответа, новый день: испытание засчитано за уходящий — без штрафа, серия цела', e.status === 'success' && e.examCredited === true && E(w, 'data.consecutiveDays') === 8 && E(w, 'data.exp') === 500 && E(w, 'data.penaltyRun') === 0, JSON.stringify(e));
      check('X99a новый день — обычный, не закрыт', !E(w, 'data.examCredited') && !E(w, 'data.isGoalMet') && !E(w, 'allQuestsDone()'));
      for (let q = 0; q < 24 && E(w, 'data.examPost'); q++) { await sleep(500); E(w, CLR + "document.querySelectorAll('.status-overlay:not(#exOv6)').forEach(o => o.style.display = 'none')"); }
      check('X99b вопроса больше нет, итог закрыт', E(w, 'data.examPost') === null && E(w, 'exOv6.style.display') !== 'flex' && !E(w, 'data.isGoalMet'), JSON.stringify(J(w, 'data.examPost'))); w.close(); }
    { const o = JSON.parse(sv); o.lastReset -= 2 * 86400000; o.penaltyRun = 0; w = boot(JSON.stringify(o)); await sleep(400);
      check('X99c пропущено два дня: засчитан только день испытания, второй — штраф', LAST(o).status === 'success' && LAST(o, 1).status === 'penalty', JSON.stringify([LAST(o), LAST(o, 1)])); w.close(); }
    for (const k of ['refuse', 'time', 'late']) { const o = JSON.parse(sv); o.lastReset -= 86400000; Object.assign(o.examPost, { kind: k, step: 'end' }); w = boot(JSON.stringify(o)); await sleep(400); check(`X99d «${k}» — вопроса нет и не было: день со штрафом, как прежде`, LAST(o).status === 'penalty', JSON.stringify(LAST(o))); w.close(); }
    { const o = JSON.parse(sv); o.lastReset -= 86400000; o.examPost = null; w = boot(JSON.stringify(o)); await sleep(400); check('X99e «Продолжить задание» и не доделал — штраф, как прежде', LAST(o).status === 'penalty'); w.close(); }
    { const o = JSON.parse(sv); o.lastReset -= 86400000; o.examPost = { kind: 'ok', step: 'win', ranks: ['e'], xp: 100, pace: 0 }; w = boot(JSON.stringify(o)); await sleep(400); const s = LAST(o).status; for (let q = 0; q < 16 && E(w, 'exOv5.style.display') !== 'flex'; q++) { await sleep(500); E(w, CLR + "document.querySelectorAll('.status-overlay:not(#exOv5)').forEach(o => o.style.display = 'none')"); }
      const up = E(w, 'exOv5.style.display') === 'flex'; E(w, 'examRankClose()'); for (let q = 0; q < 24 && E(w, 'data.examPost'); q++) { await sleep(500); E(w, CLR); }
      check('X99f пройдено, окно ранга не закрыто: день засчитан, окно показано утром, вопроса нет', s === 'success' && up && E(w, 'data.examPost') === null && !E(w, 'data.isGoalMet') && E(w, 'exOv6.style.display') !== 'flex', s + up + JSON.stringify(J(w, 'data.examPost'))); w.close(); }
    for (const late of [false, true]) { await start(); E(w, ST({ squats: 44 }) + 'examFail("low", examScore())'); E(w, HIDE + 'closeExamPenalty()'); for (let q = 0; q < 16 && E(w, 'exOv6.style.display') !== 'flex'; q++) { await sleep(500); E(w, CLR); }
      const q1 = E(w, 'exOv6.style.display') === 'flex', k0 = E(w, 'dateKeyFromTimestamp(data.lastReset - 86400000)'); E(w, 'data.lastReset -= 86400000; ' + (late ? 'examAnswer(true)' : 'checkMissedDays()')); await sleep(1200); const e = J(w, 'data.history')[k0] || {};
      check(`X99g приложение открыто через 05:00, вопрос на экране${late ? ', нажали в миг смены' : ''}: окно ушло, вчера засчитано, сегодня — нет`, q1 && E(w, 'exOv6.style.display') !== 'flex' && e.status === 'success' && !E(w, 'data.examCredited') && !E(w, 'data.isGoalMet') && E(w, 'data.examPost') === null, JSON.stringify([q1, e, J(w, 'data.examPost')])); w.close(); }
    // уведомления о получении
    w = await mk(); check('X98 «Получен предмет» — с новой строки, название целиком; экипировка цветная; журнал и отказы прежние', E(w, "noticeHtml('Получен предмет: Теневые наплечники.')") === 'Получен предмет: <br><span class="notice-it">Теневые наплечники.</span>'
      && E(w, "noticeHtml('Получены предметы: %%Теневая кираса%%, Руна Роста ×2')") === 'Получены предметы: <br><span class="notice-it"><span class="notice-gear">Теневая кираса</span>,</span> <span class="notice-it">Руна Роста ×2</span>'
      && E(w, "stripNoticeMarkup('Получены предметы: %%А%%, Б')") === 'Получены предметы: А, Б' && !/notice-it|<br>/.test(E(w, "noticeHtml('Использование Руны Роста невозможно: идёт испытание ранга.')")) && E(w, "noticeHtml('Получен предмет: <b>x</b>')").includes('&lt;b&gt;')); w.close(); }

  // ---- v7.6.7: «Начать раунд N», кольцо-комета, отступ в беге ----
  w = await mk(ready + "examOffer(false); examGo(2); examAccept(); examStart();"); await sleep(1300); E(w, CLR);
  E(w, "examBegin('squats'); data.exam.S.squats.t0 -= 55"); await sleep(250);
  check('X54 v7.6.7: слой этапа — комета, искра, деления, кольцо раундов, шестигранник; поле cut у силового этапа',
    E(w, "!!exLayer.querySelector('.ring .x-rot .x-sp') && exLayer.querySelectorAll('.x-tk line').length === 60 && exLayer.querySelectorAll('.x-rd path').length === 4 && !!exLayer.querySelector('svg.x-hex') && !!exLayer.querySelector('svg.x-main .trk')")
    && J(w, 'data.exam.S.squats.cut').join() === '0,0,0,0' && !E(w, "exLayer.querySelector('.ring').classList.contains('run')"));
  check('X55 отдых, 5 с, повторения не внесены — «Начать раунд 2» скрыта и заблокирована', E(w, 'exGoBtn.disabled') === true && E(w, 'exGoBtn.textContent') === 'Начать раунд 2' && E(w, "exPhase('squats').ph") === 'rest');
  E(w, 'data.exam.S.squats.t0 -= 30'); await sleep(250);
  E(w, 'examGoRound()');
  check('X56 35 с отдыха, повторения не внесены — заблокирована, нажатие ничего не меняет', E(w, 'exGoBtn.disabled') === true && J(w, 'data.exam.S.squats.cut')[0] === 0);
  E(w, 'data.exam.S.squats.t0 += 10; examAdd(10)'); await sleep(250);
  check('X57 повторения внесены, но меньше 30 с отдыха — заблокирована', E(w, 'exGoBtn.disabled') === true && E(w, "examGoState().can") === false);
  E(w, 'data.exam.S.squats.t0 -= 12'); await sleep(250);
  check('X58 30 с отдыха и повторения внесены — доступна', E(w, 'exGoBtn.disabled') === false && E(w, 'examGoState().can') === true);
  const len0 = E(w, 'exStrengthLen(data.exam.S.squats.cut)');
  E(w, 'examGoRound()'); await sleep(250);
  { const p = J(w, "exPhase('squats')"), cut = J(w, 'data.exam.S.squats.cut');
    check('X59 нажатие — отдых сокращён, 10 с «Подготовки» голубым, этап короче на сокращение', p.ph === 'rest' && p.go === true && p.len === 10 && p.el < 1.5 && cut[0] > 190 && cut[0] < 200
      && E(w, "exLayer.querySelector('.ring .lb').textContent") === 'Подготовка' && E(w, 'exGoBtn.disabled') === true && E(w, 'exStrengthLen(data.exam.S.squats.cut)') === len0 - cut[0], JSON.stringify({ p, cut })); }
  check('X60 во время «Подготовки» повторения раунда 1 ещё можно поправить', E(w, 'examAdd(1); data.exam.S.squats.vals[0]') === 11);
  E(w, 'data.exam.S.squats.t0 -= 10'); await sleep(300);
  { const p = J(w, "exPhase('squats')");
    check('X61 через 10 с — раунд 2, работа; повторения раунда 1 сохранены', p.ph === 'work' && p.r === 2 && J(w, 'data.exam.S.squats.vals')[0] === 11 && E(w, "exLayer.querySelector('.ring .lb').textContent") === 'Работа', JSON.stringify(p)); }
  E(w, 'data.exam.S.squats.t0 -= 60; examAdd(5); saveData()'); await sleep(250);
  { const cut = J(w, 'data.exam.S.squats.cut'), ph = J(w, "exPhase('squats')");
    let sv = w.localStorage.getItem('sl_daily_v5_5_0'); w.close(); w = boot(sv); await sleep(2500); E(w, CLR);
    const p2 = J(w, "exPhase('squats')");
    check('X62 перезапуск — сокращение сохранено, этап продолжается с того же места (отдых раунда 2)', J(w, 'data.exam.S.squats.cut').join() === cut.join() && p2.ph === 'rest' && p2.r === 2 && Math.abs(p2.el - ph.el) < 4, JSON.stringify({ ph, p2 })); }
  E(w, "examLayer(true); data.exam.S.squats.cut = [5000, -3, 'x', 7]; examNormalize()");
  check('X63 проверка при загрузке — сокращение в пределах отдыха минус 10 с, у 4-го раунда 0', J(w, 'data.exam.S.squats.cut').join() === '230,0,0,0');
  E(w, "data.exam.S.squats.cut = [190, 0, 0, 0]; examRestart()");
  check('X64 «Начать этап заново» — сокращения сброшены', J(w, 'data.exam.S.squats.cut').join() === '0,0,0,0' && E(w, "exPhase('squats').ph") === 'prep');
  E(w, "delete data.exam.S.squats.cut; examNormalize()");
  check('X65 этап без поля cut (до 7.6.7) — отдых полный', J(w, 'data.exam.S.squats.cut').join() === '0,0,0,0' && E(w, 'exStrengthLen(data.exam.S.squats.cut)') === E(w, 'exStrengthLen()'));
  E(w, "data.exam.S.squats.st = 'done'; data.exam.act = null; examLayer(false); examBegin('steps')"); await sleep(250);
  check('X66 бег — без кнопки «Начать раунд» и без кольца раундов; между рядами кнопок отступ 12 px',
    E(w, "!document.getElementById('exGoBtn') && exLayer.querySelector('.ring').classList.contains('run')") && E(w, "getComputedStyle(exLayer.querySelector('.acts')).rowGap") === '12px' && E(w, "data.exam.S.steps.cut === undefined"), E(w, "[!!document.getElementById('exGoBtn'), exLayer.querySelector('.ring').className, getComputedStyle(exLayer.querySelector('.acts')).rowGap, typeof data.exam.S.steps.cut].join()"));
  w.close();

  // ---- v7.6.13: время этапа, бонус за темп, провал с упражнениями, тексты ----
  w = await mk(ready + "examOffer(false); examGo(2); examAccept(); examStart();"); await sleep(1300); E(w, CLR);
  E(w, "examBegin('pushups'); data.exam.S.pushups.t0 -= 30; examAdd(20)"); await sleep(200);
  E(w, "data.exam.S.pushups.t0 -= 300; examFinish(true)"); await sleep(200);
  { const t = E(w, 'data.exam.S.pushups.tUsed'), html = E(w, "document.querySelector('#exk_pushups .ex-b').innerHTML");
    check('X67 v7.6.13: время этапа записано при закрытии (часы испытания), в карточке «Время этапа» над повторениями; без сокращения — без строки отдыха',
      t >= 329 && t <= 333 && /Время этапа: <span>05:3\d<\/span>/.test(html) && html.indexOf('ex-tm') < html.indexOf('ex-vals') && !/Отдых сокращён/.test(html), t + ' ' + html); }
  E(w, "examBegin('squats'); data.exam.S.squats.cut = [190, 200, 0, 0]; data.exam.S.squats.t0 -= 20000; examFinish(true)"); await sleep(200);
  { const t = E(w, 'data.exam.S.squats.tUsed'), html = E(w, "document.querySelector('#exk_squats .ex-b').innerHTML");
    check('X68 закрытие по сроку — не больше полного срока этапа (с учётом сокращений); строка «Отдых сокращён на 06:30»', t === E(w, 'exStrengthLen([190, 200, 0, 0])') && /Отдых сокращён на <span>06:30<\/span>/.test(html), t + ' ' + html); }
  E(w, "examBegin('steps'); data.exam.S.steps.t0 -= 1500; data.exam.S.steps.steps = 2500; examFinish(false)"); await sleep(200);
  { const html = E(w, "document.querySelector('#exk_steps .ex-b').innerHTML");
    check('X69 бег — только «Время этапа», без строки отдыха', /Время этапа: <span>25:\d\d<\/span>/.test(html) && !/Отдых/.test(html), html); }
  E(w, "examBegin('pullups'); data.exam.S.pullups.cut = [100, 0, 0, 0]; examRestart()");
  check('X70 «Начать этап заново» сбрасывает время и сокращения', E(w, "data.exam.S.pullups.tUsed === undefined && data.exam.S.pullups.cut.join() === '0,0,0,0'"));
  E(w, "data.exam.S.squats.cut = [0, 0, 0, 0]; data.exam.S.pullups.cut = [0, 0, 0, 0]; data.exam.S.press.cut = [0, 0, 0, 0]");
  const pace = c => { E(w, `data.exam.S.squats.cut = [${c}, 0, 0, 0]`); return E(w, 'examPaceBonus()'); };
  check('X71 бонус за темп: 0 мин → 0%, 59 с → 0%, 6 мин 25 с → 12%, 23 мин → 15% (потолок); бег не считается',
    pace(0) === 0 && pace(59) === 0 && pace(385) === 12 && pace(1380) === 15 && (E(w, 'data.exam.S.steps.cut = [9999]; examPaceBonus()') === 15));
  E(w, "data.exam.S.squats.cut = [385, 0, 0, 0]; data.level = 25; data.exp = 0; data.expDebt = 0; data.rank = null; window.__xp0 = Math.round(getExpToNext(25) * EX_XP_PCT('b'))");
  E(w, "examSuccess({ vals: [], per: [4,4,4,4,4], avg: 4, weak: 5, adm: 4, res: 4, ok: true })");
  check('X72 успех: опыт × (1 + 12%), в итоге pace = 12; окно — «+N EXP (бонус за темп: +12%)»',
    E(w, 'data.examPost.pace') === 12 && E(w, 'data.examPost.xp') === E(w, 'Math.round(window.__xp0 * 1.12)'), JSON.stringify(J(w, 'data.examPost')));
  E(w, "examPostRun()"); await sleep(100);
  check('X73 окно «Ранг подтверждён»: строка опыта с бонусом', /\+\d+ EXP <span class="ex-pace">\(бонус за темп: \+12%\)<\/span>/.test(E(w, "document.getElementById('exC5').innerHTML")), E(w, "document.getElementById('exC5').innerHTML"));
  E(w, "data.examPost = { kind: 'ok', ranks: ['b'], xp: 1500, pace: 0, step: 'win' }; examPostRun()");
  check('X74 без сокращения — строка опыта как раньше', /\+1500 EXP<\/div>/.test(E(w, "document.getElementById('exC5').innerHTML")) && !/бонус за темп/.test(E(w, "document.getElementById('exC5').innerHTML")));
  E(w, "data.examPost = { kind: 'ok', ranks: ['b'], xp: 1, pace: 99, step: 'win' }; examNormalize()");
  check('X75 проверка при загрузке: процент бонуса — 0…15', E(w, 'data.examPost.pace') === 15);
  w.close();
  w = await mk(ready + "examOffer(false); examGo(2); examAccept(); examStart();"); await sleep(1300); E(w, CLR);
  E(w, "data.rank = 'd'; data.notificationLog = []; examFail('low', { vals: [], per: [3, 2, 2, 3, 1], avg: 2, weak: 2, adm: 3, res: 2, ok: false })"); await sleep(100);
  { const html = E(w, "document.getElementById('exPenContent').innerHTML"), log = E(w, 'data.notificationLog[0].text');
    check('X76 «Не пройдено»: упражнения ниже норматива следующего ранга (ранг D → норматив C) — жирным, в порядке этапов; в журнале без выделения',
      /Порог следующего ранга не достигнут\. Форма не подтверждена: <b>приседания<\/b>, <b>подтягивания<\/b>, <b>бег<\/b>\./.test(html)
      && String(log) === 'Испытание ранга провалено: не пройдено. Порог следующего ранга не достигнут. Форма не подтверждена: приседания, подтягивания, бег. Потеряно опыта: -' + E(w, "Math.round(getExpToNext(data.level) * 0.25)") + '.', (html + ' || ' + log).replace(/\n/g, ' ')); }
  w.close();
  w = await mk(ready + "examOffer(false); examGo(2);"); await sleep(600);
  { const t = E(w, "document.getElementById('exC2').textContent");
    check('X77 «Условия»: «…даже если Игрок покидает Систему. Каждый этап можно начать заново один раз…», абзац о бонусе после раундов; слова «приложение» нет',
      /Отсчёт этапа не останавливается, даже если Игрок покидает Систему\. Каждый этап можно начать заново один раз, результат первой попытки при этом аннулируется\./.test(t)
      && /засчитывается как 0\.Сокращённый отдых между раундами увеличивает опыт за пройденное испытание\./.test(t) && !/приложени/i.test(t), t); }
  w.close();

  // ---- v7.6.14: Длань — «Все условия выполнены» ----
  {
    const ST = `if (!window.__st0) { window.__st0 = setTimeout; window.setTimeout = (f, ms, ...a) => __st0(f, ms === 15000 ? 300 : ms, ...a); }`;   // 15 с → 0,3 с
    const st = w => J(w, "({ on: sysExamCond, cb: sysCondCheckbox.classList.contains('on'), dis: sysCondZone.classList.contains('dis'), t: sysCondLabel.textContent })");
    w = await mk(ready + 'updateSysCurrent()');
    let a = st(w);
    check('X78 галочка «Все условия выполнены» в Длани рядом с ускорителем: доступна, снята, подсказка', !a.on && !a.cb && !a.dis && a.t === 'Предложение испытания придёт через 15 с после закрытия Длани.'
      && /Все условия выполнены/.test(E(w, "sysCondZone.closest('.backup-section').textContent")) && /Ускоритель таймера/.test(E(w, "sysCondZone.closest('.backup-section').textContent")), JSON.stringify(a));
    const dis = {};
    for (const [k, c, txt] of [['exam', 'examOffer(true)', 'Недоступно: испытание уже предложено или идёт.'], ['post', "data.examPost = { kind: 'low', step: 1 }", 'Недоступно: итог испытания не завершён.'],
      ['top', "data.rank = PLAYER_RANKS[PLAYER_RANKS.length - 1]", 'Недоступно: подтверждён высший ранг.'], ['late', 'getNextCleanReset = () => Date.now() + 59 * 60000', 'Недоступно: до сброса меньше часа.']]) {
      const x = await mk(ready + c + '; ' + HIDE + ' updateSysCurrent(); sysExamCondToggle()');
      const b = st(x); dis[k] = b; x.close();
      if (!(b.dis && !b.on && !b.cb && b.t === txt)) dis.bad = k;
    }
    check('X79 недоступна (серая, не ставится, причина вместо подсказки): предложено / идёт, итог не завершён, высший ранг, до сброса меньше часа', !dis.bad, JSON.stringify(dis));
    E(w, 'sysExamCondToggle()'); a = st(w);
    const on1 = a.on && a.cb && !a.dis;
    E(w, 'getNextCleanReset = () => Date.now() + 30 * 60000; updateSysCurrent()'); a = st(w);
    check('X80 поставлена, затем стала недоступной — снимается сама', on1 && !a.on && !a.cb && a.dis, JSON.stringify(a));
    w.close();

    // настоящие 15 с
    w = await mk(ready + "examDeadlineTs = () => Date.now() + 10 * 60000; updateSysCurrent(); sysExamCondToggle(); closeSysTools(); " + HIDE);
    const adm = E(w, 'examAdmission() || PLAYER_RANKS[Math.min(PLAYER_RANKS.length - 1, rankIndex(data.rank) + 1)]');
    const keep = "JSON.stringify({ l: data.level, x: data.exp, r: data.rank, d: data.examDelayUntil, n: data.examNarrow, tn: data.tn, ta: data.tnAdj, h: data.rankHoldDays, acc: data.examAccel })";
    const before = E(w, keep);
    await sleep(14000);
    const early = E(w, 'data.exam === null');
    await sleep(2600);
    const ex = J(w, 'data.exam');
    check('X81 через 15 с после закрытия Длани — предложение (окно 1); раньше — нет', early && ex && ex.st === 'offered' && E(w, 'exOv1.style.display') === 'flex', JSON.stringify(ex));
    check('X82 допуск — по условиям или следующий ранг; срок — не меньше часа', ex && ex.adm === adm && ex.dl >= Date.now() + 59 * 60000, JSON.stringify({ ex, adm }));
    a = st(w);
    check('X83 разовая: после выдачи галочка снята и недоступна (испытание предложено)', !a.on && !a.cb && a.dis && a.t === 'Недоступно: испытание уже предложено или идёт.', JSON.stringify(a));
    check('X84 данные Игрока не меняются; галочка не сохраняется', E(w, keep) === before && !/sysExamCond/.test(w.localStorage.getItem('sl_daily_v5_5_0')), E(w, keep) + ' / ' + before);
    w.close();

    // ждёт открытых окон
    w = await mk(ready + ST + " updateSysCurrent(); sysExamCondToggle(); closeSysTools(); " + HIDE + " statusOverlay.style.display = 'flex';");
    await sleep(1800);
    const held = E(w, 'data.exam === null');
    E(w, HIDE); for (let q = 0; q < 24 && !E(w, 'data.exam'); q++) await sleep(250);   // v9.2.1: до 6 с — на медленной машине 1,5 с не хватало
    check('X85 пока открыто окно — ждёт; окно закрыто — предложение', held && E(w, "data.exam && data.exam.st") === 'offered');
    w.close();

    // снята до срабатывания — отмена
    w = await mk(ready + ST + " updateSysCurrent(); sysExamCondToggle(); closeSysTools(); " + HIDE + " sysExamCondToggle();");
    await sleep(1800);
    check('X86 снята до срабатывания — предложения нет', E(w, 'data.exam === null') && !E(w, 'sysExamCond'));
    w.close();

    // к моменту срабатывания до сброса меньше часа — предложения нет, галочка снята
    w = await mk(ready + ST + " updateSysCurrent(); sysExamCondToggle(); closeSysTools(); " + HIDE + " getNextCleanReset = () => Date.now() + 40 * 60000;");
    await sleep(1800);
    check('X87 в момент срабатывания до сброса меньше часа — предложения нет, галочка снята', E(w, 'data.exam === null') && !E(w, 'sysExamCond'));
    w.close();

    // Длань открыли и закрыли снова — отсчёт заново
    w = await mk(ready + ST + " updateSysCurrent(); sysExamCondToggle(); closeSysTools(); " + HIDE + " closeSysTools(); " + HIDE);
    await sleep(1800);
    check('X88 повторное закрытие Длани — одно предложение (окно 1)', E(w, "data.exam && data.exam.st") === 'offered' && !E(w, 'sysExamCond'));
    w.close();
  }

  // ---- перезапуск: этап идёт → экран испытания с «Открыть этап»; закрытое приложение после 3 часов → «Не выполнено» ----
  w = await mk(ready + "examOffer(false); examGo(2); examAccept(); examStart();"); await sleep(1300);
  E(w, "examBegin('squats'); data.exam.S.squats.t0 -= 30; saveData()");
  let sv = w.localStorage.getItem('sl_daily_v5_5_0'); w.close();
  w = boot(sv); await sleep(2500); E(w, CLR);
  check('X49 перезапуск во время этапа — экран испытания, карточка «Этап идёт» с «Открыть этап»', E(w, "document.body.classList.contains('exm')") && /Этап идёт/.test(E(w, 'exk_squats.textContent')) && /Открыть этап/.test(E(w, 'exk_squats.textContent')) && !E(w, "exLayer.classList.contains('on')"));
  E(w, 'data.exam.vt = 5 * 3600 + 60; saveData()'); sv = w.localStorage.getItem('sl_daily_v5_5_0'); w.close();
  w = boot(sv); await sleep(1500);
  check('X50 приложение открыто после 5 часов — красное окно «Не выполнено»', E(w, 'exPenOverlay.style.display') === 'flex' && /Не выполнено/.test(E(w, 'exPenContent.textContent')) && E(w, 'data.exam') === null);
  w.close();

  // ---- бэкап ----
  w = await mk(ready);
  E(w, "data.examToday = { ok: false, kind: 'low' }; data.rankHoldDays = 7; data.examNarrow = true; data.examDelayUntil = data.lastReset + 3 * 86400000; data.examAccel = true; examOffer(true); saveData()");
  const st = J(w, 'sanitizeImportedData(parseBackupText(buildSignedBackupCode())).state');
  check('X51 бэкап: отметка дня, выдержка, задержка, сужение сохраняются; идущее испытание и галочка ускорителя — нет', st.examToday.kind === 'low' && st.rankHoldDays === 7 && st.examNarrow === true && st.examDelayUntil > 0 && st.exam === null && st.examAccel === undefined, JSON.stringify(st.examToday));
  const hs = J(w, `sanitizeImportedData({ state: Object.assign({}, data, { history: { '2026-10-01': { status: 'success', exam: { ok: true, rank: 'zz' } }, '2026-10-02': { status: 'penalty', exam: { ok: false, kind: 'late' } }, '2026-10-03': { status: 'success', exam: { ok: true, rank: 'b' }, examCredited: true } } }), total: totalStats }).state.history`);
  check('X52 импорт: отметки испытания проверяются', !hs['2026-10-01'].exam && hs['2026-10-02'].exam.kind === 'late' && hs['2026-10-03'].exam.rank === 'b' && hs['2026-10-03'].examCredited === true, JSON.stringify(hs));
  { const css = [...w.document.querySelectorAll('style')].map(x => x.textContent).join('\n');
    check('X53a v7.6.3: у кнопок испытания в «Системе» свои наведение и нажатие (золото и красный)', /body\.theme-sys \.sf-win\.mwin button\.ex-gold:not\(:disabled\):hover[^{]*\{ background: rgba\(255,205,60,\.16\) !important; border-color: #fff0b8 !important; color: var\(--ac\) !important;/.test(css)
      && /body\.theme-sys \.sf-win\.mwin #exRefuseBtn:not\(:disabled\):hover[^{]*\{ background: rgba\(255,60,80,\.16\) !important;/.test(css) && /button\.ex-gold:not\(:disabled\):active/.test(css) && /#exRefuseBtn:not\(:disabled\):active/.test(css)); }
  check('X53 тексты: глава «Испытание ранга», глава «Шкатулки» без тире, описание шкатулки ранга', /^Ранг отражает не уровень, а подтверждённую силу Игрока\./.test(E(w, 'CODEX_CHAPTERS.rank_trial.content'))
    && /За каждый ранг, подтверждённый испытанием, Игрок получает шкатулку ранга\. Чем выше подтверждённый ранг, тем ценнее её содержимое\.$/.test(E(w, 'CODEX_CHAPTERS.boxes.content')) && !/—/.test(E(w, 'CODEX_CHAPTERS.boxes.content'))
    && E(w, 'BOX_CATALOG.box_rank_e.desc') === 'Награда за ранг, подтверждённый испытанием. Содержит кредиты и ценные предметы. Расходуется при открытии.');
  w.close();

  console.log(`\nИтого: ${pass} OK, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
