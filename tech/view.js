// Система: техника выполнения (8.2.0) — сцена three.js: тёмный силуэт с подсветкой по краю, сетка Системы, тень, перекладина.
// Камера сама ездит вокруг фигуры; пальцем фигуру можно повернуть — после этого 10 с стоит, затем плавно продолжает объезд.
// Кадр — по точкам поверхности фигуры за весь цикл: фигура целиком в окне с полем ≈ 6,5%, при объезде расстояние не «дышит»; у силовых упражнений (8.2.31) камера вращается вокруг неподвижной точки.
(function () {
'use strict';
const NS = self.SLTech = self.SLTech || {};
const THREE = self.THREE;
const { Body, data } = NS;
const { EX, pose, floorShift, initPoses, BAR, cycleBox, fitView, frameC, ORBIT_PIVOT, orbitPivot } = NS;

THREE.ColorManagement.enabled = false;
const BG = 0x03080f, HOLD_MS = 10000, TAN_V = Math.tan(15 * Math.PI / 180);
// нижняя граница камеры при повороте пальцем (8.2.32, решение пользователя): у отжиманий и пресса — до 0,1 м над полом (только FLOOR_GAP),
// у остальных — 5° ниже горизонта (EL_LOW); для всех камера не ниже 0,1 м над полом (пол не исчезает). В 8.2.31 у отжиманий и пресса было 2°.
const EL_MIN = { pushups: -90, press: -90 }, EL_LOW = -5, EL_MAX = 70, FLOOR_GAP = 0.1;
// цвет состояния: обычный — голубой, Бремя Аномалии — красный, испытание ранга — золото
const TINT = { blue: 0x40c0ff, red: 0xff5555, gold: 0xffd34d };
const VS = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vV;
void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 mv = modelViewMatrix * vec4(transformed,1.0); vV = -mv.xyz; vN = normalize(normalMatrix * objectNormal); gl_Position = projectionMatrix * mv; }`;
// тёмный силуэт: тело почти чёрное, по краю — подсветка цветом состояния
function darkMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(TINT.blue) } }, vertexShader: VS,
    fragmentShader: `uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); float rim = pow(f, 3.2);
 float l = 0.5 + 0.5 * dot(n, normalize(vec3(0.3, 0.8, 0.5)));
 vec3 c = vec3(0.018, 0.036, 0.055) * (0.6 + 0.6 * l) + uCol * (rim * 1.5);
 gl_FragColor = vec4(c, 1.0); }` });
}
// сетка Системы: две сетки (0,25 и 1 м), гаснет к краям; при беге едет назад (uOff)
function gridMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(TINT.blue) }, uC: { value: new THREE.Vector2(0, 0) }, uOff: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCol; uniform vec2 uC; uniform float uOff; varying vec2 vP;
float gl(vec2 p, float s, float w){ vec2 g = abs(fract(p / s - 0.5) - 0.5) * s / fwidth(p); return 1.0 - min(min(g.x, g.y) / w, 1.0); }
void main(){ float r = length((vP - uC) * vec2(1.0, 0.8)); float fade = 1.0 - smoothstep(0.6, 2.4, r);
 vec2 g = vP - vec2(0.0, uOff); float a = (0.035 + 0.30 * gl(g, 0.25, 1.0) + 0.35 * gl(g, 1.0, 1.4)) * fade; gl_FragColor = vec4(uCol * a, 1.0); }` });
}
function shadowMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Vector2(0, 0) }, uS: { value: new THREE.Vector2(1.05, 0.36) } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec2 uC; uniform vec2 uS; varying vec2 vP; void main(){ vec2 q = (vP - uC) / uS; float r = length(q); float a = 0.75 * (1.0 - smoothstep(0.15, 1.0, r)); gl_FragColor = vec4(0.0, 0.0, 0.0, a); }` });
}
function geoOf(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(m.sw, 4, true));
  g.computeVertexNormals(); return g;
}

// запомненный расчёт облёта (8.2.31): ключ ORBIT_CACHE, метка — номер техники TECH_ID (как у переката пресса); испорчено или нет доступа — расчёт заново
const ORBIT_CACHE = 'sl_tech_orbit';
function orbitAll() { try { const c = JSON.parse(self.localStorage.getItem(ORBIT_CACHE)); if (c && c.id === NS.TECH_ID && c.v && typeof c.v === 'object') return c.v; } catch (e) {} return {}; }
function orbitGet(k) {
  const q = orbitAll()[k];
  if (!q || !Array.isArray(q.C) || q.C.length !== 3 || !q.C.every(isFinite) || !(q.dist > 0.5 && q.dist < 30)) return null;
  return { orbit: { key: k.split('|')[1], dist: q.dist, C: new THREE.Vector3(q.C[0], q.C[1], q.C[2]) } };
}
function orbitPut(k, q) { try { const v = orbitAll(); v[k] = { C: [q.C.x, q.C.y, q.C.z], dist: q.dist }; self.localStorage.setItem(ORBIT_CACHE, JSON.stringify({ id: NS.TECH_ID, v })); } catch (e) {} }

class View {
  constructor(host) {
    const T0 = performance.now();
    this.host = host; this.ex = 'pushups'; this.tint = 'blue';
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    r.setPixelRatio(this.dpr); r.setClearColor(BG, 1); r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.domElement.className = 'tq-cv'; host.prepend(r.domElement); this.tCtx = performance.now() - T0; const T1 = performance.now();
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    this.az = -90; this.el = 12; this.idleAt = -1e9;
    const pg = new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2);
    this.grid = new THREE.Mesh(pg, gridMat()); this.grid.renderOrder = 1; this.scene.add(this.grid);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), shadowMat()); this.shadow.renderOrder = 2; this.scene.add(this.shadow);
    const D = data();
    this.body = new Body(); this.scene.add(this.body.obj);
    if (!View.inited) { initPoses(this.body); View.inited = true; }
    this.dark = darkMat();
    { const o = new THREE.SkinnedMesh(geoOf(D.hi), this.dark); o.bind(this.body.skel, new THREE.Matrix4()); o.frustumCulled = false; this.scene.add(o); }   // тело с кистями — одной сеткой
    this.bar = new THREE.Mesh(new THREE.CylinderGeometry(BAR.r, BAR.r, BAR.len, 20, 1).rotateZ(Math.PI / 2), this.dark); this.bar.position.set(0, BAR.y, BAR.z); this.scene.add(this.bar);
    View.orb = View.orb || {}; this.bindDrag(); this.resize(); this.set(this.ex, this.tint); this.tScene = performance.now() - T1;
  }
  set(ex, tint) {
    if (ex && EX[ex]) this.ex = ex;
    this.tint = TINT[tint] ? tint : 'blue';
    const c = new THREE.Color(TINT[this.tint]); this.dark.uniforms.uCol.value.copy(c); this.grid.material.uniforms.uCol.value.copy(c);
    const E = EX[this.ex];
    this.bar.visible = this.ex === 'pullups';
    this.grid.position.set(0, 0, E.fl); this.grid.material.uniforms.uC.value.set(0, E.fl);
    this.shadow.material.uniforms.uC.value.set(E.sh[0], E.sh[1]); this.shadow.material.uniforms.uS.value.set(E.sh[2], E.sh[3]);
  }
  bindDrag() {
    const el = this.renderer.domElement; let pt = null; el.style.touchAction = 'none';
    this.onDown = e => { pt = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (err) {} this.drag = true; };
    this.onMove = e => { if (!pt || e.pointerId !== pt.id) return; this.az -= (e.clientX - pt.x) * 0.45; this.el = Math.max(this.elMin(), Math.min(EL_MAX, this.el + (e.clientY - pt.y) * 0.3)); pt.x = e.clientX; pt.y = e.clientY; };
    this.onUp = e => { if (!pt || e.pointerId !== pt.id) return; pt = null; this.drag = false; this.idleAt = performance.now(); };
    el.addEventListener('pointerdown', this.onDown); el.addEventListener('pointermove', this.onMove); el.addEventListener('pointerup', this.onUp); el.addEventListener('pointercancel', this.onUp);
  }
  resize() {
    const w = Math.max(10, this.host.clientWidth), h = Math.max(10, this.host.clientHeight);
    this.renderer.setSize(w, h, true); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  // заранее (до первого кадра): точки фигуры за цикл и расстояние камеры для объезда — наибольшее по 12 × 4 ракурсам
  prep() {
    const key = this.cam.aspect.toFixed(3);
    if (ORBIT_PIVOT[this.ex]) {   // неподвижная точка облёта — один раз на устройстве (до следующего обновления техники и при той же форме окна)
      const k = this.ex + '|' + key, m = View.orb;
      if (m[k]) return m[k];
      const got = orbitGet(k); if (got) return (m[k] = got);
      const q = orbitPivot(cycleBox(this.body, this.ex), TAN_V, this.cam.aspect), o = { orbit: { key, dist: q.dist, C: q.C } };
      orbitPut(k, q); return (m[k] = o);
    }
    const box = cycleBox(this.body, this.ex);
    if (box.orbit && box.orbit.key === key) return box;
    let dm = 0; for (const e of [0, 12, 24, 32]) for (let k = 0; k < 12; k++) dm = Math.max(dm, fitView(box, k * 30, e, TAN_V, this.cam.aspect).dist);
    box.orbit = { key, dist: dm * 1.01 };
    return box;
  }
  elMin() { const m = EL_MIN[this.ex]; return m == null ? EL_LOW : m; }
  render(t, dt) {
    const now = performance.now(), ex = this.ex;
    if (!this.drag && now - this.idleAt > HOLD_MS) {   // объезд; после поворота пальцем — 10 с на месте, затем плавный разгон ≈ 1 с
      const k = Math.min(1, (now - this.idleAt - HOLD_MS) / 1000), e = k * k * (3 - 2 * k);
      this.az += dt * 15 * e; this.el += (12 + 8 * Math.sin(t * 0.26) - this.el) * Math.min(1, dt * 0.8) * e;
    }
    if (this.el < this.elMin()) this.el = this.elMin();
    const box = this.prep(), dist = box.orbit.dist;
    let C;
    if (box.orbit.C) C = box.orbit.C;   // облёт вокруг неподвижной точки (отжимания, пресс, приседания, подтягивания)
    else {   // бег: центр кадра — по сетке ракурсов (15° × 8°) без пересчёта точек в каждом кадре; по корпусу с запасом впереди (frameC)
      const a = ((this.az % 360) + 360) % 360, a0 = Math.floor(a / 15) * 15, ka = (a - a0) / 15, ec = Math.max(-8, Math.min(40, this.el)), e0 = Math.floor(ec / 8) * 8, ke = (ec - e0) / 8;
      const g = (aa, ee) => frameC(box, aa % 360, ee, TAN_V, this.cam.aspect, dist), q00 = g(a0, e0), q10 = g(a0 + 15, e0), q01 = g(a0, e0 + 8), q11 = g(a0 + 15, e0 + 8);
      C = q00.clone().multiplyScalar((1 - ka) * (1 - ke)).addScaledVector(q10, ka * (1 - ke)).addScaledVector(q01, (1 - ka) * ke).addScaledVector(q11, ka * ke);
    }
    const eg = Math.asin(Math.max(-1, Math.min(1, (FLOOR_GAP - C.y) / dist))) * 180 / Math.PI;   // страховка: камера не ниже 0,1 м над полом
    if (this.el < eg) this.el = eg;
    const azd = this.az, eld = this.el, A = azd * Math.PI / 180, E = eld * Math.PI / 180;
    this.cam.position.set(C.x + dist * Math.sin(A) * Math.cos(E), C.y + dist * Math.sin(E), C.z + dist * Math.cos(A) * Math.cos(E)); this.cam.lookAt(C);
    pose(this.body, ex, t);
    this.grid.material.uniforms.uOff.value = floorShift(ex, t);
    this.renderer.render(this.scene, this.cam);
  }
  snapshot() { try { return this.renderer.domElement.toDataURL('image/png'); } catch (e) { return null; } }
}
Object.assign(NS, { TINT, View });
})();
