#!/usr/bin/env python3
"""Мастер-модель фигуры «Техники выполнения»: тело (текущая модель) + кисти с пальцами (MakeHuman, CC0), сшитые у запястья.
Кости — имена скелета MakeHuman (default), кости варежки убраны; их веса переданы запястью.
Выход: sldt_figure_master.json (читаемый) и sldt_figure_master.glb (glTF 2.0 со скелетом и весами — открывается в Blender).
Запуск: python3 export_master.py cur_model.json hands.json hands_body.json <папка>"""
import json, sys, struct, numpy as np
CUR, HJ, HB, OUT = sys.argv[1:5]
M = json.load(open(CUR)); H = json.load(open(HJ)); BD = json.load(open(HB))
old = M['bones']; new = H['bones']
MIT = {f'fing{k}.{s}' for k in (1, 2, 3) for s in 'LR'} | {f'finger1-{k}.{s}' for k in (1, 2, 3) for s in 'LR'}
names = [b['n'] for b in old] + [b['n'] for b in new]
keep = [n for n in names if n not in MIT]
final = [n[2:] if n.startswith('h.') else n for n in keep]
idx_old = {n: i for i, n in enumerate(names)}; idx_new = {n: i for i, n in enumerate(keep)}
remap = []
for n in names:
    if n in MIT: remap.append(idx_new['wrist.' + n[-1]])
    else: remap.append(idx_new[n])
allb = {b['n']: b for b in old}; allb.update({b['n']: b for b in new})
bones = []
for n, fn in zip(keep, final):
    b = allb[n]; p = b['p']
    pn = (names[p] if isinstance(p, int) and p >= 0 else (p if isinstance(p, str) else None))
    bones.append({'n': fn, 'p': (idx_new[pn] if pn is not None else -1), 'h': [round(x, 5) for x in b['h']], 't': [round(x, 5) for x in b['t']]})
pos = np.array(BD['pos'], dtype=np.float32).reshape(-1, 3); ind = np.array(BD['idx'], dtype=np.uint32)
si = np.array([remap[i] for i in BD['si']], dtype=np.int64).reshape(-1, 4); sw = np.array(BD['sw'], dtype=np.float32).reshape(-1, 4)
# одинаковые кости в одной вершине — сложить веса
for v in range(len(si)):
    acc = {}
    for k in range(4):
        if sw[v, k] > 0: acc[si[v, k]] = acc.get(si[v, k], 0) + sw[v, k]
    it = sorted(acc.items(), key=lambda x: -x[1])[:4] + [(0, 0.0)] * 4
    si[v] = [a for a, _ in it[:4]]; tot = sum(w for _, w in it[:4]) or 1; sw[v] = [w / tot for _, w in it[:4]]
master = {'note': 'SLDT — мастер-модель фигуры «Техники выполнения». Метры, пол y = 0, вперёд +z, влево +x. Кости — скелет MakeHuman (CC0).',
          'hands': M['hands'], 'bones': bones, 'mesh': {'pos': [round(float(x), 5) for x in pos.ravel()], 'idx': ind.tolist(), 'si': si.ravel().tolist(), 'sw': [round(float(x), 4) for x in sw.ravel()]}}
json.dump(master, open(OUT + '/sldt_figure_master.json', 'w'), ensure_ascii=False)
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
open(OUT + '/sldt_figure_master.glb', 'wb').write(glb)
print('bones', nb, 'verts', nv, 'tris', len(ind) // 3, file=sys.stderr)
