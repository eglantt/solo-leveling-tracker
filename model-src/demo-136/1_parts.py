# Шаг 1. Модель TRELLIS → наружная поверхность, обжатие по фигуре, разрезка на 4 части → work/m3.npz
# Запуск: python3 1_parts.py 50 0.2   (50 — порог видимости для груди, 0.2 — доля оставшегося зазора)
import sys
TV=int(sys.argv[1]); KS=float(sys.argv[2]); OUT='work/m3'
import json,base64,numpy as np,subprocess,cv2,os
from collections import defaultdict
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,csr_matrix
from scipy.sparse.csgraph import connected_components
K_SHR,GAP,YK,RE,VMIN=KS,0.006,0.62,0.08,3
import trimesh as _t
_g=list(_t.load('source/sample_knight.glb',process=False).geometry.values())[0]

I=np.asarray(_g.faces).astype(np.int64)
UV=np.asarray(_g.visual.uv).astype(float)
P0=np.asarray(_g.vertices).astype(np.float32).astype(float)
_,w=np.unique(np.round(P0*1e5).astype(np.int64),axis=0,return_inverse=True); w=w.ravel(); nw=w.max()+1
A=np.load('work/A2.npy'); X=np.zeros((nw,3)); X[w]=A; lab=np.load('work/vlab.npy'); J=w[I]
ok=(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2]); I=I[ok]; J=J[ok]
subprocess.run(['gcc','-O3','-ffast-math','vis.c','-o','work/vis','-lm'],check=True,stderr=subprocess.DEVNULL)
# наружная поверхность — то, что видно лицом хотя бы с нескольких из 288 ракурсов (без шлема и целиком, с руками и без)
def vis(F):
    with open('work/v.in','wb') as f: np.array([nw,len(F)],np.int32).tofile(f); X.astype(np.float32).tofile(f); F.astype(np.int32).tofile(f)
    subprocess.run(['work/vis','work/v.in','work/v.out'],check=True); return np.fromfile('work/v.out',np.int32)
v=vis(J); fl=np.array([np.bincount(lab[t],minlength=6).argmax() for t in J])
na=~np.isin(fl,[3,5]); v[na]=np.maximum(v[na],vis(J[na]))
ct=X[J].mean(1); tor=(np.abs(ct[:,0])<.17)&(ct[:,1]>.99)&(ct[:,1]<1.40)
keep=np.where(tor,v>=TV,v>=VMIN)
# ребро -> грани; закрыть одиночные выпавшие грани между наружными
def edges(J):
    m=defaultdict(list)
    for f,t in enumerate(J):
        for i in range(3): a,b=t[i],t[(i+1)%3]; m[(min(a,b),max(a,b))].append(f)
    return m
em=edges(J)
for _ in range(4):
    c=np.zeros(len(J),int)
    for l in em.values():
        if len(l)==2:
            if keep[l[0]]: c[l[1]]+=1
            if keep[l[1]]: c[l[0]]+=1
    keep|=c>=2
r=[l for l in em.values() if len(l)==2 and keep[l[0]] and keep[l[1]]]; r=np.array(r)
nc,cl=connected_components(coo_matrix((np.ones(len(r)),(r[:,0],r[:,1])),shape=(len(J),)*2),directed=False)
sz=np.bincount(cl); keep&=sz[cl]>=40
print('outer',keep.sum(),'of',len(J),'components',(sz>=40).sum())
I=I[keep]; J=J[keep]
# дыры: замкнутые петли края закрываются веером
em=edges(J); nxt=defaultdict(list); dirv={}
for t,ti in zip(J,I):
    for i in range(3):
        a,b=t[i],t[(i+1)%3]
        if len(em[(min(a,b),max(a,b))])==1: nxt[b].append(a); dirv[(b,a)]=(ti[(i+1)%3],ti[i])
used=set(); addI=[];addJ=[];nh=0;big=[]
Xl=list(X); Ul=list(UV); wl=list(w); labl=list(lab)
for s in list(nxt):
    for n0 in nxt[s]:
        if (s,n0) in used: continue
        lp=[s]; used.add((s,n0)); cur=n0
        while cur!=s:
            lp.append(cur); c=[n for n in nxt[cur] if (cur,n) not in used]
            if not c: break
            used.add((cur,c[0])); cur=c[0]
        if cur!=s or len(lp)<3: continue
        p=X[lp]; per=np.linalg.norm(p-np.roll(p,-1,0),axis=1).sum()
        if per>0.5: big.append((round(per,2),p.mean(0).round(2).tolist())); continue
        nh+=1; ci=len(Xl); Xl.append(p.mean(0)); labl.append(np.bincount(lab[lp],minlength=6).argmax())
        for i in range(len(lp)):
            a,b=lp[i],lp[(i+1)%len(lp)]; ua,ub=dirv[(a,b)]
            u=len(Ul); Ul.append(UV[ua]*.98+UV[ub]*.02); wl.append(ci); addI.append([ua,ub,u]); addJ.append([a,b,ci])
print('holes closed',nh,'big loops',big)
X=np.array(Xl);UV=np.array(Ul);w=np.array(wl);lab=np.array(labl);nw=len(X)
if addI: I=np.vstack([I,addI]); J=np.vstack([J,addJ])
E=np.concatenate([J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]])
M=csr_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(nw,nw)); M.data[:]=1; dg=np.maximum(np.asarray(M.sum(1)).ravel(),1)
avg=lambda Y:(M@Y)/dg[:,None]
# обжатие
d=np.load('work/body.npz'); B=d['P'].astype(float); _,ix=cKDTree(B).query(X,k=24); p=B[ix].mean(1)
q=X-p; dd=np.linalg.norm(q,axis=1)+1e-9; D=(np.where(dd>GAP,GAP+(dd-GAP)*K_SHR,dd)-dd)[:,None]*q/dd[:,None]
wt=(lab!=0).astype(float)[:,None]
for _ in range(8): wt=.5*wt+.5*avg(wt)
for _ in range(25): D=.5*D+.5*avg(D)
X0=X.copy(); X=X+D*wt
# оценки частей: гладкие, со сплошным разбиением; у колена и локтя — плоскость
dm=d['BN'][d['SI'][np.arange(len(B)),d['SW'].argmax(1)]].astype(str); vb=dm[ix[:,0]]
arm=np.any([np.char.startswith(vb,q) for q in ('upperarm','lowerarm','wrist','metacarpal','finger')],0)
l2=lab.copy(); l2[lab==4]=2; l2[lab==5]=3; l2[arm&(lab!=0)]=3
l2[(l2==0)&(X[:,1]<1.515)&(X[:,2]<.075+(1.515-X[:,1])*1.3)]=1
l2[(l2==2)&(X0[:,1]>.60)&(((np.abs(X0[:,0])<.055)&(np.abs(X0[:,2]-.03)>.07))|((dd>.045)&(X0[:,1]>.625)))]=1
S=np.eye(6)[l2]
for _ in range(40): S=.5*S+.5*avg(S)
jt=json.load(open('work/joints.json')); EL=np.array(jt['lowerarm01.L']); SH=np.array(jt['upperarm01.L']); ax=(SH-EL)/np.linalg.norm(SH-EL)
mir=lambda P:np.column_stack([np.abs(P[:,0]),P[:,1],P[:,2]])
def plane(a,b,g):   # g>0 — часть a
    t=np.clip(.5+g/.3,0,1); s=S[:,a]+S[:,b]; S[:,a]=s*t; S[:,b]=s*(1-t)
g_=X[:,1]-1.235; t_=np.clip(.5+g_/.06,0,1); S[:,1]+=S[:,3]*t_; S[:,3]*=1-t_
pos=list(X[w]); uv=list(UV); vs=list(S[w]); cache={}
out=[[] for _ in range(6)]
def mid(a,b,ka,kb):
    if a>b: a,b=b,a
    key=(a,b,min(ka,kb),max(ka,kb))
    if key in cache: return cache[key]
    fa=vs[a][ka]-vs[a][kb]; fb=vs[b][ka]-vs[b][kb]; t=fa/(fa-fb)
    pos.append(pos[a]+(pos[b]-pos[a])*t); uv.append(uv[a]+(uv[b]-uv[a])*t); vs.append(vs[a]+(vs[b]-vs[a])*t); cache[key]=len(pos)-1; return cache[key]
for t in I:
    ks=set(int(vs[i].argmax()) for i in t)
    if len(ks)==1: out[ks.pop()].append(list(t)); continue
    for kk in range(6):
        poly=list(t)
        for j in range(6):
            if j==kk or not poly: continue
            f=[vs[i][kk]-vs[i][j] for i in poly]; np_=[]
            for i in range(len(poly)):
                a,b=poly[i],poly[(i+1)%len(poly)]; fa,fb=f[i],f[(i+1)%len(poly)]
                if fa>=0: np_.append(a)
                if (fa>=0)!=(fb>=0): np_.append(mid(a,b,kk,j))
            poly=np_
        for i in range(1,len(poly)-1): out[kk].append([poly[0],poly[i],poly[i+1]])
print('tris',[len(o) for o in out])
np.savez(OUT+'.npz',pos=np.array(pos,np.float32),uv=np.array(uv,np.float32),idx=np.array(sum([sum(o,[]) for o in out],[]),np.uint32),pc=np.array(sum([[i]*len(o) for i,o in enumerate(out)],[]),np.uint8))
# тело прячется по тем же линиям, с запасом внутрь доспеха
dom=d['BN'][d['SI'][np.arange(len(B)),d['SW'].argmax(1)]].astype(str); Y=B[:,1]; st=lambda *a:np.any([np.char.startswith(dom,x) for x in a],0)
br=np.full(len(B),1); br[st('head','neck')]=0; leg=st('upperleg','lowerleg','foot','toes'); br[leg&(Y<0.74)]=4; br[leg&(Y<YK-.012)]=2
pr=(mir(B)-EL)@ax; arm=st('upperarm','lowerarm','wrist','metacarpal','finger'); br[arm&(Y<1.30)]=5; br[arm&(pr<RE-.012)]=3
np.save('work/brg_old.npy',br.astype(np.uint8))
# светящиеся кромки: крупные выпуклые изломы наружной поверхности, по частям
F=X0[J]; fn=np.cross(F[:,1]-F[:,0],F[:,2]-F[:,0]); fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12; C=F.mean(1)
VN=np.zeros((nw,3)); [np.add.at(VN,J[:,i],fn) for i in range(3)]; VN/=np.linalg.norm(VN,axis=1)[:,None]+1e-12
part=S.argmax(1); adj=defaultdict(list)
for (a,b),l in edges(J).items():
    if len(l)==2 and part[a]==part[b] and np.degrees(np.arccos(np.clip(fn[l[0]]@fn[l[1]],-1,1)))>40 and (C[l[1]]-C[l[0]])@fn[l[0]]<0: adj[a].append(b); adj[b].append(a)
us=set(); key=lambda a,b:(min(a,b),max(a,b)); L=[]
def walk(a,b):
    ch=[a,b]; us.add(key(a,b))
    while True:
        c=ch[-1]; dr=X0[c]-X0[ch[-2]]; dr/=np.linalg.norm(dr)+1e-9; best=None;bv=.5
        for n in adj[c]:
            if key(c,n) in us: continue
            e=X0[n]-X0[c]; g=e@dr/(np.linalg.norm(e)+1e-9)
            if g>bv: bv=g;best=n
        if best is None: return ch
        us.add(key(c,best)); ch.append(best)
for v0 in sorted(adj,key=lambda v:len(adj[v])!=1):
    for n in list(adj[v0]):
        if key(v0,n) not in us: L.append(walk(v0,n))
ln=[]
for ch in L:
    q=X[ch].copy(); le=np.linalg.norm(np.diff(X0[ch],axis=0),axis=1).sum()
    if le<0.13 or np.abs(q[:,0]).max()<.015: continue
    for _ in range(2): q[1:-1]=.25*q[:-2]+.5*q[1:-1]+.25*q[2:]
    e0=X0[ch[-1]]-X0[ch[0]]; e0/=np.linalg.norm(e0)+1e-9; kk=int(part[ch[0]]); yy=X0[ch,1].mean()
    fa=np.array(jt['wrist.L'])-EL; fa/=np.linalg.norm(fa); m0=e0*np.array([np.sign(X0[ch,0].mean()),1,1])
    x=int((kk==2 and .1<yy<.56 and abs(e0[1])>.8) or (kk==3 and abs(m0@fa)>.8))
    ln.append({'x':x,'p':(q+VN[ch]*.001).round(5).tolist(),'k':int(part[ch[0]])})
print('lines',len(ln)); json.dump(ln,open(OUT+'.json','w'))
