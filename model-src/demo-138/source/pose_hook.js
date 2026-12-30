// поза с мечом: тело и доспех двигаются вместе с костями
const SWM = self.SW ? await makeSword(THREE, self.SW) : null; if (SWM) { scene.add(SWM); SWM.visible = false; }
function skinTo(src, dst, nsrc, ndst, w, K, M2) {   // положение в исходной позе → новая поза
  const m = new THREE.Matrix4(), rel = K.map((_, i) => new THREE.Matrix4().fromArray(M2, i * 16).multiply(m.fromArray(MA, i * 16).clone().invert()).elements.slice());
  for (let i = 0; i < src.length / 3; i++) { const x = src[i*3], y = src[i*3+1] + MY, z = src[i*3+2], a = nsrc[i*3], c = nsrc[i*3+1], d = nsrc[i*3+2]; let X=0,Y=0,Z=0,A1=0,B1=0,C1=0,W=0;
    for (let k = 0; k < 4; k++) { const v = w.w[i*4+k]; if (!v) continue; const e = rel[w.i[i*4+k]]; X+=v*(e[0]*x+e[4]*y+e[8]*z+e[12]); Y+=v*(e[1]*x+e[5]*y+e[9]*z+e[13]); Z+=v*(e[2]*x+e[6]*y+e[10]*z+e[14]); A1+=v*(e[0]*a+e[4]*c+e[8]*d); B1+=v*(e[1]*a+e[5]*c+e[9]*d); C1+=v*(e[2]*a+e[6]*c+e[10]*d); W+=v; }
    dst[i*3]=X/W; dst[i*3+1]=Y/W-MY; dst[i*3+2]=Z/W; const L=Math.hypot(A1,B1,C1)||1; ndst[i*3]=A1/L; ndst[i*3+1]=B1/L; ndst[i*3+2]=C1/L; }
}
// хват: кисть продолжает предплечье, рукоять — между большим и остальными пальцами, каждый палец сгибается до касания
function gripPose(H) {
  const s = 'R', V = (x, y, z) => new THREE.Vector3(x, y, z), Qa = (a, d) => new THREE.Quaternion().setFromAxisAngle(a, d * Math.PI / 180), R = b.handRest[s];
  const W = V(H.x - .03, H.y, H.z - .1), pole = V(H.px, H.py, H.pz); let ax, dir, vol, kn;
  const mcp = f => b.wp(`finger${f}-1.${s}`), D = p => Math.hypot(p.x - ax.x, p.z - ax.z);
  for (let it = 0; it < 14; it++) {
    b.limb('upperarm01.' + s, 'upperarm02.' + s, 'lowerarm01.' + s, 'lowerarm02.' + s, 'wrist.' + s, V(W.x, W.y + MY, W.z), pole);
    const f = b.wp('wrist.' + s).sub(b.wp('lowerarm01.' + s)).normalize(), yaw = Math.atan2(f.x, f.z) + H.yaw * Math.PI / 180, pt = H.pitch * Math.PI / 180;
    dir = V(Math.sin(yaw) * Math.cos(pt), Math.sin(pt), Math.cos(yaw) * Math.cos(pt)); vol = V(Math.cos(yaw), 0, -Math.sin(yaw));
    b.handV(s, dir, vol); b.upd(); kn = [2, 3, 4, 5].map(mcp); const c = kn.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(.25), hd = V(dir.x, 0, dir.z).normalize();
    ax = c.clone().addScaledVector(vol, H.gv).addScaledVector(hd, H.gd); W.x += H.x - ax.x; W.z += H.z - ax.z; W.y += H.y - (c.y - MY); }
  const f = b.wp('wrist.' + s).sub(b.wp('lowerarm01.' + s)).normalize(), bend = Math.acos(f.dot(dir)) * 180 / Math.PI, out = { bend, fingers: [], tilt: kn.map(p => +(D(p) * 1000).toFixed(1)) };
  const tipOf = n => b.T(n).sub(b.H(n)).applyMatrix4(b.B(n).matrixWorld);
  R.f.forEach((ch, i) => { const an = [];
    ch.forEach((q, j) => { const lim = [95, 110, 75][j], pre = j ? new THREE.Quaternion() : Qa(R.vol, -H.fs * [1.5, .5, -.5, -1.5][i] * .5), B = b.B(q.n), end = () => j < 2 ? b.wp(ch[j + 1].n) : tipOf(q.n), beg = b.wp(q.n);
      let best = 0, bd = 9; for (let a = 0; a <= lim; a += 1) { B.quaternion.copy(pre).multiply(Qa(q.ax, a)); B.updateMatrixWorld(true); const e = end(); let m = 9; for (let t = .4; t <= 1.01; t += .2) m = Math.min(m, D(beg.clone().lerp(e, t))); if (m < H.r) break; best = a; bd = m; }
      B.quaternion.copy(pre).multiply(Qa(q.ax, best)); B.updateMatrixWorld(true); an.push(best, +(bd * 1000).toFixed(0)); }); out.fingers.push(an); });
  // большой палец — с другой стороны рукояти, поверх кончиков указательного и среднего
  const T = R.t, hd = V(dir.x, 0, dir.z).normalize(), tgt = ax.clone().addScaledVector(vol, H.tv).addScaledVector(hd, H.td); tgt.y = kn[0].y + H.ty;
  const setT = p => { b.B(T[1].n).quaternion.copy(Qa(R.dir, -p[1])).multiply(Qa(R.vol, -p[0])).multiply(Qa(T[1].ax, p[3])).multiply(Qa(T[1].d, -p[2])); b.B(T[2].n).quaternion.copy(Qa(T[2].ax, p[4])); b.B(T[3].n).quaternion.copy(Qa(T[3].ax, p[5])); b.B(T[1].n).updateMatrixWorld(true); };
  const lo = [-10, -30, -40, -10, 0, 0], hi = [60, 70, 40, 40, 60, 60], cost = p => { setT(p); const P2 = b.wp(T[2].n), P3 = b.wp(T[3].n), e = tipOf(T[3].n); let c = e.distanceToSquared(tgt) * 1e4; for (const [u, v] of [[P2, P3], [P3, e]]) for (const t of [0, .5, 1]) { const d = D(u.clone().lerp(v, t)); if (d < H.rt) c += (H.rt - d) ** 2 * 6e4; } p.forEach((v, i) => { c += (v / 60) ** 2 * .15; }); return c; };
  let p = [30, 30, 0, 5, 25, 25], c = cost(p); for (let st = 16; st > .4; st /= 2) for (let r = 0; r < 12; r++) { let ch = false; for (let i = 0; i < 6; i++) for (const g of [st, -st]) { const q = p.slice(); q[i] = Math.max(lo[i], Math.min(hi[i], q[i] + g)); const v = cost(q); if (v < c - 1e-7) { c = v; p = q; ch = true; } } if (!ch) break; } setT(p); b.upd();
  out.thumb = p; out.cost = c; out.elbow = b.wp('lowerarm01.R').toArray().map(v => +v.toFixed(3)); out.pitchF = Math.asin(f.y) * 180 / Math.PI; return { ax, out };
}
function setPose(o) {
  const H = Object.assign({ x: 0, y: 1.272, z: .43, px: -.55, py: -1, pz: -.1, yaw: 0, pitch: 12, gv: .031, gd: -.006, r: .0285, rt: .031, tv: .034, td: .012, ty: .004, fs: -8 }, o || {});
  const gp = gripPose(H);
  const M2 = Float32Array.from(b.skin()), K = Array.from({ length: M2.length / 16 }), WB = { i: SI, w: Float32Array.from(SW) };
  const N0 = bg.attributes.normal.array.slice(); skinTo(RP, P, N0, bg.attributes.normal.array, WB, K, M2); bg.attributes.position.needsUpdate = bg.attributes.normal.needsUpdate = true;
  if (self.AW) { build(); const G = self.GG; for (const [g, p0, w] of [[G.g0, G.pos0, self.AW.a], [G.e0, G.ep0, self.AW.e]]) { const n = g.attributes.normal; skinTo(p0, g.attributes.position.array, n.array.slice(), n.array, w, K, M2); g.attributes.position.needsUpdate = n.needsUpdate = true; g.boundingSphere = null; } AS.forEach(o => { [o.m, o.e].forEach(m => m && (m.geometry.boundingSphere = null, m.frustumCulled = false, m.children.forEach(c => c.frustumCulled = false))); }); AS.x.forEach(q => { q.m.frustumCulled = false; q.m.children.forEach(c => c.frustumCulled = false); }); }
  bodyM.forEach(m => m.frustumCulled = false);
  if (SWM) { SWM.position.set(gp.ax.x, 0, gp.ax.z); SWM.visible = !H.hide; fMat.uniforms.uSw.value.set(gp.ax.x, gp.ax.z, H.hide ? 0 : 1); } dirty = true;
  return gp.out;
}
