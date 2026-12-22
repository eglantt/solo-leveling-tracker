// Демо 132 — редактор позы кисти (кисти с пальцами из MakeHuman, CC0). Фигура, позы и вид — как в приложении (8.2.17).
// Упрощённые пальцы: четыре пальца сгибаются вместе (одинаковые углы в трёх суставах + развод), большой палец — отдельно.
(function () {
'use strict';
const THREE = self.THREE, NS = self.SLTech, D2R = Math.PI / 180;
const $ = id => document.getElementById(id);
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const Qa = (ax, deg) => new THREE.Quaternion().setFromAxisAngle(ax, deg * D2R);
const SIDES = ['L', 'R'];
const EXN = { pushups: 'Отжимания', squats: 'Приседания', pullups: 'Подтягивания', press: 'Пресс', steps: 'Бег' };

// ---------- модель: прежняя + кисти с пальцами ----------
const ub = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
function mergeHands() {
  const D = NS.data(), H = self.SL_HANDS, n0 = D.bones.length, idx = {};
  D.bones.forEach((b, i) => { idx[b.n] = i; });
  H.bones.forEach((b, i) => { idx[b.n] = n0 + i; });
  for (const b of H.bones) D.bones.push({ n: b.n, p: idx[b.p], h: b.h, t: b.t });
  const bb = H.body; D.bf = { pos: Float32Array.from(ub(bb.pos, Int16Array), v => v / 10000), idx: ub(bb.idx, Uint16Array), si: ub(bb.si, Uint8Array), sw: ub(bb.sw, Uint8Array) };
  D.hf = { pos: Float32Array.from(ub(H.pos, Int16Array), v => v / 10000), idx: ub(H.idx, Uint16Array), si: ub(H.si, Uint8Array), sw: ub(H.sw, Uint8Array) };
}
function geo(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(m.sw, 4, true));
  g.computeVertexNormals(); return g;
}

// ---------- параметры кисти ----------
// группы: [ключ, подпись, мин, макс, единица]
const PG = [
  ['Запястье', [['wf', 'Сгиб кисти: к ладони (+) / назад (−)', -80, 80], ['wd', 'Отклонение: к мизинцу (+) / к большому (−)', -30, 40], ['wt', 'Поворот предплечья', -90, 90]]],
  ['Четыре пальца (вместе)', [['f1', 'Сгиб у основания', -20, 100], ['f2', 'Сгиб в среднем суставе', 0, 110], ['f3', 'Сгиб в кончиках', -5, 90], ['fs', 'Развод пальцев', -20, 25], ['ki', 'Указательный: сгиб в двух дальних суставах, % от общего', 40, 130, '%'], ['kp', 'Мизинец: сгиб в двух дальних суставах, % от общего', 40, 130, '%']]],
  ['Большой палец', [['ta', 'Отведение от ладони вбок', -20, 70], ['to', 'К ладони (противопоставление)', -40, 90], ['tr', 'Поворот вокруг своей оси (подушечкой к пальцам +)', -60, 60], ['t1', 'Сгиб у основания', -20, 60], ['t2', 'Сгиб в среднем суставе', -10, 80], ['t3', 'Сгиб в кончике', -10, 80]]],
];
const PP = [['Положение запястья (пресс)', [['px', 'Вбок: влево (+) / вправо (−)', -10, 10, 'см'], ['py', 'Вверх (+) / вниз (−)', -10, 10, 'см'], ['pz', 'Назад от затылка (+) / к затылку (−)', -6, 8, 'см']]]];
const PU = [['Отжимания: кисть на полу', [['hy', 'Запястье выше (+) / ниже (−)', -20, 20, 'мм']]]];
const PB = [['Хват (подтягивания)', [['gy', 'Основания пальцев выше (+) / ниже (−) верха перекладины', -30, 30, 'мм'], ['gz', 'Кисть: от перекладины (+) / к перекладине (−)', -20, 40, 'мм']]]];
const ALLP = [].concat(...PG.map(g => g[1]), ...PP.map(g => g[1]), ...PB.map(g => g[1]), ...PU.map(g => g[1]));
const P0 = () => ({ ki: 100, kp: 100, tr: 0, hy: 0, gy: 0, gz: 0, wf: 0, wd: 0, wt: 0, f1: 0, f2: 0, f3: 0, fs: 0, ta: 0, to: 0, t1: 0, t2: 0, t3: 0, px: 0, py: 0, pz: 0 });
const mk = (o) => Object.assign(P0(), o);
// начальные позы (от них пользователь настраивает)
const DEF = {
  pushups: { link: true, keys: [{ p: 0, L: mk({ hy: 10, wf: 10, wd: -12, f1: -15, f2: 2, f3: 12, fs: 0, ta: 9, to: -30, t1: 0, t2: 5, t3: 5 }) }] },
  squats: { link: true, keys: [{ p: 0, L: mk({ wf: -10, f1: 0, f2: 4, f3: 4, fs: -8, ta: 5, to: 15, t1: 5, t2: 10, t3: 10 }) }] },
  pullups: { link: true, keys: [{ p: 0, L: mk({ gy: 5, gz: 0, f1: 50, f2: 55, f3: 20, fs: -8, ki: 70, kp: 55, ta: 57, to: 58, tr: -24, t1: -4, t2: 60, t3: 80 }) }] },
  press: { link: false, keys: [{ p: 0, L: mk({ f1: 4, f2: 4, f3: 4, fs: -8, ta: 0, to: 10, t1: 0, t2: 5, t3: 5 }), R: mk({ f1: 6, f2: 6, f3: 6, fs: -8, ta: 0, to: 10, t1: 0, t2: 5, t3: 5 }) }] },
  steps: { link: true, keys: [{ p: 0, L: mk({ f1: 70, f2: 85, f3: 45, fs: -8, ta: 0, to: 35, t1: 20, t2: 30, t3: 25 }) }] },
};
const ST = JSON.parse(JSON.stringify(DEF));
const sideP = (k, s) => (ST[ex].link || s === 'L' || !k.R) ? k.L : k.R;
function crPer(ks, vs, p) {   // замкнутая кривая Катмулла–Рома (как у рук при беге)
  const n = ks.length; if (n === 1) return vs[0];
  let i = n - 1; for (let j = 0; j < n; j++) if (p >= ks[j]) i = j;
  const k0 = ks[i], k1 = i + 1 < n ? ks[i + 1] : ks[0] + 1, u = ((p < k0 ? p + 1 : p) - k0) / (k1 - k0);
  const P0_ = vs[(i - 1 + n) % n], P1 = vs[i], P2 = vs[(i + 1) % n], P3 = vs[(i + 2) % n];
  return 0.5 * (2 * P1 + (-P0_ + P2) * u + (2 * P0_ - 5 * P1 + 4 * P2 - P3) * u * u + (-P0_ + 3 * P1 - 3 * P2 + P3) * u * u * u);
}
function paramsAt(s, p) {
  const keys = ST[ex].keys.slice().sort((a, b) => a.p - b.p), out = {};
  for (const [n] of ALLP) out[n] = crPer(keys.map(k => k.p), keys.map(k => sideP(k, s)[n]), p);
  return out;
}

// ---------- кисть: оси покоя и применение ----------
let RIG = null;
function rigPrep(B) {
  RIG = {};
  for (const s of SIDES) {
    const r = B.handRest[s], vol = r.vol.clone(), dir = r.dir.clone(), bd = n => B.T(n).sub(B.H(n)).normalize();
    const ax = n => new THREE.Vector3().crossVectors(bd(n), vol).normalize();
    const R = { vol, dir, cAx: r.cAx.clone(), f: [], t: {} };
    for (let f = 2; f <= 5; f++) R.f.push([1, 2, 3].map(k => ({ n: `h.finger${f}-${k}.${s}`, ax: ax(`h.finger${f}-${k}.${s}`) })));
    // большой палец: ось сгиба своя — палец повёрнут к остальным; угол подбирается так, чтобы при сгибе
    // кончик шёл через ладонь к основанию мизинца (как у настоящего пальца), а не в сторону тыла / вбок
    const tH = B.H(`h.finger1-2.${s}`), tT = B.T(`h.finger1-3.${s}`), m5 = B.H(`h.finger5-1.${s}`), d2 = bd(`h.finger1-2.${s}`);
    let best = -2, phi = 0;
    for (let a = -180; a < 180; a += 1) {
      const axr = ax(`h.finger1-2.${s}`).applyAxisAngle(d2, a * Math.PI / 180);
      const v = tT.clone().sub(tH), w = v.clone().applyAxisAngle(axr, 60 * Math.PI / 180), mv = w.clone().sub(v).normalize();
      const c = mv.dot(m5.clone().sub(tT).normalize()); if (c > best) { best = c; phi = a; }
    }
    R.tphi = phi;
    for (const k of [1, 2, 3]) R.t[k] = { n: `h.finger1-${k}.${s}`, ax: ax(`h.finger1-${k}.${s}`).applyAxisAngle(bd(`h.finger1-${k}.${s}`), phi * Math.PI / 180), d: bd(`h.finger1-${k}.${s}`) };
    RIG[s] = R;
  }
}
const SPREAD = [1.5, 0.5, -0.5, -1.5];
function oldHandRest(B) { for (const s of SIDES) { for (const k of [1, 2, 3]) { B.B(`fing${k}.${s}`).quaternion.identity(); B.B(`finger1-${k}.${s}`).quaternion.identity(); } B.B('wrist.' + s).updateMatrixWorld(true); } }
function applyFingers(B, s, P) {
  // правая система кисти — зеркальная (у неё «из ладони» = −(поперёк × к пальцам)): повороты вокруг vol и dir — с обратным знаком,
  // чтобы при «Обе одинаково» кисти двигались зеркально
  const R = RIG[s], sg = s === 'L' ? 1 : -1;
  const KF = [P.ki / 100, 1, 1, P.kp / 100];   // указательный и мизинец — своя доля сгиба (короче / длиннее среднего)
  R.f.forEach((ch, i) => {
    B.B(ch[0].n).quaternion.copy(Qa(R.vol, sg * P.fs * SPREAD[i] * 0.5)).multiply(Qa(ch[0].ax, P.f1));
    B.B(ch[1].n).quaternion.copy(Qa(ch[1].ax, P.f2 * KF[i]));
    B.B(ch[2].n).quaternion.copy(Qa(ch[2].ax, P.f3 * KF[i]));
  });
  B.B(R.t[1].n).quaternion.copy(Qa(R.dir, sg * P.to)).multiply(Qa(R.vol, sg * P.ta)).multiply(Qa(R.t[1].ax, P.t1)).multiply(Qa(R.t[1].d, sg * P.tr));
  B.B(R.t[2].n).quaternion.copy(Qa(R.t[2].ax, P.t2));
  B.B(R.t[3].n).quaternion.copy(Qa(R.t[3].ax, P.t3));
  B.B('wrist.' + s).updateMatrixWorld(true);
}
function applyWrist(B, s, P) {
  if (P.wt) {   // поворот предплечья — вокруг его оси (как в приложении: поровну на две кости)
    const sg = s === 'L' ? 1 : -1, axF = B.wp('wrist.' + s).sub(B.wp('lowerarm01.' + s)).normalize();
    for (const n of ['lowerarm01.', 'lowerarm02.']) { const bn = B.B(n + s), pq = new THREE.Quaternion(); bn.parent.getWorldQuaternion(pq); const la = axF.clone().applyQuaternion(pq.clone().invert()); bn.quaternion.premultiply(Qa(la, P.wt * sg / 2)); bn.updateMatrixWorld(true); }
  }
  const R = RIG[s], w = B.B('wrist.' + s);
  w.quaternion.multiply(Qa(R.cAx, P.wf)).multiply(Qa(R.vol, P.wd * (s === 'L' ? -1 : 1)));
  w.updateMatrixWorld(true);
}
// пресс: левая кисть ладонью на затылке, правая — на ней сверху; пальцы поперёк затылка, локти вперёд
const PRESS_W = { L: [0.102, 0.07, -0.108], R: [-0.102, 0.07, -0.160] };
function pressArms(B, P) {
  const qh = B.wq('head'), hm = B.B('head').matrixWorld, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const hf = Z.clone().applyQuaternion(qh), hu = Y.clone().applyQuaternion(qh), hx = X.clone().applyQuaternion(qh);
  for (const s of SIDES) {
    const sg = s === 'L' ? 1 : -1, w = PRESS_W[s], p = P[s];
    const W = V3([w[0] + p.px / 100, w[1] + p.py / 100, w[2] - p.pz / 100]).applyMatrix4(hm);
    const pole = hf.clone().addScaledVector(hx, sg * 0.5).addScaledVector(hu, 0.2);
    B.limb(`upperarm01.${s}`, `upperarm02.${s}`, `lowerarm01.${s}`, `lowerarm02.${s}`, `wrist.${s}`, W, pole);
    // пальцы — поперёк затылка к другой стороне, ладонь — к голове (вперёд)
    B.handV(s, hx.clone().multiplyScalar(-sg).addScaledVector(hu, 0.12), hf.clone());
  }
}
// подтягивания: перекладина ложится в ладонь у основания пальцев (кисть ниже, чем у варежки; фигура в висе ниже на столько же),
// кисть отодвигается от перекладины так, чтобы ладонь её не пересекала; дальше — «Хват»
let PULL_DZ = null, PULL_WD = { L: 0, R: 0 };
const PULL_KN = 0.015;   // основания пальцев (линия костей) — на 15 мм выше центра перекладины: пальцы ложатся на её верх
const knuckY = (B, s) => [2, 3, 4, 5].reduce((a, f) => a + B.wp(`h.finger${f}-1.${s}`).y, 0) / 4;
function pullArms(B, P) {
  const bar = NS.BAR;
  for (const s of SIDES) { B.hand(s, new THREE.Vector3(0, 1, 0.12), new THREE.Vector3(s === 'L' ? 1 : -1, 0, 0)); applyWrist(B, s, Object.assign({}, P[s], { wd: P[s].wd + PULL_WD[s] })); }
  // по высоте: линия оснований пальцев — у верха перекладины (фигура в висе смещается целиком, руки прямые)
  const dy = (knuckY(B, 'L') + knuckY(B, 'R')) / 2 - (bar.y + PULL_KN + (P.L.gy + P.R.gy) / 2000);
  B.moveRoot(new THREE.Vector3(0, -dy, 0));
  for (const s of SIDES) {
    const sg = s === 'L' ? 1 : -1, W = B.wp('wrist.' + s), T = new THREE.Vector3(W.x, W.y, bar.z - bar.r - (PULL_DZ[s] + P[s].gz / 1000));
    B.limb(`upperarm01.${s}`, `upperarm02.${s}`, `lowerarm01.${s}`, `lowerarm02.${s}`, `wrist.${s}`, T, new THREE.Vector3(sg, -0.45, 0.2).normalize());
    B.hand(s, new THREE.Vector3(0, 1, 0.12), new THREE.Vector3(sg, 0, 0)); applyWrist(B, s, Object.assign({}, P[s], { wd: P[s].wd + PULL_WD[s] }));
  }
}
function palmGap(s) {
  const D = NS.data(), m = D.hf, B = V.body, M = B.skin(), bar = NS.BAR, ok = new Set(['wrist.' + s].concat([1, 2, 3, 4].map(k => `h.metacarpal${k}.${s}`)).map(n => B.idx[n]));
  let g = 9;
  for (let v = 0; v < m.pos.length / 3; v++) { if (!ok.has(m.si[v * 4]) || m.sw[v * 4] < 200) continue; const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; let Y = 0, Z = 0;
    for (let k = 0; k < 4; k++) { const w = m.sw[v * 4 + k] / 255; if (!w) continue; const o = m.si[v * 4 + k] * 16; Y += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); Z += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); }
    g = Math.min(g, Math.hypot(Y - bar.y, Z - bar.z) - bar.r); }
  return g;
}
function pullPrep() {
  PULL_DZ = { L: 0, R: 0 }; const B = V.body, ex0 = ex; ex = 'pullups';
  // отклонение кисти, при котором основания четырёх пальцев — на одной высоте (вдоль перекладины)
  const kd = (s, m) => { PULL_WD[s] = m; NS.pose(B, 'pullups', 0); applyHands(B, 0); return B.wp(`h.finger5-1.${s}`).y - B.wp(`h.finger2-1.${s}`).y; };
  for (const s of SIDES) { let lo = -40, hi = 40; const sl = Math.sign(kd(s, lo)); for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; Math.sign(kd(s, m)) === sl ? lo = m : hi = m; } PULL_WD[s] = (lo + hi) / 2; }
  for (const s of SIDES) { let lo = -0.02, hi = 0.06; for (let i = 0; i < 14; i++) { const mdz = (lo + hi) / 2; PULL_DZ[s] = mdz; NS.pose(B, 'pullups', 0); applyHands(B, 0); palmGap(s) < 0.003 ? lo = mdz : hi = mdz; } PULL_DZ[s] = hi; }
  ex = ex0;
}
// отжимания: у варежки запястье на 4,5 см над полом — ладонь с пальцами при этом висит; запястье опускается (локоть чуть сгибается),
// высота подбирается так, чтобы ладонь легла на пол; дальше — «Запястье выше / ниже»
let PUSH_HY = null;
function pushArms(B, P) {
  // ладонь на полу: запястье ниже, чем у варежки, — фигура чуть поворачивается вокруг носков (плечи ниже на столько же), руки — заново
  const hy = PUSH_HY + (P.L.hy + P.R.hy) / 2000, W0 = { L: B.wp('wrist.L'), R: B.wp('wrist.R') }, dy = (W0.L.y + W0.R.y) / 2 - hy;
  const pv = B.wp('toes.L').add(B.wp('toes.R')).multiplyScalar(0.5), Sm = B.wp('upperarm01.L').add(B.wp('upperarm01.R')).multiplyScalar(0.5);
  const ang = Math.atan2(dy, Math.max(0.3, Sm.z - pv.z)), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ang), r = B.B('root');
  r.position.sub(pv).applyQuaternion(q).add(pv); r.quaternion.premultiply(q); B.upd();
  for (const s of SIDES) {
    const sg = s === 'L' ? 1 : -1, S = B.wp('upperarm01.' + s), E = B.wp('lowerarm01.' + s), W = W0[s];
    const pole = E.clone().sub(S.clone().add(W).multiplyScalar(0.5)).normalize();
    B.limb(`upperarm01.${s}`, `upperarm02.${s}`, `lowerarm01.${s}`, `lowerarm02.${s}`, `wrist.${s}`, new THREE.Vector3(W.x, PUSH_HY + P[s].hy / 1000, W.z), pole);
    B.hand(s, new THREE.Vector3(sg * 0.05, -0.12, 1), new THREE.Vector3(sg, 0, 0));
  }
}
function applyHands(B, p) {
  const P = { L: paramsAt('L', p), R: paramsAt('R', p) };
  oldHandRest(B);
  if (ex === 'pushups' && PUSH_HY !== null) pushArms(B, P);
  if (ex === 'press') pressArms(B, P);
  if (ex === 'pullups' && PULL_DZ) pullArms(B, P);
  for (const s of SIDES) { if (ex !== 'pullups') applyWrist(B, s, P[s]); applyFingers(B, s, P[s]); }
  B.upd();
}

// ---------- сцена ----------
let V = null, HF = null, MIT = null, HI = null, mode = 'fingers', ex = 'pushups', playing = true, speed = 1, ph = 0, last = 0, tick = 0;
let skelOn = true, side = 'L', selKey = 0, camMode = 'orbit', closeUp = false, zoom = 1, pinch = null, dragN = null, measDirty = true;
const cycT = e => e === 'steps' ? 60 / 170 * 2 : ({ pushups: [1.2, 0.2, 0.8, 0.3], squats: [1.2, 0.2, 0.8, 0.3], press: [1.0, 0.25, 1.3, 0.3], pullups: [1.0, 0.3, 1.4, 0.3] })[e].reduce((a, c) => a + c, 0);
function poseNow() { const B = V.body; NS.pose(B, ex, ph * cycT(ex)); if (mode === 'fingers') applyHands(B, ph); }
function setMode(m) { mode = m; HF.visible = m === 'fingers'; MIT.visible = HI.visible = m !== 'fingers'; measDirty = true; ui(); }
function setEx(e) { ex = e; V.set(e, 'blue'); selKey = 0; ph = ST[e].keys[0].p; side = 'L'; measDirty = true; ui(); }
function render(dt) {
  const t = ph * cycT(ex), now = performance.now();
  if (camMode === 'orbit' && playing && !V.drag && now - V.idleAt > 10000) { const k = Math.min(1, (now - V.idleAt - 10000) / 1000), e = k * k * (3 - 2 * k); V.az += dt * 15 * e; }
  poseNow();
  const box = V.prep(), A = V.az * D2R, E = V.el * D2R;
  let C, dist;
  if (closeUp) {
    const B = V.body; if (closeUp === 'H') { C = B.wp('head').add(new THREE.Vector3(0, 0.07, 0).applyQuaternion(B.wq('head'))); dist = 0.9 * zoom; } else { C = B.wp('wrist.' + side).add(B.wp(`h.finger3-1.${side}`)).multiplyScalar(0.5); dist = 0.55 * zoom; }
  } else {
    const a = ((V.az % 360) + 360) % 360, ec = Math.max(-8, Math.min(40, V.el));
    const q = NS.fitView(box, Math.round(a / 15) * 15 % 360, Math.round(ec / 8) * 8, Math.tan(15 * D2R), V.cam.aspect); C = q.C.clone(); dist = box.orbit.dist * zoom;
    // приближение — к кистям: чем ближе, тем сильнее центр кадра смещается к кистям (к правимой; «Обе одинаково» — к середине между ними)
    if (zoom < 1) { const B = V.body, hc = s => B.wp('wrist.' + s).add(B.wp(`h.finger3-1.${s}`)).multiplyScalar(0.5), H = ST[ex].link ? hc('L').add(hc('R')).multiplyScalar(0.5) : hc(side), k = Math.min(1, (1 - zoom) / 0.5); C.lerp(H, k * k * (3 - 2 * k)); }
  }
  V.cam.position.set(C.x + dist * Math.sin(A) * Math.cos(E), C.y + dist * Math.sin(E), C.z + dist * Math.cos(A) * Math.cos(E)); V.cam.lookAt(C);
  V.grid.material.uniforms.uOff.value = NS.floorShift(ex, t);
  V.renderer.render(V.scene, V.cam);
}

// ---------- точки кистей в мире (для замеров) ----------
function skinned(m, out, stride) {
  const B = V.body, M = B.skin(), n = m.pos.length / 3, st = stride || 1; let j = 0;
  for (let v = 0; v < n; v += st) {
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; let X = 0, Y = 0, Z = 0;
    for (let k = 0; k < 4; k++) { const w = m.sw[v * 4 + k] / 255; if (!w) continue; const o = m.si[v * 4 + k] * 16;
      X += w * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]); Y += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); Z += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); }
    out[j++] = X; out[j++] = Y; out[j++] = Z;
  }
  return j / 3;
}
let HS = null;   // вершины кистей по сторонам, нормали
function handSets() {
  if (HS) return HS;
  const D = NS.data(), m = D.hf, n = m.pos.length / 3, B = V.body, isL = new Uint8Array(n);
  for (let v = 0; v < n; v++) isL[v] = m.pos[v * 3] > 0 ? 1 : 0;
  const tri = m.idx;
  // голова — по вершинам тела с главным весом на голове (эллипсоид в системе покоя; голова шире на 12%)
  const pt = D.pt, bf = D.bf, hb = B.idx.head, hp = [];
  for (let k = 0; k < bf.si.length / 4; k++) { let w = 0; for (let j = 0; j < 4; j++) if (bf.si[k * 4 + j] === hb) w += bf.sw[k * 4 + j]; if (w > 200 && bf.pos[k * 3 + 1] > 1.6) hp.push(bf.pos[k * 3], bf.pos[k * 3 + 1], bf.pos[k * 3 + 2]); }
  const mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < hp.length; i += 3) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], hp[i + a]); mx[a] = Math.max(mx[a], hp[i + a]); }
  // тело для зазора (без рук и кистей)
  const arm = new Set(); for (const nm of Object.keys(B.idx)) if (/arm|wrist|fing|h\.|shoulder/.test(nm)) arm.add(B.idx[nm]);
  const body = { pos: [], si: [], sw: [] };
  for (let k = 0; k < pt.si.length / 4; k += 5) if (!arm.has(pt.si[k * 4])) { for (let a = 0; a < 3; a++) body.pos.push(pt.pos[k * 3 + a]); for (let a = 0; a < 4; a++) { body.si.push(pt.si[k * 4 + a]); body.sw.push(pt.sw[k * 4 + a]); } }
  return (HS = { n, isL, tri, W: new Float32Array(n * 3), N: new Float32Array(n * 3), head: { c: mn.map((v, i) => (v + mx[i]) / 2), r: mn.map((v, i) => (mx[i] - v) / 2) }, body, BW: new Float32Array(body.pos.length) });
}
function handNormals(S) {
  const N = S.N.fill(0), P = S.W, t = S.tri;
  for (let i = 0; i < t.length; i += 3) { const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
}
// со знаком: точки одной кисти относительно поверхности другой (по нормали ближайшей точки) — минус = вошла внутрь
function signedGap(S, from, to) {
  const P = S.W, N = S.N; let best = 9;
  for (let i = 0; i < S.n; i++) { if (S.isL[i] !== from) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    let bd = 1e9, bj = -1; for (let j = 0; j < S.n; j++) { if (S.isL[j] !== to) continue; const dx = x - P[j * 3], dy = y - P[j * 3 + 1], dz = z - P[j * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; bj = j; } }
    if (bj < 0) continue; const s = (x - P[bj * 3]) * N[bj * 3] + (y - P[bj * 3 + 1]) * N[bj * 3 + 1] + (z - P[bj * 3 + 2]) * N[bj * 3 + 2];
    const g = Math.sqrt(bd) * (s < 0 ? -1 : 1); if (g < best) best = g; }
  return best;
}
function headGap(S, side_) {   // эллипсоид головы в системе покоя кости головы
  const B = V.body, hb = B.B('head'), M = new THREE.Matrix4().multiplyMatrices(hb.matrixWorld, B.skel.boneInverses[B.idx.head]).invert();
  const h = S.head, P = S.W, v = new THREE.Vector3(); let best = 9;
  const avg = (h.r[0] + h.r[1] + h.r[2]) / 3;
  for (let i = 0; i < S.n; i++) { if (S.isL[i] !== side_) continue; v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(M);
    const q = Math.hypot((v.x - h.c[0]) / h.r[0], (v.y - h.c[1]) / h.r[1], (v.z - h.c[2]) / h.r[2]); const g = (q - 1) * avg; if (g < best) best = g; }
  return best;
}
function bodyGap(S, side_) {
  const n = skinned(S.body, S.BW), P = S.W, Bw = S.BW; let best = 9;
  for (let i = 0; i < S.n; i += 2) { if (S.isL[i] !== side_) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (let j = 0; j < n; j++) { const dx = x - Bw[j * 3], dy = y - Bw[j * 3 + 1], dz = z - Bw[j * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; } }
  return Math.sqrt(best);
}
const cm = v => (v * 100).toFixed(1).replace('.', ',');
const mm = v => Math.round(v * 1000);
let measHtml = '';
function measure() {
  if (mode !== 'fingers') { measHtml = '<div class="m">Замеры — в режиме «Пальцы».</div>'; return; }
  poseNow(); const S = handSets(); skinned(NS.data().hf, S.W); handNormals(S);
  const B = V.body, rows = [];
  const fl = (s) => { let m = 9; for (let i = 0; i < S.n; i++) if (S.isL[i] === s) m = Math.min(m, S.W[i * 3 + 1]); return m; };
  const nm = { 1: 'Левая', 0: 'Правая' };
  if (ex === 'pushups') for (const s of [1, 0]) { const g = fl(s); rows.push(g < -0.002 ? `<b class="w">${nm[s]} кисть уходит в пол на ${mm(-g)} мм</b>` : `${nm[s]} кисть: нижняя точка над полом ${mm(g)} мм`); }
  if (ex === 'pullups') {
    const bar = NS.BAR;
    for (const s of [1, 0]) { let g = 9, under = false; for (let i = 0; i < S.n; i++) if (S.isL[i] === s) { const y = S.W[i * 3 + 1], z = S.W[i * 3 + 2], d = Math.hypot(y - bar.y, z - bar.z) - bar.r; if (d < g) g = d; }
      const tt = B.wp(`h.finger1-3.${s ? 'L' : 'R'}`), ft = B.wp(`h.finger3-3.${s ? 'L' : 'R'}`); under = tt.y < bar.y - 0.005;
      rows.push(g < -0.002 ? `<b class="w">${nm[s]} кисть входит в перекладину на ${mm(-g)} мм</b>` : `${nm[s]} кисть: зазор до перекладины ${mm(g)} мм`);
      rows.push(`${nm[s]}: кончик большого пальца ${under ? 'под перекладиной' : 'над перекладиной'}, кончики пальцев ${ft.z > bar.z ? 'за перекладиной' : 'перед перекладиной'}`); }
  }
  if (ex === 'press') {
    const hh = signedGap(S, 0, 1), lh = headGap(S, 1), rh = headGap(S, 0);
    rows.push(hh < -0.002 ? `<b class="w">Правая кисть входит в левую на ${mm(-hh)} мм</b>` : `Зазор между кистями ${mm(hh)} мм`);
    rows.push(lh < -0.002 ? `<b class="w">Левая кисть входит в затылок на ${mm(-lh)} мм</b>` : `Левая кисть — затылок: ${mm(lh)} мм`);
    rows.push(rh < -0.002 ? `<b class="w">Правая кисть входит в затылок на ${mm(-rh)} мм</b>` : `Правая кисть — затылок: ${mm(rh)} мм`);
    for (const [a, b_, na, nb] of [['L', 'R', 'левой', 'правой'], ['R', 'L', 'правой', 'левой']]) {
      const tip = tipOf(a, 'fing'), w0 = B.wp('wrist.' + a), dd = tip.clone().sub(w0).normalize(), r = B.wp('wrist.' + b_).sub(tip).dot(dd);
      rows.push(r < -0.003 ? `<b class="w">Пальцы ${na} заходят за запястье ${nb} на ${mm(-r)} мм</b>` : `Пальцы ${na} — до запястья ${nb}: ${mm(r)} мм`); }
    { const g = Math.min(fl(1), fl(0)); rows.push(g < -0.002 ? `<b class="w">Кисти уходят в пол на ${mm(-g)} мм</b>` : `Кисти над полом: ${mm(g)} мм`); }
    rows.push('<span class="hint">Голова для замера — эллипсоид по точкам поверхности; точность ≈ 5 мм.</span>');
  }
  if (ex === 'steps' || ex === 'squats') for (const s of [1, 0]) { const g = bodyGap(S, s); rows.push(g < 0.01 ? `<b class="w">${nm[s]} кисть у тела: ${mm(g)} мм</b>` : `${nm[s]} кисть — до тела ${cm(g)} см`); }
  measHtml = `<div class="m">Фаза ${Math.round(ph * 100)}%:</div>` + rows.map(r => `<div class="m">${r}</div>`).join('');
}

// ---------- скелет кисти поверх фигуры ----------
function proj(p) { const v = p.clone().project(V.cam), c = $('ov'); return [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight, v.z]; }
const NODES = {};
function overlay() {
  const c = $('ov'), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  for (const k in NODES) delete NODES[k];
  if (mode !== 'fingers' || !skelOn) return;
  const B = V.body;
  const line = (a, b, col, wd) => { const A = proj(a), Bp = proj(b); if (Math.abs(A[2]) > 1 || Math.abs(Bp[2]) > 1) return; g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(Bp[0], Bp[1]); g.stroke(); };
  const dot = (p, col, r) => { const A = proj(p); if (Math.abs(A[2]) > 1) return [-999, -999]; g.fillStyle = col; g.beginPath(); g.arc(A[0], A[1], r, 0, 7); g.fill(); g.strokeStyle = '#02060c'; g.lineWidth = 1.5; g.stroke(); return A; };
  for (const s of (ST[ex].link ? ['R', 'L'] : (side === 'L' ? ['R', 'L'] : ['L', 'R']))) {
    const ed = s === side || ST[ex].link, col = ed ? '#ffd77a' : 'rgba(140,200,255,.85)', wd = ed ? 2.2 : 1.4, r = ed ? 3.2 : 2.2;
    const Wr = B.wp('wrist.' + s), E = B.wp('lowerarm02.' + s);
    line(E, Wr, col, wd);
    for (let f = 1; f <= 5; f++) {
      const ch = f === 1 ? [`h.finger1-1.${s}`, `h.finger1-2.${s}`, `h.finger1-3.${s}`] : [`h.metacarpal${Math.min(f - 1, 4)}.${s}`, `h.finger${f}-1.${s}`, `h.finger${f}-2.${s}`, `h.finger${f}-3.${s}`];
      let prev = Wr;
      for (const n of ch) { const p = B.wp(n); line(prev, p, col, wd); dot(p, col, r); prev = p; }
      const tip = new THREE.Vector3(); const bn = B.B(ch[ch.length - 1]); tip.copy(B.T(ch[ch.length - 1]).sub(B.H(ch[ch.length - 1]))).applyQuaternion(B.wq(ch[ch.length - 1])).add(prev);
      line(prev, tip, col, wd);
      if (s === side || ST[ex].link) { if (f === 1) NODES['thumb' + s] = dot(tip, col, 7); else if (f === 3) NODES['fing' + s] = dot(tip, col, 7); else dot(tip, col, r); } else dot(tip, col, r);
    }
    const palm = B.wp(`h.finger3-1.${s}`).add(Wr).multiplyScalar(0.5);
    if (s === side || ST[ex].link) { NODES['palm' + s] = dot(palm, '#ff9f5a', 7); if (ex === 'press') NODES['wrist' + s] = dot(Wr, '#a0ffc8', 7); else dot(Wr, col, 4); }
  }
}
// ---------- перетаскивание узлов: подбор чисел под положение узла ----------
function rayPoint(e, through) {
  const c = $('ov'), r = c.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1, ny = -((e.clientY - r.top) / r.height * 2 - 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera({ x: nx, y: ny }, V.cam);
  const n = new THREE.Vector3(); V.cam.getWorldDirection(n); const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, through);
  const out = new THREE.Vector3(); return rc.ray.intersectPlane(pl, out) ? out : null;
}
function curKey() { return ST[ex].keys[selKey]; }
function editP(s) { const k = curKey(); if (ST[ex].link || s === 'L') return k.L; if (!k.R) k.R = Object.assign({}, k.L); return k.R; }
function tipOf(s, which) {
  const B = V.body, n = which === 'thumb' ? `h.finger1-3.${s}` : `h.finger3-3.${s}`;
  if (which === 'palm') return B.wp(`h.finger3-1.${s}`).add(B.wp('wrist.' + s)).multiplyScalar(0.5);
  if (which === 'wrist') return B.wp('wrist.' + s);
  return B.T(n).sub(B.H(n)).applyQuaternion(B.wq(n)).add(B.wp(n));
}
function solve(s, which, target) {
  const P = editP(s), keys = which === 'thumb' ? ['ta', 'to'] : which === 'fing' ? ['c', 'fs'] : which === 'palm' ? ['wf', 'wd'] : ['px', 'py', 'pz'];
  const base = { f1: P.f1, f2: P.f2, f3: P.f3 }, sum0 = Math.max(1, base.f1 + base.f2 + base.f3), ratio = sum0 < 6 ? [0.8, 1, 0.6] : [base.f1 / sum0 * 3, base.f2 / sum0 * 3, base.f3 / sum0 * 3];
  let c = (base.f1 + base.f2 + base.f3) / 3;
  const get = k => k === 'c' ? c : P[k];
  const set = (k, v) => { const lim = ALLP.find(a => a[0] === k); if (k === 'c') { c = Math.max(-10, Math.min(95, v)); P.f1 = Math.max(-20, Math.min(100, c * ratio[0])); P.f2 = Math.max(0, Math.min(110, c * ratio[1])); P.f3 = Math.max(-5, Math.min(90, c * ratio[2])); } else P[k] = Math.max(lim[2], Math.min(lim[3], v)); };
  const err = () => { poseNow(); return tipOf(s, which).distanceToSquared(target); };
  let e0 = err();
  for (const step of [8, 4, 2, 1, 0.5]) for (let it = 0; it < 3; it++) for (const k of keys) {
    const v = get(k); for (const d of [step, -step]) { set(k, v + d); const e = err(); if (e < e0) { e0 = e; break; } set(k, v); } }
  for (const k of ALLP) P[k[0]] = Math.round(P[k[0]]);
  poseNow();
}
function hookDrag() {
  const host = $('h');
  host.addEventListener('pointerdown', e => {
    if (mode !== 'fingers') return;
    const r = $('ov').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let hit = null; for (const k in NODES) { const P = NODES[k]; if (Math.hypot(P[0] - x, P[1] - y) < 15) hit = k; }
    if (!hit) return;
    e.stopPropagation(); e.preventDefault();
    if (playing) togglePlay();
    const s = hit.slice(-1), which = hit.slice(0, -1);
    if (!ST[ex].link) side = s;
    dragN = { id: e.pointerId, s, which }; try { host.setPointerCapture(e.pointerId); } catch (er) {}
  }, true);
  host.addEventListener('pointermove', e => {
    if (!dragN || e.pointerId !== dragN.id) return; e.stopPropagation();
    const T = rayPoint(e, tipOf(dragN.s, dragN.which)); if (!T) return;
    if (dragN.which === 'wrist') {   // пресс: смещение запястья в системе головы
      const B = V.body, hm = B.B('head').matrixWorld.clone().invert(), w = PRESS_W[dragN.s], P = editP(dragN.s), lp = T.clone().applyMatrix4(hm);
      P.px = Math.round(Math.max(-10, Math.min(10, (lp.x - w[0]) * 100))); P.py = Math.round(Math.max(-10, Math.min(10, (lp.y - w[1]) * 100))); P.pz = Math.round(Math.max(-6, Math.min(8, -(lp.z - w[2]) * 100)));
    } else solve(dragN.s, dragN.which, T);
    measDirty = true; clearTimeout(hookDrag.t); hookDrag.t = setTimeout(ui, 60);
  }, true);
  const up = e => { if (dragN && e.pointerId === dragN.id) { e.stopPropagation(); dragN = null; ui(); } };
  host.addEventListener('pointerup', up, true); host.addEventListener('pointercancel', up, true);
  // приближение: колесо и два пальца
  host.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.2, Math.min(1.6, zoom * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
  const pts = new Map();
  host.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom }; V.drag = false; } });
  host.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; zoom = Math.max(0.2, Math.min(1.6, pinch.z * pinch.d / Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])))); } });
  const rm = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
  host.addEventListener('pointerup', rm); host.addEventListener('pointercancel', rm);
}

// ---------- панель ----------
const fmt = v => Math.round(v);
function stepRow(lab, val, fn) {
  return `<div class="lb">${lab}</div><div class="row">${[-5, -1].map(d => `<button onclick="${fn}${d})">${d}</button>`).join('')}<span class="val">${val}</span>${[1, 5].map(d => `<button onclick="${fn}${d})">+${d}</button>`).join('')}</div>`;
}
function ui() {
  const S = ST[ex], k = curKey();
  let h = `<div class="lb">Кисть</div><div class="row">${[['fingers', 'Пальцы'], ['mitten', 'Варежка (сейчас)']].map(m => `<button class="${mode === m[0] ? 'on' : ''}" onclick="D132.setMode('${m[0]}')">${m[1]}</button>`).join('')}</div>`;
  if (mode === 'fingers') h += `<div class="row" style="margin-top:5px"><button class="${skelOn ? 'on' : ''}" onclick="D132.skel(${!skelOn})">${skelOn ? 'Скелет кисти: показан — скрыть' : 'Скелет кисти: скрыт — показать'}</button></div>`;
  h += `<div class="lb">Упражнение</div><div class="row wrap">${Object.keys(EXN).map(e => `<button class="${ex === e ? 'on' : ''}" onclick="D132.setEx('${e}')">${EXN[e]}</button>`).join('')}</div>`;
  h += `<div class="lb">Движение</div><div class="row"><button class="${playing ? '' : 'on'}" onclick="D132.togglePlay()">${playing ? '❚❚ Пауза' : '▶ Запустить'}</button>${[1, 0.5, 0.25].map(s => `<button class="${speed === s ? 'on' : ''}" onclick="D132.speed(${s})">${String(s).replace('.', ',')}×</button>`).join('')}</div>`;
  if (mode === 'fingers') {
    h += `<div class="lb">Положения по фазам цикла</div><div class="row wrap">${S.keys.map((kk, i) => `<button class="${i === selKey && !playing ? 'on' : ''}" onclick="D132.selKey(${i})">${S.keys.length === 1 ? 'Всё упражнение' : Math.round(kk.p * 100) + '%'}</button>`).join('')}</div>`;
    h += `<div class="row" style="margin-top:5px"><button onclick="D132.addKey()">+ Положение на текущей фазе</button><button onclick="D132.delKey()" ${S.keys.length < 2 ? 'disabled' : ''}>Удалить выбранное</button></div>`;
    h += `<div class="lb">Какую кисть править</div><div class="row"><button class="${S.link ? 'on' : ''}" onclick="D132.link(true)">Обе одинаково</button><button class="${!S.link && side === 'L' ? 'on' : ''}" onclick="D132.side('L')">Левая</button><button class="${!S.link && side === 'R' ? 'on' : ''}" onclick="D132.side('R')">Правая</button></div>`;
    h += `<div class="sec">${playing ? 'Поставьте паузу и выберите положение, чтобы править.' : `Правка: ${S.keys.length === 1 ? '<b>всё упражнение</b>' : 'положение <b>' + Math.round(k.p * 100) + '%</b>'}, ${S.link ? 'обе кисти' : (side === 'L' ? 'левая кисть' : 'правая кисть')}. Узлы можно тянуть мышью: жёлтые — кончики среднего и большого пальцев, оранжевый — ладонь (сгиб кисти)${ex === 'press' ? ', зелёный — запястье (положение)' : ''}.`}</div>`;
    if (!playing) {
      const P = S.link || side === 'L' ? k.L : (k.R || k.L);
      for (const [gn, ps] of PG.concat(ex === 'press' ? PP : [], ex === 'pullups' ? PB : [], ex === 'pushups' ? PU : [])) { h += `<div class="lb2">${gn}</div>`; for (const [n, lab, , , u] of ps) h += stepRow(lab, fmt(P[n]) + (u ? ' ' + u : '°'), `D132.adj('${n}',`); }
      h += `<div class="row" style="margin-top:8px"><button onclick="D132.resetKey()">Вернуть начальное положение</button></div>`;
    }
  }
  h += `<div class="lb">Ракурс</div><div class="row wrap">${[['Объезд', 'orbit'], ['Сбоку', 'side'], ['Спереди', 'front'], ['3/4', 'q'], ['Сзади', 'back']].map(c => `<button class="${camMode === c[1] ? 'on' : ''}" onclick="D132.cam('${c[1]}')">${c[0]}</button>`).join('')}</div>`;
  h += `<div class="row" style="margin-top:5px"><button class="${closeUp === true && side === 'L' ? 'on' : ''}" onclick="D132.close('L')">Крупно: левая</button><button class="${closeUp === true && side === 'R' ? 'on' : ''}" onclick="D132.close('R')">Крупно: правая</button><button class="${closeUp === 'H' ? 'on' : ''}" onclick="D132.close('H')">Крупно: голова</button><button class="${!closeUp ? 'on' : ''}" onclick="D132.close(null)">Вся фигура</button></div>`;
  h += `<div class="row" style="margin-top:5px"><button onclick="D132.zoomBy(0.8)">Ближе</button><button onclick="D132.zoomBy(1.25)">Дальше</button><button onclick="D132.zoomBy(0)">Вся фигура в кадре</button></div>`;
  h += `<div id="meas"></div>`;
  h += `<div class="row" style="margin-top:8px"><button onclick="D132.copy()">Скопировать сборку</button></div><textarea id="bs" readonly></textarea>`;
  $('ui').innerHTML = h; $('bs').value = buildStr(); phLab(); measDirty = true;
}
function phLab() { const s = $('phs'); if (!s) return; s.value = Math.round(ph * 1000); $('phl').textContent = 'Фаза цикла: ' + Math.round(ph * 100) + '%'; }
function togglePlay() { playing = !playing; if (!playing) { let b = 0, bd = 9; ST[ex].keys.forEach((kk, i) => { const d = Math.min(Math.abs(kk.p - ph), 1 - Math.abs(kk.p - ph)); if (d < bd) { bd = d; b = i; } }); selKey = b; } measDirty = true; ui(); }
function adj(n, d) { if (playing) togglePlay(); const P = editP(side); const lim = ALLP.find(a => a[0] === n); P[n] = Math.max(lim[2], Math.min(lim[3], P[n] + d)); measDirty = true; ui(); }
function setPhase(v) { ph = v; if (playing) { playing = false; } const i = ST[ex].keys.findIndex(kk => Math.abs(kk.p - v) < 0.006); if (i >= 0) { selKey = i; ph = ST[ex].keys[i].p; } measDirty = true; ui(); }
function addKey() { if (playing) togglePlay(); const S = ST[ex]; if (S.keys.some(kk => Math.abs(kk.p - ph) < 0.01)) return; const kk = { p: Math.round(ph * 100) / 100, L: mk(paramsAt('L', ph)) }; if (!S.link) kk.R = mk(paramsAt('R', ph)); for (const s of ['L', 'R']) if (kk[s]) for (const a of ALLP) kk[s][a[0]] = Math.round(kk[s][a[0]]); S.keys.push(kk); S.keys.sort((a, b) => a.p - b.p); selKey = S.keys.indexOf(kk); ph = kk.p; ui(); }
function delKey() { const S = ST[ex]; if (S.keys.length < 2) return; S.keys.splice(selKey, 1); selKey = Math.min(selKey, S.keys.length - 1); ph = S.keys[selKey].p; ui(); }
function resetKey() { const k = curKey(), d = DEF[ex].keys[0]; k.L = mk(d.L); if (d.R || !ST[ex].link) k.R = mk(d.R || d.L); measDirty = true; ui(); }
function link(v) { const S = ST[ex]; S.link = v; if (!v) for (const kk of S.keys) if (!kk.R) kk.R = Object.assign({}, kk.L); ui(); }
function setSide(s) { const S = ST[ex]; if (S.link) link(false); side = s; ui(); }
function setCam(c) { camMode = c; if (c === 'side') { V.az = -90; V.el = 6; } if (c === 'front') { V.az = 0; V.el = 6; } if (c === 'q') { V.az = -35; V.el = 12; } if (c === 'back') { V.az = 180; V.el = 12; } V.idleAt = c === 'orbit' ? -1e9 : performance.now(); ui(); }
function setClose(s) { if (s === 'H') { closeUp = 'H'; zoom = 1; if (camMode === 'orbit') { camMode = 'free'; V.az = 20; V.el = 8; } ui(); return; } if (s) { side = s; closeUp = true; zoom = 1; if (camMode === 'orbit') { camMode = 'free'; V.az = s === 'L' ? 35 : -35; V.el = 18; } } else { closeUp = false; zoom = 1; } ui(); }
function pstr(P, withPos, e) {
  let s = `запястье: сгиб ${fmt(P.wf)}°, отклонение ${fmt(P.wd)}°, поворот предплечья ${fmt(P.wt)}°; пальцы: основание ${fmt(P.f1)}°, средний ${fmt(P.f2)}°, кончики ${fmt(P.f3)}°, развод ${fmt(P.fs)}°, указательный ${fmt(P.ki)}%, мизинец ${fmt(P.kp)}%; большой: отведение ${fmt(P.ta)}°, к ладони ${fmt(P.to)}°, поворот ${fmt(P.tr)}°, основание ${fmt(P.t1)}°, средний ${fmt(P.t2)}°, кончик ${fmt(P.t3)}°`;
  if (withPos) s += `; запястье смещено: вбок ${fmt(P.px)} см, вверх ${fmt(P.py)} см, назад ${fmt(P.pz)} см`;
  if (e === 'pullups') s += `; хват: основания пальцев от верха перекладины ${fmt(P.gy)} мм, кисть от перекладины ${fmt(P.gz)} мм`;
  return s;
}
function buildStr() {
  return 'Сборка 132b — ' + Object.keys(EXN).map(e => {
    const S = ST[e]; return EXN[e] + ': ' + S.keys.map(kk => (S.keys.length === 1 ? '[всё упражнение] ' : `[${Math.round(kk.p * 100)}%] `) + (S.link ? 'обе — ' + pstr(kk.L, e === 'press', e) : `левая — ${pstr(kk.L, e === 'press', e)}; правая — ${pstr(kk.R || kk.L, e === 'press', e)}`)).join(' | ');
  }).join(' || ');
}
function copy() {
  const s = buildStr(), ta = $('bs'); ta.value = s;
  const ok = () => { const b = $('cpok'); b.textContent = 'Сборка скопирована.'; b.style.opacity = 1; setTimeout(() => b.style.opacity = 0, 1800); };
  const fb = () => { ta.focus(); ta.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) {} $('cpok').textContent = 'Строка выделена — скопируйте её вручную (Ctrl+C).'; $('cpok').style.opacity = 1; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(ok, fb); else fb();
}
function dbgBar(s) {
  poseNow(); const D = NS.data(), m = D.hf, B = V.body, M = B.skin(), bar = NS.BAR, names = {}; for (const n in B.idx) names[B.idx[n]] = n; const out = {};
  for (let v = 0; v < m.pos.length / 3; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; if ((x > 0) !== (s === 'L')) continue; let Y = 0, Z = 0;
    for (let k = 0; k < 4; k++) { const w = m.sw[v * 4 + k] / 255; if (!w) continue; const o = m.si[v * 4 + k] * 16; Y += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); Z += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); }
    const g = Math.hypot(Y - bar.y, Z - bar.z) - bar.r, n = names[m.si[v * 4]]; out[n] = Math.min(out[n] ?? 9, Math.round(g * 1000)); if (!out._w || g < out._w[0]) out._w = [g, v, Math.round((Y - bar.y) * 1000), Math.round((Z - bar.z) * 1000), [0, 1, 2, 3].map(k => names[m.si[v * 4 + k]] + ':' + m.sw[v * 4 + k]).join(',')]; }
  return { dz: PULL_DZ, out };
}
self.D132 = { bonesW: () => { poseNow(); const B = V.body, o = {}; for (const n in B.idx) { const p = B.wp(n); o[n.replace(/^h\./, '')] = [p.x, p.y, p.z]; } return o; }, tax: () => { poseNow(); const B = V.body; return RIG.L.t[2].ax.clone().applyQuaternion(B.wq('h.finger1-1.L')).toArray().map(v => +v.toFixed(2)); }, tphi: () => [RIG.L.tphi, RIG.R.tphi], pdbg: () => { poseNow(); const B = V.body, bar = NS.BAR; return { wd: PULL_WD, dz: PULL_DZ, kn: [2, 3, 4, 5].map(f => Math.round((B.wp(`h.finger${f}-1.L`).y - bar.y) * 1000)) }; }, regions: (s_) => { poseNow(); const D = NS.data(), m = D.hf, B = V.body, M = B.skin(), names = {}; for (const n in B.idx) names[B.idx[n]] = n; const out = {};
    for (let v = 0; v < m.pos.length / 3; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; if ((x > 0) !== (s_ === 'L')) continue; let Y = 0;
      for (let k = 0; k < 4; k++) { const w = m.sw[v * 4 + k] / 255; if (!w) continue; const o = m.si[v * 4 + k] * 16; Y += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); }
      let n = names[m.si[v * 4]] || ''; n = /metacarpal|wrist/.test(n) ? 'palm' : n.replace(/^h\./, '').replace(/\.[LR]$/, ''); out[n] = Math.min(out[n] ?? 9999, Math.round(Y * 1000)); }
    return out; }, handScr: () => { const B = V.body, hc = s => B.wp('wrist.' + s).add(B.wp(`h.finger3-1.${s}`)).multiplyScalar(0.5); return ['L', 'R'].map(s => proj(hc(s)).slice(0, 2).map(Math.round)).concat([[$('ov').clientWidth, $('ov').clientHeight]]); }, mirror: () => { poseNow(); const B = V.body, out = {}; for (const n of ['h.finger1-3', 'h.finger2-3', 'h.finger5-3']) { const a = B.wp(n + '.L').sub(B.wp('wrist.L')), b = B.wp(n + '.R').sub(B.wp('wrist.R')); out[n] = Math.round(Math.hypot(a.x + b.x, a.y - b.y, a.z - b.z) * 1000); } return out; }, nodes: () => { const c = $('ov').getBoundingClientRect(), o = {}; for (const k in NODES) o[k] = [NODES[k][0] + c.left, NODES[k][1] + c.top]; return o; }, floorMin: () => { poseNow(); const S = handSets(); skinned(NS.data().hf, S.W); const r = { L: 9, R: 9 }; for (let i = 0; i < S.n; i++) { const k = S.isL[i] ? 'L' : 'R'; r[k] = Math.min(r[k], S.W[i * 3 + 1]); } return [Math.round(r.L * 1000), Math.round(r.R * 1000)]; }, ttip: () => { poseNow(); const t = tipOf('L', 'thumb'), bar = NS.BAR; return [Math.round((t.y - bar.y) * 1000), Math.round((t.z - bar.z) * 1000)]; }, info2: () => { const D = NS.data(), b = D.bf, h = D.hi; let diff = 0, bad = 0; for (let i = 0; i < h.si.length; i++) if (h.si[i] !== b.si[i] || Math.abs(h.sw[i] - b.sw[i]) > 1) diff++; for (let v = 0; v < b.sw.length / 4; v++) { const s = b.sw[v * 4] + b.sw[v * 4 + 1] + b.sw[v * 4 + 2] + b.sw[v * 4 + 3]; if (s !== 255) bad++; } let pd = 0; for (let i = 0; i < h.pos.length; i++) if (Math.abs(h.pos[i] - b.pos[i]) > 1e-4) pd++; return { diff, bad, pd, g: HF.geometry.attributes.position.count, vis: HF.visible, inScene: V.scene.children.includes(HF), mat: HF.material === V.dark }; }, info: () => { const D = NS.data(); const b = D.bf; let mx = -9, mn = 9; for (let i = 1; i < b.pos.length; i += 3) { mx = Math.max(mx, b.pos[i]); mn = Math.min(mn, b.pos[i]); } let ms = 0; for (const x of b.si) ms = Math.max(ms, x); return [b.pos.length / 3, b.idx.length / 3, b.si.length / 4, b.sw.length / 4, mn, mx, ms, D.bones.length, HF.visible]; }, chain: () => { poseNow(); const B = V.body, bar = NS.BAR, f = p => [Math.round(p.x * 1000), Math.round((p.y - bar.y) * 1000), Math.round((p.z - bar.z) * 1000)]; return ['wrist.L', 'h.metacarpal2.L', 'h.finger3-1.L', 'h.finger3-2.L', 'h.finger3-3.L'].map(n => n + ':' + f(B.wp(n))).join(' ') + ' tip:' + f(tipOf('L', 'fing')) + ' vol:' + RIG.L.vol.clone().applyQuaternion(B.wq('wrist.L')).toArray().map(v => v.toFixed(2)); }, tip: () => { poseNow(); const t = tipOf('L', 'fing'), bar = NS.BAR; return { behind: t.z > bar.z + 0.005, below: t.y < bar.y, y: Math.round((t.y - bar.y) * 1000), z: Math.round((t.z - bar.z) * 1000) }; }, dbgBar, camSet: (a, e) => { V.az = a; V.el = e; }, setMode, setEx, togglePlay, speed: s => { speed = s; ui(); }, selKey: i => { selKey = i; playing = false; ph = ST[ex].keys[i].p; measDirty = true; ui(); }, addKey, delKey, resetKey, link, side: setSide, adj, cam: setCam, close: setClose, zoomBy: f => { zoom = f === 0 ? 1 : Math.max(0.2, Math.min(1.6, zoom * f)); }, skel: v => { skelOn = v; const b = $('skb'); if (b) { b.classList.toggle('on', !!v); b.textContent = v ? 'Скелет: вкл' : 'Скелет: выкл'; } const lg = document.querySelector('.leg'); if (lg) lg.style.display = v ? '' : 'none'; if ($('ui')) ui(); }, copy, setPhase, get state() { return { ex, mode, ph, playing, ST, zoom, closeUp, side, az: V.az, el: V.el, camMode }; }, measure: () => { measure(); return measHtml; } };

// ---------- запуск ----------
(async () => {
  await NS.loadModel(); mergeHands();
  NS.BAR.r = 0.016;   // перекладина тоньше: диаметр 3,2 см (было 4 см)
  V = new NS.View($('h'));
  const D = NS.data();
  [HI, MIT] = V.scene.children.filter(o => o.isSkinnedMesh);
  // тело с кистями — одной сеткой, кисть сшита с предплечьем
  HF = new THREE.SkinnedMesh(geo(D.bf), V.dark); HF.bind(V.body.skel, new THREE.Matrix4()); HF.frustumCulled = false; V.scene.add(HF);
  rigPrep(V.body); pullPrep(); PUSH_HY = 0.030; setMode('fingers'); V.set(ex, 'blue'); V.resize(); V.prep();
  { const fb = document.createElement('button'); fb.id = 'skb'; fb.className = 'on'; fb.textContent = 'Скелет: вкл'; fb.onclick = e => { e.stopPropagation(); self.D132.skel(!skelOn); }; $('h').appendChild(fb); }
  new ResizeObserver(() => V.resize()).observe($('h')); hookDrag(); ui();
  const loop = now => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; tick++;
    if (playing) { ph = (ph + dt * speed / cycT(ex)) % 1; if (tick % 3 === 0) phLab(); }
    if ((camMode !== 'orbit' || !playing) && !V.drag) V.idleAt = performance.now();
    render(dt); overlay();
    if ((playing && tick % 12 === 0) || (!playing && measDirty)) { measure(); measDirty = false; const el = $('meas'); if (el) el.innerHTML = measHtml; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  self.D132.ready = true;
})();
})();
