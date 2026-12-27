// Демо 134a — редактор приседаний на фигуре 8.2.28 с исправленным пахом: три положения (верх / середина / низ), шея и голова раздельно, стопы, руки, время фаз; замеры и равновесие
const KN = ['Верх', 'Середина', 'Низ'], KS = [0, 0.5, 1];
const PK = [
  ['kn', 'Угол в колене (180° — нога прямая)', 40, 180],
  ['sh', 'Наклон голени вперёд', -10, 50],
  ['ln', 'Наклон корпуса вперёд (от вертикали)', -10, 80],
  ['pt', 'Таз: отклячить (+) / подкрутить (−)', -30, 30],
  ['nk', 'Шея: вниз (+) / вверх (−)', -40, 40],
  ['hh', 'Голова относительно шеи: вниз (+) / вверх (−)', -40, 40],
  ['a', 'Рука вперёд (0° — вниз, 90° — параллельно полу)', 0, 180],
  ['c', 'Рука в сторону (+) / внутрь (−)', -20, 90],
  ['el', 'Угол в локте (180° — прямая)', 30, 180],
];
const TP = [['Опускание', 0.3, 4], ['Пауза внизу', 0, 3], ['Подъём', 0.3, 4], ['Пауза наверху', 0, 3]];
const PS = [['w', 'Ширина постановки (между щиколотками)', 16, 70, ' см'], ['toe', 'Разворот носков', 0, 45, '°'], ['ko', 'Разведение коленей наружу', 0, 45, '°']];
let RV = null, DEF = null, ZOOM = 1, SKEL = true;
let mode = 'new', V, playing = true, speed = 1, t = 0.3, sel = -1, cam = 'orbit', last = 0, drag = null, tick = 0, feet = null;
const $ = id => document.getElementById(id);
const TT = () => mode === 'new' ? RV.T : SLTech.SQUAT.T, TOT = () => TT().reduce((a, c) => a + c, 0);
const sOf = tt => SLTech.cyc(TT(), tt);
const KT = () => { const T = TT(); return [T[0] + T[1] + T[2] + T[3] / 2, T[0] / 2, T[0] + T[1] / 2]; };   // время ключа в цикле: верх — пауза наверху, середина — на опускании, низ — пауза внизу
const fmt = v => Math.round(v);
const sgn = v => (fmt(v) > 0 ? '+' : '') + fmt(v);
function setRV() { self.__SQ = mode === 'new' ? RV : undefined; }
function solve() { SLTech.sqSolve(V.body, RV); }
const f1 = v => v.toFixed(1).replace('.', ',');
function stage(tt) { const T = TT(); let c = tt % TOT(); if (c < T[0]) return 'опускание'; if ((c -= T[0]) < T[1]) return 'пауза внизу'; if ((c -= T[1]) < T[2]) return 'подъём'; return 'пауза наверху'; }
function ui() {
  const k = sel >= 0 ? RV.keys[sel] : null;
  let h = `<div class="lb">Режим</div><div class="row">${[['new', 'Новый'], ['old', 'Как в приложении (8.2.28)']].map(m => `<button class="${mode === m[0] ? 'on' : ''}" onclick="setMode('${m[0]}')">${m[1]}</button>`).join('')}</div>`;
  h += `<div class="lb">Движение</div><div class="row"><button class="${playing ? '' : 'on'}" onclick="togglePlay()">${playing ? '❚❚ Пауза' : '▶ Запустить'}</button>${[1, 0.5, 0.25].map(s => `<button class="${speed === s ? 'on' : ''}" onclick="speed=${s};ui()">${String(s).replace('.', ',')}×</button>`).join('')}</div>`;
  h += `<div class="lb">Ключевое положение</div><div class="row">${[0, 1, 2].map(i => `<button class="${sel === i && !playing ? 'on' : ''}" onclick="selKey(${i})">${KN[i]}</button>`).join('')}</div>`;
  if (mode === 'new') {
    h += `<div class="sec">${!playing && k ? 'Правка: <b>' + KN[sel] + '</b>. Мышью можно тянуть жёлтые узлы: таз, шею, левый локоть и левую кисть.' : 'Поставьте паузу и выберите положение, чтобы править.'}</div>`;
    if (k && !playing) {
      h += `<div class="lb2">Ноги и корпус</div>`;
      for (const [n, lab] of PK.slice(0, 6)) h += stepRow(lab, (n === 'pt' || n === 'nk' || n === 'hh' ? sgn(k[n]) : fmt(k[n])) + '°', `adj('${n}',`);
      h += `<div class="lb2">Руки (правая — зеркально)</div>`;
      for (const [n, lab] of PK.slice(6)) h += stepRow(lab, (n === 'c' ? sgn(k[n]) : fmt(k[n])) + '°', `adj('${n}',`);
      h += `<div class="row" style="margin-top:8px"><button onclick="resetKey()">Сбросить положение «${KN[sel]}»</button></div>`;
    }
    h += `<div class="lb2">Стопы (общее для всего движения)</div>`;
    for (const [n, lab, , , u] of PS) h += stepRow(lab, fmt(RV.feet[n]) + u, `adjS('${n}',`);
    h += `<div class="lb2">Время фаз, с (общее для всего движения; цикл ${f1(TOT())} с)</div>`;
    TP.forEach(([lab], i) => { h += `<div class="lb">${lab}</div><div class="row">${[-0.5, -0.1].map(d => `<button onclick="adjT(${i},${d})">${f1(d)}</button>`).join('')}<span class="val">${f1(RV.T[i])} с</span>${[0.1, 0.5].map(d => `<button onclick="adjT(${i},${d})">+${f1(d)}</button>`).join('')}</div>`; });
    h += `<div class="row" style="margin-top:8px"><button onclick="resetAll()">Сбросить всё (значения 8.2.28)</button></div>`;
  }
  h += `<div class="lb">Ракурс</div><div class="row">${[['Объезд', 'orbit'], ['Сбоку', 'side'], ['Спереди', 'front'], ['3/4', 'q']].map(c => `<button class="${cam === c[1] ? 'on' : ''}" onclick="setCam('${c[1]}')">${c[0]}</button>`).join('')}</div>`;
  h += `<div class="lb">Вид</div><div class="row"><button onclick="zoomBy(1.25)">Ближе</button><button onclick="zoomBy(0.8)">Дальше</button><button onclick="ZOOM=1;SLTech.sqRefit();V.prep();ui()">Вся фигура в кадре</button></div>`;
  h += `<div class="row" style="margin-top:5px"><button class="${SKEL ? 'on' : ''}" onclick="toggleSkel()">Скелет: ${SKEL ? 'вкл' : 'выкл'}</button></div>`;
  h += `<div id="meas"></div>`;
  if (mode === 'new') h += `<div class="row" style="margin-top:8px"><button onclick="copyBuild()">Скопировать сборку</button></div><textarea id="bs" readonly></textarea>`;
  $('ui').innerHTML = h; phLab(); if ($('bs')) $('bs').value = buildStr();
}
function stepRow(lab, val, fn) {
  return `<div class="lb">${lab}</div><div class="row">${[-5, -1].map(d => `<button onclick="${fn}${d})">${d}</button>`).join('')}<span class="val">${val}</span>${[1, 5].map(d => `<button onclick="${fn}${d})">+${d}</button>`).join('')}</div>`;
}
function clampK(k) { for (const [n, , lo, hi] of PK) k[n] = Math.max(lo, Math.min(hi, k[n])); }
function adj(n, d) { if (playing || sel < 0) return; const k = RV.keys[sel]; k[n] = Math.round(k[n]) + d; clampK(k); solve(); ui(); }
function adjS(n, d) { const L = PS.find(x => x[0] === n); RV.feet[n] = Math.max(L[2], Math.min(L[3], Math.round(RV.feet[n]) + d)); feet = null; solve(); ui(); }
function adjT(i, d) { const c = (t % TOT()) / TOT(); RV.T[i] = Math.max(TP[i][1], Math.min(TP[i][2], Math.round((RV.T[i] + d) * 10) / 10)); t = c * TOT(); if (!playing && sel >= 0) t = keyTime(sel); SLTech.sqRefit(); V.prep(); ui(); }
function resetKey() { if (sel < 0) return; RV.keys[sel] = Object.assign({}, DEF.keys[sel]); solve(); ui(); }
function resetAll() { RV.keys = DEF.keys.map(k => Object.assign({}, k)); RV.feet = Object.assign({}, DEF.feet); RV.T = DEF.T.slice(); feet = null; solve(); SLTech.sqRefit(); V.prep(); ui(); }
function setMode(m) { const c = (t % TOT()) / TOT(); mode = m; setRV(); feet = null; t = c * TOT(); SLTech.sqRefit(); V.prep(); ui(); }
function nearestKey() { const s = sOf(t); let b = 0, bd = 9; KS.forEach((v, i) => { if (Math.abs(v - s) < bd) { bd = Math.abs(v - s); b = i; } }); return b; }
function keyTime(i) { const K = KT(); if (i !== 1) return K[i]; const T = TT(), up = T[0] + T[1] + T[2] / 2, c = t % TOT(); return Math.abs(c - up) < Math.abs(c - K[1]) ? up : K[1]; }
function togglePlay() { playing = !playing; if (!playing) { sel = nearestKey(); t = keyTime(sel); } ui(); }
function selKey(i) { sel = i; playing = false; t = keyTime(i); ui(); }
function phLab() { const s = $('phs'); if (!s) return; s.value = Math.round((t % TOT()) / TOT() * 1000); $('phl').textContent = 'Фаза цикла: ' + fmt((t % TOT()) / TOT() * 100) + '% · ' + stage(t); }
function setPhase(v) {
  const was = [playing, sel]; t = v * TOT(); playing = false; const s = sOf(t);
  sel = KS.findIndex(x => Math.abs(x - s) < 0.01);
  if (was[0] !== playing || was[1] !== sel) ui(); else phLab();
}
function setCam(c) { cam = c; if (c === 'side') { V.az = -90; V.el = 6; } if (c === 'front') { V.az = 0; V.el = 6; } if (c === 'q') { V.az = -35; V.el = 12; } V.idleAt = c === 'orbit' ? -1e9 : performance.now(); ui(); }
function buildStr() {
  const n = v => String(fmt(v));
  return 'Сборка 134a — ' + [0, 1, 2].map(i => { const k = RV.keys[i]; return `${KN[i]}: колено ${n(k.kn)}°, голень ${n(k.sh)}°, корпус ${n(k.ln)}°, таз ${n(k.pt)}°, шея ${n(k.nk)}°, голова ${n(k.hh)}°, рука вперёд ${n(k.a)}°, в сторону ${n(k.c)}°, локоть ${n(k.el)}°`; }).join('; ')
    + `; стопы: ширина ${n(RV.feet.w)} см, носки ${n(RV.feet.toe)}°, колени наружу ${n(RV.feet.ko)}°; время: опускание ${f1(RV.T[0])} с, пауза внизу ${f1(RV.T[1])} с, подъём ${f1(RV.T[2])} с, пауза наверху ${f1(RV.T[3])} с`;
}
function copyBuild() {
  const s = buildStr(), ta = $('bs'); ta.value = s;
  const ok = () => { const b = $('cpok'); b.textContent = 'Сборка скопирована.'; b.style.opacity = 1; setTimeout(() => b.style.opacity = 0, 1800); };
  const fb = () => { ta.focus(); ta.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) {} $('cpok').textContent = 'Строка выделена — скопируйте её вручную (Ctrl+C).'; $('cpok').style.opacity = 1; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(ok, fb); else fb();
}
// ---------- замеры ----------
function feetPrep() {   // пятка и носок (по сетке стоп), ось левой стопы
  const m = V.scene.children.find(o => o.isSkinnedMesh), g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = m.skeleton.bones;
  const ok = new Set(['foot.L', 'toes.L', 'foot.R', 'toes.R']), idx = [];
  for (let i = 0; i < si.count; i++) { const n = bones[si.getX(i)].name; if (ok.has(n) && sw.getX(i) > 0.5) idx.push([i, n.endsWith('L')]); }
  feet = { m, idx, key: null };
}
function feetMeasure() {
  const key = mode + JSON.stringify(mode === 'new' ? [RV.feet.w, RV.feet.toe, RV.feet.ko] : 0);
  if (feet.key === key) return feet;
  const v = new THREE.Vector3(), B = V.body, A = B.wp('foot.L'), toe = mode === 'new' ? RV.feet.toe : SLTech.SQ_FEET.toe, u = new THREE.Vector3(Math.sin(toe * Math.PI / 180), 0, Math.cos(toe * Math.PI / 180));
  let zmin = 9, zmax = -9, tip = -9;
  for (const [i, L] of feet.idx) { feet.m.getVertexPosition(i, v); zmin = Math.min(zmin, v.z); zmax = Math.max(zmax, v.z); if (L) tip = Math.max(tip, v.clone().sub(A).dot(u)); }
  Object.assign(feet, { key, zmin, zmax, tip, u });
  return feet;
}
const SEG = [   // доли массы тела (Винтер) и центр сегмента
  [0.081, B => { const H = B.wp('head'), N = B.wp('neck01'); return H.clone().addScaledVector(H.clone().sub(N).normalize(), 0.09); }],
  [0.497, B => B.wp('upperleg01.L').add(B.wp('upperleg01.R')).multiplyScalar(0.5).lerp(B.wp('upperarm01.L').add(B.wp('upperarm01.R')).multiplyScalar(0.5), 0.5)],
];
for (const s of ['L', 'R']) SEG.push(
  [0.028, B => B.wp('upperarm01.' + s).lerp(B.wp('lowerarm01.' + s), 0.436)],
  [0.016, B => B.wp('lowerarm01.' + s).lerp(B.wp('wrist.' + s), 0.43)],
  [0.006, B => { const W = B.wp('wrist.' + s); return W.clone().addScaledVector(W.clone().sub(B.wp('lowerarm01.' + s)).normalize(), 0.05); }],
  [0.100, B => B.wp('upperleg01.' + s).lerp(B.wp('lowerleg01.' + s), 0.433)],
  [0.0465, B => B.wp('lowerleg01.' + s).lerp(B.wp('foot.' + s), 0.433)],
  [0.0145, B => B.wp('foot.' + s).lerp(B.wp('toes.' + s), 0.5)]);
function com(B) { const c = new THREE.Vector3(); for (const [w, f] of SEG) c.addScaledVector(f(B), w); return c; }
const ang = (a, o, c) => Math.acos(Math.max(-1, Math.min(1, a.clone().sub(o).normalize().dot(c.clone().sub(o).normalize())))) * 180 / Math.PI;
let MS = null;
function measure() {
  if (!feet) feetPrep();
  const B = V.body, NS = SLTech, F = feetMeasure();
  const H = NS.sqHipC(B), N = B.wp('neck01'), HL = B.wp('upperleg01.L'), K = B.wp('lowerleg01.L'), A = B.wp('foot.L');
  const kn = NS.sqKnee(B), sh = NS.sqShin(B), ln = NS.sqLean(B), hip = ang(N.clone().sub(H).add(HL), HL, K);
  const C = com(B), pc = (C.z - F.zmin) / (F.zmax - F.zmin) * 100, ka = K.clone().sub(A).dot(F.u) - F.tip, hk = (HL.y - K.y) * 100;
  MS = { C, pc, F };
  const d = ln - sh;
  let h = `<div class="m">Левая нога, ${stage(t)}:</div>`;
  h += `<div class="m">Угол в колене <b>${fmt(kn)}°</b>, в тазобедренном <b>${fmt(hip)}°</b></div>`;
  h += `<div class="m">Корпус ${fmt(ln)}°, голень ${fmt(sh)}°: ${Math.abs(d) <= 3 ? 'параллельны' : d > 0 ? 'корпус наклонён сильнее голени на ' + fmt(d) + '°' : 'корпус наклонён слабее голени на ' + fmt(-d) + '°'}</div>`;
  h += `<div class="m">Колено (центр сустава) ${ka > 0 ? 'впереди кончика носка на ' + (ka * 100).toFixed(0) + ' см' : 'позади кончика носка на ' + (-ka * 100).toFixed(0) + ' см'}</div>`;
  h += `<div class="m">Тазобедренный сустав ${Math.abs(hk) < 1 ? 'на уровне колена' : hk > 0 ? 'выше колена на ' + hk.toFixed(0) + ' см' : 'ниже колена на ' + (-hk).toFixed(0) + ' см'}</div>`;
  h += `<div class="m">Равновесие: ${pc < 0 ? '<b class="w">вес за пяткой (' + (-pc / 100 * (F.zmax - F.zmin) * 100).toFixed(0) + ' см) — человек упал бы назад</b>' : pc > 100 ? '<b class="w">вес за носком — человек упал бы вперёд</b>' : 'вес над стопой — <b>' + fmt(pc) + '%</b> длины от пятки к носку'}</div>`;
  const el = $('meas'); if (el) el.innerHTML = h;
}
// ---------- скелет ----------
function proj(p) { const v = p.clone().project(V.cam), c = $('ov'); return [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight]; }
function zoomBy(k) { ZOOM = Math.max(0.6, Math.min(4, ZOOM * k)); ui(); }
function toggleSkel() { SKEL = !SKEL; const b = $('skb'); if (b) b.textContent = 'Скелет: ' + (SKEL ? 'вкл' : 'выкл'); const l = document.querySelector('.leg'); if (l) l.style.display = SKEL ? '' : 'none'; ui(); }
function applyZoom() {   // приближение — к середине таза
  if (Math.abs(ZOOM - 1) < 0.001) return;
  const c = V.cam, f = new THREE.Vector3(); c.getWorldDirection(f);
  const d0 = V.prep().orbit.dist, C = c.position.clone().addScaledVector(f, d0), H = SLTech.sqHipC(V.body);
  const tgt = C.lerp(H, Math.max(0, 1 - 1 / ZOOM)); c.position.copy(tgt).addScaledVector(f, -d0 / ZOOM); c.lookAt(tgt); c.updateMatrixWorld();
  V.renderer.render(V.scene, c);
}
const NODES = {};
function overlay() {
  const c = $('ov'), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  for (const k in NODES) delete NODES[k];
  if (!SKEL) return;
  const B = V.body, ed = mode === 'new';
  const line = (a, b, col, wd) => { const A = proj(a), Bp = proj(b); g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...A); g.lineTo(...Bp); g.stroke(); };
  const dot = (p, col, r) => { const A = proj(p); g.fillStyle = col; g.beginPath(); g.arc(A[0], A[1], r, 0, 7); g.fill(); g.strokeStyle = '#02060c'; g.lineWidth = 1.5; g.stroke(); return A; };
  const BL = 'rgba(140,200,255,.85)', YE = '#ffd77a';
  // опора и проекция центра масс
  if (MS) {
    const F = MS.F, y0 = 0.002, bad = MS.pc < 0 || MS.pc > 100;
    line(new THREE.Vector3(0, y0, F.zmin), new THREE.Vector3(0, y0, F.zmax), 'rgba(64,255,170,.8)', 3);
    const fl = MS.C.clone(); fl.y = y0; g.setLineDash([4, 4]); line(MS.C, fl, bad ? '#ff6b6b' : '#40ffaa', 1.5); g.setLineDash([]);
    dot(MS.C, bad ? '#ff6b6b' : '#40ffaa', 6); dot(fl, bad ? '#ff6b6b' : '#40ffaa', 3);
  }
  const H = SLTech.sqHipC(B), N = B.wp('neck01'), Hd = B.wp('head');
  line(B.wp('upperleg01.L'), B.wp('upperleg01.R'), BL, 2);
  line(H, B.wp('spine03'), BL, 2.5); line(B.wp('spine03'), N, BL, 2.5); line(N, Hd, BL, 2);
  line(B.wp('upperarm01.L'), B.wp('upperarm01.R'), BL, 2);
  for (const sd of ['R', 'L']) {
    const HL = B.wp('upperleg01.' + sd), K = B.wp('lowerleg01.' + sd), A = B.wp('foot.' + sd), T = B.wp('toes.' + sd);
    line(HL, K, BL, 2); line(K, A, BL, 2); line(A, T, BL, 2); dot(K, BL, 4); dot(A, BL, 3);
    const S = B.wp('upperarm01.' + sd), E = B.wp('lowerarm01.' + sd), W = B.wp('wrist.' + sd), hc = sd === 'L' && ed ? YE : BL;
    line(S, E, hc, sd === 'L' && ed ? 3 : 2); line(E, W, hc, sd === 'L' && ed ? 3 : 2); dot(S, BL, 3);
    const pe = dot(E, hc, sd === 'L' && ed ? 7 : 4), pw = dot(W, hc, sd === 'L' && ed ? 7 : 4);
    if (sd === 'L' && ed) { NODES.elbow = pe; NODES.wrist = pw; }
  }
  const ph = dot(H, ed ? YE : BL, ed ? 8 : 4), pn = dot(N, ed ? YE : BL, ed ? 7 : 4);
  if (ed) { NODES.hip = ph; NODES.neck = pn; }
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
    if (mode !== 'new' || !SKEL) return;
    const r = $('ov').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let which = null; for (const k of ['wrist', 'elbow', 'neck', 'hip']) { const P = NODES[k]; if (P && Math.hypot(P[0] - x, P[1] - y) < 16) { which = k; break; } }
    if (!which) return;
    e.stopPropagation(); e.preventDefault();
    if (playing) togglePlay(); if (sel < 0) { sel = nearestKey(); t = keyTime(sel); }
    drag = { which, id: e.pointerId }; try { host.setPointerCapture(e.pointerId); } catch (er) {}
  }, true);
  host.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; e.stopPropagation();
    const B = V.body, k = RV.keys[sel], NS = SLTech, D = RV.D[sel];
    if (drag.which === 'hip') {
      const P = rayPoint(e, NS.sqHipC(B)); if (!P) return;
      NS.sqBase(B, D.rr, D.pt, P.y, P.z); NS.sqLegs(B, 'L'); k.kn = NS.sqKnee(B); k.sh = NS.sqShin(B);
    } else if (drag.which === 'neck') {
      const H = NS.sqHipC(B), P = rayPoint(e, B.wp('neck01')); if (!P) return; k.ln = Math.atan2(P.z - H.z, P.y - H.y) * 180 / Math.PI;
    } else {
      const S = B.wp('upperarm01.L'), E = B.wp('lowerarm01.L');
      if (drag.which === 'elbow') { const P = rayPoint(e, E); if (!P) return; const d = P.sub(S).normalize(); k.c = Math.asin(Math.max(-1, Math.min(1, d.x))) * 180 / Math.PI; k.a = Math.atan2(d.z, -d.y) * 180 / Math.PI; if (k.a < 0) k.a += 360; if (k.a > 270) k.a -= 360; }
      else { const P = rayPoint(e, B.wp('wrist.L')); if (!P) return; const d1 = E.clone().sub(S).normalize(), d2 = P.sub(E).normalize(); k.el = 180 - Math.acos(Math.max(-1, Math.min(1, d1.dot(d2)))) * 180 / Math.PI; }
    }
    clampK(k); NS.sqSolve(B, RV); clearTimeout(hookDrag.t); hookDrag.t = setTimeout(ui, 60);
  }, true);
  const up = e => { if (drag && e.pointerId === drag.id) { e.stopPropagation(); drag = null; const k = RV.keys[sel]; for (const [n] of PK) k[n] = Math.round(k[n]); solve(); ui(); } };
  host.addEventListener('pointerup', up, true); host.addEventListener('pointercancel', up, true);
}
// ---------- цикл ----------
(async () => {
  await SLTech.loadModel(); V = new SLTech.View($('h'));
  DEF = { keys: SLTech.SQ_KEYS.map(k => Object.assign({}, k)), feet: Object.assign({}, SLTech.SQ_FEET), T: SLTech.SQUAT.T.slice() };
  RV = { keys: DEF.keys.map(k => Object.assign({}, k)), feet: Object.assign({}, DEF.feet), T: DEF.T.slice() };
  solve(); setRV();
  $('h').addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  V.set('squats', 'blue'); V.resize(); V.prep();
  new ResizeObserver(() => V.resize()).observe($('h')); hookDrag(); ui();
  const loop = now => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; tick++;
    if (playing) { t = (t + dt * speed) % TOT(); if (tick % 3 === 0) phLab(); }
    if ((cam !== 'orbit' || !playing) && !V.drag) V.idleAt = performance.now();
    setRV(); V.render(t, playing ? dt : 0); applyZoom();
    if (!playing || tick % 3 === 0) measure();
    overlay();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  self.__ready134 = true; self.__ready134a = true;
})();
