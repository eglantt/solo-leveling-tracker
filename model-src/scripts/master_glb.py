#!/usr/bin/env python3
"""Собрать sldt_figure_master.glb (glTF 2.0 со скелетом и весами) из sldt_figure_master.json — после правки мастер-модели скриптами (8.2.29).
Тот же формат, что пишет export_master.py.
python3 master_glb.py ../master/sldt_figure_master.json ../master/sldt_figure_master.glb"""
import json, sys, struct, numpy as np
MS, OUTG = sys.argv[1:3]
Mj = json.load(open(MS)); bones = Mj['bones']
pos = np.array(Mj['mesh']['pos'], dtype=np.float32).reshape(-1, 3); ind = np.array(Mj['mesh']['idx'], dtype=np.uint32)
si = np.array(Mj['mesh']['si'], dtype=np.int64).reshape(-1, 4); sw = np.array(Mj['mesh']['sw'], dtype=np.float32).reshape(-1, 4)
sw = (sw / sw.sum(1, keepdims=True)).astype(np.float32); si[sw == 0] = 0   # сумма весов — ровно 1, у нулевых весов кость 0: иначе glTF Validator ругается (30.12.2026)
# ---- glTF 2.0 (.glb) ----
nb = len(bones); bh = np.array([b['h'] for b in bones], dtype=np.float32)
nodes = []
for i, b in enumerate(bones):
    t = bh[i] - (bh[b['p']] if b['p'] >= 0 else 0)
    nodes.append({'name': b['n'], 'translation': [float(x) for x in t]})
for i, b in enumerate(bones):
    if b['p'] >= 0: nodes[b['p']].setdefault('children', []).append(i)
roots = [i for i, b in enumerate(bones) if b['p'] < 0]
mesh_node = len(nodes); nodes.append({'name': 'figure', 'mesh': 0, 'skin': 0})
ibm = np.zeros((nb, 16), dtype=np.float32)
for i in range(nb): m = np.eye(4, dtype=np.float32); m[:3, 3] = -bh[i]; ibm[i] = m.T.ravel()
nrm = np.zeros_like(pos); tri = ind.reshape(-1, 3)
fn_ = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]])
for k in range(3): np.add.at(nrm, tri[:, k], fn_)
nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
blobs = [pos.astype('<f4').tobytes(), nrm.astype('<f4').tobytes(), si.astype('<u1').tobytes(), sw.astype('<f4').tobytes(), ind.astype('<u2' if ind.max() < 65535 else '<u4').tobytes(), ibm.astype('<f4').tobytes()]
views = []; off = 0; buf = b''
for bl in blobs:
    pad = (-len(buf)) % 4; buf += b'\0' * pad; off = len(buf); v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(bl)}
    k = len(views); v.update({'target': 34962} if k < 4 else {'target': 34963} if k == 4 else {}); views.append(v); buf += bl
nv = len(pos)
acc = [{'bufferView': 0, 'componentType': 5126, 'count': nv, 'type': 'VEC3', 'min': pos.min(0).tolist(), 'max': pos.max(0).tolist()},
       {'bufferView': 1, 'componentType': 5126, 'count': nv, 'type': 'VEC3'},
       {'bufferView': 2, 'componentType': 5121, 'count': nv, 'type': 'VEC4'},
       {'bufferView': 3, 'componentType': 5126, 'count': nv, 'type': 'VEC4'},
       {'bufferView': 4, 'componentType': 5123 if ind.max() < 65535 else 5125, 'count': len(ind), 'type': 'SCALAR'},
       {'bufferView': 5, 'componentType': 5126, 'count': nb, 'type': 'MAT4'}]
gl = {'asset': {'version': '2.0', 'generator': 'SLDT export_master.py', 'copyright': 'Body and hands derived from MakeHuman assets (CC0)'},
      'scene': 0, 'scenes': [{'nodes': roots + [mesh_node]}], 'nodes': nodes,
      'meshes': [{'name': 'figure', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'JOINTS_0': 2, 'WEIGHTS_0': 3}, 'indices': 4}]}],
      'skins': [{'joints': list(range(nb)), 'inverseBindMatrices': 5, 'skeleton': roots[0]}],
      'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
js = json.dumps(gl).encode(); js += b' ' * ((-len(js)) % 4); buf += b'\0' * ((-len(buf)) % 4)
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf
open(OUTG, 'wb').write(glb)
print('bones', nb, 'verts', nv, 'tris', len(ind) // 3, file=sys.stderr)
