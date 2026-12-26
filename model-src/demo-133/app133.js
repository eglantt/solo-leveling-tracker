const G = b => { const F = SLTech.girdle(b); F.o = b.wp('upperarm01.L').add(b.wp('upperarm01.R')).multiplyScalar(0.5); return F; };   // оси плечевого пояса + середина плеч

const KN = ['Середина вперёд', 'Впереди', 'Середина назад', 'Сзади'];   // фазы 0.15 / 0.4 / 0.65 / 0.9 (левая рука)
const PN = [['sf', 'Плечо вперёд (+) / назад (−)', -70, 60], ['sa', 'Плечо от корпуса в сторону', -10, 45], ['el', 'Угол в локте', 40, 175], ['fr', 'Предплечье внутрь (+) / наружу (−)', -40, 90]];
let RV = null;   // заполняется значениями приложения 8.2.19 после загрузки (ключи рук, поворот плечевого пояса, сгиб запястья)
let ZOOM = 1, SKEL = true;
const OLD = { f: 1 };
let mode = 'new', V, playing = true, speed = 1, ph = 0.4, sel = 1, cam = 'orbit', last = 0, drag = null, tick = 0, clear = null;
const $ = id => document.getElementById(id);
const T3 = () => THREE;
function setRV() { self.__RV = mode === 'new' ? RV : undefined; }
function fmt(v) { return Math.round(v); }
function ui() {
  const k = RV.keys[sel] || null;
  let h = `<div class="lb">Режим</div><div class="row">${[['new', 'Новый'], ['old', 'Как в приложении (8.2.19)']].map(m => `<button class="${mode === m[0] ? 'on' : ''}" onclick="setMode('${m[0]}')">${m[1]}</button>`).join('')}</div>`;
  h += `<div class="lb">Движение</div><div class="row"><button class="${playing ? '' : 'on'}" onclick="togglePlay()">${playing ? '❚❚ Пауза' : '▶ Запустить'}</button>${[1, 0.5, 0.25].map(s => `<button class="${speed === s ? 'on' : ''}" onclick="speed=${s};ui()">${String(s).replace('.', ',')}×</button>`).join('')}</div>`;
  h += `<div class="lb">Ключевое положение левой руки (правая — зеркально)</div><div class="row wrap">${[1, 2, 3, 0].map(i => `<button class="${sel === i && !playing ? 'on' : ''}" onclick="selKey(${i})">${KN[i]}</button>`).join('')}</div>`;
  if (mode === 'new') {
    h += `<div class="sec">${!playing && sel >= 0 ? 'Правка: <b>' + KN[sel] + '</b>. Можно тянуть мышью жёлтые узлы: локоть и кулак.' : 'Поставьте паузу и выберите положение, чтобы править.'}</div>`;
    if (k && !playing) for (const [n, lab] of PN) h += stepRow(lab, `k.${n}`, fmt(k[n]) + '°', `adj('${n}',`);
    h += `<div class="lb2">Плечевой пояс (общее для всего цикла)</div>`;
    h += stepRow('Поворот плечевого пояса', '', '±' + fmt(RV.tw) + '°', `adjG('tw',`);
    h += `<div class="lb2">Кисть (общее для всего цикла; пальцы — по сборке 132b)</div>`;
    h += stepRow('Сгиб запястья: к ладони (+) / к тылу (−)', '', fmt(RV.wf) + '°', `adjG('wf',`);
  }
  h += `<div class="lb">Ракурс</div><div class="row">${[['Объезд', 'orbit'], ['Сбоку', 'side'], ['Спереди', 'front'], ['3/4', 'q']].map(c => `<button class="${cam === c[1] ? 'on' : ''}" onclick="setCam('${c[1]}')">${c[0]}</button>`).join('')}</div>`;
  h += `<div class="lb">Вид</div><div class="row"><button onclick="zoomBy(1.25)">Ближе</button><button onclick="zoomBy(0.8)">Дальше</button><button onclick="ZOOM=1;ui()">Вся фигура в кадре</button></div>`;
  h += `<div class="row" style="margin-top:5px"><button class="${SKEL ? 'on' : ''}" onclick="toggleSkel()">Скелет: ${SKEL ? 'вкл' : 'выкл'}</button></div>`;
  h += `<div id="meas"></div>`;
  if (mode === 'new') h += `<div class="row" style="margin-top:8px"><button onclick="copyBuild()">Скопировать сборку</button></div><textarea id="bs" readonly></textarea>`;
  $('ui').innerHTML = h; phLab(); if ($('bs')) $('bs').value = buildStr();
}
function stepRow(lab, _, val, fn) {
  return `<div class="lb">${lab}</div><div class="row">${[-5, -1].map(d => `<button onclick="${fn}${d})">${d}</button>`).join('')}<span class="val">${val}</span>${[1, 5].map(d => `<button onclick="${fn}${d})">+${d}</button>`).join('')}</div>`;
}
function clampK(k) { for (const [n, , lo, hi] of PN) k[n] = Math.max(lo, Math.min(hi, k[n])); }
function adj(n, d) { if (playing) { togglePlay(); } const k = RV.keys[sel]; if (!k) return; k[n] += d; clampK(k); ui(); }
function adjG(n, d) { const L = { tw: [0, 40], wf: [-40, 60] }[n]; RV[n] = Math.max(L[0], Math.min(L[1], RV[n] + d)); ui(); }
function setMode(m) { mode = m; setRV(); ui(); }
function togglePlay() { playing = !playing; if (!playing) { let b = 0, bd = 9; SLTech.ARM_KP.forEach((p, i) => { const d = Math.min(Math.abs(p - ph), 1 - Math.abs(p - ph)); if (d < bd) { bd = d; b = i; } }); sel = b; ph = SLTech.ARM_KP[b]; } ui(); }
function selKey(i) { sel = i; playing = false; ph = SLTech.ARM_KP[i]; ui(); }
function phLab() { const s = $('phs'); if (!s) return; s.value = Math.round(ph * 1000); $('phl').textContent = 'Фаза цикла: ' + fmt(ph * 100) + '%'; }
function setPhase(v) { const was = [playing, sel]; ph = v; playing = false; sel = SLTech.ARM_KP.findIndex(p => Math.abs(p - v) < 0.004); if (sel >= 0) ph = SLTech.ARM_KP[sel]; if (was[0] !== playing || was[1] !== sel) ui(); else $('phl').textContent = 'Фаза цикла: ' + fmt(ph * 100) + '%'; }
function setCam(c) { cam = c; if (c === 'side') { V.az = -90; V.el = 6; } if (c === 'front') { V.az = 0; V.el = 6; } if (c === 'q') { V.az = -35; V.el = 12; } V.idleAt = c === 'orbit' ? -1e9 : performance.now(); ui(); }
function buildStr() {
  return 'Сборка 133 — ' + [1, 2, 3, 0].map(i => { const k = RV.keys[i]; return `${KN[i]}: плечо ${fmt(k.sf)}°, в сторону ${fmt(k.sa)}°, локоть ${fmt(k.el)}°, предплечье внутрь ${fmt(k.fr)}°`; }).join('; ') + `; поворот плечевого пояса ±${fmt(RV.tw)}°; сгиб запястья ${fmt(RV.wf)}°`;
}
function copyBuild() {
  const s = buildStr(), ta = $('bs'); ta.value = s;
  const ok = () => { const b = $('cpok'); b.textContent = 'Сборка скопирована.'; b.style.opacity = 1; setTimeout(() => b.style.opacity = 0, 1800); };
  const fb = () => { ta.focus(); ta.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) {} $('cpok').textContent = 'Строка выделена — скопируйте её вручную (Ctrl+C).'; $('cpok').style.opacity = 1; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(ok, fb); else fb();
}
// ---------- замеры ----------
let trunk = null;
function trunkPrep() {
  const m = V.scene.children.find(o => o.isSkinnedMesh), g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = m.skeleton.bones;
  const ok = new Set(['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'clavicle.L', 'clavicle.R', 'pelvis.L', 'pelvis.R', 'upperleg01.L', 'upperleg01.R', 'upperleg02.L', 'upperleg02.R']);
  const idx = []; for (let i = 0; i < si.count; i += 2) { if (ok.has(bones[si.getX(i)].name) && sw.getX(i) > 0.75) idx.push(i); }
  trunk = { m, idx };
}
function measure() {
  const B = V.body, F = G(B), W = B.wp('wrist.L'), E = B.wp('lowerarm01.L'), S = B.wp('upperarm01.L');
  const d2 = W.clone().sub(E).normalize(), fist = W.clone().addScaledVector(d2, 0.075);
  const loc = p => { const d = p.clone().sub(F.o); return [d.dot(F.X), d.dot(F.Y), d.dot(F.Z)]; };
  const fl = loc(fist), Xp = new THREE.Vector3(1, 0, 0).applyQuaternion(B.wq('root')), mid = fist.clone().sub(B.wp('root')).dot(Xp);
  const ang = Math.acos(S.clone().sub(E).normalize().dot(d2)) * 180 / Math.PI;
  if (mode === 'new' && (!playing || tick % 4 === 0)) {
    if (!trunk) trunkPrep();
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(E.clone().lerp(fist, i / 6));
    const v = new THREE.Vector3(); let mn = 9;
    for (const i of trunk.idx) { trunk.m.getVertexPosition(i, v); for (const p of pts) { const d = v.distanceToSquared(p); if (d < mn) mn = d; } }
    clear = Math.sqrt(mn) - 0.035;
  }
  const hp = (fl[1] + 0.16) * 100, ms = mid * 100;
  let h = `<div class="m">Левая рука, фаза ${fmt(ph * 100)}%:</div>`;
  h += `<div class="m">Кулак ${hp > 0 ? '<b class="w">выше</b>' : 'ниже'} низа груди на ${Math.abs(hp).toFixed(0)} см</div>`;
  h += `<div class="m">Кулак ${ms >= 0 ? 'не доходит до средней линии (по тазу): ' + ms.toFixed(0) + ' см' : '<b>за средней линией</b> (по тазу) на ' + (-ms).toFixed(0) + ' см'}</div>`;
  h += `<div class="m">Угол в локте ${fmt(ang)}°</div>`;
  if (mode === 'new' && clear !== null) h += `<div class="m">${clear < 0.02 ? '<b class="w">Предплечье или кулак у тела: зазор ' + Math.max(0, clear * 100).toFixed(0) + ' см</b>' : 'Зазор до тела ' + (clear * 100).toFixed(0) + ' см'}</div>`;
  const el = $('meas'); if (el) el.innerHTML = h;
}
// ---------- скелет ----------
function proj(p) { const v = p.clone().project(V.cam), c = $('ov'); return [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight]; }
function zoomBy(k) { ZOOM = Math.max(1, Math.min(4, ZOOM * k)); ui(); }
function toggleSkel() { SKEL = !SKEL; const b = $('skb'); if (b) b.textContent = 'Скелет: ' + (SKEL ? 'вкл' : 'выкл'); const l = document.querySelector('.leg'); if (l) l.style.display = SKEL ? '' : 'none'; ui(); }
// приближение: камера подъезжает к груди (плечевой пояс), направление взгляда — прежнее
function applyZoom() {
  if (ZOOM <= 1.001) return;
  const c = V.cam, f = new THREE.Vector3(); c.getWorldDirection(f);
  const d0 = V.prep().orbit.dist, C = c.position.clone().addScaledVector(f, d0), F = G(V.body);
  const chest = V.body.wp('upperarm01.L').add(V.body.wp('upperarm01.R')).multiplyScalar(0.5).addScaledVector(F.Y, -0.12);
  const tgt = C.lerp(chest, 1 - 1 / ZOOM); c.position.copy(tgt).addScaledVector(f, -d0 / ZOOM); c.lookAt(tgt); c.updateMatrixWorld();
  V.renderer.render(V.scene, c);
}
function overlay() {
  const c = $('ov'), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  if (!SKEL) { overlay.E = overlay.Fi = null; return; }
  const B = V.body, F = G(B);
  const line = (a, b, col, wd) => { const A = proj(a), Bp = proj(b); g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...A); g.lineTo(...Bp); g.stroke(); };
  const dot = (p, col, r) => { const A = proj(p); g.fillStyle = col; g.beginPath(); g.arc(A[0], A[1], r, 0, 7); g.fill(); g.strokeStyle = '#02060c'; g.lineWidth = 1.5; g.stroke(); };
  const root = B.wp('root'), Xp = new THREE.Vector3(1, 0, 0).applyQuaternion(B.wq('root')), up = new THREE.Vector3(0, 1, 0);
  g.setLineDash([5, 4]); line(root.clone().addScaledVector(up, -0.05), root.clone().addScaledVector(up, 0.62), 'rgba(160,255,200,.75)', 1.5); g.setLineDash([]);
  const pc = F.o.clone().addScaledVector(F.Y, -0.16).addScaledVector(F.Z, 0.13);
  g.setLineDash([3, 3]); line(pc.clone().addScaledVector(F.X, -0.15), pc.clone().addScaledVector(F.X, 0.15), 'rgba(255,140,140,.8)', 1.5); g.setLineDash([]);
  line(B.wp('upperarm01.L'), B.wp('upperarm01.R'), 'rgba(140,200,255,.8)', 2);
  for (const sd of ['R', 'L']) {
    const S = B.wp('upperarm01.' + sd), E = B.wp('lowerarm01.' + sd), W = B.wp('wrist.' + sd), fist = W.clone().addScaledVector(W.clone().sub(E).normalize(), 0.075);
    const ed = sd === 'L' && mode === 'new', col = ed ? '#ffd77a' : 'rgba(140,200,255,.85)';
    line(S, E, col, ed ? 3 : 2); line(E, fist, col, ed ? 3 : 2);
    dot(S, col, 4); dot(E, col, ed ? 7 : 4); dot(fist, col, ed ? 7 : 4);
    if (ed) { overlay.E = proj(E); overlay.Fi = proj(fist); }
  }
}
// ---------- перетаскивание узлов ----------
function rayPoint(ev, through) {
  const c = $('ov'), r = c.getBoundingClientRect(), nx = (ev.clientX - r.left) / r.width * 2 - 1, ny = -((ev.clientY - r.top) / r.height * 2 - 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera({ x: nx, y: ny }, V.cam);
  const n = new THREE.Vector3(); V.cam.getWorldDirection(n); const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, through);
  const out = new THREE.Vector3(); return rc.ray.intersectPlane(pl, out) ? out : null;
}
function hookDrag() {
  const host = $('h');
  host.addEventListener('pointerdown', e => {
    if (mode !== 'new' || !overlay.E || !SKEL) return;
    const r = $('ov').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = (P) => P && Math.hypot(P[0] - x, P[1] - y) < 16;
    const which = hit(overlay.Fi) ? 'fist' : hit(overlay.E) ? 'elbow' : null;
    if (!which) return;
    e.stopPropagation(); e.preventDefault();
    if (playing) togglePlay(); else if (sel < 0) { return; }
    drag = { which, id: e.pointerId }; try { host.setPointerCapture(e.pointerId); } catch (er) {}
  }, true);
  host.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; e.stopPropagation();
    const B = V.body, F = G(B), S = B.wp('upperarm01.L'), E = B.wp('lowerarm01.L');
    const loc = v => new THREE.Vector3(v.dot(F.X), v.dot(F.Y), v.dot(F.Z));
    const k = RV.keys[sel];
    if (drag.which === 'elbow') {
      const P = rayPoint(e, E); if (!P) return; const d1 = loc(P.sub(S).normalize()).normalize();
      k.sa = Math.asin(Math.max(-1, Math.min(1, d1.x))) * 180 / Math.PI; k.sf = Math.atan2(d1.z, -d1.y) * 180 / Math.PI;
    } else {
      const W = B.wp('wrist.L'), fist = W.clone().addScaledVector(W.clone().sub(E).normalize(), 0.075), P = rayPoint(e, fist); if (!P) return;
      const d1 = loc(E.clone().sub(S).normalize()).normalize(), d2 = loc(P.sub(E).normalize()).normalize();
      k.el = 180 - Math.acos(Math.max(-1, Math.min(1, d1.dot(d2)))) * 180 / Math.PI;
      let f0 = new THREE.Vector3(0, 0, 1).addScaledVector(d1, -d1.z); if (f0.lengthSq() < 1e-6) f0 = new THREE.Vector3(0, 1, 0).addScaledVector(d1, -d1.y); f0.normalize();
      const dp = d2.clone().addScaledVector(d1, -d1.dot(d2)); if (dp.lengthSq() > 1e-6) { dp.normalize(); const a = Math.atan2(d1.dot(f0.clone().cross(dp)), f0.dot(dp)); k.fr = a * 180 / Math.PI; }
    }
    clampK(k); clearTimeout(hookDrag.t); hookDrag.t = setTimeout(ui, 60);
  }, true);
  const up = e => { if (drag && e.pointerId === drag.id) { e.stopPropagation(); drag = null; ui(); } };
  host.addEventListener('pointerup', up, true); host.addEventListener('pointercancel', up, true);
}
// ---------- цикл ----------
(async () => {
  RV = { m4: 1, tw: SLTech.RUN_TW, wf: SLTech.HAND.steps.L.wf, keys: SLTech.ARM_KEYS.map(k => Object.assign({}, k)) };
  setRV(); await SLTech.loadModel(); V = new SLTech.View($('h'));
  $('h').addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false }); V.set('steps', 'blue'); V.resize(); V.prep();
  new ResizeObserver(() => V.resize()).observe($('h')); hookDrag(); ui();
  const T = SLTech.runT('light');
  const loop = now => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; tick++;
    if (playing) { ph = (ph + dt * speed / T) % 1; if (tick % 3 === 0) phLab(); }
    if ((cam !== 'orbit' || !playing) && !V.drag) V.idleAt = performance.now();
    setRV(); V.render(ph * T, playing ? dt : 0); applyZoom(); overlay(); measure();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();

