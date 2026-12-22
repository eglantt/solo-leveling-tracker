#!/usr/bin/env python3
"""Кисти с пальцами из MakeHuman (CC0) для фигуры «Техники выполнения».
Вход: base.obj, default.mhskel, default_weights.mhw (MakeHuman 1.x) и текущая модель (cur_model.json — распакованный model.js).
Выход: hands.json — кости кистей (h., родитель — wrist.*), сетка кистей (треугольники), веса по костям, точки для кадра.
Кисть берётся у базовой сетки MakeHuman, переносится в систему кисти текущей модели (запястье, направление пальцев,
поперёк ладони, из ладони) и масштабируется по ширине запястья."""
import json, sys, numpy as np
SRC, CUR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
vs = []; faces = []; cur = None
for l in open(SRC + '/base.obj'):
    if l.startswith('v '): vs.append(list(map(float, l.split()[1:4])))
    elif l.startswith('g '): cur = l.split()[1]
    elif l.startswith('f ') and cur == 'body': faces.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(vs) * 0.1   # дециметры → метры
S = json.load(open(SRC + '/default.mhskel'))
J = {k: V[v].mean(0) for k, v in S['joints'].items()}
def bh(n): return J[S['bones'][n]['head']]
def bt(n): return J[S['bones'][n]['tail']]
WT = json.load(open(SRC + '/default_weights.mhw'))['weights']
M = json.load(open(CUR)); BI = {b['n']: i for i, b in enumerate(M['bones'])}
HAND = ['wrist'] + [f'metacarpal{i}' for i in range(1, 5)] + [f'finger{f}-{k}' for f in range(1, 6) for k in range(1, 4)]
KEEP = {'wrist', 'lowerarm02', 'lowerarm01'}   # кости, которые уже есть в модели
CUT = -0.022
HAND_LEN = 0.108 * 1.73   # ≈ 0,187 м   # кисть начинается чуть раньше запястья — заходит внутрь предплечья (как варежка)
nb = len(M['bones']); HSIDE = []; newb = []; tris = []; pos = []; skin = []; pts = []
def norm(a): return a / np.linalg.norm(a)
for s in ['L', 'R']:
    hd = M['hands'][s]; d1, l1 = norm(np.array(hd['dir'])), norm(np.array(hd['lat'])); v1 = norm(np.cross(l1, d1))
    W1 = np.array(M['bones'][BI['wrist.' + s]]['h'])
    Wm = bh('wrist.' + s); tips = np.mean([bt(f'finger{f}-3.{s}') for f in range(2, 6)], 0)
    dm = norm(tips - Wm); lm = bh(f'finger5-1.{s}') - bh(f'finger2-1.{s}'); lm = norm(lm - dm * (lm @ dm)); vm = norm(np.cross(lm, dm))
    R = np.stack([d1, l1, v1], 1) @ np.stack([dm, lm, vm], 0)
    # кольцо запястья: ширина поперёк ладони у MakeHuman и у текущей модели (0,055 м)
    hand_w = {}
    for n in HAND: 
        for vi, w in WT[f'{n}.{s}']: hand_w[vi] = hand_w.get(vi, 0) + w
    body_n = 13380
    cand = np.array([i for i in range(body_n)])
    # масштаб — по длине кисти: от запястья до кончика среднего пальца ≈ 10,8% роста (рост фигуры 1,73 м)
    tip_mh = max(((V[i] - Wm) @ dm) for i in hand_w if hand_w[i] > 0.5 and i < body_n)
    sc = HAND_LEN / tip_mh
    # кольцо запястья текущей модели (конец предплечья): ширина поперёк ладони и толщина, центр
    hp = np.array(M['hi']['pos']).reshape(-1, 3); hsi = np.array(M['hi']['si']).reshape(-1, 4); hsw = np.array(M['hi']['sw']).reshape(-1, 4)
    dom = hsi[np.arange(len(hsi)), hsw.argmax(1)]; q = hp[np.isin(dom, [BI['lowerarm02.' + s], BI['wrist.' + s]])] - W1
    q = q[(q @ d1) > -0.005]; ra, rb = q @ l1, q @ v1
    our = ((ra.max() + ra.min()) / 2, (rb.max() + rb.min()) / 2, ra.max() - ra.min(), rb.max() - rb.min())
    loc = lambda p: sc * np.array([(p - Wm) @ dm, (p - Wm) @ lm, (p - Wm) @ vm])
    rv = np.array([loc(V[i]) for i in range(body_n) if hand_w.get(i, 0) > 0.05 and abs(loc(V[i])[0]) < 0.004])
    mh = ((rv[:, 1].max() + rv[:, 1].min()) / 2, (rv[:, 2].max() + rv[:, 2].min()) / 2, rv[:, 1].max() - rv[:, 1].min(), rv[:, 2].max() - rv[:, 2].min())
    BL = 0.045   # от запястья к ладони кисть плавно переходит от размеров предплечья к своим
    def tf(p):
        t, a, b = loc(p); w = 1.0 if t <= 0 else max(0.0, 1 - t / BL); w = w * w * (3 - 2 * w)
        a = (a - mh[0]) * (1 + (our[2] / mh[2] - 1) * w) + mh[0] + (our[0] - mh[0]) * w
        b = (b - mh[1]) * (1 + (our[3] / mh[3] - 1) * w) + mh[1] + (our[1] - mh[1]) * w
        return W1 + t * d1 + a * l1 + b * v1
    print(s, 'ring our', np.round(our, 4), 'mh', np.round(mh, 4), file=sys.stderr)
    sel = set(i for i in range(body_n) if hand_w.get(i, 0) > 0.02 and loc(V[i])[0] >= CUT)
    fsel = [f for f in faces if all(i in sel for i in f)]
    used = sorted(set(i for f in fsel for i in f)); remap = {}
    for i in used:
        remap[i] = len(pos); pos.append(tf(V[i]).tolist())
        ws = []
        for bn in [f'{n}.{s}' for n in HAND] + [f'{n}.{s}' for n in ['lowerarm02', 'lowerarm01']]:
            for vi, w in WT.get(bn, []):
                if vi == i: ws.append((w, bn))
        ws.sort(reverse=True); ws = ws[:4]; tot = sum(w for w, _ in ws) or 1
        skin.append([(bn, w / tot) for w, bn in ws])
    HSIDE.append((s, W1, d1, l1, v1, [remap[i] for i in used]))
    for f in fsel:
        q = [remap[i] for i in f]
        tris.append([q[0], q[1], q[2]]); 
        if len(q) == 4: tris.append([q[0], q[2], q[3]])
    for n in HAND[1:]:
        par = S['bones'][f'{n}.{s}']['parent'].split('.')[0]
        newb.append({'n': f'h.{n}.{s}', 'p': (f'wrist.{s}' if par == 'wrist' else f'h.{par}.{s}'), 'h': tf(bh(f'{n}.{s}')).tolist(), 't': tf(bt(f'{n}.{s}')).tolist()})
    print(s, 'scale', round(sc, 3), 'verts', len(used), 'faces', len(fsel), 'hand len', round(float(np.linalg.norm(tf(tips) - W1)), 3), file=sys.stderr)
names = [b['n'] for b in M['bones']] + [b['n'] for b in newb]
NI = {n: i for i, n in enumerate(names)}
def bn_map(bn):
    base, s = bn.rsplit('.', 1)
    return NI[bn] if base in KEEP else NI['h.' + bn]
si = []; sw = []
for sk in skin:
    a = [(bn_map(b), w) for b, w in sk] + [(0, 0)] * (4 - len(sk))
    si += [x for x, _ in a]; sw += [w for _, w in a]
# ---- сшивка: тело (hi) + кисти одной сеткой; между концом предплечья и началом кисти — полоса треугольников ----
from collections import Counter
hp = np.array(M['hi']['pos']).reshape(-1, 3); hidx = np.array(M['hi']['idx']).reshape(-1, 3); nh = len(hp)
ec = Counter(); 
for t in hidx:
    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): ec[(min(a, b), max(a, b))] += 1
bnd = [e for e, c in ec.items() if c == 1]
P = np.array(pos); tri = [list(t) for t in np.array([i for t in tris for i in t]).reshape(-1, 3)]
hand_edges = Counter()
for t in tri:
    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): hand_edges[(min(a, b), max(a, b))] += 1
hbnd = [e for e, c in hand_edges.items() if c == 1]
bridges = []
for s, W1, d1, l1, v1, hv in HSIDE:
    near = lambda p: np.linalg.norm(p - W1) < 0.06 and (p - W1) @ d1 > -0.03
    lo = sorted(set(i for e in bnd for i in e if near(hp[i])))
    hs = set(hv); li = sorted(set(i for e in hbnd for i in e if i in hs and (P[i] - W1) @ d1 < CUT + 0.012))
    ang = lambda p: np.arctan2((p - W1) @ v1, (p - W1) @ l1)
    A = sorted(lo, key=lambda i: ang(hp[i])); B = sorted(li, key=lambda i: ang(P[i]))
    print(s, 'loop body', len(A), 'loop hand', len(B), file=sys.stderr)
    ta = [ang(hp[i]) for i in A]; tb = [ang(P[i]) for i in B]
    i = j = 0; na, nb_ = len(A), len(B); out = []
    # «молния» по углу: идём по обоим кольцам, на каждом шаге — треугольник к тому, чей следующий угол меньше
    ua = lambda k: ta[k % na] + 2 * np.pi * (k // na); ub = lambda k: tb[k % nb_] + 2 * np.pi * (k // nb_)
    j0 = int(np.argmin([abs(((x - ta[0] + np.pi) % (2 * np.pi)) - np.pi) for x in tb])); 
    ub0 = lambda k: ub(k + j0) - (2 * np.pi if tb[j0] - ta[0] > np.pi else 0) + (2 * np.pi if ta[0] - tb[j0] > np.pi else 0)
    while i < na or j < nb_:
        a0, a1 = A[i % na], A[(i + 1) % na]; b0, b1 = nh + B[(j + j0) % nb_], nh + B[(j + j0 + 1) % nb_]
        if j >= nb_ or (i < na and ua(i + 1) < ub0(j + 1)): out.append([a0, a1, b0]); i += 1
        else: out.append([a0, b1, b0]); j += 1
    # ориентация — наружу (нормаль треугольника от оси предплечья)
    allp = np.vstack([hp, P])
    t0 = out[len(out) // 2]; n = np.cross(allp[t0[1]] - allp[t0[0]], allp[t0[2]] - allp[t0[0]]); c = allp[t0].mean(0) - W1; c = c - d1 * (c @ d1)
    if n @ c < 0: out = [[t[0], t[2], t[1]] for t in out]
    bridges += out
hiF_idx = [int(x) for x in hidx.ravel()] + [int(nh + i) for t in tri for i in t] + [int(i) for t in bridges for i in t]
hiF = {'pos': [float(x) for x in hp.ravel()] + [float(x) for x in P.ravel()], 'idx': hiF_idx, 'si': M['hi']['si'] + si, 'sw': [w / 255 for w in M['hi']['sw']] + sw}
json.dump(hiF, open(OUT.replace('.json', '_body.json'), 'w'))
json.dump({'bones': newb, 'pos': pos, 'idx': [i for t in tris for i in t], 'si': si, 'sw': sw}, open(OUT, 'w'))
