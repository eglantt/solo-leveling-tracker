#!/usr/bin/env python3
"""Пах — кожа идёт за бёдрами (8.2.29, решение пользователя по снимкам низа приседа: «вариант 2, сглажено сильно»).
Кожа промежности по средней линии привязана к тазу (spine05) — в глубоком приседе бёдра уходят вверх, а она остаётся и свисает
между ног «кончиком». Здесь часть веса spine05 (A = 0,75 — «вариант 2») переносится на оба бедра (upperleg01.L / .R; по стороне —
доля 0,5 + x / 0,06): полностью — ниже тазобедренных суставов на 7 см, на нет — у их высоты; по ширине гаснет от 3 до 8 см от середины,
по глубине — от 7 до 13 см; затем сила переноса разглаживается по соседним вершинам сетки (SMOOTH = 10 проходов; вершины в одной точке —
швы — считаются соседями), чтобы на коже не было ступенек. Стоя ничего не сдвигается (кости в покое).
python3 crotch_weights.py ../master/sldt_figure_master.json ../master/sldt_figure_master.json"""
import json, sys, numpy as np
IN, OUT = sys.argv[1:3]
A, SMOOTH = 0.75, 10
M = json.load(open(IN)); bones = M['bones']; ni = {b['n']: i for i, b in enumerate(bones)}
S, TL, TR = ni['spine05'], ni['upperleg01.L'], ni['upperleg01.R']
Hy = [b for b in bones if b['n'] == 'upperleg01.L'][0]['h'][1]
pos = np.array(M['mesh']['pos']).reshape(-1, 3); idx = np.array(M['mesh']['idx']).reshape(-1, 3)
si = np.array(M['mesh']['si']).reshape(-1, 4); sw = np.array(M['mesh']['sw']).reshape(-1, 4); n = len(pos)
ss = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - e0) / (e1 - e0), 0, 1))
x, y, z = pos[:, 0], pos[:, 1], pos[:, 2]
T = ss(Hy - 0.01, Hy - 0.07, y) * (1 - ss(0.03, 0.08, np.abs(x))) * (1 - ss(0.07, 0.13, np.abs(z))) * (y > Hy - 0.25)
nb = [set() for _ in range(n)]
for p, q, r in idx: nb[p] |= {q, r}; nb[q] |= {p, r}; nb[r] |= {p, q}
key = {}
for i, k in enumerate(map(tuple, np.round(pos * 10000).astype(int))): key.setdefault(k, []).append(i)
for L in key.values():
    if len(L) > 1:
        for i in L: nb[i] |= set(L) - {i}
nbl = [np.array(sorted(s), dtype=int) for s in nb]
for _ in range(SMOOTH):
    T = np.array([(T[i] + T[nbl[i]].sum()) / (1 + len(nbl[i])) if len(nbl[i]) else T[i] for i in range(n)])
cnt = 0
for i in np.nonzero(T >= 0.002)[0]:
    w = {}
    for k in range(4):
        if sw[i, k] > 0: w[int(si[i, k])] = w.get(int(si[i, k]), 0) + float(sw[i, k])
    ws = w.get(S, 0)
    if ws < 0.01: continue
    mv = ws * A * T[i]; kL = min(1, max(0, 0.5 + x[i] / 0.06))
    w[S] = ws - mv; w[TL] = w.get(TL, 0) + mv * kL; w[TR] = w.get(TR, 0) + mv * (1 - kL)
    it = sorted(w.items(), key=lambda q: -q[1])[:4]; tot = sum(v for _, v in it) or 1; it += [(0, 0.0)] * (4 - len(it))
    si[i] = [a for a, _ in it]; sw[i] = [v / tot for _, v in it]; cnt += 1
M['mesh']['si'] = si.ravel().astype(int).tolist(); M['mesh']['sw'] = [round(float(v), 4) for v in sw.ravel()]
json.dump(M, open(OUT, 'w'), ensure_ascii=False)
print('вершин изменено', cnt, file=sys.stderr)
