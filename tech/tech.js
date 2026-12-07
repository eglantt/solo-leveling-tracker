// Система: техника выполнения (8.2.0) — вход. Загружается только при первом касании названия упражнения:
// index.html подключает обычными скриптами по порядку three.min.js (three.js r182, MIT), model.js, body.js, pose.js, view.js, tech.js
// (обычные скрипты грузятся и при открытии из файла, file://; модули и fetch — нет). Наружу — self.SLTech.api.
// Сцена строится один раз и хранится; при закрытии окна только перестаёт рисоваться.
(function () {
'use strict';
const NS = self.SLTech = self.SLTech || {};
const { loadModel } = NS;
const { View } = NS;

let view = null, raf = 0, t0 = 0, last = 0, first = null;
// создать сцену в поле окна (host); ошибка 'nogl' — на устройстве нет 3D (WebGL)
async function init(host) {
  if (view) return true;
  await loadModel();
  const cv = document.createElement('canvas'); let ok = false;
  try { ok = !!(cv.getContext('webgl2') || cv.getContext('webgl')); } catch (e) { ok = false; }
  if (!ok) { const err = new Error('nogl'); err.code = 'nogl'; throw err; }
  try { view = new View(host); } catch (e) { const err = new Error('nogl'); err.code = 'nogl'; throw err; }
  return true;
}
function loop(now) {
  raf = 0; if (!view) return;
  if (!t0) t0 = now;
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
  view.render((now - t0) / 1000, dt);
  if (first) { const f = first; first = null; f(); }
  raf = requestAnimationFrame(loop);
}
// показать упражнение ex в цвете tint ('blue' / 'red' / 'gold'); onFirst — после первого нарисованного кадра
function start(ex, tint, onFirst) {
  if (!view) return;
  view.set(ex, tint); view.resize(); view.prep();
  first = onFirst || null; last = 0;
  if (!raf) raf = requestAnimationFrame(loop);
}
function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; first = null; }
function resize() { if (view) view.resize(); }
// снимок последнего кадра — для уходящей копии окна (иначе она мелькнула бы пустым полем)
function snapshot() {
  if (!view) return null;
  try { view.render((performance.now() - t0) / 1000, 0); } catch (e) { return null; }
  return view.snapshot();
}
NS.api = { init, start, stop, resize, snapshot };
})();
