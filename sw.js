// ============================================================================
// Service Worker — SLDT
//
// Пять кэшей (два — с v6.5.32, третий — с v8.2.26, четвёртый — с v9.0.0, пятый — с v9.2.0):
//  • APP_CACHE    — каркас: страница, манифест, иконки приложения. Версия
//                   CACHE_VERSION бампается на КАЖДОМ релизе.
//  • ASSETS_CACHE — иконки предметов и шрифты (~14 МБ). Версия ASSETS_VERSION
//                   бампается ТОЛЬКО когда меняется содержимое уже
//                   существующей иконки или шрифта. Обычное обновление этот
//                   кэш не трогает.
//  • TECH_CACHE   — техника выполнения, tech/ (≈1,5 МБ; с v8.2.26). Версия
//                   TECH_VERSION бампается ТОЛЬКО когда меняется файл техники.
//  • EQUIP_CACHE  — экипировка, equip/ (≈4,6 МБ; с v9.0.0). Версия
//                   EQUIP_VERSION бампается ТОЛЬКО когда меняется её файл.
//  • SEALS_CACHE  — печати свитков, seals/ (≈1,9 МБ; с v9.2.0). Версия
//                   SEALS_VERSION бампается ТОЛЬКО когда меняется её файл.
//
// Установка качает только каркас (несколько файлов, мимо HTTP-кэша) — новый
// воркер встаёт за секунды. Страница (навигация) — network-first с таймаутом:
// онлайн всегда свежая, офлайн/медленная сеть — из кэша. Всё остальное —
// cache-first. Картинки докачиваются в фоне поштучно, не блокируя ни
// установку, ни активацию.
// ============================================================================

const CACHE_VERSION = 'v9-2-22';
const ASSETS_VERSION = 'v2';
const APP_CACHE = `solo-leveling-app-${CACHE_VERSION}`;
const ASSETS_CACHE = `solo-leveling-assets-${ASSETS_VERSION}`;
// v8.2.26: техника выполнения — своё хранилище со своим номером. TECH_VERSION поднимается ТОЛЬКО когда меняется
// хотя бы один файл из TECH_FILES (позы, модель, окно) — тогда все шесть скачиваются заново один раз; обычное
// обновление технику не трогает. Изменил файл техники — подними TECH_VERSION и обнови отпечатки в tests/tech-files.json
// (проверка S9 упадёт, если забыть).
const TECH_VERSION = 't8';
const TECH_CACHE = `solo-leveling-tech-${TECH_VERSION}`;
// v9.0.0: фигура экипировки — своё хранилище и свой номер; правило то же: изменил файл equip/ — подними EQUIP_VERSION
// и обнови отпечатки в tests/equip-files.json (node tests/sw.test.js --equip-fp).
const EQUIP_VERSION = 'e1';
const EQUIP_CACHE = `solo-leveling-equip-${EQUIP_VERSION}`;
// v9.2.0: печати свитков — то же правило: изменил файл seals/ — подними SEALS_VERSION и обнови отпечатки
// в tests/seals-files.json (node tests/sw.test.js --seals-fp).
// Новый файл номера не требует (v9.2.5, hum.js): прежние остаются в хранилище, докачивается только он.
const SEALS_VERSION = 's2';
const SEALS_CACHE = `solo-leveling-seals-${SEALS_VERSION}`;
const NAV_TIMEOUT_MS = 3500;

// Замена отдельных иконок (с v8.2.2; журнал — с v8.2.3): файл заменяется под тем же именем, а воркер
// для каждой записи журнала один раз (отметка ./__asset-refresh/<id> в кэше иконок) удаляет из кэша
// только её файлы — телефон качает их заново, мимо HTTP-кэша браузера; остальной кэш иконок (~14 МБ)
// не трогается. Журнал только дополняется: Игрок, пропустивший версию, получит все замены по порядку,
// уже сделанные замены не повторяются. Новая замена — новая запись (id — версия).
const ASSET_REFRESHES = [
  { id: 'v8-2-2', files: [
    './icons/items/rune_protection_absolute.png',
    './icons/items/rune_burden_release.png',
    './icons/items/rune_return.png',
    './icons/items-s/rune_protection_absolute.png',
    './icons/items-s/rune_burden_release.png',
    './icons/items-s/rune_return.png'
  ] },
  { id: 'v8-2-3', files: [
    './icons/items/rune_correction.png',
    './icons/items/sphere_growth.png',
    './icons/items-s/rune_correction.png',
    './icons/items-s/sphere_growth.png'
  ] },
  { id: 'v8-2-4', files: [
    './icons/items/box_onyx.png',
    './icons/items/box_dark_quartz.png',
    './icons/items-s/box_onyx.png',
    './icons/items-s/box_dark_quartz.png'
  ] },
  { id: 'v8-2-5', files: [
    './icons/items/rune_protection_absolute.png',
    './icons/items/sphere_growth.png',
    './icons/items-s/rune_protection_absolute.png',
    './icons/items-s/sphere_growth.png'
  ] },
  { id: 'v8-2-6', files: [
    './icons/items/rune_redemption.png',
    './icons/items-s/rune_redemption.png'
  ] },
  { id: 'v8-2-9', files: [
    './icons/items/title_determined.png',
    './icons/items-s/title_determined.png'
  ] },
  { id: 'v8-2-17', files: [
    './icons/items/effect_limit_break.png',
    './icons/items-s/effect_limit_break.png'
  ] },
  { id: 'v8-2-35', files: [
    './icons/items/amulet_will.png',
    './icons/items/amulet_continuity.png',
    './icons/items/crystal_speed.png',
    './icons/items/crystal_insight.png',
    './icons/items/crystal_shadow.png',
    './icons/items-s/amulet_will.png',
    './icons/items-s/amulet_continuity.png',
    './icons/items-s/crystal_speed.png',
    './icons/items-s/crystal_insight.png',
    './icons/items-s/crystal_shadow.png'
  ] },
  { id: 'v9-1-1', files: [
    './icons/items/seal_limit.png',
    './icons/items/seal_growth.png',
    './icons/items-s/seal_limit.png',
    './icons/items-s/seal_growth.png'
  ] },
  // v9.2.0: новые значки печатей и картинка Бремени; gone — больших картинок печатей больше нет (рисует seals/), из кэша убрать
  { id: 'v9-2-0', files: [
    './icons/items/effect_anomaly_burden.png',
    './icons/items-s/effect_anomaly_burden.png',
    './icons/items-s/mag_seal_contract.png',
    './icons/items-s/mag_seal_focus.png',
    './icons/items-s/mag_seal_transfer.png',
    './icons/items-s/mag_seal_renunciation.png',
    './icons/items-s/mag_seal_freeze.png'
  ], gone: [
    './icons/items/mag_seal_contract.png',
    './icons/items/mag_seal_focus.png',
    './icons/items/mag_seal_transfer.png',
    './icons/items/mag_seal_renunciation.png',
    './icons/items/mag_seal_freeze.png'
  ] },
  { id: 'v9-2-1', files: [
    './icons/items/box_anomaly.png',
    './icons/items-s/box_anomaly.png'
  ] },
  // v9.2.8: все 15 рун — новые камни и знаки
  { id: 'v9-2-8', files: [
    './icons/items/rune_protection.png',
    './icons/items/rune_stability.png',
    './icons/items/rune_protection_charged.png',
    './icons/items/rune_protection_absolute.png',
    './icons/items/rune_restoration_charged.png',
    './icons/items/rune_redemption.png',
    './icons/items/rune_return.png',
    './icons/items/rune_correction.png',
    './icons/items/rune_cleansing.png',
    './icons/items/rune_fate_cleansing.png',
    './icons/items/rune_cleansing_full.png',
    './icons/items/rune_freedom.png',
    './icons/items/rune_burden_release.png',
    './icons/items/rune_growth_charged.png',
    './icons/items/rune_limit_charged.png',
    './icons/items-s/rune_protection.png',
    './icons/items-s/rune_stability.png',
    './icons/items-s/rune_protection_charged.png',
    './icons/items-s/rune_protection_absolute.png',
    './icons/items-s/rune_restoration_charged.png',
    './icons/items-s/rune_redemption.png',
    './icons/items-s/rune_return.png',
    './icons/items-s/rune_correction.png',
    './icons/items-s/rune_cleansing.png',
    './icons/items-s/rune_fate_cleansing.png',
    './icons/items-s/rune_cleansing_full.png',
    './icons/items-s/rune_freedom.png',
    './icons/items-s/rune_burden_release.png',
    './icons/items-s/rune_growth_charged.png',
    './icons/items-s/rune_limit_charged.png'
  ] },
  // v9.2.9: три кристалла, оба предмета Предела, два титула
  { id: 'v9-2-9', files: [
    './icons/items/crystal_clarity.png',
    './icons/items/crystal_restoration.png',
    './icons/items/crystal_impulse.png',
    './icons/items/shard_limit.png',
    './icons/items/shard_limit_double.png',
    './icons/items/title_limitbreaker.png',
    './icons/items/title_limit_conqueror.png',
    './icons/items-s/crystal_clarity.png',
    './icons/items-s/crystal_restoration.png',
    './icons/items-s/crystal_impulse.png',
    './icons/items-s/shard_limit.png',
    './icons/items-s/shard_limit_double.png',
    './icons/items-s/title_limitbreaker.png',
    './icons/items-s/title_limit_conqueror.png'
  ] },
  // v9.2.10: плотные шкатулки, ключи, зелья, Скрижаль, титулы; крупные артефакты и бусина; экипировка — только большие картинки (512)
  { id: 'v9-2-10', files: [
    './icons/items/box_basalt.png',
    './icons/items/box_onyx.png',
    './icons/items/box_obsidian.png',
    './icons/items/box_dark_quartz.png',
    './icons/items/box_scarlet.png',
    './icons/items/box_crimson.png',
    './icons/items/box_purple.png',
    './icons/items/box_shadow.png',
    './icons/items/key_scarlet.png',
    './icons/items/key_crimson.png',
    './icons/items/key_purple.png',
    './icons/items/key_shadow.png',
    './icons/items/potion_growth.png',
    './icons/items/potion_restoration.png',
    './icons/items/potion_restoration_full.png',
    './icons/items/tablet_of_reassessment.png',
    './icons/items/title_novice.png',
    './icons/items/title_awakened.png',
    './icons/items/title_determined.png',
    './icons/items/title_unyielding.png',
    './icons/items/title_tireless.png',
    './icons/items/title_unbreakable.png',
    './icons/items/title_breaker.png',
    './icons/items/title_wanderer.png',
    './icons/items/title_marathoner.png',
    './icons/items/title_horizon_conqueror.png',
    './icons/items/title_gate_trader.png',
    './icons/items/crystal_speed.png',
    './icons/items/crystal_insight.png',
    './icons/items/crystal_shadow.png',
    './icons/items/amulet_will.png',
    './icons/items/amulet_continuity.png',
    './icons/items/sphere_growth.png',
    './icons/items/seal_growth.png',
    './icons/items/seal_limit.png',
    './icons/items/bone_bead.png',
    './icons/items-s/box_basalt.png',
    './icons/items-s/box_onyx.png',
    './icons/items-s/box_obsidian.png',
    './icons/items-s/box_dark_quartz.png',
    './icons/items-s/box_scarlet.png',
    './icons/items-s/box_crimson.png',
    './icons/items-s/box_purple.png',
    './icons/items-s/box_shadow.png',
    './icons/items-s/key_scarlet.png',
    './icons/items-s/key_crimson.png',
    './icons/items-s/key_purple.png',
    './icons/items-s/key_shadow.png',
    './icons/items-s/potion_growth.png',
    './icons/items-s/potion_restoration.png',
    './icons/items-s/potion_restoration_full.png',
    './icons/items-s/tablet_of_reassessment.png',
    './icons/items-s/title_novice.png',
    './icons/items-s/title_awakened.png',
    './icons/items-s/title_determined.png',
    './icons/items-s/title_unyielding.png',
    './icons/items-s/title_tireless.png',
    './icons/items-s/title_unbreakable.png',
    './icons/items-s/title_breaker.png',
    './icons/items-s/title_wanderer.png',
    './icons/items-s/title_marathoner.png',
    './icons/items-s/title_horizon_conqueror.png',
    './icons/items-s/title_gate_trader.png',
    './icons/items-s/crystal_speed.png',
    './icons/items-s/crystal_insight.png',
    './icons/items-s/crystal_shadow.png',
    './icons/items-s/amulet_will.png',
    './icons/items-s/amulet_continuity.png',
    './icons/items-s/sphere_growth.png',
    './icons/items-s/seal_growth.png',
    './icons/items-s/seal_limit.png',
    './icons/items-s/bone_bead.png',
    './icons/items/armor_full.png',
    './icons/items/armor_helmet.png',
    './icons/items/armor_breastplate.png',
    './icons/items/armor_pauldrons.png',
    './icons/items/armor_bracers.png',
    './icons/items/armor_greaves.png',
    './icons/items/sword_shadow.png'
  ] },
  // v9.2.12: полный доспех — большая картинка 1024
  { id: 'v9-2-12', files: [
    './icons/items/armor_full.png'
  ] },
  // v9.2.14: новые картинки пяти свитков
  { id: 'v9-2-14', files: [
    './icons/items/scroll_freeze.png',
    './icons/items/scroll_transfer.png',
    './icons/items/scroll_focus.png',
    './icons/items/scroll_contract.png',
    './icons/items/scroll_renunciation.png',
    './icons/items-s/scroll_freeze.png',
    './icons/items-s/scroll_transfer.png',
    './icons/items-s/scroll_focus.png',
    './icons/items-s/scroll_contract.png',
    './icons/items-s/scroll_renunciation.png'
  ] },
  // v9.2.16: Колокол Спокойствия вместо Костяной бусины (имя файла прежнее)
  { id: 'v9-2-16', files: [
    './icons/items/bone_bead.png',
    './icons/items-s/bone_bead.png'
  ] }
];
const ASSET_REFRESH_PATHS = [].concat(...ASSET_REFRESHES.map((r) => r.files)).map((u) => new URL(u, self.location.href).pathname);

// Каркас: без него нет первого кадра. Всё обязательное и маленькое.
const CORE_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon-16.png'
];

// Иконки предметов и шрифты — только для фоновой докачки (офлайн-запас).
// Файл, забытый в этом списке, всё равно попадёт в кэш при первом показе.
const ASSET_FILES = [
  './icons/items/bone_bead.png',
  './icons/items/bell_back.png',
  './icons/items/bell_hoop.png',
  './icons/items/bell_front.png',
  './icons/items/stone_reckoning.png',
  './icons/items/stone_ascension.png',
  './icons/items/title_novice.png',
  './icons/items/title_awakened.png',
  './icons/items/title_determined.png',
  './icons/items/title_limitbreaker.png',
  './icons/items/title_wanderer.png',
  './icons/items/crystal_speed.png',
  './icons/items/amulet_will.png',
  './icons/items/seal_growth.png',
  './icons/items/rune_cleansing.png',
  './icons/items/rune_protection.png',
  './icons/items/potion_restoration.png',
  './icons/items/rune_freedom.png',
  './icons/items/rune_stability.png',
  './icons/items/potion_growth.png',
  './icons/items/box_basalt.png',
  './icons/items/box_onyx.png',
  './icons/items/box_obsidian.png',
  './icons/items/box_dark_quartz.png',
  './icons/items/box_scarlet.png',
  './icons/items/box_crimson.png',
  './icons/items/seal_limit.png',
  './icons/items/sphere_growth.png',
  './icons/items/shard_limit.png',
  './icons/items/rune_restoration_charged.png',
  './icons/items/rune_growth_charged.png',
  './icons/items/rune_protection_charged.png',
  './icons/items/rune_limit_charged.png',
  './icons/items/crystal_restoration.png',
  './icons/items/crystal_clarity.png',
  './icons/items/key_scarlet.png',
  './icons/items/key_crimson.png',
  './icons/items/amulet_continuity.png',
  './icons/items/crystal_insight.png',
  './icons/items/crystal_shadow.png',
  './icons/items/box_purple.png',
  './icons/items/box_shadow.png',
  './icons/items/key_purple.png',
  './icons/items/key_shadow.png',
  './icons/items/rune_redemption.png',
  './icons/items/rune_correction.png',
  './icons/items/rune_fate_cleansing.png',
  './icons/items/rune_cleansing_full.png',
  './icons/items/potion_restoration_full.png',
  './icons/items/shard_limit_double.png',
  './icons/items/rune_protection_absolute.png',
  './icons/items/rune_burden_release.png',
  './icons/items/rune_return.png',
  './icons/items/crystal_impulse.png',
  './icons/items/box_anomaly.png',
  './icons/items/box_rank.png',
  './icons/items/box_gift.png',
  './icons/items/relic_rebirth.png',
  './icons/items/tablet_of_reassessment.png',
  './icons/items/title_marathoner.png',
  './icons/items/title_horizon_conqueror.png',
  './icons/items/title_tireless.png',
  './icons/items/title_unbreakable.png',
  './icons/items/title_breaker.png',
  './icons/items/title_unyielding.png',
  './icons/items/title_limit_conqueror.png',
  './icons/items/title_gate_trader.png',
  './icons/items/effect_anomaly_burden.png',
  './icons/items/effect_anomaly_burden_wait.png',
  './icons/items/effect_limit_break.png',
  './icons/items/scroll_transfer.png',
  './icons/items/scroll_focus.png',
  './icons/items/scroll_renunciation.png',
  './icons/items/scroll_contract.png',
  './icons/items/scroll_exclusion.png',
  './icons/items/scroll_freeze.png',
  './icons/items/ice_layer_freeze.png',
  './icons/items/armor_pauldrons.png',
  './icons/items/armor_greaves.png',
  './icons/items/armor_bracers.png',
  './icons/items/armor_breastplate.png',
  './icons/items/armor_helmet.png',
  './icons/items/sword_shadow.png',
  './icons/items/armor_full.png',
  // v7.1.8: маленькие копии 128×128 для списков и панели эффектов (имена — как у оригиналов)
  './icons/items-s/amulet_continuity.png',
  './icons/items-s/amulet_will.png',
  './icons/items-s/bone_bead.png',
  './icons/items-s/bell_back.png',
  './icons/items-s/bell_hoop.png',
  './icons/items-s/bell_front.png',
  './icons/items-s/stone_reckoning.png',
  './icons/items-s/stone_ascension.png',
  './icons/items-s/box_anomaly.png',
  './icons/items-s/box_rank.png',
  './icons/items-s/box_gift.png',
  './icons/items-s/relic_rebirth.png',
  './icons/items-s/box_basalt.png',
  './icons/items-s/box_crimson.png',
  './icons/items-s/box_dark_quartz.png',
  './icons/items-s/box_obsidian.png',
  './icons/items-s/box_onyx.png',
  './icons/items-s/box_purple.png',
  './icons/items-s/box_scarlet.png',
  './icons/items-s/box_shadow.png',
  './icons/items-s/crystal_clarity.png',
  './icons/items-s/crystal_impulse.png',
  './icons/items-s/crystal_insight.png',
  './icons/items-s/crystal_restoration.png',
  './icons/items-s/crystal_shadow.png',
  './icons/items-s/crystal_speed.png',
  './icons/items-s/effect_anomaly_burden.png',
  './icons/items-s/effect_anomaly_burden_wait.png',
  './icons/items-s/effect_limit_break.png',
  './icons/items-s/key_crimson.png',
  './icons/items-s/key_purple.png',
  './icons/items-s/key_scarlet.png',
  './icons/items-s/key_shadow.png',
  './icons/items-s/mag_seal_contract.png',
  './icons/items-s/mag_seal_exclusion.png',
  './icons/items-s/mag_seal_freeze.png',
  './icons/items-s/mag_seal_renunciation.png',
  './icons/items-s/mag_seal_transfer.png',
  './icons/items-s/mag_seal_focus.png',
  './icons/items-s/potion_growth.png',
  './icons/items-s/potion_restoration.png',
  './icons/items-s/potion_restoration_full.png',
  './icons/items-s/rune_burden_release.png',
  './icons/items-s/rune_cleansing.png',
  './icons/items-s/rune_cleansing_full.png',
  './icons/items-s/rune_correction.png',
  './icons/items-s/rune_fate_cleansing.png',
  './icons/items-s/rune_freedom.png',
  './icons/items-s/rune_growth_charged.png',
  './icons/items-s/rune_limit_charged.png',
  './icons/items-s/rune_protection.png',
  './icons/items-s/rune_protection_absolute.png',
  './icons/items-s/rune_protection_charged.png',
  './icons/items-s/rune_redemption.png',
  './icons/items-s/rune_restoration_charged.png',
  './icons/items-s/rune_return.png',
  './icons/items-s/rune_stability.png',
  './icons/items-s/scroll_contract.png',
  './icons/items-s/scroll_exclusion.png',
  './icons/items-s/scroll_freeze.png',
  './icons/items-s/scroll_renunciation.png',
  './icons/items-s/scroll_transfer.png',
  './icons/items-s/scroll_focus.png',
  './icons/items-s/seal_growth.png',
  './icons/items-s/seal_limit.png',
  './icons/items-s/shard_limit.png',
  './icons/items-s/shard_limit_double.png',
  './icons/items-s/sphere_growth.png',
  './icons/items-s/tablet_of_reassessment.png',
  './icons/items-s/title_awakened.png',
  './icons/items-s/title_breaker.png',
  './icons/items-s/title_determined.png',
  './icons/items-s/title_gate_trader.png',
  './icons/items-s/title_horizon_conqueror.png',
  './icons/items-s/title_limit_conqueror.png',
  './icons/items-s/title_limitbreaker.png',
  './icons/items-s/title_marathoner.png',
  './icons/items-s/title_novice.png',
  './icons/items-s/title_tireless.png',
  './icons/items-s/title_unbreakable.png',
  './icons/items-s/title_unyielding.png',
  './icons/items-s/title_wanderer.png',
  './icons/items-s/armor_pauldrons.png',
  './icons/items-s/armor_greaves.png',
  './icons/items-s/armor_bracers.png',
  './icons/items-s/armor_breastplate.png',
  './icons/items-s/armor_helmet.png',
  './icons/items-s/sword_shadow.png',
  './icons/items-s/armor_full.png',
  './fonts/orbitron-latin-500-normal.woff2',
  './fonts/orbitron-latin-700-normal.woff2',
  './fonts/roboto-mono-latin-400-normal.woff2',
  './fonts/roboto-mono-latin-700-normal.woff2',
  './fonts/exo-2-cyrillic-500-normal.woff2',
  './fonts/exo-2-cyrillic-700-normal.woff2',
  './fonts/exo-2-cyrillic-400-normal.woff2',
  './fonts/exo-2-latin-400-normal.woff2',
  './fonts/exo-2-latin-700-normal.woff2'
];

// v8.2.0: техника выполнения — скрипты и модель (≈ 1,5 МБ). Не в установке — докачивается в фоне, как иконки, чтобы окно
// открывалось и без сети. С v8.2.26 — в своём хранилище TECH_CACHE (до 8.2.26 — в кэше каркаса, скачивалась с каждым релизом).
const TECH_FILES = [
  './tech/three.min.js',
  './tech/model.js',
  './tech/body.js',
  './tech/pose.js',
  './tech/view.js',
  './tech/tech.js'
];

// v9.0.0: окно «Экипировка» — доспех, меч, привязка, звуки, сцена. Докачиваются в фоне последними, один раз.
const EQUIP_FILES = [
  './equip/armor.js',
  './equip/sword.js',
  './equip/rig.js',
  './equip/sound.js',
  './equip/scene.js'
];

// v9.2.0: печати свитков — рисование, звук и контуры шести печатей. Докачиваются в фоне после иконок, один раз.
const SEALS_FILES = [
  './seals/seal.js',
  './seals/layers.js',
  './seals/sound.js',
  './seals/hum.js',
  './seals/items.js',
  './seals/contract.js',
  './seals/focus.js',
  './seals/transfer.js',
  './seals/renunciation.js',
  './seals/freeze.js',
  './seals/exclusion.js',
  './seals/bell.js'
];

function isAssetPath(pathname) {
  return pathname.includes('/icons/items/') || pathname.includes('/icons/items-s/') || pathname.includes('/fonts/');   // v7.1.8: + маленькие копии
}

function isTechPath(pathname) {
  return pathname.includes('/tech/');
}

function isEquipPath(pathname) {
  return pathname.includes('/equip/');
}

function isSealsPath(pathname) {
  return pathname.includes('/seals/');
}

function isCacheable(response) {
  return response && response.ok;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      // cache: 'reload' — мимо HTTP-кэша браузера, чтобы в новый кэш не
      // легла 10-минутная копия прошлой версии с GitHub Pages.
      .then((cache) => cache.addAll(CORE_FILES.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_CACHE && key !== ASSETS_CACHE && key !== TECH_CACHE && key !== EQUIP_CACHE && key !== SEALS_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(refreshAssetsOnce).then(() => self.clients.claim())
  );
});

// Журнал замен иконок: каждая запись — один раз (см. ASSET_REFRESHES).
async function refreshAssetsOnce() {
  try {
    const cache = await caches.open(ASSETS_CACHE);
    for (const r of ASSET_REFRESHES) {
      const mark = './__asset-refresh/' + r.id;
      if (await cache.match(mark)) continue;
      await Promise.all(r.files.concat(r.gone || []).map((u) => cache.delete(u)));
      await cache.put(mark, new Response('1'));
    }
  } catch (err) { /* не удалось — повторится при следующей активации */ }
}

// Заменённые файлы — мимо HTTP-кэша браузера (там может лежать прежняя копия).
function assetRequest(request) {
  const path = new URL(typeof request === 'string' ? request : request.url, self.location.href).pathname;
  return ASSET_REFRESH_PATHS.includes(path) ? new Request(request, { cache: 'reload' }) : request;
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    // файлы техники и экипировки — мимо HTTP-кэша браузера: в новое хранилище не должна лечь прежняя копия
    const response = await fetch(cacheName === TECH_CACHE || cacheName === EQUIP_CACHE || cacheName === SEALS_CACHE ? new Request(request, { cache: 'reload' }) : assetRequest(request));
    if (isCacheable(response)) cache.put(request, response.clone());
    return response;
  } catch (err) {
    return Response.error();
  }
}

async function matchCachedPage(request) {
  const cache = await caches.open(APP_CACHE);
  return (await cache.match(request, { ignoreSearch: true })) ||
         (await cache.match('./index.html')) ||
         (await cache.match('./'));
}

// Навигация: сеть (с проверкой свежести у сервера) → при таймауте/ошибке кэш.
// Ответ сети, пришедший позже таймаута, всё равно ложится в кэш — следующее
// открытие будет уже свежим.
function handleNavigation(event) {
  const network = fetch(event.request, { cache: 'no-cache' }).then(async (response) => {
    if (isCacheable(response)) {
      const cache = await caches.open(APP_CACHE);
      await cache.put('./index.html', response.clone());
    }
    return response;
  });
  event.waitUntil(network.catch(() => {}));

  event.respondWith((async () => {
    let networkResponse = null;
    try {
      networkResponse = await Promise.race([
        network,
        new Promise((resolve) => setTimeout(() => resolve(null), NAV_TIMEOUT_MS))
      ]);
      if (networkResponse && networkResponse.ok) return networkResponse;
    } catch (err) { /* сети нет — идём в кэш */ }
    const cached = await matchCachedPage(event.request);
    if (cached) return cached;
    if (networkResponse) return networkResponse;
    try { return await network; } catch (err) { return Response.error(); }
  })());
}

// Фоновая докачка картинок: один раз за жизнь воркера, поштучно, ошибка
// одного файла ни на что не влияет, уже скачанные пропускаются. Запускается
// из навигации, а НЕ из activate — иначе перезагруженная после обновления
// страница ждала бы, пока скачаются все 14 МБ.
let assetsPrefetchStarted = false;
function prefetchAssetsOnce() {
  if (assetsPrefetchStarted) return Promise.resolve();
  assetsPrefetchStarted = true;
  return (async () => {
    const tech = await caches.open(TECH_CACHE);
    for (const url of TECH_FILES) {
      try {
        if (await tech.match(url)) continue;
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (isCacheable(response)) await tech.put(url, response);
      } catch (err) { /* следующая попытка — при следующем запуске воркера */ }
    }
    const cache = await caches.open(ASSETS_CACHE);
    for (const url of ASSET_FILES) {
      try {
        if (await cache.match(url)) continue;
        const response = await fetch(assetRequest(url));
        if (isCacheable(response)) await cache.put(url, response);
      } catch (err) { /* следующая попытка — при следующем запуске воркера */ }
    }
    const seals = await caches.open(SEALS_CACHE);
    for (const url of SEALS_FILES) {
      try {
        if (await seals.match(url)) continue;
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (isCacheable(response)) await seals.put(url, response);
      } catch (err) { /* следующая попытка — при следующем запуске воркера */ }
    }
    const equip = await caches.open(EQUIP_CACHE);
    for (const url of EQUIP_FILES) {
      try {
        if (await equip.match(url)) continue;
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (isCacheable(response)) await equip.put(url, response);
      } catch (err) { /* следующая попытка — при следующем запуске воркера */ }
    }
  })();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    handleNavigation(event);
    event.waitUntil(prefetchAssetsOnce());
    return;
  }
  event.respondWith(cacheFirst(request, isAssetPath(url.pathname) ? ASSETS_CACHE : isTechPath(url.pathname) ? TECH_CACHE : isEquipPath(url.pathname) ? EQUIP_CACHE : isSealsPath(url.pathname) ? SEALS_CACHE : APP_CACHE));
});
