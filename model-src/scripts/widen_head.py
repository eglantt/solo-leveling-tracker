#!/usr/bin/env python3
"""Голова шире: только ширина (поперёк, x), по весу кости головы — к шее плавно на нет.
python3 widen_head.py in_body.json cur_model.json out_body.json [коэффициент, 1.15]"""
import json, sys, numpy as np
B = json.load(open(sys.argv[1])); M = json.load(open(sys.argv[2])); K = float(sys.argv[4]) if len(sys.argv) > 4 else 1.15
BI = {b['n']: i for i, b in enumerate(M['bones'])}
P = np.array(B['pos']).reshape(-1, 3); si = np.array(B['si']).reshape(-1, 4); sw = np.array(B['sw']).reshape(-1, 4)
hw = np.clip(np.where(si == BI['head'], sw, 0).sum(1), 0, 1)
hw = hw * hw * (3 - 2 * hw)
P[:, 0] *= 1 + (K - 1) * hw
m = hw > 0.5; print('head width', round(float(P[m, 0].max() - P[m, 0].min()), 4), file=sys.stderr)
B['pos'] = [float(x) for x in P.ravel()]; json.dump(B, open(sys.argv[3], 'w'))
