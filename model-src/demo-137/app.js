(async function () {
'use strict';
const $ = s => document.querySelector(s), S = { w: 0, t: 'sys', k: 1, r: 1.1, b: .7, a: 0, n: 1, m: 31, o: 0 };   // m — надетые части (биты), o — прозрачность доспеха, %; n — надевание: 1 плавно, 0 сразу
const OPT = {
  w: [[360, '360'], [393, '393'], [0, 'Вся']], t: [['sys', 'Система'], ['classic', 'Классика']],
  k: [[.75, 'Темнее (75%)'], [1, 'Обычный (100%)'], [1.35, 'Светлее (135%)']], r: [[0, 'Нет (0)'], [.35, 'Слабое (0,35)'], [.7, 'Среднее (0,7)'], [1.1, 'Сильное (1,1)']],
  b: [[.4, '40%'], [.7, '70%'], [1, '100%']], a: [[1, 'Вкл (24 с круг)'], [0, 'Выкл']], n: [[1, 'Плавно'], [0, 'Сразу']] };
const PUT = { mid: 45, on: 1500, base: 1200 };   // надевание: прозрачность неполного комплекта, %; появление части, мс; переход всего доспеха, мс
let LS = [{ m: S.m, t0: -1e9 }], BA = null, full = false;   // слои — наборы частей по порядку надевания; BA — переход общей прозрачности; full — ждём, чтобы проявить целиком
function bar() { $('#op').value = S.o; const v = Math.round(S.o) + '%'; $('#opv').textContent = v; $('#op').setAttribute('aria-valuetext', v); $('#op').style.setProperty('--f', S.o + '%'); }
function still() { LS = [{ m: S.m, t0: -1e9 }]; BA = null; full = false; }
function glide(to) { BA = Math.abs(S.o - to) < .01 ? null : { a: S.o, b: to, t0: performance.now() }; }
function put(i) {   // надеть или снять часть
  const q = 1 << i, t = performance.now();
  if (!S.n) { S.m ^= q; still(); return; }
  if (S.m & q) { S.m &= ~q; full = false; LS.forEach(l => { l.m &= ~q; }); LS = LS.filter((l, k) => !k || l.m !== LS[k-1].m); if (S.m) glide(PUT.mid); else { still(); S.o = PUT.mid; } return; }
  if (!S.m) { still(); S.o = PUT.mid; }
  S.m |= q; LS.push({ m: S.m, t0: t }); full = S.m === 31; glide(PUT.mid);
}
function tick(t) {   // ход надевания; true — картинка меняется
  if (LS.length < 2 && !BA && !full) return false;
  const ease = x => .5 - .5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));
  LS.forEach((l, k) => { l.k = k ? ease((t - l.t0) / PUT.on) : 1; });
  for (let k = LS.length - 1; k > 0; k--) if (LS[k].k >= 1) { LS = LS.slice(k); break; }
  if (BA) { const x = (t - BA.t0) / PUT.base; S.o = BA.a + (BA.b - BA.a) * ease(x); if (x >= 1) { S.o = BA.b; BA = null; } bar(); }
  if (full && !BA && LS.length === 1) { full = false; glide(0); }
  return true;
}
const PN = ['Шлем', 'Кираса', 'Поножи', 'Наручи', 'Наплечники'], ORD = [0, 4, 1, 3, 2];
let G = null;
function label(k) { return OPT[k].find(o => o[0] === S[k])[1]; }
function sync() {
  document.querySelectorAll('[data-o]').forEach(r => [...r.children].forEach((b, i) => { const on = OPT[r.dataset.o][i][0] === S[r.dataset.o]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  [...$('#pcs').children].forEach((b, i) => { const on = !!(S.m & 1 << ORD[i]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  document.body.className = S.t + (document.body.classList.contains('panel') ? ' panel' : '');
  $('#app').style.maxWidth = S.w ? S.w + 'px' : ''; $('#app').style.maxHeight = S.w ? '780px' : '';
  $('#out').textContent = 'Сборка 137b — тема: ' + label('t') + '; металл: ' + label('k') + '; контур: ' + label('r') + '; яркость кромок: ' + label('b') + '; прозрачность: ' + Math.round(S.o) + '%; надевание: ' + label('n') + '; надето: ' + (ORD.filter(i => S.m & 1 << i).map(i => PN[i]).join(', ') || 'ничего') + '.';
  bar();
  if (G) G.apply();
}
$('#op').oninput = e => { S.o = +e.target.value; still(); sync(); };
document.querySelectorAll('[data-o]').forEach(r => OPT[r.dataset.o].forEach(o => { const b = document.createElement('button'); b.textContent = o[1]; b.onclick = () => { S[r.dataset.o] = o[0]; if (r.dataset.o === 'n') { if (full) S.o = 0; still(); } sync(); }; r.append(b); }));
ORD.forEach(i => { const b = document.createElement('button'); b.textContent = PN[i]; b.onclick = () => { put(i); sync(); }; $('#pcs').append(b); });
$('#gear').onclick = () => { document.body.classList.toggle('panel'); };
$('#copy').onclick = async () => { const t = $('#out').textContent; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) { const r = document.createRange(); r.selectNodeContents($('#out')); const q = getSelection(); q.removeAllRanges(); q.addRange(r); try { ok = document.execCommand('copy'); } catch (e) {} } $('#copy').textContent = ok ? 'Скопировано' : 'Выделите текст ниже'; setTimeout(() => $('#copy').textContent = 'Скопировать сборку', 1500); };
sync();
await new Promise(r => setTimeout(r, 30));
const NS = self.SLTech, THREE = self.THREE; THREE.ColorManagement.enabled = false;
await NS.loadModel();
const D = NS.data(), b = new NS.Body(); b.headS = .92; b.reset();
for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; b.dirs('upperarm01.' + s, 'upperarm02.' + s, 'lowerarm01.' + s, 'lowerarm02.' + s, 'wrist.' + s, new THREE.Vector3(g * .39, -.92, 0).normalize(), new THREE.Vector3(g * .43, -.8, .42).normalize());
  b.fingers(s, { wf: 0, wd: 0, wt: 0, f1: 20, f2: 35, f3: 25, fs: -10, ki: 100, kp: 100, ta: 0, to: 10, tr: 0, t1: 5, t2: 15, t3: 10 }); }
b.upd();
const M = b.skin(), N = D.hi.pos.length / 3, P = new Float32Array(N * 3), SI = D.hi.si, SW = D.hi.sw, IDX = D.hi.idx; let minY = 1e9;
for (let i = 0; i < N; i++) { const x = D.hi.pos[i*3], y = D.hi.pos[i*3+1], z = D.hi.pos[i*3+2]; let X = 0, Y = 0, Z = 0, W = 0;
  for (let k = 0; k < 4; k++) { const w = SW[i*4+k]; if (!w) continue; const o = SI[i*4+k] * 16; X += w*(M[o]*x+M[o+4]*y+M[o+8]*z+M[o+12]); Y += w*(M[o+1]*x+M[o+5]*y+M[o+9]*z+M[o+13]); Z += w*(M[o+2]*x+M[o+6]*y+M[o+10]*z+M[o+14]); W += w; }
  P[i*3] = X/W; P[i*3+1] = Y/W; P[i*3+2] = Z/W; minY = Math.min(minY, Y/W); }
for (let i = 0; i < N; i++) P[i*3+1] -= minY;
const buf = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, A = self.AR;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!self.SHOT }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x03080f, 1);
const host = $('#h'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 20);
// тело: области, закрытые доспехом, не рисуются
const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setIndex(new THREE.BufferAttribute(IDX, 1)); bg.computeVertexNormals();
const brg = new Uint8Array(buf(A.brg)), bi = [[], [], [], [], [], [], [], []];
for (let i = 0; i < N; i++) if (brg[i] === 1 && P[i*3+1] > 1.43 && Math.abs(P[i*3]) < .065) brg[i] = 6;   // основание шеи видно в вороте
for (let i = 0; i < N; i++) if (brg[i] === 4 && P[i*3+1] < .77) brg[i] = 2;   // низ бедра под подолом — виден без поножей
const EL = [0.28485, 1.1474, 0.01783], AX = [-0.39029, 0.92069, 0.0], armT = i => (Math.abs(P[i*3]) - EL[0]) * AX[0] + (P[i*3+1] - EL[1]) * AX[1] + (P[i*3+2] - EL[2]) * AX[2];   // высота от локтя вдоль плеча
for (let i = 0; i < N; i++) if (brg[i] === 3 || brg[i] === 5) brg[i] = armT(i) > -.02 ? 5 : 3;
for (let t = 0; t < IDX.length; t += 3) { const p = brg[IDX[t]], q = brg[IDX[t+1]], r = brg[IDX[t+2]]; bi[p === q || p === r ? p : q === r ? q : p].push(IDX[t], IDX[t+1], IDX[t+2]); }
const VS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }';
const bMat = new THREE.ShaderMaterial({ uniforms: { uY: { value: 9 } }, vertexShader: VS.replace('void main(){', 'varying float vH; void main(){ vH = position.y;'), fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vH; uniform float uY; void main(){ if (vH > uY) discard; vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); float l = 0.5 + 0.5 * dot(n, normalize(vec3(0.3, 0.8, 0.5)));
 gl_FragColor = vec4(vec3(0.018, 0.036, 0.055) * (0.6 + 0.6 * l) + vec3(0.251,0.753,1.0) * (pow(f, 3.2) * 1.5), 1.0); }` });
const bMat2 = bMat.clone();   // нога: под юбкой выше подола не рисуется
const bMat3 = new THREE.ShaderMaterial({ uniforms: { uT: { value: -9 }, uE: { value: new THREE.Vector3(...EL) }, uX: { value: new THREE.Vector3(...AX) } }, vertexShader: VS.replace('void main(){', 'varying float vH; uniform vec3 uE, uX; void main(){ vH = dot(vec3(abs(position.x), position.yz) - uE, uX);'),
  fragmentShader: bMat.fragmentShader.replace('uniform float uY;', 'uniform float uT;').replace('vH > uY', 'vH < uT') });   // плечо: внутри наруча не рисуется
const bodyM = bi.map((ix, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', bg.attributes.position); g.setAttribute('normal', bg.attributes.normal); g.setIndex(ix); const m = new THREE.Mesh(g, k === 2 ? bMat2 : k === 5 ? bMat3 : bMat); scene.add(m); return m; });
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec2 vP; float gl(vec2 p, float s, float w){ vec2 g = abs(fract(p / s - 0.5) - 0.5) * s / fwidth(p); return 1.0 - min(min(g.x, g.y) / w, 1.0); }
void main(){ float fade = 1.0 - smoothstep(0.5, 2.0, length(vP)); gl_FragColor = vec4(vec3(0.25,0.75,1.0) * (0.03 + 0.3 * gl(vP, 0.25, 1.0) + 0.35 * gl(vP, 1.0, 1.4)) * fade, 1.0); }` })));
const tex = await new Promise((r, j) => { const t = new THREE.TextureLoader().load(A.img, () => r(t), undefined, j); t.flipY = false; t.anisotropy = 4; });
const aMat = new THREE.ShaderMaterial({ side: THREE.FrontSide, uniforms: { uT: { value: tex }, uC: { value: new THREE.Color(0xb84dff) }, uR: { value: 1.1 }, uL: { value: .7 }, uM: { value: 1 } },
  vertexShader: 'attribute vec4 uA; attribute vec3 uB; varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec4 vA; varying vec3 vB; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vWN=normal; vA=uA; vB=uB; gl_Position=projectionMatrix*mv; }', fragmentShader: self.FRAG });
// изнанка — отдельно и на 5 см дальше от глаза: не протыкает наружную сторону тёмными пятнами
const kMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uK: { value: new THREE.Color(0.008, 0.007, 0.011) } }, vertexShader: 'void main(){ vec3 p=(modelViewMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*vec4(p*(1.0+0.05/length(p)),1.0); }', fragmentShader: 'uniform vec3 uK; void main(){ gl_FragColor=vec4(uK,1.0); }' });
const _l = new THREE.MeshBasicMaterial({ color: 0xb873ff }), hMat = new THREE.MeshBasicMaterial({ color: 0x9a33ff, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false });
// потёртости достроенных пластин: облачность и царапины, плитка 14 см
const wear = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#787878'; x.fillRect(0, 0, n, n); const at = (px, py, f) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.save(); x.translate(px + dx, py + dy); f(); x.restore(); } };
  for (let i = 0; i < 70; i++) { const q = 18 + r() * 46, l = r() > .5, k = .05 + r() * .09, px = r() * n, py = r() * n; at(px, py, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, l ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${k * 1.3})`); g.addColorStop(1, l ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-q, -q, 2 * q, 2 * q); }); }
  for (let i = 0; i < 26; i++) { const px = r() * n, py = r() * n, an = r() * 6.283, L = 8 + r() * 26, b = (r() - .5) * 9, w = .8 + r() * 1.1; at(px, py, () => { x.rotate(an); for (const [o, col] of [[1.1, 'rgba(235,235,240,.34)'], [0, 'rgba(0,0,0,.55)']]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(-L / 2, o); x.quadraticCurveTo(0, b + o, L / 2, o); x.stroke(); } }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
const eMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uW: { value: wear }, uC: aMat.uniforms.uC, uR: aMat.uniforms.uR, uL: aMat.uniforms.uL, uM: aMat.uniforms.uM, uP: { value: 0 }, uQ: { value: 1 }, uY: { value: 0 }, uS: { value: 0 } },
  vertexShader: 'attribute float ln; attribute vec4 eu; varying vec4 vU; varying float vL; uniform float uP; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); vL=ln; vU=eu; vP=position; gl_Position=projectionMatrix*vec4(mv.xyz*(1.0+uP/length(mv.xyz)),1.0); }',
  fragmentShader: `uniform sampler2D uW; varying vec4 vU; uniform vec3 uC; uniform float uR; uniform float uL; uniform float uQ; uniform float uM; varying float vL; varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uY; uniform float uS;
void main(){ if(vU.y<uY) discard; vec3 n=normalize(vN),v=normalize(vV); if(!gl_FrontFacing) n=-n; vec3 L1=normalize(vec3(0.12,0.8,0.62)); float l=max(dot(n,L1),0.0), sp=pow(max(dot(reflect(-L1,n),v),0.0),24.0);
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
  g0.setAttribute('uA', new THREE.BufferAttribute(a, 4)); g0.setAttribute('uB', new THREE.BufferAttribute(b3, 3));
  const ep = Float32Array.from(new Int16Array(buf(A.epos)), v => v * 1e-4), ei = new Uint16Array(buf(A.eidx)), ec = new Uint8Array(buf(A.epc)), el = Float32Array.from(new Uint8Array(buf(A.eln)), v => v / 255);
  const e0 = new THREE.BufferGeometry(); e0.setAttribute('position', new THREE.BufferAttribute(ep, 3)); e0.setAttribute('ln', new THREE.BufferAttribute(el, 1)); e0.setAttribute('eu', new THREE.BufferAttribute(Float32Array.from(new Int16Array(buf(A.euv)), v => v * 1e-4), 4)); e0.setIndex(new THREE.BufferAttribute(ei, 1)); e0.computeVertexNormals();
  { const N = e0.attributes.normal.array, c = N.slice(), mp = new Map(); for (let i = 0; i < ep.length; i += 3) { const k = Math.round(ep[i] * 1e4) + ',' + Math.round(ep[i+1] * 1e4) + ',' + Math.round(ep[i+2] * 1e4), o = mp.get(k); if (o === undefined) { mp.set(k, i); continue; } if (c[i]*c[o]+c[i+1]*c[o+1]+c[i+2]*c[o+2] < .5) continue; let x = c[i]+c[o], y = c[i+1]+c[o+1], z = c[i+2]+c[o+2]; const L = Math.hypot(x, y, z); x /= L; y /= L; z /= L; N[i] = N[o] = x; N[i+1] = N[o+1] = y; N[i+2] = N[o+2] = z; } }   // шов пластины по кругу
  const cut = (g, ix, pc, k, names, mat) => { const i = []; for (let t = 0; t < pc.length; t++) if (pc[t] === k) i.push(ix[t*3], ix[t*3+1], ix[t*3+2]); const r = new THREE.BufferGeometry(); for (const a of names) r.setAttribute(a, g.attributes[a]); r.setIndex(i); const m = new THREE.Mesh(r, mat); scene.add(m); return m; };
  AS = []; for (let k = 0; k < 4; k++) { const m = cut(g0, ix, pc, k, ['position', 'normal', 'uA', 'uB'], aMat); m.add(new THREE.Mesh(m.geometry, kMat)); const o = { m, e: null }; if (k === 0) o.e = cut(e0, ei, ec, k, ['position', 'normal', 'ln', 'eu'], eMat.clone()); if (o.e) for (const u of ['uC', 'uR', 'uL', 'uM']) o.e.material.uniforms[u] = aMat.uniforms[u]; AS.push(o); }
  { const m = cut(g0, ix, pc, 13, ['position', 'normal', 'uA', 'uB'], aMat); m.add(new THREE.Mesh(m.geometry, kMat)); AS.push({ m, e: null }); }   // 4 — наплечники
  // обрезки на стыках: видны, только когда надеты обе соседние части; кромки среза — когда соседней нет
  AS.x = [[4, 0, 1], [9, 0, 1], [10, 1, 2], [8, 1, 2], [31, 2, 1], [17, 1, 4], [29, 1, 4], [25, 1, 4], [30, 4, -1]].map(([k, p, r]) => { const m = cut(g0, ix, pc, k, ['position', 'normal', 'uA', 'uB'], aMat); m.add(new THREE.Mesh(m.geometry, kMat)); return { m, on: k === 29 || k === 30 || k === 31 ? o => o(p) && !o(r) : k === 25 ? o => false : o => o(p) && o(r) }; })
    .concat([[5, 4, -1, 0], [6, 1, 0, 0], [9, 1, 4, 0], [10, 1, -1, 0], [11, 4, 1, 1], [14, 4, -1, 1], [18, 3, -1, 0], [19, 4, 3, 2], [15, 1, -1, 0], [16, 1, -1, 2]].map(([k, p, r, s]) => { const m = cut(e0, ei, ec, k, ['position', 'normal', 'ln', 'eu'], eMat.clone()); for (const u of ['uC', 'uR', 'uL', 'uM', 'uW']) m.material.uniforms[u] = (aMat.uniforms[u] || eMat.uniforms[u]); m.material.uniforms.uS.value = s; return { m, on: k === 19 ? o => o(p) && o(r) : o => o(p) && !o(r) }; }));
  return AS;
}
let az = 0, el = 6, dirty = true, hold = 0, view = 'all';
const VW = { all: ['Целиком', .92, 1.04, .52], head: ['Голова', 1.57, .27, .27], tor: ['Торс', 1.13, .5, .5], leg: ['Ноги', .36, .44, .4] };
function show(m) {   // что видно при наборе частей m
  const on = i => i >= 0 && !!(m & 1 << i);
  AS.forEach((o, i) => { o.m.visible = on(i); if (o.e) { o.e.visible = on(i); o.e.material.uniforms.uP.value = on(i === 3 ? 4 : 1) ? .05 : 0; o.e.material.uniforms.uQ.value = on(i === 3 ? 4 : 1) ? 0 : 1; if (i === 2) o.e.material.uniforms.uY.value = on(1) ? .05 : 0; } });
  AS.x.forEach(q => { q.m.visible = q.on(on); }); const hid = [on(0), on(1), on(2), on(3), on(1) || on(2), false, on(0) && on(1), on(4) && on(1)];
  bodyM.forEach((m, i) => { m.visible = !hid[i]; }); bMat2.uniforms.uY.value = on(1) ? .706 : 9; bMat3.uniforms.uT.value = on(3) ? on(4) ? .17 : .028 : -9;
}
function apply() {
  build(); show(S.m); aMat.uniforms.uR.value = S.r; aMat.uniforms.uL.value = S.b; aMat.uniforms.uM.value = S.k; dirty = true;
}
// прозрачность: снимок фигуры в доспехе накладывается на фигуру без него — внутренние слои не просвечивают
let rt = null; const qS = new THREE.Scene(), qC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qM = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uO: { value: 1 } },
  vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'uniform sampler2D uT; uniform float uO; varying vec2 vU; void main(){ gl_FragColor=vec4(texture2D(uT,vU).rgb,uO); }' });
{ const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qM); q.frustumCulled = false; qS.add(q); }
function draw() {
  // веса снимков: голая фигура и слои надевания (каждый следующий проявляется поверх прежних)
  const c = 1 - S.o / 100, W = new Map([[0, 1 - c]]); LS.forEach((l, k) => { let w = c * (k ? l.k : 1); for (let j = k + 1; j < LS.length; j++) w *= 1 - LS[j].k; W.set(l.m, (W.get(l.m) || 0) + w); });
  const L = [...W].filter(q => q[1] > .002); show(L[0][0]); R.render(scene, cam); let s = L[0][1];
  if (L.length > 1) { const z = R.getDrawingBufferSize(new THREE.Vector2()); if (!rt) { rt = new THREE.WebGLRenderTarget(z.x, z.y, { samples: 4 }); qM.uniforms.uT.value = rt.texture; } else if (rt.width !== z.x || rt.height !== z.y) rt.setSize(z.x, z.y); }
  for (let i = 1; i < L.length; i++) { s += L[i][1]; show(L[i][0]); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); qM.uniforms.uO.value = L[i][1] / s; R.autoClear = false; R.render(qS, qC); R.autoClear = true; }
}
function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; }
let last = 0, fc = 0, ft = 0, pt = null;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000); last = t;
  if (S.a && !pt && t > hold) { az += dt * 15; dirty = true; }
  if (tick(performance.now())) dirty = true;
  if (dirty) { dirty = false; const V = VW[view], a = az * Math.PI / 180, e = el * Math.PI / 180, T = Math.tan(Math.PI / 12), d = Math.max(V[2] / T, V[3] / T / cam.aspect) + .25;
    cam.position.set(d * Math.sin(a) * Math.cos(e), Math.max(.1, V[1] + d * Math.sin(e)), .03 + d * Math.cos(a) * Math.cos(e)); cam.lookAt(0, V[1], .03); draw(); fc++; }
  if (t - ft > 1000) { $('#fps').textContent = S.a ? 'Кадров в секунду: ' + Math.round(fc * 1000 / (t - ft)) + '.' : 'Без вращения кадры рисуются только при изменениях.'; fc = 0; ft = t; }
}
const cv = R.domElement;
cv.addEventListener('pointerdown', e => { if (pt) return; pt = { i: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => { if (!pt || e.pointerId !== pt.i) return; az -= (e.clientX - pt.x) * .45; el = Math.max(-5, Math.min(60, el + (e.clientY - pt.y) * .3)); pt.x = e.clientX; pt.y = e.clientY; dirty = true; });
const up = e => { if (pt && e.pointerId === pt.i) { pt = null; hold = performance.now() + 5000; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
Object.entries(VW).forEach(([k, v]) => { const q = document.createElement('button'); q.textContent = v[0]; q.onclick = () => { view = k; dirty = true; }; $('#v1').append(q); });
[['Спереди', 0], ['¾', 35], ['Сбоку', 90], ['Сзади', 180]].forEach(v => { const q = document.createElement('button'); q.textContent = v[0]; q.onclick = () => { az = v[1]; el = 6; hold = performance.now() + 5000; dirty = true; }; $('#v2').append(q); });
host.append(cv); new ResizeObserver(size).observe(host); size(); G = { apply }; apply(); $('#msg').remove(); requestAnimationFrame(frame);
self.T136 = { THREE, R, scene, cam, aMat, bodyM, S, sync, set(a, e, v) { az = a; el = e; view = v || 'all'; dirty = true; }, get: () => [az, el], kMat, put, state: () => ({ o: S.o, LS: LS.map(l => [l.m, l.k]), full }), still, info: () => R.info.render };
})().catch(e => { self.ERR136 = String(e.stack || e); const m = document.querySelector('#msg'); if (m) m.textContent = 'Не удалось показать доспех: ' + (e.message || e); });
