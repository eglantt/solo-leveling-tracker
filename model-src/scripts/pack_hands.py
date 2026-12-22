#!/usr/bin/env python3
"""hands.json → hands.js (self.SL_HANDS): положения Int16 по 1/10000 м, индексы Uint16, кости и веса — Uint8, всё в base64."""
import json, sys, base64, numpy as np
H = json.load(open(sys.argv[1]))
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
sw = np.array(H['sw']).reshape(-1, 4); q = np.round(sw * 255).astype(int)
for r in q:   # сумма весов — ровно 255
    d = 255 - r.sum(); r[r.argmax()] += d
out = {'bones': [{'n': b['n'], 'p': b['p'], 'h': [round(x, 5) for x in b['h']], 't': [round(x, 5) for x in b['t']]} for b in H['bones']],
       'pos': b64(np.round(np.array(H['pos']) * 10000).astype('<i2')), 'idx': b64(np.array(H['idx'], dtype='<u2')),
       'si': b64(np.array(H['si'], dtype='u1')), 'sw': b64(q.astype('u1').ravel())}
open(sys.argv[2], 'w').write('// Кисти с пальцами (MakeHuman, CC0) — генератор model-src/gen_hands.py\nself.SL_HANDS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
# тело с кистями одной сеткой (сшивка у запястья) — для режима «Пальцы»
import os
bp = sys.argv[1].replace('.json', '_body.json')
if os.path.exists(bp):
    Bd = json.load(open(bp)); w = np.array(Bd['sw']).reshape(-1, 4); q2 = np.round(w * 255).astype(int)
    for r in q2:
        d = 255 - r.sum(); r[r.argmax()] += d
    body = {'pos': b64(np.round(np.array(Bd['pos']) * 10000).astype('<i2')), 'idx': b64(np.array(Bd['idx'], dtype='<u2')), 'si': b64(np.array(Bd['si'], dtype='u1')), 'sw': b64(q2.astype('u1').ravel())}
    open(sys.argv[2], 'a').write('self.SL_HANDS.body = ' + json.dumps(body) + ';\n')
