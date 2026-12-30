# Меч по картинке: контур — с картинки, толщина — своя; рисунок натягивается спереди и сзади
import numpy as np,cv2,json,base64
from scipy.spatial import Delaunay
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, map_coordinates as mc
im=cv2.imread('sword.png',-1); al=im[...,3]; HH,WW=al.shape; Y0,Y1,CX=45,2630,293.; LEN=1.40; S=LEN/(Y1-Y0)
P=[];N=[];U=[];I=[]; mm=.001; KM=6
def add(p,n,u,t):
    o=sum(map(len,P)); P.append(np.asarray(p,float).reshape(-1,3)); N.append(np.asarray(n,float).reshape(-1,3)); U.append(np.asarray(u,float).reshape(-1,2)); I.append(np.asarray(t,int).reshape(-1,3)+o)
W=lambda x,y,z:np.stack([(np.asarray(x,float)-CX)*S,(Y1-np.asarray(y,float))*S,np.broadcast_to(z,np.shape(x)).astype(float)],-1)
def edges(y,c=293):
    r=al[int(round(y))]>140; l=c
    while l>0 and r[l-1]: l-=1
    q=c
    while q<WW-1 and r[q+1]: q+=1
    return l+1.,q-0.
def strip(A,B,uA,uB,flip=False,smooth=True):   # лента между линиями A и B (n×3), нормали — вдоль линии сглажены, поперёк — грань
    n=len(A); d=np.gradient(A+B,axis=0); nn=np.cross(d,B-A); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-12
    if flip: nn=-nn
    t=[]
    for i in range(n-1): t+=[[i,i+1,n+i],[i+1,n+i+1,n+i]]
    t=np.array(t); 
    p=np.r_[A,B]; g=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); m=np.r_[nn,nn]
    bad=(g*m[t[:,0]]).sum(1)<0; t[bad]=t[bad][:,[0,2,1]]
    add(p,m,np.r_[uA,uB],t)
def both(A,B,uA,uB):   # перед и зад зеркально; наружу — от плоскости клинка
    d=np.gradient(A+B,axis=0); fl=np.cross(d,B-A)[:,2].sum()<0
    strip(A,B,uA,uB,fl); A2,B2=A*[1,1,-1],B*[1,1,-1]; d=np.gradient(A2+B2,axis=0); fl=np.cross(d,B2-A2)[:,2].sum()>0; strip(A2,B2,uA,uB,fl)
# ---------- клинок ----------
ys=np.unique(np.r_[np.arange(660,846,8),845,848,np.arange(852,1040,8),np.arange(1040,2320,24),np.arange(2320,2600,8),np.arange(2600,2628,4),2628]).astype(float)
L,R=[],[]
for y in ys:
    if y<752: l,r=(200,384) if y<730 else (None,None)
    else: l,r=edges(y)
    L.append(l);R.append(r)
k=[i for i,v in enumerate(L) if v is not None]; L=np.interp(ys,ys[k],[L[i] for i in k]); R=np.interp(ys,ys[k],[R[i] for i in k]); m=ys>860; L[m]=gf(L,1.2)[m]; R[m]=gf(R,1.2)[m]
T=np.interp(ys,[660,1040,2350,2560,2628],[8,7.2,4.6,3.2,1.0])*mm; he=np.where(ys<846,4*mm,np.interp(ys,[850,2628],[.9,.6])*mm)
bw=np.where(ys<846,1.5,np.interp(ys,[848,900,2300,2560,2628],[11,9.5,8,6.5,1])); mid=np.interp(ys,[660,1040,2350,2628],[293,292,296,294.5])
fw=np.interp(ys,[660,1040,2280,2320,2347,2628],[13,13,9,8,.4,.2]); fd=np.interp(ys,[2320,2347],[.42,0.])   # дол
xs=[L,L+bw,mid-fw,mid-fw*.72,mid+fw*.72,mid+fw,R-bw,R]
def hz(x): q=np.clip(np.abs(x-mid)/np.maximum(np.where(x<mid,mid-L-bw,R-bw-mid),1),0,1); return T*(1-.34*q)
zs=[he,hz(xs[1]),hz(xs[2]),hz(xs[3])*(1-fd),hz(xs[4])*(1-fd),hz(xs[5]),hz(xs[6]),he]
for i in (1,6): zs[i]=np.maximum(zs[i],he)
for i in range(7): both(W(xs[i],ys,zs[i]),W(xs[i+1],ys,zs[i+1]),np.c_[xs[i],ys],np.c_[xs[i+1],ys])
for x,z,s in ((L,he,-1),(R,he,1)):
    A,B=W(x,ys,z),W(x,ys,-z); d=np.gradient(A,axis=0); fl=np.cross(d,B-A)[:,0].sum()*s<0; u=np.c_[x-s*3,ys]; j=ys<846; u[j]=np.c_[0*ys[j]+250,1200+ys[j]]; j=int((ys<846).sum()); strip(A[:j],B[:j],u[:j],u[:j]+[12,0],fl); strip(A[j-1:],B[j-1:],np.r_[u[j:j+1],u[j:]],np.r_[u[j:j+1],u[j:]],fl)
# ---------- навершие: шестигранник ----------
F=np.array([46,60,73,86,100,120,140,167.]); Sd=np.array([50,65,81,97,108,126,144,167.]); fx=np.interp(F,[46,86,167],[9.5,21.5,11]); fc=np.interp(F,[46,86,167],[294,294.5,294])
e=np.array([edges(y) for y in Sd]); hw=(e[:,1]-e[:,0])/2; dz=np.array([.80]*8)*np.interp(F,Sd,hw)*S*.98
fl_,fr=W(fc-fx,F,dz),W(fc+fx,F,dz); sl,sr=W(e[:,0],Sd,0),W(e[:,1],Sd,0); uf=[np.c_[fc-fx,F],np.c_[fc+fx,F],np.c_[e[:,0]+1,Sd],np.c_[e[:,1]-1,Sd]]
both(fl_,fr,uf[0],uf[1]); 
for a,b,ua,ub in ((sl,fl_,uf[2],uf[0]),(fr,sr,uf[1],uf[3])): both(a,b,ua,ub)
c=[sl[0],fl_[0],fr[0],sr[0],fr[0]*[1,1,-1],fl_[0]*[1,1,-1]]; add([W(294,45,0)]+c,[[0,1,0]]*7,[[294,52]]*7,[[0,i+1,(i+1)%6+1] for i in range(6)]); I[-1]=I[-1][:,[0,1,2]]
# ---------- рукоять с кольцами: круглая ----------
yh=np.unique(np.r_[np.arange(163,200,2.5),np.arange(200,375,12),np.arange(372,425,3),np.arange(425,575,12),np.arange(572,628,2.5),np.arange(628,672,5)])
e=np.array([edges(y) if y<636 else (np.nan,np.nan) for y in yh]); ok=~np.isnan(e[:,0]); l=np.interp(yh,yh[ok],e[ok,0]); r=np.interp(yh,yh[ok],e[ok,1])
for a in (l,r): a[:]=gf(a,.7)
c=gf((l+r)/2,3); h=(r-l)/2; dk=np.interp(yh,[163,612,640,672],[.9,.9,.72,.6]); na=28; th=np.arange(na+1)/na*2*np.pi
X=c[:,None]+h[:,None]*np.cos(th); Z=(h*dk*S)[:,None]*np.sin(th); Yh=np.repeat(yh[:,None],na+1,1); p=W(X,Yh,0); p[...,2]=Z
q=np.abs(((th/np.pi)%2)-1); q=1-2*np.minimum(q,1); uc=np.where(th<=np.pi,1-2*th/np.pi,2*(th/np.pi)-3); ux=.5*np.cos(th)+.5*uc   # развёртка: наполовину по проекции, наполовину по окружности
uu=np.stack([c[:,None]+(h[:,None]-2)*ux,Yh-np.sqrt(np.maximum(0,1-ux**2))*np.interp(yh,[163,170,186,205,370,390,412,435,560,580,610,640],[0,9,9,0,0,KM,KM,0,0,7,7,0])[:,None]],-1); du=np.gradient(p,axis=0); dv=np.stack([-h[:,None]*S*np.sin(th),0*Z,(h*dk*S)[:,None]*np.cos(th)],-1); n=np.cross(dv,du); n/=np.linalg.norm(n,axis=-1,keepdims=True); 
if (n[...,2]*np.sin(th)).sum()<0: n=-n
a=np.arange(len(yh)*(na+1)).reshape(len(yh),na+1); t=np.concatenate([np.stack([a[:-1,:-1],a[1:,:-1],a[:-1,1:]],-1).reshape(-1,3),np.stack([a[1:,:-1],a[1:,1:],a[:-1,1:]],-1).reshape(-1,3)])
pf=p.reshape(-1,3); g=np.cross(pf[t[:,1]]-pf[t[:,0]],pf[t[:,2]]-pf[t[:,0]]); 
if (g*n.reshape(-1,3)[t[:,0]]).sum()<0: t=t[:,[0,2,1]]
add(p,n,uu,t)
# ---------- гарда и накладка: рельефные пластины по контуру ----------
gy,gx=np.mgrid[:HH,:WW].astype(float)
bz=np.zeros((HH,WW)); 
for y in range(660,1100):
    j=np.interp(y,ys,np.arange(len(ys))); g=lambda a:np.interp(y,ys,a); bz[y]=np.interp(gx[y],[g(x) for x in xs[:3]]+[g(mid)]+[g(x) for x in xs[5:]],[g(z) for z in zs[:3]]+[g(T)]+[g(z) for z in zs[5:]],left=0,right=0)
nk=np.zeros((HH,WW)); 
for y in range(600,672): g=lambda a:np.interp(y,yh,a); nk[y]=g(h)*g(dk)*S*np.sqrt(np.maximum(0,1-((gx[y]-g(c))/g(h))**2))
G=(al>140)&(gy>640)&(gy<790); bot=np.interp(gx,[196,215,240,292,345,365,386],[723,721,718,716,722,725,728]); mdl=(gx>197)&(gx<385); G&=~(mdl&(gy>bot)); G&=~((gx>241)&(gx<349)&(gy<650))
nl,lab=cv2.connectedComponents(G.astype(np.uint8)); G=lab==lab[690,293]
d=edt(G); hg=(7.5+5*np.sin(np.clip(d/9,0,1)*np.pi/2)+4.5*np.exp(-((gx-293)/85)**2))*mm
cap=((gx<92)&(gy>718+(gx-50)*1.0+14*0))|((gx>496)&(gy>762-(gx-500)*.62)); hg+=gf(cap.astype(float),1.2)*1.2*mm
pl=np.array([(294,610),(300,622),(312,638),(332,648),(326,664),(322,684),(326,700),(338,712),(365,732),(350,748),(336,768),(327,790),(321,820),(319,860),(318.5,930),(317,980),(312,1000),(304,1018),(293,1040),(284,1022),(274,1000),(270,980),(269,950),(268,900),(266,840),(262,800),(254,776),(242,756),(226,735),(243,722),(258,708),(262,690),(263,670),(257,648),(275,638),(287,622)],float)
M=np.zeros((HH,WW),np.uint8); cv2.fillPoly(M,[np.round(pl*8).astype(np.int32)],1,shift=3); M=M>0
base=np.maximum(np.maximum(bz,nk),np.where(G,hg,0)); dp=edt(M); hp=gf(base,5)+(1.6+2.2*np.sin(np.clip(dp/4,0,1)*np.pi/2)+1.4*np.clip(1-np.abs(gx-293)/22,0,1))*mm; hp=np.maximum(hp,np.where(M,base+.8*mm,0))
def plate(mask,H,step,poly=None):
    big=cv2.resize(mask.astype(np.float32),None,fx=4,fy=4,interpolation=cv2.INTER_LINEAR); big=(cv2.GaussianBlur(big,(0,0),2.5)>.5).astype(np.uint8)
    q=max(cv2.findContours(big,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0].astype(float)/4-.375
    ap=cv2.approxPolyDP((q*16).astype(np.int32)[:,None],10,True)[:,0]/16.   # углы сохраняются
    cn=[]
    for i in range(len(ap)):
        a,b=ap[i],ap[(i+1)%len(ap)]; k=max(1,int(np.linalg.norm(b-a)/step)); cn+=[a+(b-a)*j/k for j in range(k)]
    cn=np.array(cn); dd=edt(mask); pts=[cn]
    for off in (1.8,4.5):
        w=((dd>off).astype(np.uint8))
        for cc in cv2.findContours(w,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]: pts.append(cc[::max(1,int(step)),0].astype(float))
    yy,xx=np.nonzero(mask); gr=np.array([(x,y) for y in range(yy.min(),yy.max(),int(step*1.6)) for x in range(xx.min(),xx.max(),int(step*1.6)) if dd[y,x]>7.5],float).reshape(-1,2); pts.append(gr); pts=np.concatenate(pts); pts=pts[np.unique(np.round(pts*4),axis=0,return_index=True)[1]]
    t=Delaunay(pts).simplices; ce=pts[t].mean(1); cov=[cv2.pointPolygonTest(cn.astype(np.float32).reshape(-1,1,2),(float(x),float(y)),False)>0 for x,y in ce]; t=t[cov]
    ex=np.where(mask,H,0); w=gf(mask.astype(float),1.5); Hs=np.where(mask,H,gf(ex,1.5)/np.maximum(w,1e-3)); f=lambda A,q:mc(A,[q[:,1],q[:,0]],order=1,mode='nearest')
    Hg=gf(Hs,.8); gxx=(f(Hg,pts+[1,0])-f(Hg,pts-[1,0]))/(2*S); gyy=(f(Hg,pts+[0,1])-f(Hg,pts-[0,1]))/(2*S)
    z=f(Hs,pts); n=np.stack([-gxx,gyy,np.ones(len(z))],1); n/=np.linalg.norm(n,axis=1)[:,None]
    ins=f(dd,pts)<1.2; uv=pts.copy(); 
    if ins.any(): gdx,gdy=np.gradient(gf(dd,1))[::-1]; v=np.stack([f(gdx,pts),f(gdy,pts)],1); v/=np.linalg.norm(v,axis=1)[:,None]+1e-6; uv[ins]+=1.6*v[ins]
    p=W(pts[:,0],pts[:,1],0); p[:,2]=z; g=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])[:,2]; t=t.copy(); t[g<0]=t[g<0][:,[0,2,1]]
    add(p,n,uv,t); add(p*[1,1,-1],n*[1,1,-1],uv,t[:,[0,2,1]])
    # боковая стенка
    k=len(cn); a=cn; b=np.roll(cn,-1,0); za,zb=f(Hs,a),f(Hs,b); A,B=W(a[:,0],a[:,1],0),W(b[:,0],b[:,1],0); e=B-A; nn=np.stack([e[:,1],-e[:,0],0*za],1); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
    ar=np.sum(a[:,0]*b[:,1]-b[:,0]*a[:,1]); nn*=np.sign(ar)*-1
    # наружу — от маски
    mm_=(a+b)/2; tst=f(dd,mm_+np.stack([nn[:,0],-nn[:,1]],1)*3); nn[tst>f(dd,mm_-np.stack([nn[:,0],-nn[:,1]],1)*3)]*=-1
    inn=lambda q,m:q-np.stack([m[:,0],-m[:,1]],1)*2.2
    V=np.stack([A+[0,0,1]*za[:,None],B+[0,0,1]*zb[:,None],B-[0,0,1]*zb[:,None],A-[0,0,1]*za[:,None]],1); sl_=np.r_[0,np.cumsum(np.linalg.norm(b-a,axis=1))]; tr=lambda q:1150+700-np.abs((q%1400)-700); q0,q1=tr(sl_[:-1]),tr(sl_[1:]); q1=np.where(np.abs(q1-q0)>40,q0,q1); w0=np.minimum((za+zb)/S*.5,9); UV=np.stack([np.c_[258-w0,q0],np.c_[258-w0,q1],np.c_[258+w0*.6,q1],np.c_[258+w0*.6,q0]],1); o=np.arange(k)*4; t=np.r_[np.stack([o,o+1,o+2],1),np.stack([o,o+2,o+3],1)]
    vv=V.reshape(-1,3); g=np.cross(vv[t[:,1]]-vv[t[:,0]],vv[t[:,2]]-vv[t[:,0]]); bad=(g*np.repeat(nn,4,0)[t[:,0]]).sum(1)<0; t[bad]=t[bad][:,[0,2,1]]; add(V,np.repeat(nn,4,0),UV,t)
plate(G,hg,5); plate(M,hp,4)
P=np.concatenate(P);N=np.concatenate(N);U=np.concatenate(U);I=np.concatenate(I)
a=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1); I=I[a>1e-10]
K=1.10; P[:,1]-=P[:,1].min(); P*=K; S*=K   # +10% (решение пользователя)
print('точек',len(P),'треугольников',len(I),'габарит, см',np.round((P.max(0)-P.min(0))*100,1)); assert len(P)<65536
guard=P[(np.abs(P[:,0])>.06)&(P[:,1]>.9)]; print('гарда: крайние точки по высоте, см',guard[:,1].min()*100,guard[:,1].max()*100,'рукоять с',(Y1-575)*S*100,'до',(Y1-190)*S*100)
# картинка: цвет за край контура, без альфы
rgb=im[...,:3].copy(); core=al>200; ix=edt(~core,return_distances=False,return_indices=True); rgb=rgb[ix[0],ix[1]]; rgb=cv2.resize(rgb,(512,2048),interpolation=cv2.INTER_AREA); cv2.imwrite('sword_tex.jpg',rgb,[1,90])
b=lambda a:base64.b64encode(a.tobytes()).decode(); uv=U/[WW,HH]
json.dump({'p':b(P.astype('<f4')),'n':b(np.round(N*127).astype('i1')),'u':b(np.round(np.clip(uv,0,1)*65535).astype('<u2')),'i':b(I.astype('<u2')),'img':'data:image/jpeg;base64,'+base64.b64encode(open('sword_tex.jpg','rb').read()).decode()},open('sword.json','w'))
