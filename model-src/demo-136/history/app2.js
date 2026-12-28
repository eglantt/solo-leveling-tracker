(async function () {
'use strict';
const NS = self.SLTech, THREE = self.THREE, CFG = self.CFG || {};
THREE.ColorManagement.enabled = false;
await NS.loadModel();
const D = NS.data(), b = new NS.Body();
b.headS = 0.92; b.reset();
const AD = CFG.arm || { u: [0.36, -0.93, 0.03], l: [0.30, -0.93, 0.2] };
for (const s of ['L', 'R']) {
  const sg = s === 'L' ? 1 : -1;
  b.dirs(`upperarm01.${s}`, `upperarm02.${s}`, `lowerarm01.${s}`, `lowerarm02.${s}`, `wrist.${s}`,
    new THREE.Vector3(sg * AD.u[0], AD.u[1], AD.u[2]).normalize(), new THREE.Vector3(sg * AD.l[0], AD.l[1], AD.l[2]).normalize());
}
const FG = Object.assign({ wf: 0, wd: 0, wt: 0, f1: 20, f2: 35, f3: 25, fs: -10, ki: 100, kp: 100, ta: 0, to: 10, tr: 0, t1: 5, t2: 15, t3: 10 }, CFG.fing || {});
for (const s of ['L', 'R']) b.fingers(s, FG);
b.upd();
const M = b.skin(), N = D.hi.pos.length / 3, P = new Float32Array(N * 3), SI = D.hi.si, SW = D.hi.sw, IDX = D.hi.idx;
const wsc = SW instanceof Uint8Array ? 255 : SW instanceof Uint16Array ? 65535 : 1;
const tmp = new THREE.Vector3(), mt = new THREE.Matrix4(), acc = new THREE.Vector3();
for (let i = 0; i < N; i++) {
  acc.set(0, 0, 0); let ws = 0;
  for (let k = 0; k < 4; k++) { const w = SW[i * 4 + k] / wsc; if (!w) continue;
    mt.fromArray(M, SI[i * 4 + k] * 16); tmp.set(D.hi.pos[i * 3], D.hi.pos[i * 3 + 1], D.hi.pos[i * 3 + 2]).applyMatrix4(mt); acc.addScaledVector(tmp, w); ws += w; }
  acc.multiplyScalar(1 / ws); P[i * 3] = acc.x; P[i * 3 + 1] = acc.y; P[i * 3 + 2] = acc.z;
}
let minY = 1e9; for (let i = 0; i < N; i++) minY = Math.min(minY, P[i * 3 + 1]);
for (let i = 0; i < N; i++) P[i * 3 + 1] -= minY;
const bodyGeo = new THREE.BufferGeometry(); bodyGeo.setAttribute('position', new THREE.BufferAttribute(P, 3)); bodyGeo.setIndex(new THREE.BufferAttribute(IDX, 1)); bodyGeo.computeVertexNormals();
const NRM = bodyGeo.attributes.normal.array;
const J = n => { const v = b.wp(n).clone(); v.y -= minY; return v; };
self.JNT = n => J(n).toArray();
const VS = `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`;
const bodyMat = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(0x40c0ff) } }, vertexShader: VS,
  fragmentShader: `uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); float rim = pow(f, 3.2);
 float l = 0.5 + 0.5 * dot(n, normalize(vec3(0.3, 0.8, 0.5)));
 gl_FragColor = vec4(vec3(0.018, 0.036, 0.055) * (0.6 + 0.6 * l) + uCol * (rim * 1.5), 1.0); }` });

const host = document.getElementById('h');
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x03080f, 1);
host.prepend(R.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
const grid = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec2 vP; float gl(vec2 p, float s, float w){ vec2 g = abs(fract(p / s - 0.5) - 0.5) * s / fwidth(p); return 1.0 - min(min(g.x, g.y) / w, 1.0); }
void main(){ float fade = 1.0 - smoothstep(0.5, 2.0, length(vP)); float a = (0.03 + 0.3 * gl(vP, 0.25, 1.0) + 0.35 * gl(vP, 1.0, 1.4)) * fade; gl_FragColor = vec4(vec3(0.25,0.75,1.0) * a, 1.0); }` }));
scene.add(grid);
bodyMat.uniforms.uW = { value: [0, 0, 0, 0, 0, 0] };
bodyMat.vertexShader = `attribute float rg; varying float vR; ` + VS.replace('void main(){', 'void main(){ vR = rg;');
bodyMat.fragmentShader = `uniform float uW[6]; varying float vR; ` + bodyMat.fragmentShader.replace('void main(){', 'void main(){ int r = int(vR + 0.5); float w = 0.0; for (int i = 0; i < 6; i++) if (i == r) w = uW[i]; if (w > 0.5) discard;');
const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat); scene.add(bodyMesh);

if (!self.KN) { self.NS = NS; self.D = { ready: true, P, N, NRM, IDX }; return; }
const K = self.KN, b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const apos = new Float32Array(b64(K.pos)), aidx = new Uint32Array(b64(K.idx)), auv = new Float32Array(b64(K.uv)), apc = new Uint8Array(b64(K.pc));
const loadTex = src => new Promise(r => { const t = new THREE.TextureLoader().load(src, () => r(t)); t.flipY = false; t.anisotropy = 4; });
const [tex, emi, cav] = await Promise.all([loadTex(K.img), loadTex(K.emi), loadTex(K.cav)]);
const amat = new THREE.ShaderMaterial({ extensions: { derivatives: true }, uniforms: { uCv: { value: cav }, uT: { value: tex }, uE: { value: emi }, uG: { value: CFG.glow == null ? 0 : CFG.glow }, uC: { value: new THREE.Color(0xb84dff) }, uMode: { value: CFG.mode || 0 }, uR: { value: CFG.rim == null ? 0.08 : CFG.rim }, uS: { value: new THREE.Vector4(...(CFG.slit || [1.622, 0.02, 0.12, 0.18])) }, uSl: { value: CFG.sl == null ? 1 : CFG.sl }, VX: { value: new THREE.Vector4(...(CFG.vx || [0.024, 0.011, 1.5613, 0.543])) }, CX: { value: new THREE.Vector4(...(CFG.cx || [0.003, 7, 0.007, 0.036])) } }, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vU; varying vec3 vP; varying vec3 vWN; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vU=uv; vP=position; vWN=normal; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D uT; uniform sampler2D uE; uniform sampler2D uCv; uniform float uG; uniform vec3 uC; uniform float uMode; uniform float uR; uniform vec4 uS; uniform float uSl; varying vec3 vN; varying vec3 vV; varying vec2 vU; varying vec3 vP; varying vec3 vWN;
uniform vec4 CX; uniform vec4 VX;
float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0); return length(pa-ba*h)-r; }
// щели шлема: d < 0 — внутри щели; uS = (yv, zc, R, наклон к краям)
float slits(vec3 p, out float below){
 float th=degrees(atan(p.x, p.z)); float at=abs(th);
 float R=length(p.xz); vec2 q=vec2(radians(th)*R, p.y); float aq=abs(q.x);
 // смотровая щель: полоса под краем козырька, край — гладкая дуга по точкам модели
 float ya=uS.x+uS.w*sqrt(th*th+9.0);
 float h=uS.y+CX.x*exp(-(th*th)/(CX.y*CX.y));
 float dv=max(max(p.y-ya, (ya-h)-p.y), at-uS.z);
 dv=dv*1.0;
 float d=dv;
 // вентиляционные щели: свои вертикальные, по 5 с каждой стороны
 // вентиляционные щели: в плоскости забрала, вдоль смотровой щели (каждая половина — своя плоскость, левая — зеркало)
 vec3 pm=vec3(abs(p.x),p.y,p.z)-vec3(0.00800,1.57801,0.18653);
 float sU=dot(pm,vec3(0.52865,0.36312,-0.76725)), tV=dot(pm,vec3(0.13396,-0.92825,-0.34701)), pl=abs(dot(pm,vec3(0.83820,-0.08066,0.53936)));
 for(int k=0;k<5;k++){ float sk=VX.x+float(k)*VX.y;
  vec2 dd=vec2(abs(sU-sk)-0.0016, abs(tV-(CX.z+CX.w*0.5))-CX.w*0.5); float bx=length(max(dd,0.0))+min(max(dd.x,dd.y),0.0);
  d=min(d,max(bx,pl-0.014)); }
 below=q.y;
 return d;
}
void main(){ vec3 n=normalize(vN),v=normalize(vV); if(dot(n,v)<0.0)n=-n;
 vec3 L1=normalize(vec3(0.4,0.8,0.55)); vec3 L2=normalize(vec3(-0.6,0.3,-0.5));
 float l=max(dot(n,L1),0.0), l2=max(dot(n,L2),0.0);
 float g=dot(texture2D(uT,vU).rgb,vec3(0.333));
 float sp=pow(max(dot(reflect(-L1,n),v),0.0),30.0), sp2=pow(max(dot(reflect(-L2,n),v),0.0),20.0);
 float rim=pow(1.0-max(dot(n,v),0.0),3.0);
 vec3 c;
 if(uMode<0.5){
  vec3 base=vec3(0.060,0.057,0.068)*(0.30+2.4*g);
  c=base*(0.40+1.2*l+0.55*l2) + uC*(sp*0.60+sp2*0.30)*(0.30+1.3*g) + uC*pow(1.0-max(dot(n,v),0.0),3.2)*uR*(gl_FrontFacing?1.0:0.0);
 } else { c=vec3(0.5)*(0.25+0.9*l)*(0.5+0.9*g); }
 float e=texture2D(uE,vU).r;
 float cv=texture2D(uCv,vU).r; c=mix(c, vec3(0.003,0.002,0.005), cv);
 float msk=(uSl>0.5 && vP.y>1.47 && vP.y<1.70 && abs(vP.x)<0.11 && vP.z>0.04 && dot(normalize(vWN), normalize(vec3(vP.x,0.0,vP.z)))>0.25)?1.0:0.0;
 {
  float bl; float d=slits(vP,bl); float aa=max(fwidth(d),0.0004);
  float ins=1.0-smoothstep(-aa,aa,d);
  vec3 up=vec3(0.0,1.0,0.0);
  float dU=slits(vP+up*0.0030,bl), dD=slits(vP-up*0.0030,bl), dDi=slits(vP-up*0.0022,bl);
  float lipLo=(1.0-ins)*(1.0-smoothstep(-aa,aa,dU));   // сразу под щелью — кромка ловит свет
  float lipHi=(1.0-ins)*(1.0-smoothstep(-aa,aa,dD));   // над щелью — тень
  float wall=ins*smoothstep(-aa,aa,dDi);               // нижняя стенка внутри щели
  ins*=msk; lipLo*=msk; lipHi*=msk; wall*=msk;
  c*=1.0-0.55*lipHi;
  c+=uC*0.10*lipLo + vec3(0.05,0.045,0.06)*lipLo;
  c=mix(c, vec3(0.003,0.002,0.005)+uC*0.035*wall, ins);
 }
 c+=uC*e*uG;
 if(uMode>1.5) c=vec3(step(0.5,fract(vP.y*100.0)))*0.6;
 if(!gl_FrontFacing) c*=0.18;
 gl_FragColor=vec4(c,1.0);}` });
const LN = new THREE.Group(); scene.add(LN);
const lineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(CFG.lc || 0xb873ff) });
const haloMat = new THREE.MeshBasicMaterial({ color: 0x9a33ff, transparent: true, opacity: CFG.ho == null ? 0.30 : CFG.ho, blending: THREE.AdditiveBlending, depthWrite: false });
const LNP = [[], [], [], [], [], []];
for (const pl0 of (K.lines || [])) {
  const pl = pl0.p; const g0 = new THREE.Group(); LN.add(g0); LNP[pl0.k].push(g0);
  const pts = pl.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  const cur = new THREE.CatmullRomCurve3(pts); const seg = Math.max(4, pts.length * 3);
  g0.add(new THREE.Mesh(new THREE.TubeGeometry(cur, seg, CFG.lr || 0.0009, 5, false), lineMat));
  if (CFG.hr !== 0) g0.add(new THREE.Mesh(new THREE.TubeGeometry(cur, seg, CFG.hr || 0.0026, 6, false), haloMat));
}
const brg = new Uint8Array(b64(K.brg));
{ // область — на треугольник (без смешивания номеров на стыках)
  const ng = bodyGeo.toNonIndexed(), rg = new Float32Array(ng.attributes.position.count);
  for (let t = 0; t < IDX.length / 3; t++) { const a = brg[IDX[t * 3]], b2 = brg[IDX[t * 3 + 1]], c2 = brg[IDX[t * 3 + 2]]; const r = (a === b2 || a === c2) ? a : (b2 === c2 ? b2 : a); rg[t * 3] = rg[t * 3 + 1] = rg[t * 3 + 2] = r; }
  ng.setAttribute('rg', new THREE.BufferAttribute(rg, 1)); bodyMesh.geometry = ng; }
const pieces = [];
const NP = 6;
for (let p = 0; p < NP; p++) {
  const id = []; for (let t = 0; t < aidx.length / 3; t++) if (apc[t] === p) id.push(aidx[t * 3], aidx[t * 3 + 1], aidx[t * 3 + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(apos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(auv, 2)); g.setIndex(id); g.computeVertexNormals();
  const m = new THREE.Mesh(g, amat); scene.add(m); pieces.push(m);
}
// нормали — по всей сетке, чтобы на стыках частей не было шва
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(apos, 3)); g.setIndex(new THREE.BufferAttribute(aidx, 1)); g.computeVertexNormals();
  { /* weldN: общий наклон у совпадающих точек шва */ const na = g.attributes.normal.array, mp = new Map();
    for (let i = 0; i < apos.length / 3; i++) { const q = Math.round(apos[i*3]*2e4)+','+Math.round(apos[i*3+1]*2e4)+','+Math.round(apos[i*3+2]*2e4); (mp.get(q) || mp.set(q, []).get(q)).push(i); }
    const cp = na.slice(); for (const l of mp.values()) if (l.length > 1) for (const i of l) { let x=0,y=0,z=0; for (const j of l) { const d = cp[i*3]*cp[j*3]+cp[i*3+1]*cp[j*3+1]+cp[i*3+2]*cp[j*3+2]; if (d > (Math.abs(apos[i*3]) < 0.012 && apos[i*3+1] > 0.72 && apos[i*3+1] < 1.46 ? -0.3 : 0.45)) { x+=cp[j*3]; y+=cp[j*3+1]; z+=cp[j*3+2]; } } const L = Math.hypot(x,y,z)||1; na[i*3]=x/L; na[i*3+1]=y/L; na[i*3+2]=z/L; } }
  const nn = g.attributes.normal; for (const m of pieces) m.geometry.setAttribute('normal', nn); }

let az = 20, el = 8, C = new THREE.Vector3(0, 0.9, 0.03), DIST = 3.7;
function resize() { const w = host.clientWidth, h = host.clientHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
function draw() {
  const A = az * Math.PI / 180, E = el * Math.PI / 180, d = DIST * Math.max(1, 0.62 / Math.min(1, cam.aspect));
  cam.position.set(C.x + d * Math.sin(A) * Math.cos(E), C.y + d * Math.sin(E), C.z + d * Math.cos(A) * Math.cos(E)); cam.lookAt(C);
  R.render(scene, cam);
}
resize();
function vis(mask, i) { const b = j => !!(mask & (1 << j)); return i < 4 ? b(i) : i === 4 ? b(1) && b(2) : b(1) && b(3); }
function setMask(mask) { pieces.forEach((m, i) => { const on = vis(mask, i); m.visible = on; LNP[i].forEach(g => g.visible = on); bodyMat.uniforms.uW.value[i] = on ? 1 : 0; }); }
setMask(CFG.mask == null ? 15 : CFG.mask);
self.D = { ready: true, P, N, NRM, amat, pieces, bodyMesh,
  view(a, e, c, dist) { az = a; el = e; if (c) C.set(...c); if (dist) DIST = dist; draw(); },
  show(mask) { pieces.forEach((m, i) => { const on = vis(mask, i); m.visible = on; LNP[i].forEach(g => g.visible = on); bodyMat.uniforms.uW.value[i] = on ? 1 : 0; }); draw(); },
  body(v) { bodyMesh.visible = v; draw(); },
  wire(v) { pieces.forEach(m => { if (!m.userData.w) { m.userData.w = new THREE.LineSegments(new THREE.WireframeGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x00ff88 })); scene.add(m.userData.w); } m.userData.w.visible = v && m.visible; }); draw(); } };
})().catch(e => { self.DERR = String(e.stack || e); });
