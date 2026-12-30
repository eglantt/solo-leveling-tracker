# Привязка доспеха к костям: веса — с ближайших точек тела, с ограничением по частям
SM=6; HAND_Y=.93
import json,base64,numpy as np,re
from scipy.spatial import cKDTree
d=json.load(open('dump.json')); f=lambda k,t:np.frombuffer(base64.b64decode(d[k]),t)
RP=f('RP','<f4').reshape(-1,3); si=f('si','u1').reshape(-1,4); sw=f('sw','u1').reshape(-1,4)/255.; B=d['bones']; nb=len(B)
F=np.zeros((len(RP),nb),np.float32)
for k in range(4): np.add.at(F,(np.arange(len(RP)),si[:,k]),sw[:,k])
F/=F.sum(1,keepdims=True)
arm=np.array([bool(re.match(r'(upperarm|lowerarm|wrist|metacarpal|finger)',b)) for b in B]); fore=np.array([bool(re.match(r'(lowerarm|wrist|metacarpal|finger)',b)) for b in B]); cl=np.array([b.startswith('clavicle') or b.startswith('shoulder') for b in B])
af=F[:,arm].sum(1); ff=F[:,fore].sum(1)
def tr(pos,idx,pc,kind):
    p=pos.reshape(-1,3); code=np.full(len(p),255); t=idx.reshape(-1,3); code[t.reshape(-1)]=np.repeat(pc,3); W=np.zeros((len(p),nb),np.float32)
    for c in np.unique(code):
        q=np.nonzero(code==c)[0]; g=kind(c)
        src=np.ones(len(RP),bool); kk=12
        if g=='torso': src=af<.5
        if g=='arm': src=af>.6
        if g=='paul': src=(ff<.3)&(RP[:,1]>1.15); kk=160
        s=np.nonzero(src)[0]; D,J=cKDTree(RP[s]).query(p[q],k=kk); h=np.maximum(D[:,:1],.004)*(1.6 if g!='paul' else 1.5); w=np.exp(-(D/h)**2)+1e-9; w/=w.sum(1,keepdims=True); W[q]=np.einsum('ij,ijk->ik',w,F[s[J]])
        if g=='torso': W[q]*=~arm; W[q]/=np.maximum(W[q].sum(1,keepdims=True),1e-6)
    if kind is main:   # перчатка: веса сглаживаются по сетке — без острых уголков на сгибах
        key=np.round(p*1e4).astype(int); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); m=inv.max()+1; from scipy.sparse import coo_matrix
        e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); e=np.r_[e,e[:,::-1]]; ln=np.linalg.norm(p[e[:,0]]-p[e[:,1]],axis=1); e=e[ln<.05]; A=coo_matrix((np.ones(len(e)),(inv[e[:,0]],inv[e[:,1]])),(m,m)).tocsr(); A.data[:]=1; dg=np.maximum(np.asarray(A.sum(1)),1)
        C=np.zeros((m,nb)); np.add.at(C,inv,W); C/=np.maximum(C.sum(1,keepdims=True),1e-9); C0=C.copy(); hd=np.zeros(m); hd[inv]=(code==3)&(p[:,1]<HAND_Y); hd=hd[:,None]
        for _ in range(SM): C=C*(1-hd*.6)+hd*.6*(A@C)/dg
        W=(C/np.maximum(C.sum(1,keepdims=True),1e-9))[inv].astype(np.float32)
    o=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,o,1); ww/=ww.sum(1,keepdims=True); return o.astype('u1'),np.round(ww*255).astype('u1')
main=lambda c:'arm' if c==3 else 'paul' if c in(13,30) else 'torso'
ext=lambda c:'arm' if c in(18,19) else 'paul' if c in(5,14) else 'torso'
b=lambda a:base64.b64encode(a.tobytes()).decode(); r={}
for n,a in (('a',tr(f('pos','<f4'),f('ix','<u2').astype(int),f('pc','u1'),main)),('e',tr(f('ep','<f4'),f('ei','<u2').astype(int),f('ec','u1'),ext))): r[n]=[b(a[0]),b(a[1])]
open('aw.js','w').write('(()=>{const d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),q='+json.dumps(r)+';self.AW={a:{i:d(q.a[0]),w:Float32Array.from(d(q.a[1]))},e:{i:d(q.e[0]),w:Float32Array.from(d(q.e[1]))}}})();')
