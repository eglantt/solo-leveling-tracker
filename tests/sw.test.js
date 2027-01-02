const vm = require('vm'); const fs = require('fs');
const path = require('path');
const code = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'sw.js'), 'utf-8');
const ASSETS_CACHE = 'solo-leveling-assets-' + code.match(/ASSETS_VERSION = '([^']+)'/)[1];   // v7.6.5: имя кэша картинок — по текущему ASSETS_VERSION (в 7.6.5 стал v2)
const APP_NAME = 'solo-leveling-app-' + code.match(/CACHE_VERSION = '([^']+)'/)[1];
const BASE = 'https://eglantt.github.io/solo-leveling-tracker/';
const results = []; const check = (n, c, i) => results.push((c ? 'OK  ' : 'FAIL') + ' ' + n + (i ? '  → ' + i : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function makeEnv(opts) {
  const store = new Map(); // cacheName -> Map(url -> Response)
  const abs = u => new URL(typeof u === 'string' ? u : u.url, BASE).href;
  const strip = u => u.split('?')[0];
  class Cache {
    constructor(m) { this.m = m; }
    async match(req, o = {}) { const k = abs(req); for (const [u, r] of this.m) if (u === k || (o.ignoreSearch && strip(u) === strip(k))) return r.clone(); return undefined; }
    async put(req, res) { this.m.set(abs(req), res.clone ? res.clone() : res); }
    async delete(req) { return this.m.delete(abs(req)); }
    async addAll(reqs) { const rs = await Promise.all(reqs.map(async r => { const res = await env.fetch(r); if (!res.ok) throw new TypeError('addAll failed ' + abs(r)); return [r, res]; })); for (const [r, res] of rs) await this.put(r, res); }
  }
  const caches = {
    async open(n) { if (!store.has(n)) store.set(n, new Map()); return new Cache(store.get(n)); },
    async keys() { return [...store.keys()]; },
    async delete(n) { return store.delete(n); },
  };
  const log = [];
  const env = {
    store, log, opts,
    fetch: async (req, init = {}) => {
      const url = abs(req); const cacheMode = init.cache || (req.cache) || 'default';
      log.push({ url, cacheMode });
      if (opts.offline) throw new TypeError('offline');
      const delay = opts.delay?.(url) || 0; if (delay) await sleep(delay);
      if (opts.missing?.includes(url.replace(BASE, './'))) return new Response('nf', { status: 404 });
      return new Response('body:' + url.replace(BASE, './') + ':' + (opts.version || 'new'), { status: 200 });
    }
  };
  const listeners = {};
  const self = {
    location: new URL(BASE + 'sw.js'),
    addEventListener: (t, f) => (listeners[t] = f),
    skipWaiting: async () => { env.skipped = true; },
    clients: { claim: async () => { env.claimed = true; } },
  };
  class SWRequest extends Request { constructor(u, i) { super(typeof u === 'string' ? new URL(u, BASE).href : u, i); } }
  const ctx = { self, caches, fetch: (...a) => env.fetch(...a), Request: SWRequest, Response, URL, setTimeout, Promise, console };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  env.fire = (type, extra = {}) => {
    const waits = []; let responded = null;
    const ev = Object.assign({ waitUntil: p => waits.push(p), respondWith: p => (responded = p) }, extra);
    listeners[type](ev);
    return { waits, responded, all: () => Promise.all(waits) };
  };
  env.nav = (path = './index.html') => { const r = new Request(new URL(path, BASE).href); Object.defineProperty(r, 'mode', { value: 'navigate' }); return env.fire('fetch', { request: r }); };
  env.get = path => env.fire('fetch', { request: new Request(new URL(path, BASE).href) });
  return env;
}

(async () => {
  // S1: установка при недоступной предметной иконке и медленных ассетах
  let env = makeEnv({ missing: ['./icons/items/rune_freedom.png'], delay: u => u.includes('/items/') ? 2000 : 0 });
  env.store.set('solo-leveling-app-old', new Map([[BASE + 'index.html', new Response('old')]]));
  env.store.set(ASSETS_CACHE, new Map([[BASE + 'fonts/orbitron-latin-500-normal.woff2', new Response('font')]]));
  let t0 = Date.now(); let ev = env.fire('install'); await ev.all();
  const app = env.store.get(APP_NAME);
  check('S1 install прошёл быстро, без предметных иконок', env.skipped && Date.now() - t0 < 500 && app.size === 10, `${Date.now() - t0}мс, файлов ${app.size}`);
  check('S1 каркас качался мимо HTTP-кэша', env.log.every(l => l.cacheMode === 'reload'), env.log.map(l => l.cacheMode).join(','));
  // S2: активация
  t0 = Date.now(); ev = env.fire('activate'); await ev.all();
  check('S2 activate удалил старый кэш, оставил кэш картинок, быстро', !env.store.has('solo-leveling-app-old') && env.store.has(ASSETS_CACHE) && env.claimed && Date.now() - t0 < 200, [...env.store.keys()].join(', '));
  // S3: навигация онлайн — свежая страница, no-cache, кладётся в кэш
  env.log.length = 0; env.opts.version = 'fresh';
  ev = env.nav('./index.html'); let res = await ev.responded;
  check('S3 навигация онлайн: свежая страница', (await res.text()) === 'body:./index.html:fresh');
  check('S3 запрос страницы с cache:no-cache', env.log[0].cacheMode === 'no-cache', env.log[0].cacheMode);
  // фоновая докачка: идёт, ошибка одной иконки не мешает, кэшированный шрифт не качается
  await Promise.all(ev.waits);
  const assetsAll = env.store.get(ASSETS_CACHE);
  const assets = new Map([...assetsAll].filter(([k]) => !k.includes('/__asset-refresh/')));   // v8.2.2: отметка замены иконок — не иконка
  const ASSET_COUNT = (code.match(/const ASSET_FILES = \[([\s\S]*?)\];/)[1].match(/'\.\//g) || []).length;
  check(`S3 фоновая докачка: ${ASSET_COUNT - 1} из ${ASSET_COUNT} (одна 404), шрифт не перекачивался`, assets.size === ASSET_COUNT - 1 && !env.log.some(l => l.url.endsWith('orbitron-latin-500-normal.woff2')), `в кэше ${assets.size}`);
  check('S3 страница легла в кэш', (await (await env.store.get(APP_NAME).get(BASE + 'index.html')).clone().text()) === 'body:./index.html:fresh');
  // повторная навигация не запускает докачку заново
  env.log.length = 0; ev = env.nav(); await ev.responded; await Promise.all(ev.waits);
  check('S3 докачка один раз за жизнь воркера', env.log.filter(l => l.url.includes('/items/')).length === 0, env.log.length + ' запросов');
  // S4: медленная сеть — через 3.5с кэш, поздний ответ всё равно в кэше
  env.opts.delay = u => u.endsWith('index.html') ? 5000 : 0; env.opts.version = 'late';
  t0 = Date.now(); ev = env.nav(); res = await ev.responded; const dt = Date.now() - t0;
  check('S4 медленная сеть: через ~3.5с отдан кэш', dt >= 3400 && dt < 4200 && (await res.text()) === 'body:./index.html:fresh', dt + 'мс');
  await Promise.all(ev.waits);
  check('S4 поздний ответ сети лёг в кэш', (await env.store.get(APP_NAME).get(BASE + 'index.html').clone().text()) === 'body:./index.html:late');
  // S5: офлайн
  env.opts.offline = true; env.opts.delay = null;
  ev = env.nav('./index.html?source=pwa'); res = await ev.responded;
  check('S5 офлайн: страница из кэша (и с query)', res.ok && (await res.text()) === 'body:./index.html:late');
  res = await env.get('./icons/items/rune_protection.png').responded;
  check('S5 офлайн: иконка предмета из кэша картинок', res.ok);
  res = await env.get('./manifest.json').responded;
  check('S5 офлайн: манифест из кэша каркаса', res.ok);
  // S6: сеть 404 на страницу + кэш есть → кэш; кэша нет → ответ сети
  env.opts.offline = false; env.opts.missing = ['./index.html'];
  res = await env.nav().responded;
  check('S6 сервер 404: отдан кэш', res.ok);
  env = makeEnv({ missing: ['./index.html'] });
  res = await env.nav().responded;
  check('S6 404 и пустой кэш: отдан ответ сети (не ошибка)', res.status === 404);
  // S8 (v8.2.2; журнал — v8.2.3): замена отдельных иконок — из кэша удаляются только файлы записей, которых телефон ещё не делал; каждая запись один раз; качаются мимо HTTP-кэша
  { const LOG = vm.runInNewContext('(' + code.match(/const ASSET_REFRESHES = (\[[\s\S]*?\n\]);/)[1] + ')');
    const ALL = [...new Set([].concat(...LOG.map(r => r.files)))];
    const A = u => new URL(u, BASE).href;
    const both = (r, n) => r.files.includes(`./icons/items/${n}.png`) && r.files.includes(`./icons/items-s/${n}.png`);
    const others = ['./icons/items/relic_rebirth.png', './icons/items-s/relic_rebirth.png', './fonts/orbitron-latin-500-normal.woff2'];
    check('S8 журнал замен: 8.2.2 — три руны, 8.2.3 — Руна Исправления и Сфера Роста, 8.2.4 — две шкатулки, 8.2.5 — снова Руна Абсолютной Защиты и Сфера Роста, 8.2.6 — Руна Искупления, 8.2.9 — иконка титула «Целеустремлённый», 8.2.17 — иконка «Преодоление предела», 8.2.35 — пять артефактов, 9.1.1 — две печати, 9.2.0 — картинка Бремени и значки печатей (большие картинки печатей убраны), 9.2.8 — все 15 рун, 9.2.9 — кристаллы, осколок, «Сердце Предела» и два титула, 9.2.10 — 36 плотных и крупных картинок и экипировка; у каждой большая и маленькая; все файлы существуют',
      LOG.map(r => r.id).join() === 'v8-2-2,v8-2-3,v8-2-4,v8-2-5,v8-2-6,v8-2-9,v8-2-17,v8-2-35,v9-1-1,v9-2-0,v9-2-1,v9-2-8,v9-2-9,v9-2-10,v9-2-12,v9-2-14,v9-2-16'
      && ['seal_limit', 'seal_growth'].every(n => both(LOG[8], n)) && LOG[8].files.length === 4
      && both(LOG[10], 'box_anomaly') && LOG[10].files.length === 2
      && ['rune_protection', 'rune_stability', 'rune_protection_charged', 'rune_protection_absolute', 'rune_restoration_charged', 'rune_redemption', 'rune_return', 'rune_correction', 'rune_cleansing', 'rune_fate_cleansing', 'rune_cleansing_full', 'rune_freedom', 'rune_burden_release', 'rune_growth_charged', 'rune_limit_charged'].every(n => both(LOG[11], n)) && LOG[11].files.length === 30
      && ['crystal_clarity', 'crystal_restoration', 'crystal_impulse', 'shard_limit', 'shard_limit_double', 'title_limitbreaker', 'title_limit_conqueror'].every(n => both(LOG[12], n)) && LOG[12].files.length === 14
      && ['box_basalt', 'box_onyx', 'box_obsidian', 'box_dark_quartz', 'box_scarlet', 'box_crimson', 'box_purple', 'box_shadow', 'key_scarlet', 'key_crimson', 'key_purple', 'key_shadow', 'potion_growth', 'potion_restoration', 'potion_restoration_full', 'tablet_of_reassessment', 'title_novice', 'title_awakened', 'title_determined', 'title_unyielding', 'title_tireless', 'title_unbreakable', 'title_breaker', 'title_wanderer', 'title_marathoner', 'title_horizon_conqueror', 'title_gate_trader', 'crystal_speed', 'crystal_insight', 'crystal_shadow', 'amulet_will', 'amulet_continuity', 'sphere_growth', 'seal_growth', 'seal_limit', 'bone_bead'].every(n => both(LOG[13], n)) && ['armor_full', 'armor_helmet', 'armor_breastplate', 'armor_pauldrons', 'armor_bracers', 'armor_greaves', 'sword_shadow'].every(n => LOG[13].files.includes(`./icons/items/${n}.png`)) && LOG[13].files.length === 79
      && LOG[14].files.join() === './icons/items/armor_full.png'
      && ['scroll_freeze', 'scroll_transfer', 'scroll_focus', 'scroll_contract', 'scroll_renunciation'].every(n => both(LOG[15], n)) && LOG[15].files.length === 10 && LOG[16].files.length === 2 && both(LOG[16], 'bone_bead')
      && both(LOG[9], 'effect_anomaly_burden') && LOG[9].files.length === 7 && LOG[9].gone.length === 5 && LOG[9].gone.every(u => !fs.existsSync(path.join(__dirname, '..', u)) && !code.includes("\n  '" + u + "',"))
      && ['rune_protection_absolute', 'rune_burden_release', 'rune_return'].every(n => both(LOG[0], n)) && LOG[0].files.length === 6
      && ['rune_correction', 'sphere_growth'].every(n => both(LOG[1], n)) && LOG[1].files.length === 4
      && ['box_onyx', 'box_dark_quartz'].every(n => both(LOG[2], n)) && LOG[2].files.length === 4
      && ['rune_protection_absolute', 'sphere_growth'].every(n => both(LOG[3], n)) && LOG[3].files.length === 4
      && both(LOG[4], 'rune_redemption') && LOG[4].files.length === 2
      && both(LOG[5], 'title_determined') && LOG[5].files.length === 2
      && both(LOG[6], 'effect_limit_break') && LOG[6].files.length === 2
      && ['amulet_will', 'amulet_continuity', 'crystal_speed', 'crystal_insight', 'crystal_shadow'].every(n => both(LOG[7], n)) && LOG[7].files.length === 10
      && ALL.length === 144 && ALL.every(u => fs.existsSync(path.join(__dirname, '..', u))), JSON.stringify(LOG));
    // обновление с каждой прежней версии: отметки сделанных записей уже есть — удаляются только файлы остальных
    for (const [from, done] of [['8.2.1', 0], ['8.2.2', 1], ['8.2.3', 2], ['8.2.4', 3], ['8.2.5', 4], ['8.2.8', 5], ['8.2.16', 6], ['8.2.34', 7], ['9.1.0', 8], ['9.1.2', 9], ['9.2.0', 10], ['9.2.7', 11], ['9.2.8', 12], ['9.2.9', 13], ['9.2.11', 14], ['9.2.13', 15], ['9.2.15', 16]]) {
      env = makeEnv({});
      const a = new Map(); for (const u of [...ALL, ...others]) a.set(A(u), new Response('old'));
      LOG.slice(0, done).forEach(r => a.set(A('./__asset-refresh/' + r.id), new Response('1')));
      env.store.set(ASSETS_CACHE, a);
      await env.fire('activate').all();
      const gone = new Set([].concat(...LOG.slice(done).map(r => r.files)));
      check(`S8 с ${from}: удалены ровно ${gone.size} файлов несделанных замен, остальные на месте, отметки всех записей`,
        ALL.every(u => a.has(A(u)) === !gone.has(u)) && others.every(u => a.has(A(u))) && LOG.every(r => a.has(A('./__asset-refresh/' + r.id))),
        [...a.keys()].filter(k => !k.includes('__asset')).map(k => k.replace(BASE, '')).join(', '));
    }
    const a = env.store.get(ASSETS_CACHE); const LAST = LOG[LOG.length - 1];
    env.log.length = 0;
    let res = await env.get(LAST.files[0]).responded;
    check('S8 заменённая иконка качается заново и мимо HTTP-кэша (reload), ложится в кэш', res.ok && (await res.text()) === 'body:' + LAST.files[0] + ':new' && env.log.length === 1 && env.log[0].cacheMode === 'reload' && a.has(A(LAST.files[0])), JSON.stringify(env.log));
    env.log.length = 0; res = await env.get(others[0]).responded;
    check('S8 незаменённая иконка — из кэша, без сети', (await res.text()) === 'old' && env.log.length === 0);
    a.set(A(LAST.files[0]), new Response('again'));
    await env.fire('activate').all();
    check('S8 повторная активация: ничего не удаляется', a.has(A(LAST.files[0])) && a.has(A(LOG[10].files[1])));
    a.delete(A(LAST.files[0]));
    env.log.length = 0; await env.nav().all(); await sleep(50);
    check('S8 фоновая докачка заменённых — мимо HTTP-кэша', env.log.some(l => l.url.endsWith(LAST.files[0].slice(1))) && env.log.filter(l => ALL.some(u => l.url.endsWith(u.slice(1)))).every(l => l.cacheMode === 'reload'), env.log.filter(l => /rune_|sphere_|box_/.test(l.url)).map(l => l.url.replace(BASE, '') + ':' + l.cacheMode).join(', '));
  }
  // S9 (v8.2.26): техника — своё хранилище TECH_CACHE; обычное обновление его не трогает; отпечатки файлов техники
  { const TV = code.match(/TECH_VERSION = '([^']+)'/)[1], TECH = 'solo-leveling-tech-' + TV, crypto = require('crypto');
    const TFILES = vm.runInNewContext('(' + code.match(/const TECH_FILES = (\[[\s\S]*?\]);/)[1] + ')');
    const FP = JSON.parse(fs.readFileSync(path.join(__dirname, 'tech-files.json'), 'utf-8'));
    const now = Object.fromEntries(TFILES.map(u => { const f = u.replace('./tech/', ''); return [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '..', 'tech', f))).digest('hex')]; }));
    if (process.argv.includes('--tech-fp')) console.log(JSON.stringify(now, null, 2));
    const changed = TFILES.map(u => u.replace('./tech/', '')).filter(f => FP.files[f] !== now[f]);
    check('S9 отпечатки техники: номер в sw.js совпадает с tests/tech-files.json, файлы техники не изменены без нового номера', FP.version === TV && changed.length === 0,
      FP.version === TV && changed.length === 0 ? '' : FP.version !== TV ? `TECH_VERSION ${TV}, в tech-files.json ${FP.version} — обнови отпечатки` : 'изменены: ' + changed.join(', ') + ' — подними TECH_VERSION и обнови tests/tech-files.json');
    // запрос файла техники — в TECH_CACHE, мимо HTTP-кэша; второй раз — без сети
    env = makeEnv({}); env.log.length = 0;
    let r = await env.get('./tech/pose.js').responded;
    check('S9 файл техники ложится в хранилище техники, мимо HTTP-кэша', r.ok && env.store.get(TECH)?.has(BASE + 'tech/pose.js') && !env.store.get(APP_NAME)?.has(BASE + 'tech/pose.js') && env.log[0]?.cacheMode === 'reload', JSON.stringify(env.log));
    env.log.length = 0; r = await env.get('./tech/pose.js').responded;
    check('S9 повторный запрос техники — из хранилища, без сети', r.ok && env.log.length === 0);
    // обычное обновление: старый кэш каркаса удаляется, хранилище техники того же номера — остаётся; старое хранилище техники — удаляется
    env = makeEnv({ offline: true });
    env.store.set('solo-leveling-app-v9-2-18', new Map([[BASE + 'tech/pose.js', new Response('old-in-app')]]));
    env.store.set('solo-leveling-tech-t0', new Map([[BASE + 'tech/pose.js', new Response('old-tech')]]));
    env.store.set(TECH, new Map(TFILES.map(u => [new URL(u, BASE).href, new Response('cur:' + u)])));
    await env.fire('activate').all();
    check('S9 обновление: хранилище техники того же номера сохранено, старое и прежний кэш каркаса удалены', env.store.has(TECH) && !env.store.has('solo-leveling-tech-t0') && !env.store.has('solo-leveling-app-v9-2-18') && env.store.get(TECH).size === TFILES.length, [...env.store.keys()].join(', '));
    r = await env.get('./tech/model.js').responded;
    check('S9 сразу после обновления, без сети: техника открывается из хранилища', r.ok && (await r.text()) === 'cur:./tech/model.js');
    // фоновая докачка — в хранилище техники, мимо HTTP-кэша, недостающие только
    env = makeEnv({ delay: u => u.includes('/items') ? 1 : 0 });
    env.store.set(TECH, new Map([[BASE + 'tech/three.min.js', new Response('have')]]));
    await env.nav().all(); await sleep(30);
    const tl = env.log.filter(l => l.url.includes('/tech/'));
    check('S9 фоновая докачка техники: 5 недостающих файлов, в хранилище техники, мимо HTTP-кэша', tl.length === TFILES.length - 1 && tl.every(l => l.cacheMode === 'reload') && env.store.get(TECH).size === TFILES.length, tl.map(l => l.url.replace(BASE, '') + ':' + l.cacheMode).join(', '));
  }
  // S10 (v9.0.0): хранилище экипировки EQUIP_CACHE — своё, обычное обновление и техника его не трогают; отпечатки файлов — tests/equip-files.json.
  { const EV = code.match(/EQUIP_VERSION = '([^']+)'/)[1], EQ = 'solo-leveling-equip-' + EV, crypto = require('crypto');
    const EFILES = vm.runInNewContext('(' + code.match(/const EQUIP_FILES = (\[[\s\S]*?\]);/)[1] + ')');
    const now = Object.fromEntries(EFILES.map(u => { const f = u.replace('./equip/', ''); return [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '..', 'equip', f))).digest('hex')]; }));
    if (process.argv.includes('--equip-fp')) console.log(JSON.stringify(now, null, 2));
    const FP = JSON.parse(fs.readFileSync(path.join(__dirname, 'equip-files.json'), 'utf-8'));
    const changed = Object.keys(now).filter(f => FP.files[f] !== now[f]), all = fs.readdirSync(path.join(__dirname, '..', 'equip')).sort().join();
    check('S10 отпечатки экипировки: номер и файлы совпадают с tests/equip-files.json, в списке — все файлы папки', FP.version === EV && !changed.length && all === Object.keys(now).sort().join(),
      FP.version !== EV ? `EQUIP_VERSION ${EV}, в equip-files.json ${FP.version}` : 'изменены: ' + changed.join(', ') + ' — подними EQUIP_VERSION и обнови tests/equip-files.json');
    env = makeEnv({}); env.log.length = 0;
    let r = await env.get('./equip/scene.js').responded;
    check('S10 файл экипировки — в своём хранилище, мимо HTTP-кэша', r.ok && env.store.get(EQ)?.has(BASE + 'equip/scene.js') && env.log[0]?.cacheMode === 'reload');
    env = makeEnv({ offline: true });
    env.store.set('solo-leveling-equip-e0', new Map([[BASE + 'equip/scene.js', new Response('old')]])); env.store.set(EQ, new Map(EFILES.map(u => [new URL(u, BASE).href, new Response('cur:' + u)])));
    await env.fire('activate').all(); r = await env.get('./equip/armor.js').responded;
    check('S10 обновление без сети: хранилище того же номера осталось и открывается, старое удалено', env.store.has(EQ) && !env.store.has('solo-leveling-equip-e0') && (await r.text()) === 'cur:./equip/armor.js');
    env = makeEnv({ delay: u => u.includes('/items') ? 1 : 0 }); env.store.set(EQ, new Map([[BASE + 'equip/armor.js', new Response('have')]]));
    await env.nav().all(); await sleep(30);
    const l = env.log.filter(x => x.url.includes('/equip/')), last = env.log.map(x => x.url).lastIndexOf(env.log.filter(x => x.url.includes('/items-s/')).pop().url), first = env.log.findIndex(x => x.url.includes('/equip/'));
    check('S10 фоновая докачка: 4 недостающих файла, после иконок, мимо HTTP-кэша', l.length === EFILES.length - 1 && l.every(x => x.cacheMode === 'reload') && env.store.get(EQ).size === EFILES.length && first > last);
  }
  // S11 (v9.2.0): хранилище печатей SEALS_CACHE — своё, обычное обновление и техника его не трогают; отпечатки файлов — tests/seals-files.json.
  { const EV = code.match(/SEALS_VERSION = '([^']+)'/)[1], EQ = 'solo-leveling-seals-' + EV, crypto = require('crypto');
    const EFILES = vm.runInNewContext('(' + code.match(/const SEALS_FILES = (\[[\s\S]*?\]);/)[1] + ')');
    const now = Object.fromEntries(EFILES.map(u => { const f = u.replace('./seals/', ''); return [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '..', 'seals', f))).digest('hex')]; }));
    if (process.argv.includes('--seals-fp')) console.log(JSON.stringify(now, null, 2));
    const FP = JSON.parse(fs.readFileSync(path.join(__dirname, 'seals-files.json'), 'utf-8'));
    const changed = Object.keys(now).filter(f => FP.files[f] !== now[f]), all = fs.readdirSync(path.join(__dirname, '..', 'seals')).sort().join();
    check('S11 отпечатки печатей: номер и файлы совпадают с tests/seals-files.json, в списке — все файлы папки', FP.version === EV && !changed.length && all === Object.keys(now).sort().join(),
      FP.version !== EV ? `SEALS_VERSION ${EV}, в seals-files.json ${FP.version}` : 'изменены: ' + changed.join(', ') + ' — подними SEALS_VERSION и обнови tests/seals-files.json');
    env = makeEnv({}); env.log.length = 0;
    let r = await env.get('./seals/seal.js').responded;
    check('S11 файл печатей — в своём хранилище, мимо HTTP-кэша', r.ok && env.store.get(EQ)?.has(BASE + 'seals/seal.js') && env.log[0]?.cacheMode === 'reload');
    env = makeEnv({ offline: true });
    env.store.set('solo-leveling-seals-s0', new Map([[BASE + 'seals/seal.js', new Response('old')]])); env.store.set(EQ, new Map(EFILES.map(u => [new URL(u, BASE).href, new Response('cur:' + u)])));
    await env.fire('activate').all(); r = await env.get('./seals/contract.js').responded;
    check('S11 обновление без сети: хранилище того же номера осталось и открывается, старое удалено', env.store.has(EQ) && !env.store.has('solo-leveling-seals-s0') && (await r.text()) === 'cur:./seals/contract.js');
    env = makeEnv({ delay: u => u.includes('/items') ? 1 : 0 }); env.store.set(EQ, new Map([[BASE + 'seals/contract.js', new Response('have')]]));
    await env.nav().all(); await sleep(30);
    const l = env.log.filter(x => x.url.includes('/seals/')), last = env.log.map(x => x.url).lastIndexOf(env.log.filter(x => x.url.includes('/items-s/')).pop().url), first = env.log.findIndex(x => x.url.includes('/seals/'));
    check('S11 фоновая докачка: 8 недостающих файлов, после иконок, мимо HTTP-кэша', l.length === EFILES.length - 1 && l.every(x => x.cacheMode === 'reload') && env.store.get(EQ).size === EFILES.length && first > last);
  }
  // S7: провал каркаса — install падает (старый воркер остаётся, повтор при следующей проверке)
  env = makeEnv({ missing: ['./manifest.json'] });
  let failed = false; try { await env.fire('install').all(); } catch (e) { failed = true; }
  check('S7 недоступен файл каркаса: install отклоняется, skipWaiting не вызван', failed && !env.skipped);
  console.log(results.join('\n'));
  const nFail = results.filter(r => r.startsWith('FAIL')).length;
  console.log(`\nИтого: ${results.length - nFail} OK, ${nFail} FAIL`);
  process.exit(nFail ? 1 : 0);
})();
