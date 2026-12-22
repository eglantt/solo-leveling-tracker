#!/usr/bin/env python3
"""Срастить кисть с предплечьем: в полосе вокруг шва (запястье) — сглаживание формы (Таубин, без усадки)
и плавный переход весов костей (веса «растекаются» по соседям), к краям полосы — на нет.
python3 smooth_seam.py in_body.json cur_model.json out_body.json [итераций формы] [итераций весов]"""
import json, sys, numpy as np
B = json.load(open(sys.argv[1])); M = json.load(open(sys.argv[2])); OUT = sys.argv[3]
IT = int(sys.argv[4]) if len(sys.argv) > 4 else 40; ITW = int(sys.argv[5]) if len(sys.argv) > 5 else 60
BI = {b['n']: i for i, b in enumerate(M['bones'])}
P = np.array(B['pos']).reshape(-1, 3); idx = np.array(B['idx']).reshape(-1, 3)
si = np.array(B['si']).reshape(-1, 4); sw = np.array(B['sw']).reshape(-1, 4)
HALF = 0.035   # полуширина полосы вдоль предплечья, м
W = np.zeros(len(P))
for s in 'LR':
    w0 = np.array(M['bones'][BI['wrist.' + s]]['h']); la = M['bones'][BI['lowerarm02.' + s]]
    d = np.array(la['t']) - np.array(la['h']); d /= np.linalg.norm(d)
    r = P - w0; t = r @ d; rad = np.linalg.norm(r - np.outer(t, d), axis=1)
    a = np.clip(1 - np.abs(t - 0.008) / HALF, 0, 1) * (rad < 0.07)
    W = np.maximum(W, a * a * (3 - 2 * a))
nb = [set() for _ in range(len(P))]
for a, b, c in idx: nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
act = np.where(W > 0)[0]; nb = {i: np.array(sorted(nb[i])) for i in act}
def step(Q, lam):
    D = np.zeros_like(Q)
    for i in act: D[i] = Q[nb[i]].mean(0) - Q[i]
    return Q + lam * W[:, None] * D
Q = P.copy()
for _ in range(IT): Q = step(Q, 0.5); Q = step(Q, -0.53)
# веса: плотные векторы по костям, растекание по соседям в полосе
nbn = len(M['bones']) + 200
dense = {}
for i in set(act) | set(j for i in act for j in nb[i]):
    v = np.zeros(nbn); v[si[i]] += sw[i]; dense[i] = v
for _ in range(ITW):
    new = {}
    for i in act: new[i] = dense[i] + 0.5 * W[i] * (np.mean([dense[j] for j in nb[i]], axis=0) - dense[i])
    dense.update(new)
for i in act:
    v = dense[i]; top = np.argsort(-v)[:4]; w = np.clip(v[top], 0, None); w /= w.sum()
    si[i] = top; sw[i] = w
B['pos'] = [float(x) for x in Q.ravel()]; B['si'] = [int(x) for x in si.ravel()]; B['sw'] = [float(x) for x in sw.ravel()]
json.dump(B, open(OUT, 'w'))
print('seam verts', len(act), 'max move mm', round(float(np.linalg.norm(Q - P, axis=1).max() * 1000), 1), file=sys.stderr)
