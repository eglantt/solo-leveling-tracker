// Сцена окна «Экипировка»: фигура, доспех из пяти частей, меч, каменный пол, финал полного комплекта.
// Данные — E: armor (доспех 137b), frag, sword, skin (привязка правой руки), grip (поза хвата). Вход — makeEkScene(host, E, cb).
async function makeEkScene(host, E, cb) {
'use strict';
const NS = self.SLTech, THREE = self.THREE; THREE.ColorManagement.enabled = false;
if (!NS.data()) await NS.loadModel();
const uFix = { value: 1 }, LT = 'uniform float uFix; vec3 lt(vec3 L){ return uFix > 0.5 ? normalize((viewMatrix * vec4(L, 0.0)).xyz) : L; } vec3 pick(vec3 n, vec3 L){ vec3 a = lt(L); if (uFix < 0.5) return a; vec3 b = lt(vec3(-L.x, L.y, -L.z)); return dot(n, a) >= dot(n, b) ? a : b; }\n';
const D = NS.data(), b = new NS.Body(); b.headS = .92; b.reset();
for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; b.dirs('upperarm01.' + s, 'upperarm02.' + s, 'lowerarm01.' + s, 'lowerarm02.' + s, 'wrist.' + s, new THREE.Vector3(g * .39, -.92, 0).normalize(), new THREE.Vector3(g * .43, -.8, .42).normalize());
  b.fingers(s, { wf: 0, wd: 0, wt: 0, f1: 20, f2: 35, f3: 25, fs: -10, ki: 100, kp: 100, ta: 0, to: 10, tr: 0, t1: 5, t2: 15, t3: 10 }); }
b.upd();
const M = b.skin(), N = D.hi.pos.length / 3, P = new Float32Array(N * 3), SI = D.hi.si, SW = D.hi.sw, IDX = D.hi.idx; let minY = 1e9;
for (let i = 0; i < N; i++) { const x = D.hi.pos[i*3], y = D.hi.pos[i*3+1], z = D.hi.pos[i*3+2]; let X = 0, Y = 0, Z = 0, W = 0;
  for (let k = 0; k < 4; k++) { const w = SW[i*4+k]; if (!w) continue; const o = SI[i*4+k] * 16; X += w*(M[o]*x+M[o+4]*y+M[o+8]*z+M[o+12]); Y += w*(M[o+1]*x+M[o+5]*y+M[o+9]*z+M[o+13]); Z += w*(M[o+2]*x+M[o+6]*y+M[o+10]*z+M[o+14]); W += w; }
  P[i*3] = X/W; P[i*3+1] = Y/W; P[i*3+2] = Z/W; minY = Math.min(minY, Y/W); }
for (let i = 0; i < N; i++) P[i*3+1] -= minY;
const MY = minY;
const buf = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, A = E.armor;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!self.SHOT }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x03080f, 1); R.autoClear = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 20);
// правая рука двигается на видеокарте: 26 костей, у остальных точек — вес 0 (стоят на месте)
const AB = E.skin.bones, NB_ = AB.length, uBn = { value: Array.from({ length: NB_ * 3 }, () => new THREE.Vector4()) }, amap = new Int16Array(D.bones.length).fill(-1);
AB.forEach((n, k) => { if (!/clav|shoulder/.test(n)) amap[b.idx[n]] = k; });   // ключица неподвижна: иначе по нагруднику идёт шов между «рукой» и корпусом
const still0 = d => { const i = new Uint8Array(buf(d[0])), w = new Uint8Array(buf(d[1])); for (let k = 0; k < i.length; k++) if (i[k] && /clav|shoulder/.test(AB[i[k] - 1])) { i[k] = 0; w[k] = 0; } return [i, w]; }, skA = still0(E.skin.a), skE = still0(E.skin.e);
const BI = new Uint8Array(N * 4), BW = new Uint8Array(N * 4); for (let i = 0; i < N * 4; i++) { const k = amap[SI[i]], v = i & ~3, W = SW[v] + SW[v+1] + SW[v+2] + SW[v+3]; if (k >= 0 && SW[i]) { BI[i] = k + 1; BW[i] = Math.round(SW[i] * 255 / W); } }
const HEAD = `attribute vec4 bi; attribute vec4 bw; uniform vec4 uBn[${NB_ * 3}];
void ek(int k, float w, vec3 p, vec3 n, inout vec3 P, inout vec3 M){ if (w > 0.0) { int o = (k - 1) * 3; vec4 a = uBn[o], b = uBn[o + 1], c = uBn[o + 2], q = vec4(p, 1.0); P += w * (vec3(dot(a, q), dot(b, q), dot(c, q)) - p); M += w * (vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)) - n); } }
void main(){ vec3 pS = position, nS = normal; ek(int(bi.x + .5), bw.x, position, normal, pS, nS); ek(int(bi.y + .5), bw.y, position, normal, pS, nS); ek(int(bi.z + .5), bw.z, position, normal, pS, nS); ek(int(bi.w + .5), bw.w, position, normal, pS, nS);`;
const arm = m => { const i = m.vertexShader.indexOf('void main(){'), t = m.vertexShader.slice(i + 12).replace(/\bposition\b/g, 'pS').replace(/\bnormal\b/g, 'nS').replace('vWN=nS', 'vWN=normal').replace('vH = pS.y', 'vH = position.y').replace('abs(pS.x), pS.yz', 'abs(position.x), position.yz'); m.vertexShader = m.vertexShader.slice(0, i) + HEAD + t; m.uniforms.uBn = uBn; m.customProgramCacheKey = () => 'ek' + m.vertexShader.length + m.fragmentShader.length; return m; };
// То же место руки, но точки посчитаны один раз (атрибуты pU, nU): стоящая рука не считается по костям в каждом кадре
const HEADU = 'attribute vec3 pU; attribute vec3 nU; void main(){ vec3 pS = pU, nS = nU;';
const armU = (m, sk) => { m.vertexShader = sk.vertexShader.slice(0, sk.vertexShader.indexOf('attribute vec4 bi;')) + HEADU + sk.vertexShader.slice(sk.vertexShader.indexOf(HEAD) + HEAD.length); m.customProgramCacheKey = () => 'eu' + m.vertexShader.length + m.fragmentShader.length; return m; };
const q0 = AB.map(n => b.B(n).quaternion.clone()), q1 = E.grip.q.map(q => new THREE.Quaternion(...q)), inv0 = AB.map(n => new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().makeTranslation(0, -MY, 0), b.B(n).matrixWorld).invert());
const isF = AB.map(n => /finger/.test(n)), sm = (a, z, x) => { x = Math.max(0, Math.min(1, (x - a) / (z - a))); return x * x * (3 - 2 * x); }, ease = x => .5 - .5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));
const _m = new THREE.Matrix4(), _t = new THREE.Matrix4().makeTranslation(0, -MY, 0), _q = new THREE.Quaternion(), QA = (a, d) => _q.setFromAxisAngle(a, d * Math.PI / 180);
// Движение руки. У каждого сустава своё окно времени: плечо начинает, предплечье и кисть отстают, пальцы раскрываются и смыкаются в конце.
// Подъём — разгон быстрее торможения, рука чуть проходит выше и садится на место; опускание — локоть расслабляется первым, рука качнётся и встанет.
const cl = x => Math.max(0, Math.min(1, x)), mj = u => { u = cl(u); return u * u * u * (10 - 15 * u + 6 * u * u); }, bump = (a, z, x) => { const u = cl((x - a) / (z - a)); return Math.sin(Math.PI * u) ** 2; };
const WU = n => /clav|shoulder/.test(n) ? [0, .72] : /upperarm/.test(n) ? [0, .84] : /lowerarm01/.test(n) ? [.07, .92] : /lowerarm02/.test(n) ? [.12, .95] : /wrist/.test(n) ? [.2, 1] : /finger1/.test(n) ? [.7, 1] : /finger/.test(n) ? [.60 + .03 * (5 - +n[6]), .90 + .03 * (5 - +n[6])] : [.3, 1];
const WD = n => /clav|shoulder/.test(n) ? [.12, .9] : /upperarm/.test(n) ? [.08, .86] : /lowerarm/.test(n) ? [0, .80] : /wrist/.test(n) ? [.06, .92] : /finger/.test(n) ? [.0, .42] : [0, .9];
const wU = AB.map(WU), wD = AB.map(WD), isArm = AB.map(n => /upperarm|lowerarm/.test(n)), qe = new THREE.Quaternion(), qI = new THREE.Quaternion();
const iE = AB.indexOf('lowerarm01.R'), iW = AB.indexOf('wrist.R'), hinge = (() => { const u = b.H('lowerarm01.R').sub(b.H('upperarm01.R')).normalize(), f = b.H('wrist.R').sub(b.H('lowerarm01.R')).normalize().applyQuaternion(q1[iE]); return new THREE.Vector3().crossVectors(u, f).normalize(); })();
function arrive(u, over) { const k = .86; return u < k ? mj(1 - (1 - u / k) ** 1.18) * (1 + over) : 1 + over * (1 - mj((u - k) / (1 - k))); }
function pose(p, up, qs) {   // p — доля времени движения, up — поднимается, qs — откуда (положения в начале движения)
  const to = up ? q1 : q0, W = up ? wU : wD;
  AB.forEach((n, k) => { const B = b.B(n), u = cl((p - W[k][0]) / (W[k][1] - W[k][0])), e = isArm[k] ? arrive(u, up ? .022 : .035) : mj(u); if (e <= 1) B.quaternion.copy(qs[k]).slerp(to[k], e); else { qe.copy(to[k]).multiply(_q.copy(qs[k]).invert()); if (qe.w < 0) qe.set(-qe.x, -qe.y, -qe.z, -qe.w); B.quaternion.copy(qI.identity().slerp(qe, e - 1)).multiply(to[k]); }
    if (isF[k]) { const o = up ? .55 * bump(.16, .86, p) : .35 * bump(.1, .8, p); if (o > .001) B.quaternion.slerp(qI.identity(), o); } });
  if (p > 0 && p < 1) { const E = b.B(AB[iE]), H = b.B(AB[iW]); E.quaternion.premultiply(QA(hinge, (up ? 15 : 9) * bump(.02, .96, p))); H.quaternion.multiply(QA(b.handRest.R.vol, up ? 20 * bump(.06, .74, p) : -13 * bump(.05, .7, p))); }
  b.B(AB[0]).updateMatrixWorld(true);
  AB.forEach((n, k) => { const e = _m.multiplyMatrices(_t, b.B(n).matrixWorld).multiply(inv0[k]).elements, u = uBn.value; u[k*3].set(e[0], e[4], e[8], e[12]); u[k*3+1].set(e[1], e[5], e[9], e[13]); u[k*3+2].set(e[2], e[6], e[10], e[14]); });
}
const qNow = () => AB.map(n => b.B(n).quaternion.clone());
// тело: области, закрытые доспехом, не рисуются
const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('bi', new THREE.BufferAttribute(BI, 4)); bg.setAttribute('bw', new THREE.BufferAttribute(BW, 4, true)); bg.setIndex(new THREE.BufferAttribute(IDX, 1)); bg.computeVertexNormals();
const brg = new Uint8Array(buf(A.brg)), bi = [[], [], [], [], [], [], [], []];
for (let i = 0; i < N; i++) if (brg[i] === 1 && P[i*3+1] > 1.43 && Math.abs(P[i*3]) < .065) brg[i] = 6;   // основание шеи видно в вороте
for (let i = 0; i < N; i++) if (brg[i] === 4 && P[i*3+1] < .77) brg[i] = 2;   // низ бедра под подолом — виден без поножей
const EL = [0.28485, 1.1474, 0.01783], AX = [-0.39029, 0.92069, 0.0], armT = i => (Math.abs(P[i*3]) - EL[0]) * AX[0] + (P[i*3+1] - EL[1]) * AX[1] + (P[i*3+2] - EL[2]) * AX[2];   // высота от локтя вдоль плеча
for (let i = 0; i < N; i++) if (brg[i] === 3 || brg[i] === 5) brg[i] = armT(i) > -.02 ? 5 : 3;
for (let t = 0; t < IDX.length; t += 3) { const p = brg[IDX[t]], q = brg[IDX[t+1]], r = brg[IDX[t+2]]; bi[p === q || p === r ? p : q === r ? q : p].push(IDX[t], IDX[t+1], IDX[t+2]); }
const VS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }';
const bMat = new THREE.ShaderMaterial({ uniforms: { uY: { value: 9 } }, vertexShader: VS.replace('void main(){', 'varying float vH; void main(){ vH = position.y;'), fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vH; uniform float uY; void main(){ if (vH > uY) discard; vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); float l = 0.5 + 0.5 * dot(n, pick(n, normalize(vec3(0.3, 0.8, 0.5))));
 gl_FragColor = vec4(vec3(0.018, 0.036, 0.055) * (0.6 + 0.6 * l) + vec3(0.251,0.753,1.0) * (pow(f, 3.2) * 1.5), 1.0); }` });
bMat.fragmentShader = bMat.fragmentShader.replace('void main(){', LT + 'void main(){'); bMat.uniforms.uFix = uFix;
const bMat2 = bMat.clone();   // нога: под юбкой выше подола не рисуется
const bMat3 = new THREE.ShaderMaterial({ uniforms: { uT: { value: -9 }, uE: { value: new THREE.Vector3(...EL) }, uX: { value: new THREE.Vector3(...AX) } }, vertexShader: VS.replace('void main(){', 'varying float vH; uniform vec3 uE, uX; void main(){ vH = dot(vec3(abs(position.x), position.yz) - uE, uX);'),
  fragmentShader: bMat.fragmentShader.replace('uniform float uY;', 'uniform float uT;').replace('vH > uY', 'vH < uT') });   // плечо: внутри наруча не рисуется
const bodyM = bi.map((ix, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', bg.attributes.position); g.setAttribute('normal', bg.attributes.normal); g.setAttribute('bi', bg.attributes.bi); g.setAttribute('bw', bg.attributes.bw); g.setIndex(ix); const m = new THREE.Mesh(g, k === 2 ? bMat2 : k === 5 ? bMat3 : bMat); scene.add(m); return m; });
// каменный пол — готовая картинка 3,8 × 3,8 м (bake_floor.py); формула камня в каждом кадре стоила больше доспеха
const load = u => new Promise((ok, no) => { const t = new THREE.TextureLoader().load(u, () => ok(t), undefined, no); });
const fT = await load(E.floor); fT.anisotropy = 4; fT.flipY = true;
const fMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: fT } }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D uT; varying vec2 vP; void main(){ vec3 c=texture2D(uT,vP/3.8+0.5).rgb*0.5; gl_FragColor=vec4(c,1.0-smoothstep(0.75,1.9,length(vP*vec2(1.0,0.9)))); }` });
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), fMat); scene.add(m); }
const tex = await new Promise((r, j) => { const t = new THREE.TextureLoader().load(A.img, () => r(t), undefined, j); t.flipY = false; t.anisotropy = 4; });
const aMat = new THREE.ShaderMaterial({ side: THREE.FrontSide, uniforms: { uT: { value: tex }, uFix, uC: { value: new THREE.Color(0xb84dff) }, uR: { value: 1.1 }, uL: { value: .7 }, uM: { value: 1 } },
  vertexShader: 'attribute vec4 uA; attribute vec3 uB; varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec4 vA; varying vec3 vB; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vWN=normal; vA=uA; vB=uB; gl_Position=projectionMatrix*mv; }', fragmentShader: E.frag.replace('void main(){', LT + 'void main(){').replace('L1=normalize(vec3(0.12,0.8,0.62))', 'L1=pick(n,normalize(vec3(0.12,0.8,0.62)))') });
// изнанка — отдельно и на 5 см дальше от глаза: не протыкает наружную сторону тёмными пятнами
const kMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uK: { value: new THREE.Color(0.008, 0.007, 0.011) } }, vertexShader: 'void main(){ vec3 p=(modelViewMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*vec4(p*(1.0+0.05/length(p)),1.0); }', fragmentShader: 'uniform vec3 uK; void main(){ gl_FragColor=vec4(uK,1.0); }' });
// потёртости достроенных пластин: облачность и царапины, плитка 14 см
const wear = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#787878'; x.fillRect(0, 0, n, n); const at = (px, py, f) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.save(); x.translate(px + dx, py + dy); f(); x.restore(); } };
  for (let i = 0; i < 70; i++) { const q = 18 + r() * 46, l = r() > .5, k = .05 + r() * .09, px = r() * n, py = r() * n; at(px, py, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, l ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${k * 1.3})`); g.addColorStop(1, l ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-q, -q, 2 * q, 2 * q); }); }
  for (let i = 0; i < 26; i++) { const px = r() * n, py = r() * n, an = r() * 6.283, L = 8 + r() * 26, b = (r() - .5) * 9, w = .8 + r() * 1.1; at(px, py, () => { x.rotate(an); for (const [o, col] of [[1.1, 'rgba(235,235,240,.34)'], [0, 'rgba(0,0,0,.55)']]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(-L / 2, o); x.quadraticCurveTo(0, b + o, L / 2, o); x.stroke(); } }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
const eMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uW: { value: wear }, uFix, uC: aMat.uniforms.uC, uR: aMat.uniforms.uR, uL: aMat.uniforms.uL, uM: aMat.uniforms.uM, uP: { value: 0 }, uQ: { value: 1 }, uY: { value: 0 }, uS: { value: 0 } },
  vertexShader: 'attribute float ln; attribute vec4 eu; varying vec4 vU; varying float vL; uniform float uP; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vL=ln; vU=eu; vP=position; gl_Position=projectionMatrix*vec4(mv.xyz*(1.0+uP/length(mv.xyz)),1.0); }',
  fragmentShader: LT + `uniform sampler2D uW; varying vec4 vU; uniform vec3 uC; uniform float uR; uniform float uL; uniform float uQ; uniform float uM; varying float vL; varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uY; uniform float uS;
void main(){ if(vU.y<uY) discard; vec3 n=normalize(vN),v=normalize(vV); if(!gl_FrontFacing) n=-n; vec3 L1=pick(n,normalize(vec3(0.12,0.8,0.62))); float l=max(dot(n,L1),0.0), sp=pow(max(dot(reflect(-L1,n),v),0.0),24.0);
 float w=texture2D(uW,vU.xy/0.14).r; vec3 c=vec3(0.195,0.190,0.205)*uM*(0.42+0.85*l)*(0.25+2.6*w*w)+uC*sp*0.16*(0.3+1.4*w);
 c*=mix(0.42,1.0,uQ); vec2 q0=vec2((fract(vU.z/0.065)-0.5)*0.065,vU.w-0.0115); float rd=length(q0), aa=fwidth(rd)+1e-5, rv=1.0-smoothstep(0.0022-aa,0.0022+aa,rd); c*=1.0-0.55*(1.0-smoothstep(0.0022,0.0040+aa,rd)); c=mix(c,vec3(0.30,0.28,0.33)*(0.35+0.75*smoothstep(-0.002,0.002,q0.x*0.4-q0.y))*(0.5+l),rv);
 if(uS>0.5&&uS<1.5){ float a=vU.w, d=min(a,0.034-a); c=vec3(0.150,0.108,0.100)*uM*(0.45+0.95*l)*(0.35+2.2*w*w); c*=1.0-0.45*smoothstep(0.0012,0.0004,abs(d-0.0045)); c*=1.0-0.35*smoothstep(0.0022,0.0,d);
 }   // ремень: кожа, строчка
 if(uS>1.5){ c=vec3(0.115,0.098,0.118)*uM*(0.22+1.05*l)*(0.75+0.5*w)*(0.35+1.15*vU.z); }   // ткань юбки
 float e=smoothstep(0.55,0.72,vL)*uQ, h=uQ*smoothstep(0.0,1.0,vL); c=mix(c,vec3(0.72,0.36,0.98)*(0.45+0.55*uL),e); c+=uC*h*h*0.22*uL;
 c+=uC*pow(1.0-max(dot(n,v),0.0),3.2)*uR*0.34; if(!gl_FrontFacing) c*=0.12; gl_FragColor=vec4(c,1.0);}` });
let AS = null;
function build() {
  if (AS) return AS;
  const q = new Int16Array(buf(A.pos)), pos = Float32Array.from(q, v => v * 1e-4), ix = new Uint16Array(buf(A.idx)), pc = new Uint8Array(buf(A.pc)), uv = new Uint16Array(buf(A.uv)), vs = new Uint8Array(buf(A.vs)), n = pos.length / 3;
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g0.setIndex(new THREE.BufferAttribute(ix, 1)); g0.computeVertexNormals();
  const na = g0.attributes.normal.array, cp = na.slice(), mp = new Map();
  for (let i = 0; i < q.length; i += 3) { const k = (q[i] + 32768) * 4294967296 + (q[i+1] + 32768) * 65536 + q[i+2] + 32768, l = mp.get(k); l ? l.push(i) : mp.set(k, [i]); }
  for (const l of mp.values()) if (l.length > 1) for (const i of l) { let x = 0, y = 0, z = 0; const lim = Math.abs(pos[i]) < .012 && pos[i+1] > .72 && pos[i+1] < 1.46 ? -.3 : .45;
    for (const j of l) if (cp[i]*cp[j]+cp[i+1]*cp[j+1]+cp[i+2]*cp[j+2] > lim) { x += cp[j]; y += cp[j+1]; z += cp[j+2]; } const L = Math.hypot(x, y, z) || 1; na[i] = x/L; na[i+1] = y/L; na[i+2] = z/L; }
  const a = new Float32Array(n * 4), b3 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) a[i*4+j] = uv[i*6+j] / 65535; b3[i*3] = uv[i*6+4] / 65535; b3[i*3+1] = uv[i*6+5] / 65535; b3[i*3+2] = vs[i] / 200; }
  g0.setAttribute('uA', new THREE.BufferAttribute(a, 4)); g0.setAttribute('uB', new THREE.BufferAttribute(b3, 3)); g0.setAttribute('bi', new THREE.BufferAttribute(skA[0], 4)); g0.setAttribute('bw', new THREE.BufferAttribute(skA[1], 4, true));
  const ep = Float32Array.from(new Int16Array(buf(A.epos)), v => v * 1e-4), ei = new Uint16Array(buf(A.eidx)), ec = new Uint8Array(buf(A.epc)), el = Float32Array.from(new Uint8Array(buf(A.eln)), v => v / 255);
  const e0 = new THREE.BufferGeometry(); e0.setAttribute('position', new THREE.BufferAttribute(ep, 3)); e0.setAttribute('ln', new THREE.BufferAttribute(el, 1)); e0.setAttribute('eu', new THREE.BufferAttribute(Float32Array.from(new Int16Array(buf(A.euv)), v => v * 1e-4), 4)); e0.setAttribute('bi', new THREE.BufferAttribute(skE[0], 4)); e0.setAttribute('bw', new THREE.BufferAttribute(skE[1], 4, true)); e0.setIndex(new THREE.BufferAttribute(ei, 1)); e0.computeVertexNormals();
  { const N = e0.attributes.normal.array, c = N.slice(), mp = new Map(); for (let i = 0; i < ep.length; i += 3) { const k = Math.round(ep[i] * 1e4) + ',' + Math.round(ep[i+1] * 1e4) + ',' + Math.round(ep[i+2] * 1e4), o = mp.get(k); if (o === undefined) { mp.set(k, i); continue; } if (c[i]*c[o]+c[i+1]*c[o+1]+c[i+2]*c[o+2] < .5) continue; let x = c[i]+c[o], y = c[i+1]+c[o+1], z = c[i+2]+c[o+2]; const L = Math.hypot(x, y, z); x /= L; y /= L; z /= L; N[i] = N[o] = x; N[i+1] = N[o+1] = y; N[i+2] = N[o+2] = z; } }   // шов пластины по кругу
  const cut = (g, ix, pc, k, names, mat) => { const i = []; for (let t = 0; t < pc.length; t++) if (pc[t] === k) i.push(ix[t*3], ix[t*3+1], ix[t*3+2]); const r = new THREE.BufferGeometry(); for (const a of names) r.setAttribute(a, g.attributes[a]); r.setIndex(i); const m = new THREE.Mesh(r, mat); scene.add(m); return m; };
  AS = []; for (let k = 0; k < 4; k++) { const m = cut(g0, ix, pc, k, ['position', 'normal', 'uA', 'uB', 'bi', 'bw'], aMat); m.add(new THREE.Mesh(m.geometry, kMat)); const o = { m, e: null }; if (k === 0) o.e = cut(e0, ei, ec, k, ['position', 'normal', 'ln', 'eu', 'bi', 'bw'], eMat.clone()); if (o.e) for (const u of ['uC', 'uR', 'uL', 'uM']) o.e.material.uniforms[u] = aMat.uniforms[u]; AS.push(o); }
  { const m = cut(g0, ix, pc, 13, ['position', 'normal', 'uA', 'uB', 'bi', 'bw'], aMat); m.add(new THREE.Mesh(m.geometry, kMat)); AS.push({ m, e: null }); }   // 4 — наплечники
  // обрезки на стыках: видны, только когда надеты обе соседние части; кромки среза — когда соседней нет
  AS.x = [[4, 0, 1], [9, 0, 1], [10, 1, 2], [8, 1, 2], [31, 2, 1], [17, 1, 4], [29, 1, 4], [25, 1, 4], [30, 4, -1]].map(([k, p, r]) => { const m = cut(g0, ix, pc, k, ['position', 'normal', 'uA', 'uB', 'bi', 'bw'], aMat); m.add(new THREE.Mesh(m.geometry, kMat)); return { m, k, p, on: k === 29 || k === 30 || k === 31 ? o => o(p) && !o(r) : k === 25 ? o => false : o => o(p) && o(r) }; })
    .concat([[5, 4, -1, 0], [6, 1, 0, 0], [9, 1, 4, 0], [10, 1, -1, 0], [11, 4, 1, 1], [14, 4, -1, 1], [18, 3, -1, 0], [19, 4, 3, 2], [15, 1, -1, 0], [16, 1, -1, 2]].map(([k, p, r, s]) => { const m = cut(e0, ei, ec, k, ['position', 'normal', 'ln', 'eu', 'bi', 'bw'], eMat.clone()); for (const u of ['uC', 'uR', 'uL', 'uM', 'uW']) m.material.uniforms[u] = (aMat.uniforms[u] || eMat.uniforms[u]); m.material.uniforms.uS.value = s; return { m, k, p, on: k === 19 ? o => o(p) && o(r) : o => o(p) && !o(r) }; }));
  return AS;
}
function show(m) {   // что видно при наборе частей m
  const on = i => i >= 0 && !!(m & 1 << i);
  AS.forEach((o, i) => { o.m.visible = on(i); if (o.e) { o.e.visible = on(i); o.e.material.uniforms.uP.value = on(i === 3 ? 4 : 1) ? .05 : 0; o.e.material.uniforms.uQ.value = on(i === 3 ? 4 : 1) ? 0 : 1; if (i === 2) o.e.material.uniforms.uY.value = on(1) ? .05 : 0; } });
  AS.x.forEach(q => { q.m.visible = q.on(on); }); const hid = [on(0), on(1), on(2), on(3), on(1) || on(2), false, on(0) && on(1), on(4) && on(1)];
  bodyM.forEach((m, i) => { m.visible = !hid[i]; }); bMat2.uniforms.uY.value = on(1) ? .706 : 9; bMat3.uniforms.uT.value = on(3) ? on(4) ? .17 : .028 : -9;
}
// Порядок треугольников: соседние — подряд, чтобы видеокарта не считала одну точку несколько раз (Tipsify, кэш 16 точек). Вид не меняется.
function tidy(ix) {
  const T3 = ix.length / 3, id = new Map(), v = new Uint32Array(ix.length); for (let i = 0; i < ix.length; i++) { let k = id.get(ix[i]); if (k === undefined) id.set(ix[i], k = id.size); v[i] = k; }
  const n = id.size, live = new Uint32Array(n), off = new Uint32Array(n + 1); for (const k of v) live[k]++; for (let i = 0; i < n; i++) off[i + 1] = off[i] + live[i]; const adj = new Uint32Array(v.length), at = off.slice(); for (let t = 0; t < T3; t++) for (let j = 0; j < 3; j++) adj[at[v[t*3+j]]++] = t;
  const C = 16, tm = new Int32Array(n), done = new Uint8Array(T3), dead = [], out = []; let ts = C + 1, cur = 0, f = 0;
  while (f >= 0) { const ring = []; for (let a = off[f]; a < off[f + 1]; a++) { const t = adj[a]; if (done[t]) continue; done[t] = 1; for (let j = 0; j < 3; j++) { const k = v[t*3+j]; out.push(ix[t*3+j]); dead.push(k); ring.push(k); live[k]--; if (ts - tm[k] > C) tm[k] = ts++; } }
    let b = -1, m = -1; for (const k of ring) if (live[k]) { let p = 0; if (ts - tm[k] + 2 * live[k] <= C) p = ts - tm[k]; if (p > m) { m = p; b = k; } }
    if (b < 0) { while (dead.length) { const k = dead.pop(); if (live[k]) { b = k; break; } } while (b < 0 && cur < n) { if (live[cur]) b = cur; cur++; } } f = b; }
  return out; }
// Рука — отдельными сетками с материалом, который умеет гнуться; всё остальное рисуется обычным, лёгким материалом
const ARMS = [], SU = new Map(), stay = m => { if (!SU.has(m)) { const c = m.clone(); c.uniforms = Object.assign({}, m.uniforms); SU.set(m, armU(c, skinned(m))); } return SU.get(m); };
const SK = new Map(), skinned = m => { if (!SK.has(m)) { const c = m.clone(); c.uniforms = Object.assign({}, m.uniforms); SK.set(m, arm(c)); } return SK.get(m); };
function split(m, side) { const g = m.geometry, ix = g.index.array, w = g.attributes.bw.array, P0 = g.attributes.position.array, a = [], c = []; for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t+1], ix[t+2]], mv = q.some(v => w[v*4] + w[v*4+1] + w[v*4+2] + w[v*4+3] > 0) || (side && P0[q[0]*3] + P0[q[1]*3] + P0[q[2]*3] < 0); (mv ? c : a).push(...q); }
  const geo = l => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(tidy(l)); return n; }, kids = m.children.slice();
  if (c.length) { const G2 = geo(c), h = new THREE.Mesh(G2, skinned(m.material)); h.frustumCulled = false; h.layers.set(1); ARMS.push([h, m.material]); kids.forEach(k => { const x = new THREE.Mesh(G2, skinned(k.material)); x.frustumCulled = false; x.layers.set(1); ARMS.push([x, k.material]); h.add(x); }); m.add(h); }
  const G1 = geo(a); m.geometry = G1; kids.forEach(k => { k.geometry = G1; k.frustumCulled = false; }); m.frustumCulled = false; }
build(); [bMat, bMat2, bMat3].forEach(m => { m.uniforms.uFix = uFix; }); AS.concat(AS.x).forEach(o => { if (o.e) o.e.material.uniforms.uFix = uFix; if (o.m && o.m.material !== aMat) o.m.material.uniforms.uFix = uFix; });
AS.forEach((o, i) => { split(o.m, i === 4); if (o.e) split(o.e); }); AS.x.forEach(o => split(o.m, o.p === 4 && o.k !== 11)); bodyM.forEach(m => split(m));   // правый наплечник — целиком с рукой
// место руки «вверху» — один раз; «внизу» — исходные точки, обычный материал
let armMode = 2;
function bakeArm() { const done = new Map(), U = uBn.value; for (const [h] of ARMS) { const A = h.geometry.attributes; if (A.pU) continue; let d = done.get(A.position); if (!d) { const P = A.position.array, N = A.normal.array, I = A.bi.array, W = A.bw.array, n = P.length / 3, Q = new Float32Array(n * 3), M = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const x = P[i*3], y = P[i*3+1], z = P[i*3+2], a = N[i*3], b = N[i*3+1], c = N[i*3+2]; for (let q = 0; q < 3; q++) { let p = P[i*3+q], m = N[i*3+q]; for (let j = 0; j < 4; j++) { const w = W[i*4+j] / 255; if (!w) continue; const u = U[(I[i*4+j] - 1) * 3 + q]; p += w * (u.x * x + u.y * y + u.z * z + u.w - P[i*3+q]); m += w * (u.x * a + u.y * b + u.z * c - N[i*3+q]); } Q[i*3+q] = p; M[i*3+q] = m; } }
    d = [new THREE.BufferAttribute(Q, 3), new THREE.BufferAttribute(M, 3)]; done.set(A.position, d); } h.geometry.setAttribute('pU', d[0]); h.geometry.setAttribute('nU', d[1]); } }
function armSet(k) { if (armMode === k) return; armMode = k; for (const [h, m] of ARMS) h.material = k === 2 ? skinned(m) : k ? stay(m) : m; }   // 0 — внизу, 1 — вверху, 2 — движется
// ---------- меч: появление «из ладони» и «чёрный дым», проблеск, отсвет и кольцо на полу ----------
// Всё, что меняется с мечом, — на слое 2: остальная фигура в это время — готовый снимок.
const SD = { on: [1800, 2400], off: [1500, 2000] }, HY = 1.272, FBS = `float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return 0.53*ns(p)+0.29*ns(p*2.1+3.7)+0.18*ns(p*4.3+9.1); }`;
const sU = { uT: { value: null }, uFix, uMode: { value: 0 }, uS: { value: 0 }, uA: { value: new THREE.Vector4(9, 9, 9, 9) }, uB: { value: new THREE.Vector2(0, 0) }, uG: { value: 0 } };
const sword = new THREE.Group(); sword.position.set(E.grip.ax[0], 0, E.grip.ax[2]); sword.visible = false; scene.add(sword);
const swordG = await (async A => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf(A.p)), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf(A.n)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf(A.u)), 2, true)); g.setIndex(tidy(new Uint16Array(buf(A.i))));
  const t = await load(A.img); t.flipY = false; t.anisotropy = 8; sU.uT.value = t; return g; })(E.sword);
const swordV = 'varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vU; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vU=uv; vP=position; gl_Position=projectionMatrix*mv; }';
const swordM = new THREE.ShaderMaterial({ side: THREE.FrontSide, transparent: true, depthWrite: false, uniforms: sU, vertexShader: swordV, fragmentShader: LT + FBS + `
uniform sampler2D uT; uniform float uMode, uS; uniform vec4 uA; uniform vec2 uB; uniform float uG; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vU;
void main(){ vec3 n=normalize(vN), v=normalize(vV), L=pick(n,normalize(vec3(0.12,0.8,0.62))), L2=pick(n,normalize(vec3(-0.75,0.25,0.55))); vec3 c=texture2D(uT,vU).rgb;
 float mx=max(c.r,max(c.g,c.b)), pu=smoothstep(0.10,0.38,min(c.r,c.b)-c.g)*smoothstep(0.3,0.7,mx), rim=1.0-max(dot(n,v),0.0);   // pu — пурпурные места рисунка
 float d=max(dot(n,L),0.0)*0.45+max(dot(n,L2),0.0)*0.25, s=pow(max(dot(reflect(-L,n),v),0.0),22.0)+0.6*pow(max(dot(reflect(-L2,n),v),0.0),22.0);
 vec3 m=c*(0.62+d)+vec3(0.55,0.42,0.72)*s*0.18; m=mix(m,c*1.08,pu); m+=vec3(0.72,0.30,1.0)*pow(rim,3.0)*0.28;
 float b=(vP.y-uB.x)/0.17; b=uB.y*exp(-b*b)+uG; m+=b*1.5*(c*0.85+vec3(0.50,0.24,0.85)*(0.18+0.9*pu+0.5*rim*rim));   // бегущий проблеск
 if(uMode<0.5){ gl_FragColor=vec4(m,1.0); return; }
 float yd=vP.y-${HY.toFixed(3)}, up=step(0.0,yd), a=abs(yd), x=vP.x+vP.z*0.7, f1=mix(uA.y,uA.x,up)-a, f2=mix(uA.w,uA.z,up)-a;   // a — расстояние от ладони; f1, f2 — сколько до края
 if(uMode<1.5){   // из ладони: рваный, как пламя, край; за ним — сразу металл
  float k=fb(vec2(x*42.0,a*11.0-uS*4.2)), q=f1-(k-0.28)*0.15; if(q<-0.075) discard;
  float fl=smoothstep(-0.075*(0.35+k),-0.004,q); vec3 hot=mix(vec3(0.58,0.20,1.0),vec3(1.0,0.90,1.0),smoothstep(-0.035,0.012,q)*exp(-max(q,0.0)*30.0)); m+=hot*(1.25*exp(-max(q,0.0)*26.0)+0.30*exp(-max(q,0.0)*6.0))*(0.75+0.5*k);
  float e=smoothstep(-0.004,0.004,q); gl_FragColor=vec4(mix(hot*(0.55+0.75*fl),m,e),mix(fl,1.0,e)); return; }
 // чёрный дым: контура нет — тень-дым течёт из ладони, заполняет невидимую форму меча и густеет в металл
 vec2 w=vec2(fb(vec2(x*20.0,a*6.0-uS*1.1)),fb(vec2(x*17.0+5.0,a*5.0-uS*0.8))); float k=fb(vec2(x*30.0,a*8.0-uS*1.9)+w*1.7), z=fb(vec2(x*46.0+3.0,a*15.0-uS*2.6)+w*1.3);
 float sm=smoothstep(0.0,0.20,f1-(k-0.30)*0.42), me=smoothstep(0.0,0.30,f2-(z*0.5+k*0.5-0.38)*0.42);
 vec3 sc=mix(vec3(0.016,0.011,0.026),vec3(0.270,0.235,0.340),pow(smoothstep(0.34,0.78,k),1.5))+vec3(0.44,0.17,0.85)*pow(smoothstep(0.46,0.80,z),2.0)*0.60; sc+=vec3(0.45,0.18,0.80)*0.30*exp(-pow((f1-0.08)/0.07,2.0));
vec3 o=mix(sc,m+vec3(0.50,0.20,0.95)*0.7*me*(1.0-me),me); float al=max(me,sm*(0.90+0.10*k)); if(al<0.004) discard; gl_FragColor=vec4(o,al); }` });
const L2_ = (m, o) => { m.layers.set(2); m.frustumCulled = false; m.renderOrder = o; sword.add(m); return m; };
const swordZ = L2_(new THREE.Mesh(swordG, new THREE.ShaderMaterial({ transparent: true, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, vertexShader: swordV, fragmentShader: 'void main(){ gl_FragColor=vec4(0.0); }' })), 2); L2_(new THREE.Mesh(swordG, swordM), 3);
// отсвет у острия и кольцо света
const gU = { uT: { value: fT }, uO: { value: new THREE.Vector2(sword.position.x, sword.position.z) }, uZ: { value: 1 }, uR: { value: new THREE.Vector2(0, 0) } };
L2_(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2).translate(0, .001, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: gU, vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform sampler2D uT; uniform vec2 uO, uR; uniform float uZ; varying vec2 vP; void main(){ vec2 g=vP+uO; float a=clamp(texture2D(uT,g/3.8+0.5).g*2.0,0.0,1.0), l=length(vP), r=l*l, k=(l-uR.x)/(0.022+0.05*uR.x), t=step(l,uR.x)*exp((l-uR.x)*7.0); vec3 c=vec3(0.50,0.20,0.95)*uZ*(0.34*exp(-r*55.0)+0.07*exp(-r*7.0))*(0.35+0.9*a); c+=mix(vec3(0.50,0.20,0.95),vec3(0.85,0.65,1.0),exp(-k*k))*uR.y*(exp(-k*k)+0.22*t)*(0.25+1.1*a); gl_FragColor=vec4(c*(1.0-smoothstep(0.75,1.9,length(g*vec2(1.0,0.9)))),1.0); }' })), 1);
// дым вокруг меча и свет в кулаке — плоскости, повёрнутые к зрителю
const face = m => { m.onBeforeRender = (r, s, c) => { m.rotation.y = Math.atan2(c.position.x - sword.position.x, c.position.z - sword.position.z); m.updateMatrixWorld(true); m.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, m.matrixWorld); }; return m; };
const aura = face(L2_(new THREE.Mesh(new THREE.PlaneGeometry(.80, 1.75).translate(0, .84, -.045), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: sU.uS, uA: sU.uA, uK: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: FBS + `uniform float uS,uK; uniform vec4 uA; varying vec2 vP; void main(){ float yd=vP.y-${HY.toFixed(3)}, up=step(0.0,yd), a=abs(yd), f=mix(uA.y,uA.x,up)-a, g=mix(uA.w,uA.z,up)-a; vec2 w=vec2(fb(vec2(vP.x*5.0,a*3.2-uS*0.9)),fb(vec2(vP.x*5.5+4.0,a*3.0-uS*0.7)))-0.5; float x=vP.x+w.x*0.20; float n=fb(vec2(x*13.0,a*4.6-uS*1.7)+w*1.6);
 float bd=0.055+0.075*smoothstep(0.0,0.5,f)+0.05*w.y, col=1.0-smoothstep(bd*0.35,bd*1.35,abs(x)), run=smoothstep(-0.04,0.12,f+0.25*w.y)*(1.0-smoothstep(0.02,0.42,g)), hand=exp(-(x*x*90.0+yd*yd*70.0))*1.2; float d=smoothstep(0.34,0.72,n+0.10*hand)*max(col*run,min(hand,1.0)*0.9)*uK*smoothstep(-0.03,0.05,vP.y); float e=d*(1.0-d)*4.0;
 vec3 c=vec3(0.012,0.008,0.020)+vec3(0.36,0.14,0.70)*e*0.46; float al=d*0.86; if(al<0.004) discard; gl_FragColor=vec4(c,al); }` })), 1.5));
const flash = face(L2_(new THREE.Mesh(new THREE.PlaneGeometry(.7, .7).translate(0, HY, -.012), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: sU.uS, uK: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP=uv-0.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: FBS + 'uniform float uS,uK; varying vec2 vP; void main(){ float r=length(vP)*2.0, an=atan(vP.y,vP.x); float ray=fb(vec2(an*3.2,uS*2.2))*0.9+0.35; vec3 c=vec3(0.56,0.22,1.0)*(0.42*exp(-r*r*24.0)+0.13*exp(-r*r*5.0)*ray); gl_FragColor=vec4(c*uK*(1.0-smoothstep(0.8,1.0,r)),1.0); }' })), 1.6));   // рисуются до меча: форма, которой ещё нет, на их фоне не проступает
function swordState(k, how, g) {   // k — доля появления 0…1, how — способ, g — ход проблеска 0…1 или −1
  const eo = x => 1 - (1 - cl(x)) ** 2.2, A = sU.uA.value, grow = k > 0 && k < 1; sU.uMode.value = grow ? how + 1 : 0; swordZ.visible = grow; swordM.depthWrite = !grow;   // готовый меч непрозрачен — рисуется один раз
  aura.visible = flash.visible = false; gU.uR.value.set(0, 0); sU.uB.value.set(0, 0); sU.uG.value = 0;
  if (grow) { const t = k * SD.on[how] / 1000; sU.uS.value = t;
    if (!how) { A.x = -.12 + .50 * eo((t - .16) / .46); A.y = t < .62 ? -.12 + .34 * eo((t - .16) / .46) : .22 + 1.20 * cl((t - .62) / 1.18) ** 1.55; gU.uZ.value = sm(.95, 1.40, A.y);
      flash.visible = true; flash.material.uniforms.uK.value = sm(0, .17, t) * (1 - .55 * sm(.2, .6, t)) * (1 - sm(1.0, 1.7, t)); }
    else { A.x = -.03 + .71 * sm(0, 1.05, t); A.y = -.03 + 1.66 * sm(0, 1.65, t); A.z = -.25 + .90 * sm(1.00, 1.90, t); A.w = -.25 + 2.00 * sm(1.00, 2.39, t); gU.uZ.value = sm(1.5, 2.35, t);
      aura.visible = true; aura.material.uniforms.uK.value = sm(0, .30, t) * (1 - sm(1.9, 2.4, t)); } }
  else gU.uZ.value = 1;
  if (g >= 0) { sU.uB.value.set(-.10 + 1.80 * g, sm(0, .10, g) * (1 - sm(.88, 1, g))); if (!how) gU.uZ.value = 1 + 2.6 * Math.exp(-g * 9); }   // кольцо — только при резонансе (resState)
}

// ---------- резонанс: меч в руке и полный доспех ----------
// Свет доспеха — вес разницы «яркий − обычный» снимок: uW = (полоса по высоте, поток по руке, фронт от острия, ровно).
// «Отклик меча» (выбор пользователя 30.12.2026, 3 с): доспех → рука → клинок → удар и кольцо → ответный свет снизу вверх.
const HIT = .46;   // момент удара — доля длительности; если меч взят последним, эффект начинается прямо с удара
const LW = { band: 0, y: 0, path: 0, a: 0, b: 0, flat: 0 }, LW0 = () => { for (const k in LW) LW[k] = 0; };
function resState(u) {   // u — доля длительности 0…1; возвращает true, если меняется меч или пол
  const h = HIT, eo = x => 1 - (1 - cl(x)) ** 2.2, ringAt = (x, k) => { if (x > 0 && x < 1) gU.uR.value.set(.04 + .98 * eo(x), k * (1 - x) ** 1.3); }; LW0(); swordState(1, 0, -1);
  const w = (u - h) / (1 - h);   // после удара
    if (u < h) { const q = u / h; LW.path = sm(0, .10, q) * (1 - sm(.66, .78, q)); LW.b = cl((q - .12) / .54); LW.a = cl((q - .28) / .48); const d = cl((q - .60) / .40); if (d > 0) { sU.uB.value.set(1.45 - 1.45 * d ** 1.25, 1.25 * sm(0, .15, d)); gU.uZ.value = 1 + 1.6 * d ** 6; } return q > .58; }
    gU.uZ.value = 1 + 3.2 * Math.exp(-w * 11); ringAt(w / .62, .85); const q = cl((w - .06) / .72); LW.band = sm(0, .08, q) * (1 - sm(.86, 1, q)); LW.y = .05 + .95 * q; if (q > 0 && q < 1) sU.uB.value.set(-.12 + 2.05 * q, 1.1 * sm(0, .08, q));
    const f = Math.exp(-(((w - .84) / .085) ** 2)); LW.flat = .55 * f; sU.uG.value = .50 * f;
  return true;
}
const PTS = ['upperarm01.R', 'lowerarm01.R', 'wrist.R', 'finger3-1.R'], _v = new THREE.Vector3(), prj = (x, y, z) => { _v.set(x, y, z).project(cam); return [_v.x * .5 + .5, _v.y * .5 + .5]; };
function along(k) {   // точка пути света: грудь → плечо → локоть → запястье → кулак, k 0…1 по длине
  const p = [[0, 1.30, .10], ...PTS.map(n => { const q = b.wp(n); return [q.x, q.y - MY, q.z]; })], d = []; let L = 0; for (let i = 1; i < p.length; i++) { d.push(Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1], p[i][2] - p[i-1][2])); L += d[i-1]; }
  let s = k * L; for (let i = 0; i < d.length; i++) { if (s <= d[i] || i === d.length - 1) { const f = Math.min(1, s / d[i]), a = p[i], c = p[i+1]; return prj(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f); } s -= d[i]; }
}

// ---------- состояние ----------
const T = { mid: 45, on: 1500, fin: 1500, off: 1200, up: 1200, down: 1200, light: 1300, glint: 1100, res: 3000 };   // неполный комплект — 45%; часть 1,5 с; доспех целиком 1,5 с, затем свет 1,3 с; снятие 1,2 с; рука 1,2 с; проблеск меча 1,1 с
const S = { m: 0, o: T.mid, sword: false, res: false };   // res — резонанс действует
  //   // меч появляется из ладони (0), исчезает чёрным дымом (1); передумал на полпути — тем же способом обратно   // m — надетые части (биты); o — прозрачность доспеха, %
let LS = [{ m: 0, t0: -1e9, k: 1 }], BA = null, full = false, AR = { p: 1, to: 0, t0: 0, qs: q0 }, SW_ = { k: 0, to: 0, t0: 0, how: 0 }, FX = null, GL = null, RS = null; const ev = (n, i) => { if (cb && cb.ev) cb.ev(n, i); };
const now = () => self.EKNOW ? self.EKNOW() : performance.now();
function resOff() { if (RS) { RS = null; LW0(); swordState(SW_.k, SW_.how, -1); ver++; ev('resStop'); } if (S.res) { S.res = false; ev('res', 0); } }
function resGo(t, hit) { FX = null; GL = null; RS = { t0: hit ? t - HIT * T.res : t, d: T.res, n: 0 }; if (!hit) ev('resFlow', T.res * HIT / 1000); }   // hit — меч взят последним: сразу удар
function glide(to, d) { BA = Math.abs(S.o - to) < .01 ? null : { a: S.o, b: to, t0: now(), d }; }
function put(i, on) {
  const q = 1 << i; if (!!(S.m & q) === on) return;
  if (!on) { resOff(); ev('off', i); S.m &= ~q; full = false; FX = null; LS.forEach(l => { l.m &= ~q; }); LS = LS.filter((l, k) => !k || l.m !== LS[k-1].m); if (S.m) glide(T.mid, T.off); else { LS = [{ m: 0, t0: -1e9, k: 1 }]; BA = null; S.o = T.mid; } kick(); return; }
  if (!S.m) { LS = [{ m: 0, t0: -1e9, k: 1 }]; BA = null; S.o = T.mid; }
  S.m |= q; LS.push({ m: S.m, t0: now(), k: 0 }); ev('on', i); full = S.m === 31; glide(T.mid, T.off); kick();
}
function moveArm(to) { if (AR.to === to) return; AR = { p: 0, to, t0: now(), qs: qNow() }; ev(to ? 'armUp' : 'armDown'); }
function takeSword(on) {   // меч: рука поднялась → меч появляется; снятие — в обратном порядке: меч уходит в ладонь → рука опускается
  if (S.sword === on) return; S.sword = on; if (!on) resOff();
  if (on) { if (AR.to === 1 && AR.p >= 1) { const how = SW_.k > 0 ? SW_.how : 0; SW_ = { k: SW_.k, to: 1, t0: now() - SD.on[how] * SW_.k, how }; ev('swordOn', how); } else moveArm(1); }
  else if (SW_.k > 0) { GL = null; const how = SW_.k < 1 ? SW_.how : 1; SW_ = { k: SW_.k, to: 0, t0: now() - SD.off[how] * (1 - SW_.k), how }; ev('swordOff', how); } else moveArm(0);
  kick();
}
function still() { LS = [{ m: S.m, t0: -1e9, k: 1 }]; BA = null; full = false; FX = null; GL = null; RS = null; LW0(); S.res = S.m === 31 && S.sword; ev('res', S.res ? 1 : 0); S.o = S.m === 31 ? 0 : T.mid; const x = S.sword ? 1 : 0; AR = { p: 1, to: x, t0: 0, qs: x ? q1 : q0 }; SW_ = { k: x, to: x, t0: 0, how: 0 }; pose(1, !!x, AR.qs); swordState(x, 0, -1); ver++; kick(); }
function tick(t) {   // true — ещё что-то движется
  let live = false;
  LS.forEach((l, k) => { l.k = k ? ease((t - l.t0) / T.on) : 1; }); for (let k = LS.length - 1; k > 0; k--) if (LS[k].k >= 1) { LS = LS.slice(k); break; } if (LS.length > 1) live = true;
  if (BA) { const x = (t - BA.t0) / BA.d; S.o = BA.a + (BA.b - BA.a) * ease(x); if (x >= 1) { S.o = BA.b; BA = null; } live = true; }
  if (full && !BA && LS.length === 1) { full = false; glide(0, T.fin); FX = { t0: t }; ev('full', S.sword && SW_.k >= 1 ? 1 : 0); live = true; }
  if (AR.p < 1) { AR.p = Math.min(1, (t - AR.t0) / (AR.to ? T.up : T.down)); pose(AR.p, !!AR.to, AR.qs); ver++; live = true; if (AR.p >= 1 && AR.to && S.sword) { SW_ = { k: 0, to: 1, t0: t, how: 0 }; ev('swordOn', 0); } }
  else if (SW_.k !== SW_.to) { const x = Math.min(1, (t - SW_.t0) / SD[SW_.to ? 'on' : 'off'][SW_.how]); SW_.k = SW_.to ? x : 1 - x; live = true; if (x >= 1) { if (!SW_.to) moveArm(0); else if (S.m === 31 && !full && !BA && LS.length === 1) resGo(t, true); else { GL = { t0: t }; ev('glint', SW_.how); } } swordState(SW_.k, SW_.how, SW_.k >= 1 ? 0 : -1); ver++; }
  else if (GL) { const x = (t - GL.t0) / T.glint; if (x >= 1) GL = null; swordState(1, SW_.how, x >= 1 ? -1 : x); ver++; live = true; }
  if (FX && t - FX.t0 >= T.fin && S.sword && SW_.k >= 1 && !GL) resGo(t, false);   // последним надет доспех, меч уже в руке
  if (RS) { const u = (t - RS.t0) / RS.d; live = true; if (!RS.n && u >= HIT) { RS.n = 1; S.res = true; ev('res', 1); ev('resHit', 1); } if (u >= 1) { RS = null; LW0(); swordState(1, 0, -1); ver++; } else if (resState(u)) ver++; }
  if (FX) { if (t - FX.t0 > T.fin + T.light + 100) FX = null; live = true; }
  return live;
}

// ---------- отрисовка: каждый набор рисуется в свой снимок один раз, кадр надевания — только смешивание готовых снимков ----------
let ver = 0, verV = 0;   // ver — любая перемена вида; verV — только камера, размер и сетка (рука их не трогает)
const RT = new Map(), qC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.PlaneGeometry(2, 2), qV = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const one = (m) => { const s = new THREE.Scene(), q = new THREE.Mesh(quad, m); q.frustumCulled = false; s.add(q); return s; };
const bl = (a, c) => ({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: a, blendDst: c });
const mMix = new THREE.ShaderMaterial(Object.assign(bl(THREE.OneFactor, THREE.OneFactor), { uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, d: { value: null }, w: { value: new THREE.Vector4() } }, vertexShader: qV,   // до четырёх снимков за один проход
  fragmentShader: 'uniform sampler2D a,b,c,d; uniform vec4 w; varying vec2 vU; void main(){ gl_FragColor=vec4(texture2D(a,vU).rgb*w.x+texture2D(b,vU).rgb*w.y+texture2D(c,vU).rgb*w.z+texture2D(d,vU).rgb*w.w,1.0); }' })), sMix = one(mMix);
const mGl = new THREE.ShaderMaterial(Object.assign(bl(THREE.OneFactor, THREE.OneFactor), { uniforms: { a: { value: null }, b: { value: null }, uO: { value: 1 }, uW: { value: new THREE.Vector4() }, uY: { value: new THREE.Vector2(0, .14) }, uE: { value: new THREE.Vector4() }, uX: { value: 1 } }, vertexShader: qV,   // свет доспеха: только разница «яркий − обычный», фон не трогает
  fragmentShader: `uniform sampler2D a,b; uniform float uO, uX; uniform vec4 uW, uE; uniform vec2 uY; varying vec2 vU;
void main(){ float d=(vU.y-uY.x)/uY.y, w=uW.x*exp(-d*d)+uW.w; vec2 p=vec2(vU.x*uX,vU.y);
 if(uW.y>0.0){ vec2 A=vec2(uE.x*uX,uE.y), B=vec2(uE.z*uX,uE.w), e=B-A, q=p-A; float k=clamp(dot(q,e)/max(dot(e,e),1e-6),0.0,1.0), l=length(q-e*k)/0.085; w+=uW.y*exp(-l*l)*(0.45+0.55*k); }
 gl_FragColor=vec4(max(texture2D(a,vU).rgb-texture2D(b,vU).rgb,0.0)*w*uO,1.0); }` })), sGl = one(mGl);
function setView(k) { show(k & 31); const sw = !!(k & 32), gl = !!(k & 64); sword.visible = sw; aMat.uniforms.uR.value = gl ? 2.6 : 1.1; aMat.uniforms.uL.value = gl ? 1.7 : .7; }
// Пока движется рука, всё неподвижное — один готовый снимок (цвет и глубина), заново рисуется только рука. Сетка полная: блики не меняются.
const ST_ = new Map(), mBase = new THREE.ShaderMaterial({ depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, uniforms: { uT: { value: null }, uD: { value: null } }, vertexShader: qV, fragmentShader: 'uniform sampler2D uT; uniform highp sampler2D uD; varying vec2 vU; void main(){ gl_FragColor=vec4(texture2D(uT,vU).rgb,1.0); gl_FragDepth=texture2D(uD,vU).r; }' }), sBase = one(mBase);
cam.layers.enableAll();
function base(k, sM) {   // всё неподвижное для набора k: sM — меняется меч, иначе рука
  const c = cam.layers.mask, z = R.getDrawingBufferSize(new THREE.Vector2()), key = sM ? (k & ~32) | 256 : k; let r = ST_.get(key); if (!r) { while (ST_.size >= 4) { const [q, o] = ST_.entries().next().value; ST_.delete(q); o.t.depthTexture.dispose(); o.t.dispose(); } const t = new THREE.WebGLRenderTarget(z.x, z.y, { samples: 4 }); t.depthTexture = new THREE.DepthTexture(z.x, z.y); t.depthTexture.type = THREE.UnsignedIntType; ST_.set(key, r = { t, v: -1 }); }
  if (r.t.width !== z.x || r.t.height !== z.y) { r.t.setSize(z.x, z.y); r.v = -1; }
  if (r.v !== verV) { setView(k); cam.layers.mask = sM ? 3 : 1; R.setRenderTarget(r.t); R.render(scene, cam); r.v = verV; stat.r++; cam.layers.mask = c; }
  return r;
}
const fresh = (k, sM) => { const r = ST_.get(sM ? (k & ~32) | 256 : k); return !!r && r.v === verV; };
function ahead(...l) { if (drag) return; for (const k of l) if (!fresh(k, true)) { base(k, true); R.setRenderTarget(null); return; } }   // не больше одной отрисовки за кадр
function fig(k, target) {
  armSet(AR.p < 1 ? 2 : AR.to);
  const c = cam.layers.mask, z = R.getDrawingBufferSize(new THREE.Vector2()), aM = AR.p < 1, sM = !!(k & 32 || SW_.to) && (SW_.k !== SW_.to || !!GL || !!RS || SW_.k < 1);   // движется рука (слой 1) или меняется меч (слой 2)
  if ((!aM && !sM) || drag) { setView(k); R.setRenderTarget(target); R.render(scene, cam); stat.r++; return; }
  const r = base(k, sM);
  setView(k); mBase.uniforms.uT.value = r.t.texture; mBase.uniforms.uD.value = r.t.depthTexture; R.setRenderTarget(target); const ac = R.autoClear; R.autoClear = false; R.clear(); R.render(sBase, qC); cam.layers.set(sM ? 2 : 1); R.render(scene, cam); R.autoClear = ac; cam.layers.mask = c;
}
function snap(k) {
  let r = RT.get(k); const z = R.getDrawingBufferSize(new THREE.Vector2());
  if (!r) { if (RT.size >= 6) { const o = [...RT.entries()].sort((a, c) => a[1].use - c[1].use)[0]; RT.delete(o[0]); r = o[1]; r.v = -1; } else r = { t: new THREE.WebGLRenderTarget(z.x, z.y, { samples: 4 }), v: -1 }; RT.set(k, r); }
  if (r.t.width !== z.x || r.t.height !== z.y) { r.t.setSize(z.x, z.y); r.v = -1; }
  if (r.v !== ver) { fig(k, r.t); R.setRenderTarget(null); r.v = ver; } r.use = ++useN; return r.t.texture;
}
let useN = 0; const stat = { r: 0, f: 0, t0: 0, list: [] };
function draw(t) {
  const c = 1 - S.o / 100, W = new Map(), add = (k, w) => { if (w > .002) W.set(k, (W.get(k) || 0) + w); };
  const A1 = new Map([[0, 1 - c]]); LS.forEach((l, k) => { let w = c * l.k; for (let j = k + 1; j < LS.length; j++) w *= 1 - LS[j].k; A1.set(l.m, (A1.get(l.m) || 0) + w); });
  const s = SW_.k > 0 ? 32 : 0; for (const [m, w] of A1) add(m | s, w);
  if (AR.to === 1 && AR.p > .25 && AR.p < 1 && S.sword && LS.length === 1 && !BA) { armSet(1); ahead(...[...W.keys()].map(k => k | 32)); }   // место руки «вверху» известно заранее: фон для появления меча готов до того, как она встанет
  if (FX && S.sword && SW_.k >= 1 && t - FX.t0 > 150 || RS && !RS.n || S.m === 31 && !full && !BA && SW_.to && SW_.k > .15 && SW_.k < 1) ahead(63, 127);   // к удару всё готово заранее
  // финал: свет один раз пробегает по кромкам снизу вверх, когда доспех стал непрозрачным
  let gw = 0; const sb = s, V = mGl.uniforms, u = FX ? (t - FX.t0 - T.fin) / T.light : -1;
  if (u > -.08 && u < 1) { gw = sm(-.08, .1, u) * (1 - sm(.82, 1, u)); V.uW.value.set(1, 0, 0, 0); V.uY.value.x = .05 + .95 * (u + .08) / 1.08; }
  if (RS) { gw = Math.max(LW.band, LW.path, LW.flat); if (gw > .003) { V.uW.value.set(LW.band, 2.1 * LW.path, 0, LW.flat); V.uY.value.x = LW.y; if (LW.path) V.uE.value.set(...along(LW.a), ...along(LW.b)); gw = 1; } else gw = 0; }
  if (FX) { snap(31 | sb | 64); snap(31 | sb); }   // снимки для света — заранее, чтобы не было задержки
  if (W.size === 1 && !gw) { fig([...W.keys()][0], null); R.setRenderTarget(null); return; }
  const sum = [...W.values()].reduce((a, x) => a + x, 0), imgs = [...W].map(([k, w]) => [snap(k), w / sum]); const gl = gw > .003 ? snap(31 | sb | 64) : null, bs = gl ? snap(31 | sb) : null;
  R.setRenderTarget(null); R.autoClear = false; R.setClearColor(0, 1); R.clear();
  const U = mMix.uniforms, z0 = imgs[0][0]; for (let i = 0; i < imgs.length; i += 4) { const g = k => imgs[i + k] || [z0, 0]; U.a.value = g(0)[0]; U.b.value = g(1)[0]; U.c.value = g(2)[0]; U.d.value = g(3)[0]; U.w.value.set(g(0)[1], g(1)[1], g(2)[1], g(3)[1]); R.render(sMix, qC); }
  if (gl) { mGl.uniforms.a.value = gl; mGl.uniforms.b.value = bs; V.uX.value = cam.aspect; V.uO.value = gw * 1.9; R.render(sGl, qC); }
  R.setClearColor(0x03080f, 1); R.autoClear = true;
}

// ---------- камера и цикл ----------
let az = 0, el = 7, dirty = true, raf = 0, active = false, drag = null, inert = 0;
function camera() { if (self.EKCAM) { const [x, y, z, r] = self.EKCAM, a = az * Math.PI / 180, e = el * Math.PI / 180, d = r / Math.tan(Math.PI / 12); cam.position.set(x + d * Math.sin(a) * Math.cos(e), y + d * Math.sin(e), z + d * Math.cos(a) * Math.cos(e)); cam.lookAt(x, y, z); cam.updateMatrixWorld(); return; }
  const CX = -.05, CY = .865, a = az * Math.PI / 180, e = el * Math.PI / 180, K = Math.tan(Math.PI / 12), d = Math.max(1.075 / K, .53 / K / cam.aspect) + .3;
  cam.position.set(CX + d * Math.sin(a) * Math.cos(e), Math.max(.1, CY + d * Math.sin(e)), .03 + d * Math.cos(a) * Math.cos(e)); cam.lookAt(CX, CY, .03); cam.updateMatrixWorld(); }
function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); camera(); ver++; verV++; kick(); }
function kick() { dirty = true; if (active && !raf) { raf = requestAnimationFrame(frame); stat.f = 0; stat.r = 0; stat.max = 0; stat.last = 0; stat.sum = 0; stat.n = 0; stat.t = 0; stat.on = false; } }
function frame() { raf = 0; if (!active) return; const w = performance.now(); if (stat.on) { const d = w - stat.last; stat.sum += d; stat.max = Math.max(stat.max, d); } stat.last = w; const t = now(), live = tick(t); if (live || dirty) { dirty = false; draw(t); stat.f++; stat.n++; stat.t = w; } stat.on = live || w - stat.t < 100;   // нарисованные кадры за время движения; палец стоит дольше 0,1 с — время не идёт
  
 
  if (live || dirty || drag) raf = requestAnimationFrame(frame); else if (stat.f > 5) { const q = { fps: Math.round(stat.n * 1000 / Math.max(1, stat.sum)), max: Math.round(stat.max), n: stat.f, r: stat.r }; if (cb && cb.fps) cb.fps(q); } }
const cv = R.domElement; cv.style.touchAction = 'none';
cv.addEventListener('pointerdown', e => { if (drag) return; drag = { i: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} kick(); });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.i) return; az -= (e.clientX - drag.x) * .5; el = Math.max(0, Math.min(50, el + (e.clientY - drag.y) * .3)); drag.x = e.clientX; drag.y = e.clientY; drag.m = 1; camera(); ver++; verV++; dirty = true; });
const up = e => { if (drag && e.pointerId === drag.i) { drag = null; dirty = true; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
host.append(cv); new ResizeObserver(size).observe(host); pose(1, true, q1); bakeArm(); pose(1, false, q0); size(); still(); armSet(2); swordState(.5, 1, -1); aura.visible = flash.visible = true; setView(63); R.compile(scene, cam); armSet(1); R.compile(scene, cam); for (const k of [31 | 32, 26, 21, 13, 0]) snap(k); swordState(0, 0, -1); ver++;
// Репетиция за надписью «Загрузка...»: каждый приём отрисовки выполняется один раз, иначе видеокарта готовит его в первый миг анимации (пауза 169 мс на телефоне)
{ const z = [S.m, S.sword, S.o]; S.m = 31; S.sword = true; S.o = 0; LS = [{ m: 31, t0: -1e9, k: 1 }];
  const go = () => { ver++; draw(1e6); R.getContext().readPixels(0, 0, 1, 1, R.getContext().RGBA, R.getContext().UNSIGNED_BYTE, new Uint8Array(4)); };
  AR = { p: .5, to: 1, t0: 0, qs: q0 }; pose(.5, true, q0); go();   // рука движется
  AR = { p: 1, to: 1, t0: 0, qs: q1 }; pose(1, true, q1); for (const how of [0, 1]) { SW_ = { k: .5, to: 1, t0: 0, how }; swordState(.5, how, -1); go(); }   // меч из ладони и дым
  SW_ = { k: 1, to: 1, t0: 0, how: 0 }; RS = { t0: 0, d: T.res, n: 1 }; for (const u of [.2, HIT + .08, .8]) { resState(u); go(); } RS = null; LW0(); swordState(1, 0, -1); go();   // резонанс и покой
  [S.m, S.sword, S.o] = z; for (const o of ST_.values()) o.v = -1; still(); }
return { S, T, put, takeSword, still, start() { active = true; size(); kick(); }, stop() { active = false; if (raf) cancelAnimationFrame(raf); raf = 0; }, front() { az = 0; el = 7; camera(); ver++; verV++; kick(); }, view(a, e) { az = a; el = e; camera(); ver++; verV++; kick(); },
  snapshot() { const t = now(); draw(t); return cv.toDataURL('image/jpeg', .9); }, set(m, sw) { S.m = m; S.sword = sw; still(); }, dbg: () => ({ o: S.o, L: LS.map(l => [l.m, +l.k.toFixed(3)]), arm: AR.p, to: AR.to, sw: SW_.k, gl: !!GL, wr: b.wp('wrist.R').toArray(), kn: b.wp('finger3-1.R').toArray(), wo: b.wp('lowerarm01.R').toArray(), fx: FX ? now() - FX.t0 : -1, rs: RS ? +((now() - RS.t0) / RS.d).toFixed(3) : -1, res: S.res, live: !!raf }), info: R.info, R, _scene: scene, _cam: cam, _k: kMat, _floor: scene.children.find(m => m.material === fMat), _setView: setView, _sw: swordState, _armSet: armSet, _arms: ARMS };
}
