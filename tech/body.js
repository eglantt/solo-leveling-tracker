// Система: техника выполнения (8.2.0) — тело фигуры.
// Модель — на основе MakeHuman (CC0): мужская атлетичная, рост 1,73 м; голова без черт, кисти «варежкой»;
// уже заложено: предплечье −10%, ягодицы сглажены (решения пользователя по демо 129). Голова −8% — масштабом кости.
// Кости, позирование (направление, ориентация кисти, IK), высота кожи над полом — на процессоре.
(function () {
'use strict';
const NS = self.SLTech = self.SLTech || {};
const THREE = self.THREE;

let D = null;
// модель — tech/model.js (self.SL_BODY, base64 — обычный скрипт грузится и из файла, file://): внутри «SLTB», длина заголовка,
// заголовок JSON (кости, система кистей, массивы), затем массивы
async function loadModel() {
  if (D) return D;
  const b64 = self.SL_BODY; if (typeof b64 !== 'string') throw new Error('model.js не загружен');
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  self.SL_BODY = null;   // строка больше не нужна — освободить память
  const buf = u8.buffer, dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x42544c53) throw new Error('model.js: неверный формат');
  const hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), base = 8 + hl;
  const T = { Int16Array, Uint16Array, Uint32Array, Uint8Array, Float32Array };
  const arr = k => { const [t, off, n] = H.arrays[k]; return new T[t](buf, base + off, n); };
  const pos = k => Float32Array.from(arr(k), v => v / 10000);   // положения хранятся в десятых долях миллиметра
  const mesh = k => ({ pos: pos(k + '.pos'), idx: arr(k + '.idx'), si: arr(k + '.si'), sw: arr(k + '.sw') });
  const pts = k => ({ pos: pos(k + '.pos'), si: arr(k + '.si'), sw: arr(k + '.sw') });
  D = { hi: mesh('hi'), mit: mesh('mitB'), pt: pts('pt'), pm: pts('ptB'), bones: H.bones, hands: H.hands };
  return D;
}
function data() { return D; }
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const D2R = Math.PI / 180;

class Body {
  constructor() {
    const d = data();
    this.obj = new THREE.Object3D();
    this.bones = d.bones.map(b => { const o = new THREE.Bone(); o.name = b.n; return o; });
    this.idx = {}; d.bones.forEach((b, i) => { this.idx[b.n] = i; });
    d.bones.forEach((b, i) => { const h = V3(b.h); if (b.p >= 0) { this.bones[b.p].add(this.bones[i]); h.sub(V3(d.bones[b.p].h)); } else this.obj.add(this.bones[i]); this.bones[i].position.copy(h); });
    this.restPos = this.bones.map(b => b.position.clone());
    this.obj.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(this.bones);
    this.H = n => V3(d.bones[this.idx[n]].h); this.T = n => V3(d.bones[this.idx[n]].t);
    const L = (a, b) => this.H(a).distanceTo(this.H(b));
    this.len = { thigh: L('upperleg01.L', 'lowerleg01.L'), shank: L('lowerleg01.L', 'foot.L'), upper: L('upperarm01.L', 'lowerarm01.L'), fore: L('lowerarm01.L', 'wrist.L') };
    this.handRest = {};
    // система кисти покоя — из генератора (та же, по которой построена варежка): dir — к кончикам пальцев, lat — от стороны большого пальца к мизинцу, vol — из ладони
    for (const s of ['L', 'R']) {
      const h = d.hands[s], dir = V3(h.dir).normalize(), lat = V3(h.lat).normalize(), vol = V3(h.vol).normalize();
      const td = this.T('finger1-3.' + s).sub(this.H('finger1-1.' + s)).normalize();
      const tAx = new THREE.Vector3().crossVectors(td, vol).normalize();   // сгиб большого пальца — к ладони
      const oAx = vol.clone().multiplyScalar(new THREE.Vector3().crossVectors(vol, td).dot(lat) > 0 ? 1 : -1);   // приведение — поперёк ладони к мизинцу
      this.handRest[s] = { dir, lat, vol, cAx: new THREE.Vector3().crossVectors(dir, vol).normalize(), tAx, oAx };
    }
    this.footRest = {}; for (const s of ['L', 'R']) this.footRest[s] = this.H('toes.' + s).sub(this.H('foot.' + s)).normalize();
    this.ankleY = this.H('foot.L').y; this.ballY = this.H('toes.L').y;
  }
  B(n) { return this.bones[this.idx[n]]; }
  reset() { this.bones.forEach((b, i) => { b.quaternion.identity(); b.position.copy(this.restPos[i]); }); this.B('head').scale.setScalar(this.headS || 1); this.upd(); }
  upd() { this.obj.updateMatrixWorld(true); }
  wp(n, out) { return (out || new THREE.Vector3()).setFromMatrixPosition(this.B(n).matrixWorld); }
  wq(n) { const q = new THREE.Quaternion(); this.B(n).getWorldQuaternion(q); return q; }
  // повернуть кость так, чтобы в мире она смотрела в dir (от направления покоя)
  aim(n, dir, restDir) {
    const b = this.B(n), rd = restDir || this.T(n).sub(this.H(n)).normalize();
    // поворот — от положения кости при «нулевом» локальном повороте (вслед за родителем), а не от покоя в мире:
    // кость наследует поворот родителя вокруг своей оси (локоть — как шарнир), без переворотов у противоположного направления
    const pq = new THREE.Quaternion(); b.parent.getWorldQuaternion(pq);
    const rdW = rd.clone().applyQuaternion(pq), qw = new THREE.Quaternion().setFromUnitVectors(rdW, dir.clone().normalize()).multiply(pq);
    b.quaternion.copy(pq.invert().multiply(qw)); b.updateMatrixWorld(true);
  }
  setWorldQuat(n, qw) { const b = this.B(n), pq = new THREE.Quaternion(); b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(qw)); b.updateMatrixWorld(true); }
  // кисть: направление пальцев dir и «поперёк» lat (от большого пальца) в мире — анатомично:
  // поворот ладони — через предплечье (до ±95°); запястье — только сгиб/отклонение (до 100°)
  hand(s, dir, lat) {
    const r = this.handRest[s], a = new THREE.Matrix4().makeBasis(r.dir, r.lat, new THREE.Vector3().crossVectors(r.dir, r.lat));
    const d = dir.clone().normalize(), l = lat.clone().projectOnPlane(d).normalize(), bm = new THREE.Matrix4().makeBasis(d, l, new THREE.Vector3().crossVectors(d, l));
    const Qw = new THREE.Quaternion().setFromRotationMatrix(bm.multiply(a.transpose()));
    const axF = this.H('wrist.' + s).sub(this.H('lowerarm01.' + s)).normalize();
    const twistOf = (q, ax) => { const v = new THREE.Vector3(q.x, q.y, q.z), pr = ax.clone().multiplyScalar(v.dot(ax)); const t = new THREE.Quaternion(pr.x, pr.y, pr.z, q.w).normalize(); let ang = 2 * Math.atan2(pr.length(), q.w) * Math.sign(v.dot(ax) || 1); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI; return ang; };
    const local = () => { const pq = new THREE.Quaternion(); this.B('wrist.' + s).parent.getWorldQuaternion(pq); return pq.invert().multiply(Qw); };
    let tw = twistOf(local(), axF);
    const LIM = 95 * D2R;
    tw = Math.max(-LIM, Math.min(LIM, tw));
    for (const n of ['lowerarm01.', 'lowerarm02.']) { const b = this.B(n + s); b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axF, tw / 2)); b.updateMatrixWorld(true); }
    const q = local(), ang = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
    const w = this.B('wrist.' + s); w.quaternion.copy(ang > 100 * D2R ? new THREE.Quaternion().slerp(q, 100 * D2R / ang) : q); w.updateMatrixWorld(true);
  }
  // кисть по направлению пальцев и стороне ладони (vol — куда смотрит ладонь)
  handV(s, dir, vol, pre) {   // pre — заранее довернуть предплечье (°), чтобы остаток поворота кисти был малым
    if (pre) { const axF = this.wp('wrist.' + s).sub(this.wp('lowerarm01.' + s)).normalize(); for (const n of ['lowerarm01.', 'lowerarm02.']) { const bn = this.B(n + s), pq = new THREE.Quaternion(); bn.parent.getWorldQuaternion(pq); const la = axF.clone().applyQuaternion(pq.clone().invert()); bn.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(la, pre * (s === 'L' ? 1 : -1) * D2R / 2)); bn.updateMatrixWorld(true); } }
    const d = dir.clone().normalize(), v = vol.clone().projectOnPlane(d).normalize();
    this.hand(s, d, s === 'L' ? new THREE.Vector3().crossVectors(d, v) : new THREE.Vector3().crossVectors(v, d));
  }
  curl(s, deg, thumb) {   // пальцы (варежка) сгибаются к ладони; большой палец — к ладони и поперёк неё
    const r = this.handRest[s];
    for (const k of [1, 2, 3]) this.B(`fing${k}.${s}`).quaternion.setFromAxisAngle(r.cAx, deg * D2R * [0, 0.9, 0.7, 0.2][k]);
    const t = thumb || 0;
    this.B(`finger1-1.${s}`).quaternion.setFromAxisAngle(r.oAx, t * 0.5 * D2R);
    for (const k of [2, 3]) this.B(`finger1-${k}.${s}`).quaternion.setFromAxisAngle(r.tAx, t * 0.7 * D2R);
    this.B('wrist.' + s).updateMatrixWorld(true);
  }
  // две кости (бедро+голень, плечо+предплечье): a1/a2 — «скрутки» той же кости
  limb(a1, a2, b1, b2, end, target, pole) {
    const S = this.wp(a1), l1 = this.wp(b1).distanceTo(S), l2 = this.wp(end).distanceTo(this.wp(b1));
    const d = target.clone().sub(S), Ln = Math.min(d.length(), (l1 + l2) * 0.9995), dir = d.normalize();
    const ca = (l1 * l1 + Ln * Ln - l2 * l2) / (2 * l1 * Ln), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const E = S.clone().addScaledVector(dir, l1 * ca).addScaledVector(perp, l1 * sa);
    const u = E.clone().sub(S).normalize(); this.aim(a1, u, this.H(b1).sub(this.H(a1)).normalize()); this.aim(a2, u, this.H(b1).sub(this.H(a1)).normalize());
    const w = target.clone().sub(this.wp(b1)).normalize(); this.aim(b1, w, this.H(end).sub(this.H(b1)).normalize()); this.aim(b2, w, this.H(end).sub(this.H(b1)).normalize());
    return E;
  }
  // FK по направлениям: бедро и голень (или плечо и предплечье) в мире
  dirs(a1, a2, b1, b2, end, d1, d2) {
    const r1 = this.H(b1).sub(this.H(a1)).normalize(), r2 = this.H(end).sub(this.H(b1)).normalize();
    this.aim(a1, d1, r1); this.aim(a2, d1, r1); this.aim(b1, d2, r2); this.aim(b2, d2, r2);
  }
  // нижняя точка корпуса, шеи и головы (по точкам поверхности) — для низа отжиманий
  trunkMinY() {
    const d = data().pt, m = this.skin();
    if (!this.trunkIdx) { const ok = new Set(['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head', 'clavicle.L', 'clavicle.R'].map(n => this.idx[n])); this.trunkIdx = []; for (let k = 0; k < d.si.length / 4; k += 3) if (ok.has(d.si[k * 4]) && d.sw[k * 4] > 200) this.trunkIdx.push(k); }
    let mn = 9;
    for (const k of this.trunkIdx) { const x = d.pos[k * 3], y = d.pos[k * 3 + 1], z = d.pos[k * 3 + 2]; let Y = 0;
      for (let j = 0; j < 4; j++) { const w = d.sw[k * 4 + j] / 255; if (!w) continue; const o = d.si[k * 4 + j] * 16; Y += w * (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]); }
      if (Y < mn) mn = Y; }
    return mn;
  }
  // то же, но точки выбраны по положению в покое: fn(x, y, z) → true
  zoneMinY(key, fn) {
    const d = data().pt, m = this.skin(); this.zn = this.zn || {};
    if (!this.zn[key]) { const a = []; for (let k = 0; k < d.pos.length / 3; k++) if (fn(d.pos[k * 3], d.pos[k * 3 + 1], d.pos[k * 3 + 2])) a.push(k); this.zn[key] = a; }
    let mn = 9;
    for (const k of this.zn[key]) { const x = d.pos[k * 3], y = d.pos[k * 3 + 1], z = d.pos[k * 3 + 2]; let Y = 0;
      for (let j = 0; j < 4; j++) { const w = d.sw[k * 4 + j] / 255; if (!w) continue; const o = d.si[k * 4 + j] * 16; Y += w * (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]); }
      if (Y < mn) mn = Y; }
    return mn;
  }
  moveRoot(delta) { this.B('root').position.add(delta); this.upd(); }
  skin() { this.skel.update(); return this.skel.boneMatrices; }
}
Object.assign(NS, { loadModel, data, D2R, Body });
})();
