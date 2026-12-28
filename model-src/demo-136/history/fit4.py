import json,base64,numpy as np,sys
from scipy.spatial import cKDTree
k=json.load(open('/tmp/kn/k.json'))
I=np.frombuffer(base64.b64decode(k['idx']),np.uint32).reshape(-1,3).astype(np.int64)
P0=np.frombuffer(base64.b64decode(k['pos']),np.float32).reshape(-1,3)
q=np.round(P0.astype(np.float64)*1e5).astype(np.int64); _,w=np.unique(q,axis=0,return_inverse=True); w=w.ravel(); nw=w.max()+1
A=np.load('A2.npy')
d=np.load('body.npz'); B=d['P'].astype(np.float64); SI,SW,BN=d['SI'],d['SW'],d['BN']
jt=json.load(open('joints.json'))
EL=np.array(jt['lowerarm01.L']); KN=np.array(jt['lowerleg01.L'])
YP,YS,YK=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3])   # низ наплечника, низ юбки, верх наколенника
RE,RK=float(sys.argv[4]),float(sys.argv[5])                           # радиус налокотника, наколенника
dom=BN[SI[np.arange(len(SI)),SW.argmax(1)]].astype(str)
def mir(p): p=p.copy(); p[...,0]=np.abs(p[...,0]); return p
# 0 шлем, 1 нагрудник (кираса, наплечники, юбка), 2 поножи (наколенники, сапоги), 3 наручи (перчатки, налокотники), 4 бёдра, 5 плечи
def regions(dom,P):
    r=np.full(len(P),1)
    Pm=mir(P)
    hd=np.char.startswith(dom,'head')|np.char.startswith(dom,'neck'); r[hd]=0
    ua=np.char.startswith(dom,'upperarm'); la=np.char.startswith(dom,'lowerarm')|np.char.startswith(dom,'wrist')|np.char.startswith(dom,'metacarpal')|np.char.startswith(dom,'finger')
    ul=np.char.startswith(dom,'upperleg'); ll=np.char.startswith(dom,'lowerleg')|np.char.startswith(dom,'foot')|np.char.startswith(dom,'toes')
    r[ua&(P[:,1]<YP)]=5
    r[la]=3
    r[ua&(np.linalg.norm(Pm-EL,axis=1)<RE)]=3
    r[ul&(P[:,1]<YS)]=4
    r[ll]=2
    r[ul&(np.linalg.norm(Pm-KN,axis=1)<RK)&(P[:,1]<YK)]=2
    return r
brg=regions(dom,B).astype(np.uint8)
Aw=np.zeros((nw,3)); Aw[w]=A
dd,ix=cKDTree(B).query(Aw,k=7)
# у доспеха: кость ближайшей точки тела, положение — своё
vd=dom[ix[:,0]]
# голосование по костям: берём самую частую кость среди 7
vd=np.array([max(set(dom[r]),key=list(dom[r]).count) for r in ix])
lab=regions(vd,Aw)
J=w[I]
e=np.concatenate([J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]])
NL=6
for _ in range(3):
    C=np.zeros((nw,NL)); np.add.at(C,e[:,0],np.eye(NL)[lab[e[:,1]]]); C[np.arange(nw),lab]+=1.5
    lab=C.argmax(1)
tl=np.array([np.bincount(lab[f],minlength=NL).argmax() for f in J],np.uint8)
print('tris',np.bincount(tl,minlength=NL),'body',np.bincount(brg,minlength=NL))
np.save('pc.npy',tl); np.save('vlab.npy',lab); np.save('brg.npy',brg)
