#!/usr/bin/env python3
"""Поза «в полном доспехе с мечом»: снимает с настоящей сцены (demo-138) места всех точек доспеха и фигуры при поднятой руке.
Нужны Playwright с Chromium. Повторять, только если изменились доспех, поза хвата (grip.json) или привязка (skin.json).
python3 equipment_pose.py ../../demo/demo_138j_equipment.html ../master/sldt_equipment_pose.npz"""
import sys, os, base64, numpy as np
from playwright.sync_api import sync_playwright
SRC, OUT = sys.argv[1:3]
JS = """async () => { ekOpen(); const S = EKS; S.set(31, true); await new Promise(r => setTimeout(r, 1500));
  const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const sets = new Map(), body = []; let sw = null, uB = null;
  S._scene.traverse(m => { if (m.isMesh && m.material.uniforms && m.material.uniforms.uBn) uB = m.material.uniforms.uBn.value; });
  const vis = m => { for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; };
  S._scene.traverse(m => { const g = m.geometry; if (!m.isMesh || !g.attributes.bi) return; const k = g.attributes.uA ? 'a' : g.attributes.eu ? 'e' : 'b'; sets.set(k, g.attributes); if (k === 'b' && vis(m)) body.push(...g.index.array); });
  const out = { arm: S.dbg().to, body: b64(Uint32Array.from(body)) };
  for (const [k, A] of sets) { const P = A.position.array, I = A.bi.array, W = A.bw.array, Q = new Float32Array(P.length);
    for (let i = 0; i < P.length / 3; i++) { const p = [P[i*3], P[i*3+1], P[i*3+2]], r = p.slice(); for (let j = 0; j < 4; j++) { const w = W[i*4+j] / 255; if (!w) continue; const o = (I[i*4+j] - 1) * 3; for (let c = 0; c < 3; c++) { const u = uB[o+c]; r[c] += w * (u.x * p[0] + u.y * p[1] + u.z * p[2] + u.w - p[c]); } } Q.set(r, i * 3); }
    out[k] = b64(Q); out[k + '0'] = b64(Float32Array.from(P)); }
  return out; }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = b.new_page(viewport={'width': 393, 'height': 851})
    g.goto('file://' + os.path.abspath(SRC), wait_until='commit'); g.wait_for_function('!!window.EKS||!!window.EKERR', timeout=120000); r = g.evaluate(JS); b.close()
d = lambda k, t: np.frombuffer(base64.b64decode(r[k]), t)
print('рука поднята:', r['arm']); assert r['arm'] == 1
o = {k: d(k, np.float32).reshape(-1, 3) for k in ('a', 'e', 'b', 'b0')}; print({k: v.shape for k, v in o.items()}, 'сдвиг, м:', float(np.abs(d('a', np.float32) - d('a0', np.float32)).max()))
np.savez_compressed(OUT, armor=o['a'], ext=o['e'], figure=o['b'], figure_stand=o['b0'], figure_tris=d('body', np.uint32).reshape(-1, 3))
