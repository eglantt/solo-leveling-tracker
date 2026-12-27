// Демо 135a — редактор подтягиваний: варианты (обычные / согнутые ноги / уголок), три положения (вис / середина / верх), хват; замеры
const KN = ['Вис', 'Середина', 'Верх'], KS = [0, 0.5, 1];
const VARS = [['norm', 'Обычные'], ['bent', 'Согнутые ноги'], ['lsit', 'Уголок']];
const PK = [
  ['lb', 'Наклон корпуса назад (ноги вперёд)', -10, 45, 'sg'],
  ['bz', 'Тело позади перекладины (плечи), см', -10, 30, 'cm'],
  ['hd', 'Голова относительно корпуса: вниз (+) / вверх (−)', -40, 40, 'sg'],
  ['hf', 'Бедро вперёд (от линии корпуса)', -20, 100, 'sg'],
  ['kn', 'Угол в колене (180° — нога прямая)', 30, 180, ''],
  ['ft', 'Сгиб в голеностопе: носок вниз (+) / на себя (−); 0° — стопа под прямым углом к голени', 70, 170, 'af'],
  ['fr', 'Разворот стопы: носок наружу (+) / внутрь (−)', -40, 40, 'sg'],
  ['fi', 'Стопа на ребро: подошва наружу (+) / внутрь (−)', -30, 30, 'sg'],
  ['kg', 'Расстояние между коленями (центры суставов), см', 4, 40, 'cm'],
  ['ag', 'Расстояние между стопами (центры щиколоток), см', 4, 50, 'cm'],
  ['ew', 'Локти: в стороны (0°) / вперёд (90°)', -20, 90, ''],
];
const PG2 = [['gw', 'Расстояние между кистями (центры запястий), см', 30, 110]];
let PRE = {}, RVS = {}, RV = null, VAR = 'norm', ZOOM = 1, ZT = 'hip', SKEL = true;
let mode = 'new', V, playing = true, speed = 1, t = 0.3, sel = -1, cam = 'orbit', last = 0, drag = null, tick = 0, msh = null, prepKey = '';
const $ = id => document.getElementById(id);
const TT = () => SLTech.PULL.T, TOT = () => TT().reduce((a, c) => a + c, 0);
const sOf = tt => SLTech.cyc(TT(), tt);
const fmt = v => Math.round(v);
const sgn = v => (fmt(v) > 0 ? '+' : '') + fmt(v);
function KT(i) { const T = TT(); return i === 0 ? T[0] + T[1] + T[2] + T[3] / 2 : i === 2 ? T[0] + T[1] / 2 : T[0] / 2; }
function setRV() { self.__PU = mode === 'new' ? RV : undefined; }
function stage(tt) { const T = TT(); let c = tt % TOT(); if (c < T[0]) return 'подъём'; if ((c -= T[0]) < T[1]) return 'пауза вверху'; if ((c -= T[1]) < T[2]) return 'опускание'; return 'пауза в висе'; }
function ui() {
  const k = sel >= 0 && mode === 'new' ? RV.keys[sel] : null;
  let h = `<div class="lb">Режим</div><div class="row">${[['new', 'Редактор'], ['old', 'Как в приложении (8.2.27)']].map(m => `<button class="${mode === m[0] ? 'on' : ''}" onclick="setMode('${m[0]}')">${m[1]}</button>`).join('')}</div>`;
  if (mode === 'new') h += `<div class="lb">Вариант</div><div class="row">${VARS.map(v => `<button class="${VAR === v[0] ? 'on' : ''}" onclick="setVar('${v[0]}')">${v[1]}</button>`).join('')}</div>`;
  h += `<div class="lb">Движение</div><div class="row"><button class="${playing ? '' : 'on'}" onclick="togglePlay()">${playing ? '❚❚ Пауза' : '▶ Запустить'}</button>${[1, 0.5, 0.25].map(s => `<button class="${speed === s ? 'on' : ''}" onclick="speed=${s};ui()">${String(s).replace('.', ',')}×</button>`).join('')}</div>`;
  h += `<div class="lb">Ключевое положение</div><div class="row">${[0, 1, 2].map(i => `<button class="${sel === i && !playing ? 'on' : ''}" onclick="selKey(${i})">${KN[i]}</button>`).join('')}</div>`;
  if (mode === 'new') {
    h += `<div class="sec">${!playing && k ? 'Правка: <b>' + VARS.find(v => v[0] === VAR)[1] + ' · ' + KN[sel] + '</b>. Мышью можно тянуть жёлтые узлы: левое колено (бедро), левую щиколотку (колено), левый носок (голеностоп), левый локоть.' : 'Поставьте паузу и выберите положение, чтобы править.'}</div>`;
    if (k && !playing) {
      h += `<div class="lb2">Корпус и голова</div>`;
      for (const r of PK.slice(0, 3)) h += prow(r, k, 'adj');
      h += `<div class="lb2">Ноги (правая — зеркально)</div>`;
      for (const r of PK.slice(3, 10)) h += prow(r, k, 'adj');
      h += `<div class="lb2">Руки</div>`;
      h += prow(PK[10], k, 'adj');
      h += `<div class="row" style="margin-top:8px"><button onclick="resetKey()">Сбросить положение «${KN[sel]}»</button></div>`;
    }
    h += `<div class="lb2">Общее для всего движения</div>`;
    for (const r of PG2) h += prow(r, RV, 'adjG');
    h += `<div class="row" style="margin-top:6px"><button class="${RV.cx ? 'on' : ''}" onclick="toggleCx()">Скрещённые голени (левая позади): ${RV.cx ? 'да' : 'нет'}</button></div>`;
    h += `<div class="row" style="margin-top:8px"><button onclick="resetAll()">Сбросить вариант «${VARS.find(v => v[0] === VAR)[1]}»</button></div>`;
  }
  h += `<div class="lb">Ракурс</div><div class="row">${[['Объезд', 'orbit'], ['Сбоку', 'side'], ['Спереди', 'front'], ['Сзади', 'back'], ['3/4', 'q']].map(c => `<button class="${cam === c[1] ? 'on' : ''}" onclick="setCam('${c[1]}')">${c[0]}</button>`).join('')}</div>`;
  h += `<div class="lb">Вид</div><div class="row"><button onclick="zoomBy(1.25)">Ближе</button><button onclick="zoomBy(0.8)">Дальше</button><button onclick="ZOOM=1;ZT='hip';prepKey='';ui()">Вся фигура в кадре</button></div><div class="row" style="margin-top:5px"><button class="${ZT === 'feet' ? 'on' : ''}" onclick="ZOOM=3.2;ZT='feet';ui()">Стопы крупно</button></div>`;
  h += `<div class="row" style="margin-top:5px"><button class="${SKEL ? 'on' : ''}" onclick="toggleSkel()">Скелет: ${SKEL ? 'вкл' : 'выкл'}</button></div>`;
  h += `<div id="meas"></div>`;
  if (mode === 'new') h += `<div class="row" style="margin-top:8px"><button onclick="copyBuild()">Скопировать сборку</button></div><textarea id="bs" readonly></textarea>`;
  $('ui').innerHTML = h; phLab(); if ($('bs')) $('bs').value = buildStr();
}
function vstr(r, v) { return (r[4] === 'sg' ? sgn(v) : r[4] === 'af' ? sgn(v - 90) : fmt(v)) + (r[4] === 'cm' || r[0] === 'gw' ? ' см' : '°'); }
function prow(r, o, fn) {
  return `<div class="lb">${r[1]}</div><div class="row">${[-5, -1].map(d => `<button onclick="${fn}('${r[0]}',${d})">${d}</button>`).join('')}<span class="val">${vstr(r, o[r[0]])}</span>${[1, 5].map(d => `<button onclick="${fn}('${r[0]}',${d})">+${d}</button>`).join('')}</div>`;
}
function clampK(k) { for (const [n, , lo, hi] of PK) k[n] = Math.max(lo, Math.min(hi, k[n])); }
function adj(n, d) { if (playing || sel < 0) return; const k = RV.keys[sel]; k[n] = Math.round(k[n]) + d; clampK(k); ui(); }
function adjG(n, d) { const L = PG2.find(x => x[0] === n); RV[n] = Math.max(L[2], Math.min(L[3], Math.round(RV[n]) + d)); regrip(); ui(); }
function regrip() { setRV(); SLTech.pullHandsInit(V.body); prepKey = ''; }
function toggleCx() { RV.cx = !RV.cx; ui(); }
const cloneR = R => ({ keys: R.keys.map(k => Object.assign({}, k)), gw: R.gw, cx: R.cx });
function resetKey() { if (sel < 0) return; RV.keys[sel] = Object.assign({}, PRE[VAR].keys[sel]); ui(); }
function resetAll() { const g = RV.gw; RVS[VAR] = RV = cloneR(PRE[VAR]); if (g !== RV.gw) regrip(); ui(); }
function setVar(v) { const g = RV.gw; VAR = v; RV = RVS[v]; if (g !== RV.gw) regrip(); else prepKey = ''; ui(); }
function setMode(m) { const was = mode; mode = m; if (m === 'old' || was === 'old') { setRV(); SLTech.pullHandsInit(V.body); prepKey = ''; } else setRV(); ui(); }
function nearestKey() { const s = sOf(t); let b = 0, bd = 9; KS.forEach((v, i) => { if (Math.abs(v - s) < bd) { bd = Math.abs(v - s); b = i; } }); return b; }
function keyTime(i) { if (i !== 1) return KT(i); const T = TT(), dn = T[0] + T[1] + T[2] / 2, c = t % TOT(); return Math.abs(c - dn) < Math.abs(c - KT(1)) ? dn : KT(1); }
function togglePlay() { playing = !playing; if (!playing) { sel = nearestKey(); t = keyTime(sel); } ui(); }
function selKey(i) { sel = i; playing = false; t = keyTime(i); ui(); }
function phLab() { const s = $('phs'); if (!s) return; s.value = Math.round((t % TOT()) / TOT() * 1000); $('phl').textContent = 'Фаза цикла: ' + fmt((t % TOT()) / TOT() * 100) + '% · ' + stage(t); }
function setPhase(v) {
  const was = [playing, sel]; t = v * TOT(); playing = false; const s = sOf(t);
  sel = KS.findIndex(x => Math.abs(x - s) < 0.01);
  if (was[0] !== playing || was[1] !== sel) ui(); else phLab();
}
function setCam(c) { cam = c; const A = { side: [-90, 6], front: [0, 6], back: [180, 6], q: [-35, 12] }[c]; if (A) { V.az = A[0]; V.el = A[1]; } V.idleAt = c === 'orbit' ? -1e9 : performance.now(); ui(); }
function buildStr() {
  const n = v => String(fmt(v)), sg = v => (fmt(v) > 0 ? '+' : '') + fmt(v);
  return 'Сборка 135a (' + VARS.find(v => v[0] === VAR)[1] + ') — ' + [0, 1, 2].map(i => { const k = RV.keys[i];
    return `${KN[i]}: корпус ${n(k.lb)}°, тело позади ${n(k.bz)} см, голова ${n(k.hd)}°, бедро ${n(k.hf)}°, колено ${n(k.kn)}°, голеностоп ${sg(k.ft - 90)}°, разворот стопы ${sg(k.fr)}°, на ребро ${sg(k.fi)}°, колени ${n(k.kg)} см, стопы ${n(k.ag)} см, локти ${n(k.ew)}°`; }).join('; ')
    + `; хват ${n(RV.gw)} см; скрещённые голени: ${RV.cx ? 'да' : 'нет'}`;
}
function copyBuild() {
  const s = buildStr(), ta = $('bs'); ta.value = s;
  const ok = () => { const b = $('cpok'); b.textContent = 'Сборка скопирована.'; b.style.opacity = 1; setTimeout(() => b.style.opacity = 0, 1800); };
  const fb = () => { ta.focus(); ta.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) {} $('cpok').textContent = 'Строка выделена — скопируйте её вручную (Ctrl+C).'; $('cpok').style.opacity = 1; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(ok, fb); else fb();
}
// ---------- замеры по сетке ----------
function meshPrep() {
  const m = V.scene.children.find(o => o.isSkinnedMesh), g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = m.skeleton.bones;
  const foot = [], butt = [], head = [], calf = [];
  const FT = new Set(['foot.L', 'foot.R']), BT = new Set(['pelvis.L', 'pelvis.R', 'root', 'spine05', 'upperleg01.L', 'upperleg01.R']);
  for (let i = 0; i < si.count; i++) { const n = bones[si.getX(i)].name, w = sw.getX(i); if (w < 0.5) continue; if (FT.has(n)) foot.push(i); else if (BT.has(n)) butt.push(i); else if (n === 'head') head.push(i); else if (n === 'lowerleg01.L' || n === 'lowerleg02.L') calf.push(i); }
  msh = { m, foot, butt, head, calf };
}
function measure() {
  if (!msh) meshPrep();
  const B = V.body, NS = SLTech, M = NS.puMeasureBones(B), v = new THREE.Vector3(), mm = msh.m;
  // пятка: насколько кожа стопы выступает назад от оси голени (колено — щиколотка), в плоскости сбоку
  const K = B.wp('lowerleg01.L'), A = B.wp('foot.L'), sh = A.clone().sub(K); sh.x = 0; sh.normalize();
  const bk = new THREE.Vector3(0, -sh.z, sh.y);   // назад от голени (перпендикуляр в плоскости сбоку)
  let heel = -9; for (const i of msh.foot) { mm.getVertexPosition(i, v); if (v.x < 0) continue; heel = Math.max(heel, v.clone().sub(A).dot(bk)); }
  let calf = -9; for (const i of msh.calf) { mm.getVertexPosition(i, v); if (v.x < 0) continue; calf = Math.max(calf, v.clone().sub(A).dot(bk)); }
  const Hd = B.wp('head'), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(B.wq('head')); let chin = 9;
  for (const i of msh.head) { mm.getVertexPosition(i, v); if (v.clone().sub(Hd).dot(fw) > 0.03) chin = Math.min(chin, v.y); }
  const BAR = NS.BAR, cb = (chin - (BAR.y + BAR.r)) * 100;
  let h = `<div class="m">${stage(t)}, левая сторона:</div>`;
  h += `<div class="m">Пятка выступает назад от оси голени на <b>${(heel * 100).toFixed(1)} см</b> (икра — на ${(calf * 100).toFixed(1)} см)</div>`;
  h += `<div class="m">Сгиб в голеностопе <b>${sgn(M.ft - 90)}°</b> (угол голень — стопа ${fmt(M.ft)}°) · разворот стопы <b>${sgn(M.fr)}°</b> · в колене <b>${fmt(M.kn)}°</b></div>`;
  h += `<div class="m">Угол корпус — бедро <b>${fmt(M.hip)}°</b> · щиколотка ${M.ah >= 0 ? 'выше' : 'ниже'} тазобедренного на <b>${Math.abs(M.ah).toFixed(0)} см</b></div>`;
  h += `<div class="m">Между коленями <b>${fmt(M.kg)} см</b> · ${mode === 'new' && RV.cx ? 'голени <b>скрещены</b>' : 'между стопами <b>' + fmt(M.ag) + ' см</b>'} (центры суставов)</div>`;
  h += `<div class="m">Между кистями <b>${fmt(M.gw)} см</b> · угол в локте <b>${fmt(M.el)}°</b> · локоть <b>${Math.abs(M.ew) < 3 ? 'строго в сторону' : M.ew > 0 ? 'вперёд на ' + fmt(M.ew) + '°' : 'назад на ' + fmt(-M.ew) + '°'}</b> от направления «в сторону»</div>`;
  h += `<div class="m">Подбородок ${cb >= 0 ? '<b>выше</b>' : 'ниже'} верха перекладины на <b>${Math.abs(cb).toFixed(0)} см</b></div>`;
  const el = $('meas'); if (el) el.innerHTML = h;
}
// ---------- скелет ----------
function proj(p) { const v = p.clone().project(V.cam), c = $('ov'); return [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight]; }
function zoomBy(k) { ZOOM = Math.max(0.6, Math.min(5, ZOOM * k)); ui(); }
function toggleSkel() { SKEL = !SKEL; const b = $('skb'); if (b) b.textContent = 'Скелет: ' + (SKEL ? 'вкл' : 'выкл'); const l = document.querySelector('.leg'); if (l) l.style.display = SKEL ? '' : 'none'; ui(); }
function applyZoom() {   // приближение — к середине таза
  if (Math.abs(ZOOM - 1) < 0.001) return;
  const c = V.cam, f = new THREE.Vector3(); c.getWorldDirection(f);
  const d0 = V.prep().orbit.dist, C = c.position.clone().addScaledVector(f, d0), H = ZT === 'feet' ? V.body.wp('foot.L').add(V.body.wp('foot.R')).multiplyScalar(0.5) : SLTech.puHipC(V.body);
  const tgt = C.lerp(H, ZT === 'feet' ? 1 : Math.max(0, 1 - 1 / ZOOM)); c.position.copy(tgt).addScaledVector(f, -d0 / ZOOM); c.lookAt(tgt); c.updateMatrixWorld();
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
  const H = SLTech.puHipC(B), N = B.wp('neck01'), Hd = B.wp('head');
  line(B.wp('upperleg01.L'), B.wp('upperleg01.R'), BL, 2);
  line(H, B.wp('spine03'), BL, 2.5); line(B.wp('spine03'), N, BL, 2.5); line(N, Hd, BL, 2);
  line(B.wp('upperarm01.L'), B.wp('upperarm01.R'), BL, 2);
  dot(H, BL, 4);
  for (const sd of ['R', 'L']) {
    const L = sd === 'L' && ed, HL = B.wp('upperleg01.' + sd), K = B.wp('lowerleg01.' + sd), A = B.wp('foot.' + sd), T = B.wp('toes.' + sd);
    line(HL, K, L ? YE : BL, L ? 3 : 2); line(K, A, L ? YE : BL, L ? 3 : 2); line(A, T, L ? YE : BL, L ? 3 : 2);
    const pk = dot(K, L ? YE : BL, L ? 7 : 4), pa = dot(A, L ? YE : BL, L ? 7 : 3), pt = dot(T, L ? YE : BL, L ? 6 : 3);
    const S = B.wp('upperarm01.' + sd), E = B.wp('lowerarm01.' + sd), W = B.wp('wrist.' + sd);
    line(S, E, L ? YE : BL, L ? 3 : 2); line(E, W, L ? YE : BL, L ? 3 : 2); dot(S, BL, 3); dot(W, BL, 4);
    const pe = dot(E, L ? YE : BL, L ? 7 : 4);
    if (L) { NODES.knee = pk; NODES.ankle = pa; NODES.toe = pt; NODES.elbow = pe; }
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
    if (mode !== 'new' || !SKEL) return;
    const r = $('ov').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let which = null; for (const k of ['toe', 'ankle', 'knee', 'elbow']) { const P = NODES[k]; if (P && Math.hypot(P[0] - x, P[1] - y) < 16) { which = k; break; } }
    if (!which) return;
    e.stopPropagation(); e.preventDefault();
    if (playing) togglePlay(); if (sel < 0) { sel = nearestKey(); t = keyTime(sel); }
    drag = { which, id: e.pointerId }; try { host.setPointerCapture(e.pointerId); } catch (er) {}
  }, true);
  host.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; e.stopPropagation();
    const B = V.body, k = RV.keys[sel], D = Math.PI / 180;
    if (drag.which === 'knee') {   // бедро вперёд: угол (тазобедренный → точка) от линии корпуса в плоскости сбоку
      const Hl = B.wp('upperleg01.L'), P = rayPoint(e, B.wp('lowerleg01.L')); if (!P) return;
      k.hf = Math.atan2(P.z - Hl.z, Hl.y - P.y) / D - k.lb;
    } else if (drag.which === 'ankle') {   // угол в колене
      const Hl = B.wp('upperleg01.L'), K = B.wp('lowerleg01.L'), P = rayPoint(e, B.wp('foot.L')); if (!P) return;
      const a1 = Math.atan2(K.z - Hl.z, Hl.y - K.y), a2 = Math.atan2(P.z - K.z, K.y - P.y); k.kn = 180 - (a1 - a2) / D;
    } else if (drag.which === 'toe') {   // сгиб в голеностопе: угол голень — (щиколотка → точка)
      const K = B.wp('lowerleg01.L'), A = B.wp('foot.L'), P = rayPoint(e, B.wp('toes.L')); if (!P) return;
      k.ft = Math.acos(Math.max(-1, Math.min(1, K.clone().sub(A).normalize().dot(P.sub(A).normalize())))) / D;
    } else {   // направление локтя
      const S = B.wp('upperarm01.L'), W = B.wp('wrist.L'), P = rayPoint(e, B.wp('lowerarm01.L')); if (!P) return;
      const sw = W.clone().sub(S).normalize(), off = P.clone().sub(S); off.addScaledVector(sw, -off.dot(sw)); k.ew = Math.atan2(off.z, Math.abs(off.x)) / D;
    }
    clampK(k); clearTimeout(hookDrag.t); hookDrag.t = setTimeout(ui, 60);
  }, true);
  const up = e => { if (drag && e.pointerId === drag.id) { e.stopPropagation(); drag = null; const k = RV.keys[sel]; for (const [n] of PK) k[n] = Math.round(k[n]); ui(); } };
  host.addEventListener('pointerup', up, true); host.addEventListener('pointercancel', up, true);
}
// ---------- варианты: стартовые значения ----------
function presets(d0) {
  const r = k => { const o = {}; for (const n in k) o[n] = Math.round(k[n]) || 0; return o; };
  const norm = { keys: d0.keys.map(r), gw: Math.round(d0.gw), cx: false };
  const bent = cloneR(norm); bent.keys.forEach(k => Object.assign(k, { hf: 25, kn: 90, ft: 120, kg: 14, ag: 12 })); bent.cx = true;
  const lsit = cloneR(norm); lsit.keys.forEach((k, i) => Object.assign(k, { lb: [10, 12, 14][i], hf: 90, kn: 175, ft: 140, kg: 10, ag: 8 }));
  return { norm, bent, lsit };
}
// ---------- цикл ----------
(async () => {
  await SLTech.loadModel(); V = new SLTech.View($('h'));
  self.__PU = undefined; PRE = presets(SLTech.puDefaults(V.body));
  for (const v in PRE) RVS[v] = cloneR(PRE[v]);
  RV = RVS[VAR]; setRV(); SLTech.pullHandsInit(V.body);
  $('h').addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  V.set('pullups', 'blue'); V.resize(); V.prep(); prepKey = 'x';
  new ResizeObserver(() => V.resize()).observe($('h')); hookDrag(); ui();
  const loop = now => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; tick++;
    if (playing) { t = (t + dt * speed) % TOT(); if (tick % 3 === 0) phLab(); }
    if ((cam !== 'orbit' || !playing) && !V.drag) V.idleAt = performance.now();
    setRV();
    if (!prepKey) { SLTech.puRefit(); V.prep(); prepKey = 'x'; }
    V.render(t, playing ? dt : 0); applyZoom();
    if (!playing || tick % 3 === 0) measure();
    overlay();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  self.__ready135 = true;
})();
