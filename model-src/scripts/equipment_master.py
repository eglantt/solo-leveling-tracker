#!/usr/bin/env python3
"""Мастер-модели экипировки для Blender и других редакторов (glTF 2.0, метры, пол y = 0, вперёд +z, влево +x):
  sldt_armor_master.glb      — доспех из пяти частей, каждая деталь отдельно, с рисунком (стойка фигуры: руки вниз);
  sldt_sword_master.glb      — Теневой меч, 1,54 м, остриё на 0;
  sldt_equipment_master.glb  — фигура в полном доспехе с мечом в руке, для сверки.
Рисунок доспеха в точных данных — три вида (спереди, сбоку, сзади), смешанные по направлению поверхности; здесь он запечён в одну
обычную развёртку по той же формуле (armor.frag). Точные данные — sldt_armor_master.json и sldt_sword_master.json.
Нужны numpy, trimesh, xatlas, Pillow, opencv.   python3 equipment_master.py ../master"""
import sys, json, base64, io, os, numpy as np, trimesh, xatlas, cv2
from PIL import Image
M = sys.argv[1]; T = 4096
A = json.load(open(f'{M}/sldt_armor_master.json')); SW = json.load(open(f'{M}/sldt_sword_master.json')); Z = np.load(f'{M}/sldt_equipment_pose.npz')
d = lambda J, k, t: np.frombuffer(base64.b64decode(J[k]), t); pic = lambda J: np.asarray(Image.open(io.BytesIO(base64.b64decode(J['img'].split(',')[1]))).convert('RGB'))
P = d(A, 'pos', np.int16).reshape(-1, 3) * 1e-4; I = d(A, 'idx', np.uint16).reshape(-1, 3).astype(np.int64); pc = d(A, 'pc', np.uint8); uv = d(A, 'uv', np.uint16).reshape(-1, 6) / 65535; vs = d(A, 'vs', np.uint8) / 200
def normals(P, I, lim):   # нормали, общие у совпадающих точек (как build() в scene.js)
    n = np.zeros_like(P); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    for k in range(3): np.add.at(n, I[:, k], f)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); r = n.copy(); _, inv = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); o = np.argsort(inv, kind='stable'); s = np.flatnonzero(np.r_[True, np.diff(inv[o]) > 0, True])
    for a, b in zip(s[:-1], s[1:]):
        if b - a > 1:
            q = o[a:b]; G = n[q] @ n[q].T > lim; m = G @ n[q]; r[q] = m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
    return r
N = normals(P, I, .45)
used = np.flatnonzero(pc != 25)   # 25 — запасная деталь, нигде не показывается
at = xatlas.Atlas(); at.add_mesh(P.astype(np.float32), I[used].astype(np.uint32), N.astype(np.float32))
po = xatlas.PackOptions(); po.resolution = T; po.padding = 4; po.bilinear = True; at.generate(pack_options=po); vm, ti, tu = at[0]; W, H = at.width, at.height
src = vm.astype(np.int64); tri = ti.astype(np.int64)
tp = tu if tu.max() > 2 else tu * [W, H]; print('развёртка', W, H, 'точек', len(src))
S = T / max(W, H); XY = tp * S
im = pic(A).astype(np.float32); ih, iw = im.shape[:2]; att = np.c_[N[src], uv[src], vs[src]].astype(np.float32)
buf = np.zeros((T, T, 10), np.float32); done = np.zeros((T, T), bool)
for t in tri:
    q = XY[t]; x0, y0 = np.maximum(np.floor(q.min(0) - 1).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0) + 1).astype(int), T - 1)
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); e1, e2 = q[1] - q[0], q[2] - q[0]; D = e1[0] * e2[1] - e1[1] * e2[0]
    if abs(D) < 1e-9: continue
    px, py = gx - q[0, 0], gy - q[0, 1]; b = (px * e2[1] - py * e2[0]) / D; c = (py * e1[0] - px * e1[1]) / D; a = 1 - b - c; ok = (a > -1e-4) & (b > -1e-4) & (c > -1e-4)
    if not ok.any(): continue
    yy, xx = np.nonzero(ok); yy += y0; xx += x0; buf[yy, xx] = a[ok][:, None] * att[t[0]] + b[ok][:, None] * att[t[1]] + c[ok][:, None] * att[t[2]]; done[yy, xx] = True
v = buf[done]; w = v[:, :3] / np.maximum(np.linalg.norm(v[:, :3], axis=1, keepdims=True), 1e-9); z = v[:, 9]; hard = (z > 1.05) & (z < 1.2); ex = np.where(hard, 9., 3.); ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
f = np.maximum(w[:, 2], 0) ** ex + np.where(hard, 1e-6, .0015) * (w[:, 2] >= 0); bk = np.maximum(-w[:, 2], 0) ** ex + np.where(hard, 1e-6, .0015) * (w[:, 2] <= 0); s = np.abs(w[:, 0]) ** ex * np.minimum(z, 1); only = z > 1.2; f[only] = bk[only] = 0; s[only] = 1
sm = lambda q: cv2.remap(im, (q[:, 0] * iw - .5).astype(np.float32).reshape(-1, 1), (q[:, 1] * ih - .5).astype(np.float32).reshape(-1, 1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0]
def big(q):   # cv2.remap — не больше 32767 строк за раз
    return np.concatenate([sm(q[i:i + 30000]) for i in range(0, len(q), 30000)])
k = f + bk + s; C = (big(v[:, 3:5]) * f[:, None] + big(v[:, 5:7]) * s[:, None] + big(v[:, 7:9]) * bk[:, None]) / k[:, None]; g = np.where(hard, 1, ss(.004, .07, k))[:, None]; C = np.array([.115, .108, .125]) * 255 * (1 - g) + C * g
tex = np.zeros((T, T, 3), np.float32); tex[done] = C; m = done.copy()
for _ in range(6):   # поля вокруг кусков развёртки
    K = np.ones((3, 3), np.float32); n = cv2.filter2D(m.astype(np.float32), -1, K); q = cv2.filter2D(tex * m[..., None], -1, K); r = (~m) & (n > 0); tex[r] = q[r] / n[r][:, None]; m |= r
jb = io.BytesIO(); Image.fromarray(tex.clip(0, 255).astype(np.uint8)).save(jb, 'JPEG', quality=93); jb.seek(0)
mat = trimesh.visual.material.PBRMaterial(name='shadow_armor', baseColorTexture=Image.open(jb), metallicFactor=.35, roughnessFactor=.5, doubleSided=True)
UV = np.c_[XY[:, 0] / T, 1 - XY[:, 1] / T]; tpc = pc[used]
eP = d(A, 'epos', np.int16).reshape(-1, 3) * 1e-4; eI = d(A, 'eidx', np.uint16).reshape(-1, 3).astype(np.int64); ec = d(A, 'epc', np.uint8); l = d(A, 'eln', np.uint8)[:, None] / 255
MET, LTH, CLO = [28, 27, 31], [38, 28, 26], [22, 19, 23]; BODY = [10, 30, 44]
ROW = [MET, LTH, CLO, BODY]; ramp = np.repeat(np.array([[np.array(c) * (1 - x / 63) + np.array([184, 77, 255]) * x / 63 for x in range(64)] for c in ROW]), 8, 0).astype(np.uint8); pb = io.BytesIO(); Image.fromarray(ramp).save(pb, 'PNG'); pb.seek(0)
plain = trimesh.visual.material.PBRMaterial(name='shadow_plain', baseColorTexture=Image.open(pb), metallicFactor=.2, roughnessFactor=.6, doubleSided=True)   # детали без рисунка: цвет — строка палитры, светящаяся линия — вдоль неё
tint = lambda x, c: trimesh.visual.TextureVisuals(uv=np.c_[(.5 + x * 63) / 64, np.full(len(x), 1 - (ROW.index(c) + .5) / len(ROW))], material=plain)
PARTS = {0: 'helmet', 1: 'cuirass', 2: 'greaves', 3: 'gauntlets', 13: 'pauldrons', 4: 'joint_helmet_cuirass_1', 9: 'joint_helmet_cuirass_2', 31: 'greaves_thigh', 8: 'greaves_thigh_under_skirt', 17: 'joint_cuirass_pauldrons', 29: 'cuirass_shoulder_plate', 30: 'pauldrons_third_lame'}
EXT = {0: ('helmet_ext', MET), 5: ('rim_pauldrons', MET), 6: ('rim_collar', MET), 15: ('cuirass_skirt_details', MET), 16: ('cuirass_skirt_cloth', CLO), 9: ('cuirass_armhole', MET), 10: ('cuirass_collar_inner', MET), 11: ('straps_chest', LTH), 14: ('straps_arm', LTH), 18: ('rim_gauntlets', MET), 19: ('sleeve', CLO)}
FULL_P, FULL_E = (0, 1, 2, 3, 13, 4, 9, 8, 17, 30), (0, 5, 14, 15, 10, 16, 18, 19)   # что видно в полном комплекте: правила show() в scene.js
def armor(sc, P, eP, parts, ext):
    for c in parts:
        t = tri[tpc == c]; u, j = np.unique(t, return_inverse=True); sc.add_geometry(trimesh.Trimesh(P[src[u]], j.reshape(-1, 3), visual=trimesh.visual.TextureVisuals(uv=UV[u], material=mat), process=False), node_name=PARTS[c], geom_name=PARTS[c])
    for c in ext:
        nm, col = EXT[c]; t = eI[ec == c]; u, j = np.unique(t, return_inverse=True); sc.add_geometry(trimesh.Trimesh(eP[u], j.reshape(-1, 3), visual=tint(l[u, 0], col), process=False), node_name=nm, geom_name=nm)
def sword(sc, at=(0, 0, 0)):
    p = d(SW, 'p', np.float32).reshape(-1, 3) + at; u = d(SW, 'u', np.uint16).reshape(-1, 2) / 65535; b = io.BytesIO(base64.b64decode(SW['img'].split(',')[1]))
    ms = trimesh.visual.material.PBRMaterial(name='shadow_sword', baseColorTexture=Image.open(b), metallicFactor=.35, roughnessFactor=.45); sc.add_geometry(trimesh.Trimesh(p, d(SW, 'i', np.uint16).reshape(-1, 3), vertex_normals=d(SW, 'n', np.int8).reshape(-1, 3) / 127., visual=trimesh.visual.TextureVisuals(uv=np.c_[u[:, 0], 1 - u[:, 1]], material=ms), process=False), node_name='sword', geom_name='sword')
def save(sc, nm):
    sc.export(f'{M}/{nm}.glb'); q = trimesh.load(f'{M}/{nm}.glb'); b = q.bounds; print(nm, os.path.getsize(f'{M}/{nm}.glb') // 1024, 'КБ; деталей', len(q.geometry), '; треугольников', sum(len(x.faces) for x in q.geometry.values()), '; высота', b[:, 1].round(3))
a = trimesh.Scene(); armor(a, P, eP, PARTS, EXT); save(a, 'sldt_armor_master')
w = trimesh.Scene(); sword(w); save(w, 'sldt_sword_master')
e = trimesh.Scene(); armor(e, Z['armor'].astype(float), Z['ext'].astype(float), FULL_P, FULL_E); ax = json.load(open(f'{M}/sldt_equipment_grip.json'))['ax']; sword(e, (ax[0], 0, ax[2]))
t = Z['figure_tris'].astype(np.int64); u, j = np.unique(t, return_inverse=True); e.add_geometry(trimesh.Trimesh(Z['figure'][u].astype(float), j.reshape(-1, 3), visual=tint(np.zeros(len(u)), BODY), process=False), node_name='figure', geom_name='figure'); save(e, 'sldt_equipment_master')
