// Система: техника выполнения (8.2.0) — позы пяти упражнений. Мир: метры, пол y = 0, вперёд +z, влево +x.
// Значения — по сборке пользователя (демо 129–130): приседания — с 8.2.22 по сборке 134 (три положения); пресс — локти вперёд, лопатки ≈ 2 см над полом, верх 70°;
// подтягивания — хват чуть шире плеч; бег — лёгкий, корпус с колебанием 2 см, поворот ±14°.
// Кисти с пальцами (8.2.18) — по сборке пользователя 132b: позы кистей HAND, хват по верху перекладины, ладонь на полу, кисти на затылке.
(function () {
'use strict';
const NS = self.SLTech = self.SLTech || {};
const THREE = self.THREE;
const { D2R, data } = NS;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = (ax, deg) => new THREE.Quaternion().setFromAxisAngle(ax, deg * D2R);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const lerp = (a, b, t) => a + (b - a) * t;
function smoothKeys(ks, vs, p) {   // плавная периодическая кривая (Катмулл–Ром) для бега
  let i = 0; while (i < ks.length - 2 && p > ks[i + 1]) i++;
  const t = (p - ks[i]) / (ks[i + 1] - ks[i]), n = vs.length - 1, g = j => vs[((j % n) + n) % n];
  const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function cyc(T, t) { const tot = T[0] + T[1] + T[2] + T[3]; let c = t % tot; if (c < T[0]) return ease(c / T[0]); if ((c -= T[0]) < T[1]) return 1; if ((c -= T[1]) < T[2]) return 1 - ease(c / T[2]); return 0; }
const SPINE = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'], NECK = ['neck01', 'neck02', 'neck03', 'head'];
function neckFlex(b, deg) { NECK.forEach((n, i) => { b.B(n).quaternion.copy(Q(X, deg * [0.3, 0.25, 0.2, 0.25][i])); }); b.upd(); }
const sideOf = s => s === 'L' ? 1 : -1;
const legIK = (b, s, A, pole) => b.limb(`upperleg01.${s}`, `upperleg02.${s}`, `lowerleg01.${s}`, `lowerleg02.${s}`, `foot.${s}`, A, pole);
const armIK = (b, s, W, pole) => b.limb(`upperarm01.${s}`, `upperarm02.${s}`, `lowerarm01.${s}`, `lowerarm02.${s}`, `wrist.${s}`, W, pole);
const legDirs = (b, s, d1, d2) => b.dirs(`upperleg01.${s}`, `upperleg02.${s}`, `lowerleg01.${s}`, `lowerleg02.${s}`, `foot.${s}`, d1, d2);
const armDirs = (b, s, d1, d2) => b.dirs(`upperarm01.${s}`, `upperarm02.${s}`, `lowerarm01.${s}`, `lowerarm02.${s}`, `wrist.${s}`, d1, d2);
function rootAt(b, q, pos) { const r = b.B('root'); r.quaternion.copy(q); r.position.copy(pos); b.upd(); }
const fore = (b, s) => b.wp('wrist.' + s).sub(b.wp('lowerarm01.' + s)).normalize();
const mid = (b, a, c) => b.wp(a).add(b.wp(c)).multiplyScalar(0.5);

// ---------- 1. Отжимания ----------
const PUSH = { T: [1.2, 0.2, 0.8, 0.3] };
function pushBase(b, alpha) {
  b.reset();
  rootAt(b, Q(X, 90 - alpha), b.restPos[0].clone());
  for (const s of ['L', 'R']) b.B('toes.' + s).quaternion.copy(Q(X, -(90 - alpha) + 8));
  b.upd();
  const ball = mid(b, 'toes.L', 'toes.R'); b.moveRoot(V(0, 0.022 - ball.y, -ball.z));
}
// место локтя при данном направлении сгиба — тем же расчётом, что в limb (body.js), но без поворота костей (8.2.33): подбор локтя отжиманий
// раньше выставлял руку на каждой из 24 проб — ≈ 50 пересчётов руки за кадр и ≈ 126 КБ мусора за кадр (падение кадров на телефоне)
function elbowOf(b, s, W) {
  const S = b.wp('upperarm01.' + s), B1 = b.wp('lowerarm01.' + s), l1 = B1.distanceTo(S), l2 = b.wp('wrist.' + s).distanceTo(B1);
  const d = W.clone().sub(S), Ln = Math.min(d.length(), (l1 + l2) * 0.9995), dir = d.normalize();
  const ca = (l1 * l1 + Ln * Ln - l2 * l2) / (2 * l1 * Ln), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  return pole => { const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(); return S.clone().addScaledVector(dir, l1 * ca).addScaledVector(perp, l1 * sa); };
}
function pushPose(b, alpha) {
  pushBase(b, alpha);
  const S = { L: b.wp('upperarm01.L'), R: b.wp('upperarm01.R') };
  for (const s of ['L', 'R']) {
    const sg = sideOf(s), W = V(PUSH.wx * sg, 0.045, PUSH.wz);
    // локти назад вдоль корпуса, отведение ≈ 15° (вид сверху)
    let lo = 0, hi = 3; const fl = E => { const d = E.clone().sub(S[s]); d.y = 0; return d.length() < 1e-4 ? 0 : Math.acos(Math.max(-1, Math.min(1, d.normalize().dot(V(0, 0, -1))))) / D2R; };
    const el = elbowOf(b, s, W);
    let m = 0; for (let i = 0; i < 24; i++) { m = (lo + hi) / 2; fl(el(V(sg * m, 1, -1).normalize())) < 15 ? lo = m : hi = m; }
    armIK(b, s, W, V(sg * m, 1, -1).normalize());
    b.hand(s, V(sg * 0.05, -0.12, 1), V(sg, 0, 0));
  }
}
function pushInit(b, trunkPts) {
  const reach = (b.len.upper + b.len.fore) * 0.999;
  let lo = 0, hi = 40;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; pushBase(b, m); const S = b.wp('upperarm01.L'); const need = 0.045 + Math.sqrt(reach * reach - 0.03 * 0.03); S.y < need ? lo = m : hi = m; }
  PUSH.aTop = (lo + hi) / 2; pushBase(b, PUSH.aTop);
  const S = b.wp('upperarm01.L'); PUSH.wx = Math.abs(S.x) + 0.01; PUSH.wz = S.z - 0.03;
  lo = 0; hi = PUSH.aTop;   // низ: грудь, шея, голова — 6 см над полом
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; pushBase(b, m); (trunkPts(b) < 0.06) ? lo = m : hi = m; }
  PUSH.aBot = (lo + hi) / 2;
}

// ---------- 2. Приседания: три положения по сборке пользователя 134 (8.2.22) — верх / середина / низ ----------
// kn — угол в колене (180° — нога прямая), sh — наклон голени вперёд, ln — наклон корпуса вперёд (от середины тазобедренных к шее),
// pt — таз относительно корпуса (+ отклячить / − подкрутить), nk — шея (шейные позвонки, + вниз / − вверх), hh — голова относительно шеи (+ вниз / − вверх) (8.2.23),
// a — рука вперёд (0° — вниз, 90° — параллельно полу), c — в сторону (+) / внутрь (−), el — угол в локте; правая рука — зеркально.
// Между положениями — монотонная кривая (без «перелёта»), вниз и вверх по одному пути; таз и корпус рассчитываются при запуске (sqInit)
const SQUAT = { T: [1.1, 0.2, 1.2, 0.4] };   // опускание / пауза внизу / подъём / пауза наверху, с — с v8.2.29 по сборке пользователя 134a (было 1,2 / 0,2 / 0,8 / 0,3)
// подъём ключиц (8.2.24, по снимкам с замером плеча, решение пользователя): кожа верха плеча в модели привязана к плечевой кости и при подъёме руки
// проседает — шея над плечами «удлиняется»; ключица поднимается вместе с рукой (значения больше анатомических 10–15° — из-за привязки кожи)
const CLAV = { squat: 15, pullHang: 50, pullTop: 6, press: 40 };   // приседания: 8.2.24 — 40°, с 8.2.25 — 15° (плечи уходили слишком высоко — решение пользователя по снимкам)   // приседания — при руке вперёд на 90° (доля a / 90, не больше 1,3); подтягивания — вис / верх; пресс — во всех фазах
const clavUp = (b, e) => { b.B('clavicle.L').quaternion.copy(Q(Z, e)); b.B('clavicle.R').quaternion.copy(Q(Z, -e)); b.upd(); };
// верх: руки — с v8.2.29 по сборке пользователя 134a (было 2 / 19 / 167); середина и низ — сборка 134
const SQ_KEYS = [
  { kn: 180, sh: 0, ln: 1, pt: -10, nk: 0, hh: 0, a: 4, c: 8, el: 172 },
  { kn: 92, sh: 33, ln: 21, pt: -13, nk: -6, hh: -2, a: 41, c: 3, el: 149 },
  { kn: 59, sh: 36, ln: 35, pt: -20, nk: -12, hh: -3, a: 83, c: -4, el: 161 },
];
const SQ_FEET = { w: 22, toe: 10, ko: 10 };   // ширина между щиколотками (см), разворот носков, разведение коленей наружу (°)
const SQ_F = ['rr', 'pt', 'hy', 'hz', 'nk', 'hh', 'a', 'c', 'el'];
let SQ_D = null;
function mono3(y, s) {   // монотонная кубическая кривая через (0, y0), (0,5, y1), (1, y2)
  const h = 0.5, d0 = (y[1] - y[0]) / h, d1 = (y[2] - y[1]) / h, m1 = d0 * d1 > 0 ? 2 * d0 * d1 / (d0 + d1) : 0;
  const end = (a, c) => { let m = (3 * a - c) / 2; if (Math.sign(m) !== Math.sign(a)) m = 0; else if (Math.sign(a) !== Math.sign(c) && Math.abs(m) > 3 * Math.abs(a)) m = 3 * a; return m; };
  const i = s <= 0.5 ? 0 : 1, t = (s - i * 0.5) / h, ma = i ? m1 : end(d0, d1), mb = i ? end(d1, d0) : m1, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * ma + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * mb;
}
function sqBase(b, rr, pt, hy, hz) {   // корпус с тазом (rr), таз относительно корпуса (pt — поясница в обратную сторону), середина таза в (0, hy, hz)
  b.reset();
  rootAt(b, Q(X, rr), b.restPos[0].clone());
  if (pt) { b.B('spine05').quaternion.copy(Q(X, -pt * 0.6)); b.B('spine04').quaternion.copy(Q(X, -pt * 0.4)); b.upd(); }
  const h = mid(b, 'upperleg01.L', 'upperleg01.R'); b.moveRoot(V(0, hy, hz).sub(h));
}
function sqLeg(b, s, T, pole) {   // как legIK, но колено может разогнуться полностью (180°)
  const S = b.wp(`upperleg01.${s}`), l1 = b.wp(`lowerleg01.${s}`).distanceTo(S), l2 = b.wp(`foot.${s}`).distanceTo(b.wp(`lowerleg01.${s}`));
  const d = T.clone().sub(S), Ln = Math.min(d.length(), l1 + l2), dir = d.normalize();
  const ca = Math.min(1, (l1 * l1 + Ln * Ln - l2 * l2) / (2 * l1 * Ln)), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const E = S.clone().addScaledVector(dir, l1 * ca).addScaledVector(perp, l1 * sa), Tn = S.clone().addScaledVector(dir, Ln);
  legDirs(b, s, E.clone().sub(S).normalize(), Tn.sub(E).normalize());
}
const sqAnk = (b, sg) => V(sg * SQ_FEET.w / 200, b.ankleY, -0.02);
function sqLegs(b, only) {
  for (const sd of only ? [only] : ['L', 'R']) {
    const sg = sideOf(sd), ko = SQ_FEET.ko * D2R, out = V(Math.sin(ko) * sg, 0, Math.cos(ko));
    sqLeg(b, sd, sqAnk(b, sg), out.clone().add(V(0, 0.2, 0)));
    b.setWorldQuat('foot.' + sd, Q(Y, SQ_FEET.toe * sg));
  }
}
// руки: отсчёт — от прежнего положения 8.2.0–8.2.21 (руки вперёд, локти ≈ 12°): плоскость сгиба локтя и кисть поворачиваются вместе с рукой
const SQA = (() => {
  const d1 = V(-0.04, -0.09, 1).normalize(), d2 = V(-0.07, 0.13, 1).normalize(), h = V(0, -0.05, 1).normalize();
  const nb = (d) => X.clone().addScaledVector(d, -d.x).normalize(), n0 = d1.clone().cross(d2).normalize(), b0 = nb(d1);
  return { d2, h, nb, psi: Math.atan2(d1.dot(b0.clone().cross(n0)), b0.dot(n0)) };
})();
function sqArms(b, k) {
  const A = k.a * D2R, C = k.c * D2R, d1 = V(Math.sin(C), -Math.cos(A) * Math.cos(C), Math.sin(A) * Math.cos(C));
  const n = SQA.nb(d1).applyAxisAngle(d1, SQA.psi), d2 = d1.clone().applyAxisAngle(n, (180 - k.el) * D2R);
  const rq = new THREE.Quaternion().setFromUnitVectors(SQA.d2, d2), hd = SQA.h.clone().applyQuaternion(rq), lat = X.clone().applyQuaternion(rq), mx = v => V(-v.x, v.y, v.z);
  armDirs(b, 'L', d1, d2); b.hand('L', hd, lat);
  armDirs(b, 'R', mx(d1), mx(d2)); b.hand('R', mx(hd), mx(lat));
}
const sqHipC = b => mid(b, 'upperleg01.L', 'upperleg01.R');
const sqLean = b => { const H = sqHipC(b), N = b.wp('neck01'); return Math.atan2(N.z - H.z, N.y - H.y) / D2R; };
const sqShin = b => { const K = b.wp('lowerleg01.L'), A = b.wp('foot.L'); return Math.atan2(K.z - A.z, K.y - A.y) / D2R; };
function sqSolveKey(b, k) {   // положение → поворот корпуса rr и середина таза (hy, hz): колено, голень и корпус — точно
  let lo = -60, hi = 120;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; sqBase(b, m, k.pt, 0, 1); sqLean(b) < k.ln ? lo = m : hi = m; }
  const rr = (lo + hi) / 2; b.reset();
  const l1 = b.wp('lowerleg01.L').distanceTo(b.wp('upperleg01.L')), l2 = b.wp('foot.L').distanceTo(b.wp('lowerleg01.L'));
  sqBase(b, rr, k.pt, 0, 1); const off = b.wp('upperleg01.L').sub(sqHipC(b)), An = sqAnk(b, 1);
  const d = Math.sqrt(Math.max(0, l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(Math.min(180, k.kn) * D2R)));
  const dx = off.x - An.x, r = Math.sqrt(Math.max(1e-8, d * d - dx * dx));
  const at = ph => { const hy = An.y + r * Math.cos(ph) - off.y, hz = An.z + r * Math.sin(ph) - off.z; sqBase(b, rr, k.pt, hy, hz); sqLegs(b, 'L'); return { hy, hz, sh: sqShin(b) }; };
  let a = -85 * D2R, c = 85 * D2R; const up = at(c).sh > at(a).sh;
  for (let i = 0; i < 44; i++) { const m = (a + c) / 2; ((at(m).sh < k.sh) === up) ? a = m : c = m; }
  const o = at((a + c) / 2);
  return { rr, pt: k.pt, hy: o.hy, hz: o.hz, nk: k.nk, hh: k.hh, a: k.a, c: k.c, el: k.el };
}
// шея и голова раздельно (8.2.23, вариант Б): шейные позвонки — nk (доли 0,4 / 0,33 / 0,27), сустав «голова — шея» — hh; до 8.2.23 — общий наклон hd по neckFlex
function sqNeck(b, k) { ['neck01', 'neck02', 'neck03'].forEach((n, i) => b.B(n).quaternion.copy(Q(X, k.nk * [0.4, 0.33, 0.27][i]))); b.B('head').quaternion.copy(Q(X, k.hh)); b.upd(); }
function sqInit(b) { SQ_D = SQ_KEYS.map(k => sqSolveKey(b, k)); b.reset(); }
function squatPose(b, s) {
  const k = {}; for (const f of SQ_F) k[f] = mono3([SQ_D[0][f], SQ_D[1][f], SQ_D[2][f]], Math.max(0, Math.min(1, s)));
  sqBase(b, k.rr, k.pt, k.hy, k.hz); sqNeck(b, k); sqLegs(b); clavUp(b, CLAV.squat * Math.max(0, Math.min(1.3, k.a / 90))); sqArms(b, k);
}

// ---------- 3. Пресс: внизу поясница прижата к полу (таз подкручен), грудной отдел скруглён — лопатки над полом;
//            при подъёме сгиб спины только нарастает; верх — корпус ≈ 70° к полу ----------
const PRESS = { T: [1.0, 0.25, 1.3, 0.3] };
// зоны спины по положению в покое (стоя: спина — отрицательные z)
const ZN = {
  pB: (x, y, z) => y > 0.80 && y < 0.98 && z < -0.05 && Math.abs(x) < 0.16,   // ягодицы
  pL: (x, y, z) => y > 1.00 && y < 1.12 && z < -0.03 && Math.abs(x) < 0.06,   // поясница
  pS: (x, y, z) => y > 1.27 && y < 1.42 && z < -0.05 && Math.abs(x) > 0.03 && Math.abs(x) < 0.16,   // лопатки
  pAll: (x, y, z) => y > 0.70 && y < 1.80 && z < 0.0 && Math.abs(x) < 0.2,
};
const zmin = (b, k) => b.zoneMinY(k, ZN[k]);
function pressAt(b, P, fl, ft, fn) {
  b.reset();
  const q = Q(X, -90 + P), off = V(0, 0, 0.115 * Math.cos(P * D2R)).applyQuaternion(q);
  rootAt(b, q, b.restPos[0].clone()); const h = b.wp('root'); b.moveRoot(off.clone().sub(h));
  if (PRESS_HZ != null) { const H = mid(b, 'upperleg01.L', 'upperleg01.R'); b.moveRoot(V(0, 0, PRESS_HZ + pressDz(P) - H.z)); }   // 8.2.27: таз — по перекату
  const w = [fl * 0.55, fl * 0.45, ft * 0.30, ft * 0.35, ft * 0.35];
  SPINE.forEach((n, i) => b.B(n).quaternion.copy(Q(X, w[i]))); b.upd(); neckFlex(b, fn);
  const legs = () => { for (const sd of ['L', 'R']) { const sg = sideOf(sd); legIK(b, sd, V(sg * 0.12, b.ankleY, 0.50), V(sg * 0.1, 1, 0.3)); b.setWorldQuat('foot.' + sd, new THREE.Quaternion()); } };
  for (let i = 0; i < 2; i++) { legs(); b.moveRoot(V(0, -zmin(b, 'pAll'), 0)); }   // самая низкая точка спины / таза / головы — на полу
  legs();
}
// числа подобраны заранее (демо 129b): таз подкручен на a°, поясница на полу, ягодицы едва над ним, лопатки ≈ 2 см над полом;
// fl / ft / fn — сгиб поясницы / грудного отдела / шеи внизу (0) и вверху (1); Pt — наклон корпуса вверху (корпус 70° к полу)
const PRESS_C = { a: 17.5, fl0: 10, ft0: 34.58, fn0: 10, fl1: 20, ft1: 49.58, fn1: 18, Pt: 22.74 };
// 8.2.27 (решение пользователя по снимкам сбоку): перекат на ягодицах без проскальзывания — опора переходит с крестца на седалищные бугры,
// точка тела, касающаяся пола, в каждый миг стоит на месте; таз при этом сам продвигается к стопам (≈ 6 см к верху).
// Путь таза считается по фигуре при запуске сцены (pressInit): шаг подъёма → точка касания сдвинулась по полу на d → таз сдвигается на −d.
// До 8.2.25 таз уезжал к пяткам на 10,9 см (тело проскальзывало вперёд — «скольжение»), в 8.2.26 стоял на месте (проскальзывание назад — «пробуксовка»).
let PRESS_HZ = null, PRESS_ROLL = null, PRESS_DZ = 0;
// зона опоры при перекате (по положению в покое): ягодицы, крестец и поясница
const ZR = (x, y, z) => y > 0.70 && y < 1.12 && z < 0.0 && Math.abs(x) < 0.16;
function pressDz(P) {
  const T = PRESS_ROLL; if (!T) return PRESS_DZ;
  if (P <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (P <= T[i][0]) { const a = T[i - 1], c = T[i], f = (P - a[0]) / ((c[0] - a[0]) || 1); return a[1] + (c[1] - a[1]) * f; }
  return T[T.length - 1][1];
}
// 8.2.30: путь таза считается полностью один раз и запоминается на устройстве до следующего обновления техники —
// ключ PRESS_CACHE, метка — номер техники TECH_ID (обязан совпадать с TECH_VERSION в sw.js — проверка TQ13j; номер меняется при любой
// правке файлов tech/ — проверка S9), поэтому устаревшая таблица после обновления не используется; запомнить нельзя — считается каждый раз, как раньше.
// Полный расчёт — ≈ 1,6 с на компьютере и несколько секунд на телефоне при первом открытии техники; с таблицей — сцена ≈ 0,1 с.
const TECH_ID = 't8', PRESS_CACHE = 'sl_tech_press_roll';
function pressCacheGet(hz) {
  try { const c = JSON.parse(self.localStorage.getItem(PRESS_CACHE));
    if (c && c.id === TECH_ID && c.hz === hz && Array.isArray(c.t) && c.t.length > 1 && c.t.every(p => Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]))) return c.t;
  } catch (e) {}
  return null;
}
function pressCachePut(hz, t) { try { self.localStorage.setItem(PRESS_CACHE, JSON.stringify({ id: TECH_ID, hz, t })); } catch (e) {} }
function pressInit(b) {
  PRESS_HZ = null; PRESS_ROLL = null; PRESS_DZ = 0;
  pressPose(b, 0); PRESS_HZ = mid(b, 'upperleg01.L', 'upperleg01.R').z;
  const got = pressCacheGet(PRESS_HZ);
  if (got) { PRESS_ROLL = got; b.reset(); return; }
  const c = PRESS_C, N = 120, T = [[-c.a, 0]];
  for (let k = 0; k < N; k++) {
    // точки у опоры (до 1,5 см над нижней, ±3 см вдоль тела): их сдвиг по полу за шаг, приведённый к высоте пола, — проскальзывание
    pressPose(b, k / N); const lo = b.zoneLow('pR', ZR), near = [];
    for (const i of b.zn.pR) { const q = b.ptWorld(i); if (q.y < lo.y + 0.015 && Math.abs(q.z - lo.z) < 0.03) near.push([i, q.y - lo.y, q.z]); }
    pressPose(b, (k + 1) / N);
    let n = 0, sh = 0, sd = 0, shh = 0, shd = 0;
    for (const [i, h, z] of near) { const d = b.ptWorld(i).z - z; n++; sh += h; sd += d; shh += h * h; shd += h * d; }
    const den = n * shh - sh * sh, slope = n > 1 && den > 1e-9 ? (n * shd - sh * sd) / den : 0;
    PRESS_DZ -= (sd - slope * sh) / n;   // сдвиг у самого пола — обратно тазом
    T.push([lerp(-c.a, c.Pt, (k + 1) / N), PRESS_DZ]);
  }
  PRESS_ROLL = T; PRESS_DZ = 0; b.reset(); pressCachePut(PRESS_HZ, T);
}
function pressPose(b, s) {
  const c = PRESS_C, se = 1 - (1 - s) * (1 - s);   // грудной отдел сгибается с начала подъёма
  pressAt(b, lerp(-c.a, c.Pt, s), lerp(c.fl0, c.fl1, s), lerp(c.ft0, c.ft1, se), lerp(c.fn0, c.fn1, se));
  clavUp(b, CLAV.press);   // 8.2.24: руки за головой во всех фазах
  const qh = b.wq('head'), hm = b.B('head').matrixWorld, hf = Z.clone().applyQuaternion(qh), hu = Y.clone().applyQuaternion(qh);
  for (const sd of ['L', 'R']) {
    const sg = sideOf(sd), hs = X.clone().applyQuaternion(qh).multiplyScalar(sg), W = V(sg * 0.05, 0.075, -0.105).applyMatrix4(hm);
    const pole = hf.clone().addScaledVector(hs, 0.5).addScaledVector(hu, 0.2);   // локти вперёд
    armIK(b, sd, W, pole); b.handV(sd, hs.clone().negate().addScaledVector(hu, 0.2), b.wp('head').addScaledVector(hu, 0.08).sub(b.wp('wrist.' + sd)));
  }
}

// ---------- 4. Подтягивания: перекладина в воздухе, прямой хват ----------
const BAR = { y: 2.30, z: 0.03, r: 0.016, len: 1.25 };   // перекладина ⌀ 3,2 см (8.2.18; было 4 см)
const PULL = { T: [1.0, 0.3, 1.4, 0.3], dz: 0.02, gz: 0.30 };   // gz — хват (центр запястья от середины; с v8.2.28 — 60 см между запястьями, было 58), dz — начальное положение кисти (окончательное — pullHands)
// v8.2.28 — сборка пользователя 135a (редактор — демо 135a): три положения — вис / середина / верх, между ними монотонная кривая, вниз и вверх по одному пути.
// lb — наклон корпуса назад (ноги вперёд), bz — плечи позади перекладины, см, hd — голова относительно корпуса (+ вниз);
// hf — бедро вперёд от линии корпуса, kn — угол в колене (180 — прямая), ft — угол голень — стопа (90 — под прямым углом; 135 = голеностоп +45°),
// fr — разворот стопы (носок наружу +), fi — стопа на ребро (подошва наружу +), kg / ag — между центрами коленей / щиколоток, см; ew — локти: в стороны 0° / вперёд 90°
// до 8.2.28: ноги прямые 8° вперёд, стопа 153° (голеностоп +63° — пятки торчали назад), колени 22 см, локти 11°, хват 58 см
const PULL_KEYS = [
  { lb: 2, bz: 0, hd: 0, hf: 5, kn: 172, ft: 135, fr: 8, fi: 0, kg: 20, ag: 20, ew: -11 },
  { lb: 7, bz: 14, hd: -6, hf: 1, kn: 172, ft: 135, fr: 8, fi: 0, kg: 20, ag: 20, ew: 59 },
  { lb: 12, bz: 16, hd: -12, hf: -4, kn: 174, ft: 135, fr: 8, fi: 0, kg: 20, ag: 20, ew: 49 },
];
const PU_F = ['lb', 'bz', 'hd', 'hf', 'kn', 'ft', 'fr', 'fi', 'kg', 'ag', 'ew'];
let PU_POLE = 0;   // направление локтя (полюс armIK) в текущем кадре — его же берёт pullHands
const pullPole = sg => V(sg * Math.cos(PU_POLE * D2R), -0.45, Math.sin(PU_POLE * D2R)).normalize();
function puLegs(b, k) {
  const rq = Q(X, -k.lb);
  for (const sd of ['L', 'R']) {
    const sg = sideOf(sd), H = b.wp('upperleg01.' + sd);
    const l1 = b.wp('lowerleg01.' + sd).distanceTo(H), l2 = b.wp('foot.' + sd).distanceTo(b.wp('lowerleg01.' + sd));
    const fit = (d, from, len, x) => { const dx = Math.max(-0.95, Math.min(0.95, (x - from.x) / len)), r = Math.hypot(d.y, d.z) || 1, f = Math.sqrt(1 - dx * dx) / r; return V(dx, d.y * f, d.z * f); };
    const t0 = V(0, -Math.cos(k.hf * D2R), Math.sin(k.hf * D2R)).applyQuaternion(rq);
    const d1 = fit(t0, H, l1, sg * k.kg / 200), K = H.clone().addScaledVector(d1, l1);
    const d2 = fit(d1.clone().applyAxisAngle(X, (180 - k.kn) * D2R), K, l2, sg * k.ag / 200);
    legDirs(b, sd, d1, d2);
    // стопа: сгиб в голеностопе, разворот вокруг оси голени, на ребро — вокруг оси стопы
    const up = d2.clone().negate(), fd = d2.clone().applyAxisAngle(X, -(180 - k.ft) * D2R).applyAxisAngle(up, sg * k.fr * D2R);
    b.aim('foot.' + sd, fd, b.footRest[sd]);
    if (k.fi) b.setWorldQuat('foot.' + sd, Q(fd, sg * k.fi).multiply(b.wq('foot.' + sd)));
  }
}
function pullPose(b, s) {
  b.reset(); s = Math.max(0, Math.min(1, s));
  const k = {}; for (const f of PU_F) k[f] = mono3(PULL_KEYS.map(o => o[f]), s);
  PU_POLE = k.ew;
  const gz = PULL.gz, Wy = BAR.y - 0.045;
  rootAt(b, Q(X, -k.lb), b.restPos[0].clone());
  for (const sd of ['L', 'R']) b.B('clavicle.' + sd).quaternion.copy(Q(Z, sideOf(sd) * lerp(CLAV.pullHang, CLAV.pullTop, s)));   // до 8.2.24 — 16 / 6
  neckFlex(b, k.hd); b.upd();
  const reach = (b.len.upper + b.len.fore) * 0.995, Sm = mid(b, 'upperarm01.L', 'upperarm01.R'), sx = Math.abs(b.wp('upperarm01.L').x);
  const shHang = Wy - Math.sqrt(Math.max(0.01, reach * reach - (gz - sx) * (gz - sx)));
  b.moveRoot(V(0, lerp(shHang, BAR.y - 0.12, s), -k.bz / 100).sub(Sm));
  puLegs(b, k);
  for (const sd of ['L', 'R']) {
    const sg = sideOf(sd);
    armIK(b, sd, V(sg * gz, Wy, BAR.z - 0.02 - PULL.dz), pullPole(sg));
    b.hand(sd, V(0, 1, 0.12), V(sg, 0, 0));
  }
}


// ---------- 5. Бег на месте: по раскадровкам пользователя, лёгкий (158 шагов в минуту; до 8.2.21 — 170) ----------
const RP = [0, 0.15, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
const RUNM = {
  light: { spm: 158, lean: 6, lift: 0.025, hip: [22, 12, 0, -14, -10, 8, 28, 42, 38, 22], knee: [18, 38, 35, 22, 55, 92, 100, 70, 30, 18], ank: [3, 15, 18, -22, -15, 0, 5, 6, 2, 3] },
};
const runT = m => 60 / RUNM[m].spm * 2;
function runLeg(b, sd, p, M) {
  const h = smoothKeys(RP, M.hip, p) * D2R, k = smoothKeys(RP, M.knee, p) * D2R, a = smoothKeys(RP, M.ank, p);
  const d1 = V(0, -Math.cos(h), Math.sin(h)), as = h - k, d2 = V(0, -Math.cos(as), Math.sin(as));
  legDirs(b, sd, d1, d2); b.setWorldQuat('foot.' + sd, Q(X, -(as / D2R) - a));
}
const RUN = {};
function runBase(b, p, y, M, twk) {
  b.reset();
  // поворот корпуса: плечи — за выносимой вперёд рукой (±twk), таз — навстречу (вдвое меньше); голова смотрит вперёд
  const hm = (Math.max(...M.hip) + Math.min(...M.hip)) / 2, hh = (Math.max(...M.hip) - Math.min(...M.hip)) / 2;
  const aL = -(smoothKeys(RP, M.hip, p) - hm) / hh, k = twk === undefined ? 8 : twk, sh = -k * aL, pv = (twk === undefined ? k * 0.5 : 7) * aL;   // таз: ±7° при беге (как до 8.2.12)
  rootAt(b, Q(X, M.lean).multiply(Q(Y, pv)), V(b.restPos[0].x, y, b.restPos[0].z));
  for (const n of ['spine03', 'spine02', 'spine01']) b.B(n).quaternion.copy(Q(Y, (sh - pv) / 3));
  b.upd(); neckFlex(b, -M.lean * 0.9); b.B('neck01').quaternion.multiply(Q(Y, -sh)); b.upd();
  runLeg(b, 'L', p, M); runLeg(b, 'R', (p + 0.5) % 1, M);
}
function runLow(b) { return Math.min(...['L', 'R'].map(s => Math.min(b.wp('toes.' + s).y - 0.022, b.wp('foot.' + s).y - b.ankleY))); }
const RUN_TW = 20;   // поворот плечевого пояса ±20° (8.2.21, сборка 133; 8.2.20 — ±18°, 8.2.12 — ±14°)
// руки при беге (8.2.12, сборка пользователя в демо 131d; числа — сборка 133, 8.2.20): четыре ключевых положения левой руки по фазе цикла,
// между ними — плавная замкнутая кривая; правая — зеркально, со сдвигом на полцикла. Углы — в осях плечевого пояса:
// sf — плечо вперёд (+) / назад (−), sa — от корпуса в сторону, el — угол в локте, fr — предплечье внутрь (+)
const ARM_KP = [0.15, 0.4, 0.65, 0.9];   // середина вперёд, впереди, середина назад, сзади
const ARM_KEYS = [   // сборка пользователя 133 (8.2.21)
  { sf: -19, sa: 16, el: 83, fr: 25 },
  { sf: 1, sa: 22, el: 81, fr: 22 },
  { sf: -26, sa: 7, el: 82, fr: 8 },
  { sf: -45, sa: 11, el: 71, fr: 15 },
];
function crPer(ks, vs, p) {   // замкнутая кривая Катмулла–Рома по ключам ks (возрастают, в [0, 1))
  const n = ks.length; let i = n - 1; for (let j = 0; j < n; j++) if (p >= ks[j]) i = j;
  const k0 = ks[i], k1 = i + 1 < n ? ks[i + 1] : ks[0] + 1, u = ((p < k0 ? p + 1 : p) - k0) / (k1 - k0);
  const P0 = vs[(i - 1 + n) % n], P1 = vs[i], P2 = vs[(i + 1) % n], P3 = vs[(i + 2) % n];
  return 0.5 * (2 * P1 + (-P0 + P2) * u + (2 * P0 - 5 * P1 + 4 * P2 - P3) * u * u + (-P0 + 3 * P1 - 3 * P2 + P3) * u * u * u);
}
function girdle(b) {   // оси плечевого пояса: X — к левому плечу, Y — к шее, Z — вперёд
  const L = b.wp('upperarm01.L'), R = b.wp('upperarm01.R'), N = b.wp('neck01'), o = L.clone().add(R).multiplyScalar(0.5);
  const gx = L.clone().sub(R).normalize(), gy = N.clone().sub(o); gy.addScaledVector(gx, -gy.dot(gx)).normalize();
  return { X: gx, Y: gy, Z: gx.clone().cross(gy) };
}
function runArm(b, sd, ph, F) {
  const sg = sideOf(sd), k = {};
  for (const n of ['sf', 'sa', 'el', 'fr']) k[n] = crPer(ARM_KP, ARM_KEYS.map(a => a[n]), ph);
  const sf = k.sf * D2R, sa = k.sa * D2R;
  const u1 = V(sg * Math.sin(sa), -Math.cos(sa) * Math.cos(sf), Math.cos(sa) * Math.sin(sf)).normalize();
  let f0 = V(0, 0, 1).addScaledVector(u1, -u1.z); if (f0.lengthSq() < 1e-6) f0 = V(0, 1, 0).addScaledVector(u1, -u1.y); f0.normalize();
  const f1 = f0.applyAxisAngle(u1, sg * k.fr * D2R), bb = (180 - k.el) * D2R;
  const u2 = u1.clone().multiplyScalar(Math.cos(bb)).addScaledVector(f1, Math.sin(bb)).normalize();
  const w = v => V(0, 0, 0).addScaledVector(F.X, v.x).addScaledVector(F.Y, v.y).addScaledVector(F.Z, v.z).normalize();
  const d1 = w(u1), d2 = w(u2);
  armDirs(b, sd, d1, d2);
  b.hand(sd, d2.clone(), V(0, -1, 0).addScaledVector(V(sg, 0, 0), 0.2));   // кулак: большой палец сверху, ладонь к телу
}
function runInit(b) {
  for (const mode of ['light']) {
    const M = RUNM[mode], N = 120, yc = [];
    for (let i = 0; i <= N; i++) { runBase(b, i / N, 1, M); yc.push(1 - runLow(b)); }
    const tbl = yc.slice();
    for (let i = 0; i <= N; i++) { const p = i / N; if (p % 0.5 >= 0.4) { const a = Math.floor(p / 0.5) * 0.5 + 0.4, k = (p - a) / 0.1, ya = yc[Math.round(a * N)], yb = yc[Math.round(((a + 0.1) % 1) * N)]; tbl[i] = lerp(ya, yb, k) + M.lift * Math.sin(Math.PI * k); } }
    runBase(b, 0, 1, M); const z0 = b.wp('foot.L').z; runBase(b, 0.4, 1, M); const z1 = b.wp('foot.L').z;
    RUN[mode] = { tbl, v: (z0 - z1) / (0.4 * runT(mode)), base: Math.min(...tbl) + 0.008 };
  }
}
function runPose(b, t) {
  const mode = 'light', M = RUNM[mode], p = (t / runT(mode)) % 1;
  // корпус с плавной волной ≈ 2 см (выше всего — в полёте); опорная нога подгибается, чтобы стопа не уходила в пол
  const y = RUN[mode].base + 0.02 * (0.5 + 0.5 * Math.cos(4 * Math.PI * (p - 0.45)));
  runBase(b, p, y, M, RUN_TW);
  for (const sd of ['L', 'R']) {
    const low = Math.min(b.wp('toes.' + sd).y - 0.022, b.wp('foot.' + sd).y - b.ankleY);
    if (low < 0) {
      const fq = b.wq('foot.' + sd), A = b.wp('foot.' + sd).add(V(0, -low, 0)), K = b.wp('lowerleg01.' + sd), H = b.wp('upperleg01.' + sd);
      const pole = K.clone().sub(H.clone().add(A).multiplyScalar(0.5)).normalize();
      legIK(b, sd, A, pole); b.setWorldQuat('foot.' + sd, fq);
    }
  }
  const F = girdle(b);
  for (const sd of ['L', 'R']) runArm(b, sd, sd === 'L' ? p : (p + 0.5) % 1, F);
}

// ---------- кисти с пальцами (8.2.18): сборка пользователя 132b, одна поза на всё упражнение ----------
// запястье: wf сгиб, wd отклонение, wt поворот предплечья; пальцы: f1 / f2 / f3, fs, ki / kp (%); большой: ta, to, tr, t1 / t2 / t3
const HP = (o) => Object.assign({ wf: 0, wd: 0, wt: 0, f1: 0, f2: 0, f3: 0, fs: 0, ki: 100, kp: 100, ta: 0, to: 0, tr: 0, t1: 0, t2: 0, t3: 0 }, o);
const HAND = {
  pushups: { L: HP({ wf: 10, wd: -12, f1: -15, f2: 2, f3: 12, ta: 9, to: -30, t2: 5, t3: 5 }) },
  squats: { L: HP({ wf: -10, wt: -24, f1: 1, f2: 4, f3: 4, fs: -8, ta: -6, to: 15, t1: 5, t2: 10, t3: 10 }) },
  pullups: { L: HP({ f1: 50, f2: 55, f3: 20, fs: -8, ki: 70, kp: 55, ta: 50, to: 40, tr: -29, t1: -5, t2: 59, t3: 45 }) },
  press: { L: HP({ wd: -5, f1: 4, f2: 4, f3: 4, fs: -8, to: 10, t2: 5, t3: 5 }), R: HP({ f2: 6, f3: 6, fs: -8, to: 10, t2: 5, t3: 5 }) },
  steps: { L: HP({ wf: 21, f1: 32, f2: 100, f3: 55, fs: -20, ki: 75, kp: 85, ta: 20, to: -5, tr: -5, t1: 20, t2: 20, t3: 45 }) },
};
const handP = (ex, s) => HAND[ex][s] || HAND[ex].L;
// пресс: левая кисть ладонью на затылке, правая — на ней; пальцы поперёк затылка, локти вперёд. Запястья — в системе головы, м
// (по сборке: левая «назад» −1 см, правая −3 см; кисти слегка пересекаются — оставлено решением пользователя)
const PRESS_W = { L: [0.102, 0.07, -0.098], R: [-0.102, 0.07, -0.130] };
function pressHands(b) {
  const qh = b.wq('head'), hm = b.B('head').matrixWorld, hf = Z.clone().applyQuaternion(qh), hu = Y.clone().applyQuaternion(qh), hx = X.clone().applyQuaternion(qh);
  for (const s of ['L', 'R']) {
    const sg = sideOf(s), W = V(...PRESS_W[s]).applyMatrix4(hm), pole = hf.clone().addScaledVector(hx, sg * 0.5).addScaledVector(hu, 0.2);
    armIK(b, s, W, pole);
    b.handV(s, hx.clone().multiplyScalar(-sg).addScaledVector(hu, 0.12), hf.clone());
  }
}
// подтягивания: основания четырёх пальцев — на одной высоте вдоль перекладины (отклонение кисти PG.wd подбирается при запуске),
// линия оснований — на PG.kn + 5 мм (сборка) выше центра перекладины: фигура в висе смещается целиком; ладонь — вплотную (PG.dz)
const PG = { kn: 0.015 + 0.005, wd: { L: 0, R: 0 }, dz: { L: 0, R: 0 } };
const knuckY = (b, s) => [2, 3, 4, 5].reduce((a, f) => a + b.wp(`finger${f}-1.${s}`).y, 0) / 4;
function pullHands(b) {
  for (const s of ['L', 'R']) { b.hand(s, V(0, 1, 0.12), V(sideOf(s), 0, 0)); b.wrist(s, Object.assign({}, handP('pullups', s), { wd: handP('pullups', s).wd + PG.wd[s] })); }
  const dy = (knuckY(b, 'L') + knuckY(b, 'R')) / 2 - (BAR.y + PG.kn);
  b.moveRoot(V(0, -dy, 0));
  for (const s of ['L', 'R']) {
    const sg = sideOf(s), W = b.wp('wrist.' + s);
    armIK(b, s, V(W.x, W.y, BAR.z - BAR.r - PG.dz[s]), pullPole(sg));
    b.hand(s, V(0, 1, 0.12), V(sg, 0, 0)); b.wrist(s, Object.assign({}, handP('pullups', s), { wd: handP('pullups', s).wd + PG.wd[s] }));
  }
}
// ладонь у перекладины: наименьшее расстояние от вершин ладони (запястье, пястные кости) до поверхности перекладины
function palmGap(b, s) {
  const d = data().hi, m = b.skin(), ok = new Set(['wrist.' + s].concat([1, 2, 3, 4].map(k => `metacarpal${k}.${s}`)).map(n => b.idx[n]));
  let g = 9;
  for (let v = data().handFrom; v < d.pos.length / 3; v++) { if (!ok.has(d.si[v * 4]) || d.sw[v * 4] < 200) continue; const x = d.pos[v * 3], y = d.pos[v * 3 + 1], z = d.pos[v * 3 + 2]; let Yy = 0, Zz = 0;
    for (let k = 0; k < 4; k++) { const w = d.sw[v * 4 + k] / 255; if (!w) continue; const o = d.si[v * 4 + k] * 16; Yy += w * (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]); Zz += w * (m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]); }
    g = Math.min(g, Math.hypot(Yy - BAR.y, Zz - BAR.z) - BAR.r); }
  return g;
}
function pullHandsInit(b) {
  PG.dz = { L: 0, R: 0 };
  const kd = (s, m) => { PG.wd[s] = m; pose(b, 'pullups', 0); return b.wp(`finger5-1.${s}`).y - b.wp(`finger2-1.${s}`).y; };
  for (const s of ['L', 'R']) { let lo = -40, hi = 40; const sl = Math.sign(kd(s, lo)); for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; Math.sign(kd(s, m)) === sl ? lo = m : hi = m; } PG.wd[s] = (lo + hi) / 2; }
  for (const s of ['L', 'R']) { let lo = -0.02, hi = 0.06; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; PG.dz[s] = m; pose(b, 'pullups', 0); palmGap(b, s) < 0.003 ? lo = m : hi = m; } PG.dz[s] = hi; }
}
// отжимания: ладонь на полу — запястье на 4 см над полом (ниже, чем у варежки): фигура чуть поворачивается вокруг носков, руки — заново
const PUSH_WY = 0.040;
function pushHands(b) {
  const W0 = { L: b.wp('wrist.L'), R: b.wp('wrist.R') }, dy = (W0.L.y + W0.R.y) / 2 - PUSH_WY;
  const pv = mid(b, 'toes.L', 'toes.R'), Sm = mid(b, 'upperarm01.L', 'upperarm01.R');
  const q = Q(X, Math.atan2(dy, Math.max(0.3, Sm.z - pv.z)) / D2R), r = b.B('root');
  r.position.sub(pv).applyQuaternion(q).add(pv); r.quaternion.premultiply(q); b.upd();
  for (const s of ['L', 'R']) {
    const sg = sideOf(s), S = b.wp('upperarm01.' + s), E = b.wp('lowerarm01.' + s), W = W0[s];
    armIK(b, s, V(W.x, PUSH_WY, W.z), E.clone().sub(S.clone().add(W).multiplyScalar(0.5)).normalize());
    b.hand(s, V(sg * 0.05, -0.12, 1), V(sg, 0, 0));
  }
}
function hands(b, ex) {
  if (ex === 'pushups') pushHands(b);
  if (ex === 'press') pressHands(b);
  if (ex === 'pullups') pullHands(b);
  for (const s of ['L', 'R']) { if (ex !== 'pullups') b.wrist(s, handP(ex, s)); b.fingers(s, handP(ex, s)); }
  b.upd();
}

// ---------- упражнения ----------
const EX = {
  pushups: { name: 'Отжимания', cam: { c: [0, 0.28, 0.95], d: 3.95, el: 7 }, sh: [0, 0.75, 0.36, 1.05], fl: 0.95 },
  squats: { name: 'Приседания', cam: { c: [0, 0.88, 0], d: 4.5, el: 6 }, sh: [0, 0.0, 0.38, 0.45], fl: 0 },
  pullups: { name: 'Подтягивания', cam: { c: [0, 1.28, 0], d: 5.5, el: 4 }, sh: [0, 0, 0.3, 0.35], fl: 0 },
  press: { name: 'Пресс', cam: { c: [0, 0.38, -0.2], d: 3.9, el: 8 }, sh: [0, -0.2, 0.36, 0.95], fl: -0.2 },
  steps: { name: 'Бег', cam: { c: [0, 0.9, 0], d: 4.5, el: 6 }, sh: [0, 0, 0.38, 0.45], fl: 0, run: true },
};
function initPoses(b) { sqInit(b); pressInit(b); pushInit(b, x => x.trunkMinY()); runInit(b); pullHandsInit(b); }
function pose(b, ex, t) {
  b.headS = 0.92;   // голова −8% (решение пользователя)
  if (ex === 'pushups') pushPose(b, lerp(PUSH.aTop, PUSH.aBot, cyc(PUSH.T, t)));
  else if (ex === 'squats') squatPose(b, cyc(SQUAT.T, t));
  else if (ex === 'press') pressPose(b, cyc(PRESS.T, t));
  else if (ex === 'pullups') pullPose(b, cyc(PULL.T, t));
  else runPose(b, t);
  hands(b, ex);
}
const floorShift = (ex, t) => ex === 'steps' ? -RUN.light.v * t : 0;   // бег на месте: пол едет назад
// суставы для 2D-схемы
// ---- точки поверхности фигуры за весь цикл (для автокадрирования) ----
const FR = {};
function cycleBox(b, ex) {   // каждая FIT_PT-я точка тела и FIT_MT-я вершина кистей (≈ 750 точек на кадр цикла, 24 кадра)
  const key = ex;
  if (FR[key]) return FR[key];
  const T = ex === 'steps' ? runT('light') : [PUSH, SQUAT, PRESS, PULL][['pushups', 'squats', 'press', 'pullups'].indexOf(ex)].T.reduce((a, c) => a + c, 0);
  const D = data(), hv = { pos: D.hi.pos.subarray(D.handFrom * 3), si: D.hi.si.subarray(D.handFrom * 4), sw: D.hi.sw.subarray(D.handFrom * 4) };
  const srcs = [[D.pt, FIT_PT], [hv, FIT_MT]], out = [];
  for (let i = 0; i < 24; i++) {
    pose(b, ex, T * i / 24); const m = b.skin();
    for (const [d, st] of srcs) for (let k = 0; k < d.si.length / 4; k += st) {
      const x = d.pos[k * 3], y = d.pos[k * 3 + 1], z = d.pos[k * 3 + 2]; let X = 0, Y = 0, Zz = 0;
      for (let j = 0; j < 4; j++) { const w = d.sw[k * 4 + j] / 255; if (!w) continue; const q = d.si[k * 4 + j] * 16;
        X += w * (m[q] * x + m[q + 4] * y + m[q + 8] * z + m[q + 12]); Y += w * (m[q + 1] * x + m[q + 5] * y + m[q + 9] * z + m[q + 13]); Zz += w * (m[q + 2] * x + m[q + 6] * y + m[q + 10] * z + m[q + 14]); }
      out.push(X, Y, Zz);
    }
  }
  if (ex === 'pullups') { const gz = PULL.gz + 0.14; for (const sx of [-gz, gz]) for (const dy of [-BAR.r, BAR.r]) out.push(sx, BAR.y + dy, BAR.z); }
  else for (const sx of [-0.2, 0.2]) out.push(sx, 0, out[2]);   // пол — в кадре
  const P = new Float32Array(out), mn = V(9, 9, 9), mx = V(-9, -9, -9);
  const Tr = ex === 'steps' ? trunkCycle(b, T) : null;
  for (let i = 0; i < P.length; i += 3) { mn.min(V(P[i], P[i + 1], P[i + 2])); mx.max(V(P[i], P[i + 1], P[i + 2])); }
  if (ex !== 'pullups') mn.y = Math.min(mn.y, 0);
  return (FR[key] = { P, Tr, mn, mx, c: mn.clone().add(mx).multiplyScalar(0.5), fit: {}, lead: {} });
}
// бег (8.2.19, решение пользователя по снимкам): по горизонтали кадр — по корпусу (грудь, живот, таз, плечевой пояс — среднее за цикл),
// а не по крайним точкам рук и ног; впереди по ходу бега — запас 3% ширины окна. Размер фигуры и вертикаль — прежние.
const TRUNK = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'root', 'pelvis.L', 'pelvis.R', 'clavicle.L', 'clavicle.R', 'neck01'], RUN_LEAD = 0.03;
function trunkCycle(b, T) {   // точки поверхности корпуса за цикл (каждая 5-я, кость корпуса — главная)
  const d = data().pt, ok = new Set(TRUNK.map(n => b.idx[n]).filter(i => i !== undefined)), out = [];
  for (let i = 0; i < 24; i++) {
    pose(b, 'steps', T * i / 24); const m = b.skin();
    for (let k = 0; k < d.si.length / 4; k += 5) {
      if (!ok.has(d.si[k * 4]) || d.sw[k * 4] < 150) continue;
      const x = d.pos[k * 3], y = d.pos[k * 3 + 1], z = d.pos[k * 3 + 2]; let X = 0, Y = 0, Zz = 0;
      for (let j = 0; j < 4; j++) { const w = d.sw[k * 4 + j] / 255; if (!w) continue; const q = d.si[k * 4 + j] * 16;
        X += w * (m[q] * x + m[q + 4] * y + m[q + 8] * z + m[q + 12]); Y += w * (m[q + 1] * x + m[q + 5] * y + m[q + 9] * z + m[q + 13]); Zz += w * (m[q + 2] * x + m[q + 6] * y + m[q + 10] * z + m[q + 14]); }
      out.push(X, Y, Zz);
    }
  }
  return new Float32Array(out);
}
// центр кадра для ракурса при расстоянии камеры dist: как fitView; у бега — сдвиг поперёк взгляда: корпус в центр + запас впереди
function frameC(bx, az, el, tanV, aspect, dist) {
  const q = fitView(bx, az, el, tanV, aspect);
  if (!bx.Tr) return q.C;
  const kk = Math.round(az * 2) / 2 + '|' + Math.round(el * 2) / 2 + '|' + aspect.toFixed(3) + '|' + dist.toFixed(4);
  if (bx.lead[kk]) return bx.lead[kk];
  const A = az * D2R, E = el * D2R, out = V(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), f = out.clone().negate();
  const r = new THREE.Vector3().crossVectors(f, Y).normalize(), cam = q.C.clone().addScaledVector(out, dist), P = bx.Tr;
  let s = 0, n = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - cam.x, y = P[i + 1] - cam.y, z = P[i + 2] - cam.z; s += (x * r.x + y * r.y + z * r.z) / (x * f.x + y * f.y + z * f.z); n++; }
  const sh = (n ? s / n : 0) * dist + r.z * RUN_LEAD * 2 * dist * tanV * aspect;   // бегун смотрит вдоль +z: r.z — доля «вбок» в кадре
  return (bx.lead[kk] = q.C.clone().addScaledVector(r, sh));
}
const FIT_K = 0.065, FIT_PT = 45, FIT_MT = 12;   // поле кадра ≈ 6,5% с каждой стороны; прореживание точек (точность кадра ≈ мм)
// вписать точки цикла в кадр камеры (направление az / el): центр и расстояние
function fitView(bx, az, el, tanV, aspect) {
  const kk = Math.round(az * 2) / 2 + '|' + Math.round(el * 2) / 2 + '|' + aspect.toFixed(3);
  if (bx.fit[kk]) return bx.fit[kk];
  const A = az * D2R, E = el * D2R, out = V(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), f = out.clone().negate();
  const r = new THREE.Vector3().crossVectors(f, Y).normalize(), u = new THREE.Vector3().crossVectors(r, f), P = bx.P;
  let r0 = 1e9, r1 = -1e9, u0 = 1e9, u1 = -1e9;
  for (let i = 0; i < P.length; i += 3) { const a = P[i] * r.x + P[i + 1] * r.y + P[i + 2] * r.z, c = P[i] * u.x + P[i + 1] * u.y + P[i + 2] * u.z; if (a < r0) r0 = a; if (a > r1) r1 = a; if (c < u0) u0 = c; if (c > u1) u1 = c; }
  const ce = bx.c.clone(), cf = ce.dot(f), C = r.clone().multiplyScalar((r0 + r1) / 2).addScaledVector(u, (u0 + u1) / 2).addScaledVector(f, cf);
  const tv = tanV * (1 - 2 * FIT_K), th = tv * aspect; let dist = 0;
  for (let it = 0; it < 2; it++) {   // перспектива: ближние точки крупнее — расстояние и центр по самым «выступающим»
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; dist = 0;
    for (let i = 0; i < P.length; i += 3) { const x = P[i] - C.x, y = P[i + 1] - C.y, z = P[i + 2] - C.z, pf = x * f.x + y * f.y + z * f.z, pr = x * r.x + y * r.y + z * r.z, pu = x * u.x + y * u.y + z * u.z;
      dist = Math.max(dist, Math.abs(pr) / th - pf, Math.abs(pu) / tv - pf); }
    for (let i = 0; i < P.length; i += 3) { const x = P[i] - C.x, y = P[i + 1] - C.y, z = P[i + 2] - C.z, pf = dist + x * f.x + y * f.y + z * f.z, pr = (x * r.x + y * r.y + z * r.z) / pf, pu = (x * u.x + y * u.y + z * u.z) / pf;
      if (pr < a0) a0 = pr; if (pr > a1) a1 = pr; if (pu < b0) b0 = pu; if (pu > b1) b1 = pu; }
    const dr = (a0 + a1) / 2 * dist, du = (b0 + b1) / 2 * dist; C.addScaledVector(r, dr).addScaledVector(u, du);
  }
  dist = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - C.x, y = P[i + 1] - C.y, z = P[i + 2] - C.z, pf = x * f.x + y * f.y + z * f.z;
    dist = Math.max(dist, Math.abs(x * r.x + y * r.y + z * r.z) / th - pf, Math.abs(x * u.x + y * u.y + z * u.z) / tv - pf); }
  return (bx.fit[kk] = { C, dist });
}
// облёт вокруг неподвижной точки (8.2.31, решение пользователя — вариант А): у отжиманий, пресса, приседаний и подтягиваний
// центр кадра не подстраивается под каждый ракурс (переходы между ракурсами давали рывки — фигура плыла по экрану), камера
// вращается вокруг одной точки — среднего центра по ракурсам; расстояние — наибольшее, при котором фигура целиком в кадре
// при любом повороте (через 5°) и высоте 0–32°. Бег — прежний кадр по корпусу (frameC).
const ORBIT_PIVOT = { pushups: true, squats: true, press: true, pullups: true };
function orbitPivot(bx, tanV, aspect) {
  const C = V(0, 0, 0); let n = 0;
  for (const e of [0, 12, 24, 32]) for (let k = 0; k < 12; k++) { C.add(fitView(bx, k * 30, e, tanV, aspect).C); n++; }
  C.multiplyScalar(1 / n);
  const tv = tanV * (1 - 2 * FIT_K), th = tv * aspect, P = bx.P; let dist = 0;
  for (const e of [0, 12, 24, 32]) for (let a = 0; a < 360; a += 5) {
    const A = a * D2R, E = e * D2R, f = V(-Math.sin(A) * Math.cos(E), -Math.sin(E), -Math.cos(A) * Math.cos(E));
    const r = new THREE.Vector3().crossVectors(f, Y).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    for (let i = 0; i < P.length; i += 3) { const x = P[i] - C.x, y = P[i + 1] - C.y, z = P[i + 2] - C.z, pf = x * f.x + y * f.y + z * f.z;
      const d = Math.max(Math.abs(x * r.x + y * r.y + z * r.z) / th, Math.abs(x * u.x + y * u.y + z * u.z) / tv) - pf; if (d > dist) dist = d; }
  }
  return { C, dist };
}
Object.assign(NS, { BAR, EX, initPoses, pose, floorShift, cycleBox, fitView, frameC, ORBIT_PIVOT, orbitPivot, TECH_ID });
})();
