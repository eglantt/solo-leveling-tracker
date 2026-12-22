#!/usr/bin/env python3
"""Сгладить лицевую часть головы (нос, глаза, губы, скулы → гладкая маска) в сетке тела с кистями.
Сглаживание Таубина (без усадки) только в зоне лица, к краю зоны — плавно на нет.
python3 smooth_face.py hands_body.json cur_model.json out.json [итераций]"""
import json, sys, numpy as np
B = json.load(open(sys.argv[1])); M = json.load(open(sys.argv[2])); OUT = sys.argv[3]; IT = int(sys.argv[4]) if len(sys.argv) > 4 else 40
BI = {b['n']: i for i, b in enumerate(M['bones'])}
P = np.array(B['pos']).reshape(-1, 3); idx = np.array(B['idx']).reshape(-1, 3)
si = np.array(B['si']).reshape(-1, 4); sw = np.array(B['sw']).reshape(-1, 4)
hw = np.where(si == BI['head'], sw, 0).sum(1)
H0 = np.array(M['bones'][BI['head']]['h'])   # голова: (0, 1,581, 0,048)
# зона лица: спереди головы, от подбородка до лба; вес — плавно к краям
z0, y0, y1 = H0[2] + 0.01, 1.50, 1.70
def wz(p):
    a = np.clip((p[:, 2] - z0) / 0.035, 0, 1); b = np.clip((p[:, 1] - y0) / 0.03, 0, 1) * np.clip((y1 - p[:, 1]) / 0.03, 0, 1)
    w = a * b * np.clip(hw / 0.6, 0, 1); return w * w * (3 - 2 * w)
W = wz(P)
nb = [set() for _ in range(len(P))]
for a, b, c in idx: nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
nb = [np.array(sorted(n)) for n in nb]
act = np.where(W > 0)[0]
def step(Q, lam):
    D = np.zeros_like(Q)
    for i in act: D[i] = Q[nb[i]].mean(0) - Q[i]
    return Q + lam * W[:, None] * D
Q = P.copy()
for _ in range(IT): Q = step(Q, 0.5); Q = step(Q, -0.53)
B['pos'] = [float(x) for x in Q.ravel()]
json.dump(B, open(OUT, 'w'))
print('face verts', int((W > 0).sum()), 'max move mm', round(float(np.linalg.norm(Q - P, axis=1).max() * 1000), 1), file=sys.stderr)
