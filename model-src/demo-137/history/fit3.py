import json,base64,numpy as np,sys
from scipy.spatial import cKDTree
k=json.load(open('/tmp/kn/k.json'))
I=np.frombuffer(base64.b64decode(k['idx']),np.uint32).reshape(-1,3).astype(np.int64)
P0=np.frombuffer(base64.b64decode(k['pos']),np.float32).reshape(-1,3)
q=np.round(P0.astype(np.float64)*1e5).astype(np.int64); _,w=np.unique(q,axis=0,return_inverse=True); w=w.ravel(); nw=w.max()+1
A=np.load('A0.npy').copy()
d=np.load('body.npz'); B=d['P'].astype(np.float64); SI,SW,BN=d['SI'],d['SW'],d['BN']
ss=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
KZ=float(sys.argv[1]) if len(sys.argv)>1 else 0.80
y,x,z=A[:,1],A[:,0],A[:,2]
wh=ss(1.46,1.53,y)*ss(0.17,0.12,np.abs(x))
Z0,Z1,KX=-0.085,-0.075,0.93
A[:,2]=z+wh*((Z1+(z-Z0)*KZ)-z); A[:,0]=x+wh*(x*KX-x)
np.save('A1.npy',A)
# области тела
dom=BN[SI[np.arange(len(SI)),SW.argmax(1)]]
def reg(n,yy):
    n=str(n)
    if n.startswith(('head','neck')): return 0
    if n.startswith(('wrist','metacarpal','finger')): return 3
    if n.startswith('lowerarm'): return 2
    if n.startswith(('lowerleg','foot','toes')): return 4
    if n.startswith('upperleg'): return 1 if yy>0.74 else 4
    return 1
brg=np.array([reg(n,B[i,1]) for i,n in enumerate(dom)],np.uint8)
np.save('brg.npy',brg)
# части доспеха — по ближайшей точке тела
Aw=np.zeros((nw,3)); Aw[w]=A
dd,ix=cKDTree(B).query(Aw,k=7)
lab=np.array([np.bincount(brg[r],minlength=5).argmax() for r in ix])
# ноги: выше 0.70 — к нагруднику (юбка)
legs=(lab==4)&(Aw[:,1]>0.70)&(np.isin(dom[ix[:,0]],[n for n in set(dom) if str(n).startswith('upperleg')]))
lab[legs]=1
J=w[I]
e=np.concatenate([J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]])
for _ in range(3):
    C=np.zeros((nw,5)); np.add.at(C,e[:,0],np.eye(5)[lab[e[:,1]]]); C[np.arange(nw),lab]+=1.5
    lab=C.argmax(1)
tl=np.array([np.bincount(lab[f],minlength=5).argmax() for f in J],np.uint8)
print(np.bincount(tl))
np.save('pc.npy',tl); np.save('vlab.npy',lab)
