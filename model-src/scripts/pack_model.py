#!/usr/bin/env python3
"""Собрать tech/model.js приложения из мастер-модели (8.2.18).
Вход: sldt_figure_master.json (тело + кисти с пальцами, кости без варежки) и cur_model.json (распакованный model.js 8.2.17 —
из него берутся точки поверхности тела «pt», их кости переводятся на новый скелет; веса костей варежки — запястью).
Выход: model.js — self.SL_BODY = base64 двоичного «SLTB»: 'SLTB', длина заголовка, заголовок JSON
{v, bones, hands, handFrom, arrays}, затем массивы (положения — Int16 по 1/10000 м).
Массивы: hi (сетка тела с кистями; вершины кистей — с номера handFrom), pt (точки тела — кадр, пол, спина).
python3 pack_model.py sldt_figure_master.json cur_model.json model.js"""
import json, sys, base64, struct, numpy as np
MS, CUR, OUT = sys.argv[1:4]
M = json.load(open(MS)); C = json.load(open(CUR))
bones = M['bones']; ni = {b['n']: i for i, b in enumerate(bones)}
MIT = {f'fing{k}.{s}' for k in (1, 2, 3) for s in 'LR'} | {f'finger1-{k}.{s}' for k in (1, 2, 3) for s in 'LR'}
oldmap = [ni['wrist.' + b['n'][-1]] if b['n'] in MIT else ni[b['n']] for b in C['bones']]
pos = np.array(M['mesh']['pos']).reshape(-1, 3); idx = np.array(M['mesh']['idx']); si = np.array(M['mesh']['si']).reshape(-1, 4); sw = np.array(M['mesh']['sw']).reshape(-1, 4)
nh = len(C['hi']['pos']) // 3   # вершины тела — первыми, дальше — кисти
def q8(w):   # веса → байты, сумма ровно 255
    q = np.floor(w * 255 + 0.5).astype(int); d = 255 - q.sum(1); q[np.arange(len(q)), np.argmax(w, 1)] += d; return q
def merge(si_, sw_):
    out_i = np.zeros_like(si_); out_w = np.zeros(si_.shape)
    for v in range(len(si_)):
        acc = {}
        for k in range(4):
            if sw_[v, k] > 0: acc[int(si_[v, k])] = acc.get(int(si_[v, k]), 0) + sw_[v, k]
        it = sorted(acc.items(), key=lambda x: -x[1])[:4]; it += [(0, 0.0)] * (4 - len(it)); tot = sum(w for _, w in it) or 1
        out_i[v] = [a for a, _ in it]; out_w[v] = [w / tot for _, w in it]
    return out_i, out_w
# точки тела: прежние, кости — по новому скелету
pt = np.array(C['pt']['pos']).reshape(-1, 3); psi = np.array([oldmap[i] for i in C['pt']['si']]).reshape(-1, 4); psw = np.array(C['pt']['sw']).reshape(-1, 4) / 255
psi, psw = merge(psi, psw)
arrays = {}; blobs = []; off = 0
def add(k, a, t):
    global off
    b = a.astype({'Int16Array': '<i2', 'Uint16Array': '<u2', 'Uint8Array': 'u1'}[t]).tobytes()
    pad = (-off) % 4; blobs.append(b'\0' * pad); off += pad
    arrays[k] = [t, off, int(a.size)]; blobs.append(b); off += len(b)
P = lambda a: np.round(a * 10000).astype(np.int64)
assert np.abs(P(pos)).max() < 32767 and idx.max() < 65535
add('hi.pos', P(pos).ravel(), 'Int16Array'); add('hi.idx', idx, 'Uint16Array'); add('hi.si', si.ravel(), 'Uint8Array'); add('hi.sw', q8(sw).ravel(), 'Uint8Array')
add('pt.pos', P(pt).ravel(), 'Int16Array'); add('pt.si', psi.ravel(), 'Uint8Array'); add('pt.sw', q8(psw).ravel(), 'Uint8Array')
hdr = {'v': 2, 'bones': bones, 'hands': M['hands'], 'handFrom': int(nh), 'arrays': arrays}
hj = json.dumps(hdr, ensure_ascii=False, separators=(',', ':')).encode()
hj += b' ' * ((-(8 + len(hj))) % 4)
binv = b'SLTB' + struct.pack('<I', len(hj)) + hj + b''.join(blobs)
js = ('// Система: техника выполнения (8.2.18) — модель тела (на основе MakeHuman, CC0) с кистями и пальцами, упакована base64:\n'
      '// обычный скрипт грузится и при открытии из файла (file://), а fetch / модули — нет. Формат — в body.js (loadModel).\n'
      '// Собрано из мастер-модели (model-src/master в репозитории) скриптом model-src/scripts/pack_model.py.\n'
      'self.SL_BODY = "' + base64.b64encode(binv).decode() + '";\n')
open(OUT, 'w').write(js)
print('bones', len(bones), 'verts', len(pos), 'tris', len(idx) // 3, 'pt', len(pt), 'bytes', len(js), file=sys.stderr)
