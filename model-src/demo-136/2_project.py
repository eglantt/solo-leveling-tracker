# Шаг 2. Воротник, верх рук и бёдра; ровные срезы частей и кромки; перенос рисунка с трёх видов по опорным точкам → armor.json
# Запуск: python3 2_project.py
import numpy as np,json,trimesh,cv2,base64
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import distance_transform_edt,gaussian_filter,gaussian_filter1d
d=np.load('work/body.npz'); B=d['P'].astype(float); BI=d['I'].astype(int); jt=json.load(open('work/joints.json'))
dom=d['BN'][d['SI'][np.arange(len(B)),d['SW'].argmax(1)]].astype(str); st=lambda *a:np.any([np.char.startswith(dom,x) for x in a],0)
EL,SH,HP,KN=[np.array(jt[k]) for k in ('lowerarm01.L','upperarm01.L','upperleg01.L','lowerleg01.L')]
ax=(SH-EL)/np.linalg.norm(SH-EL)
def sub(m): f=BI[m[BI].any(1)]; return trimesh.Trimesh(B,f,process=False)
def cast(mesh,O,D,far=True):
    h,ri,_=mesh.ray.intersects_location(O,D); r=np.full(len(O),np.nan); q=np.linalg.norm(h-O[ri],axis=1)
    for i,x in zip(ri,q): r[i]=x if np.isnan(r[i]) else (max(r[i],x) if far else min(r[i],x))
    return r
def fix(R):   # пропуски и сглаживание: строки × угол (по кругу)
    for j in range(R.shape[1]):
        c=R[:,j]; ok=~np.isnan(c)
        if ok.any() and not ok.all(): R[:,j]=np.interp(np.arange(len(c)),np.where(ok)[0],c[ok])
    R=np.where(np.isnan(R),np.nanmedian(R),R); return gaussian_filter1d(gaussian_filter1d(R,2.0,axis=1,mode='wrap'),1.0,axis=0,mode='nearest')
pos=[];idx=[];ln=[];pc=[];pu=[];euv=[]
def add(G,E,part,DV,K=6):   # G: ряды×угол×3; E — «линия» на ряду
    n,m=G.shape[:2]; G=np.concatenate([G,G[:,:1]],1); circ=np.linalg.norm(np.diff(G[n//2],axis=0),axis=1).sum(); al=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(G,axis=0),axis=2).mean(1))]); jj=np.arange(m+1)/m
    UVE=np.stack([np.broadcast_to(jj*max(1,round(circ/.14))*.14,(n,m+1)),np.broadcast_to(al[:,None],(n,m+1)),np.broadcast_to(jj*K*.065,(n,m+1)),np.broadcast_to(np.asarray(DV)[:,None],(n,m+1))],-1).reshape(-1,4)
    for sg in ((1,-1) if part!=0 else (1,)):
        o=sum(len(p) for p in pos); H=G.copy(); H[...,0]*=sg; pos.append(H.reshape(-1,3)); ln.append(np.repeat(E,m+1)); euv.append(UVE); q=[]
        for i in range(n-1):
            for j in range(m):
                M=m+1; a,b,c,e=i*M+j,i*M+j+1,(i+1)*M+j,(i+1)*M+j+1; q+=[[a,c,b],[b,c,e]] if (sg==1)==(part!=2) else [[a,b,c],[b,e,c]]
        idx.append(np.array(q)+o); pc.append(np.full(len(q),part))
NP=56; ph=np.arange(NP)/NP*2*np.pi
U=[0,.3,.55,.82,1.0]; EU=[0,0,0,0,1]
# бедро: 0 — вперёд, пластины «ёлочкой»
dirs=np.stack([np.sin(ph),0*ph,np.cos(ph)],1); af=np.abs((ph+np.pi)%(2*np.pi)-np.pi)
leg=sub(st('upperleg','lowerleg','pelvis','spine05')&(B[:,0]>-.0005))
chev=.050*np.clip(1-af/(np.pi*.55),0,1); side=np.sin(ph)   # +1 — наружу
top=np.where(side<0,-.055*side**2,0)
rows=[];E=[];off=[];DVt=[]
LV=[.622,.668,.712,.755,.797,.836]
for k in range(5):
    for u,e in (zip([0,.07,.12]+U[1:],[1,1,0]+EU[1:]) if k==0 else zip(U,EU)):
        DVt.append((1-u)*(LV[k+1]-LV[k])); cf=np.interp(u,[0,.12,.55,1],[.25,.35,.8,1]) if k==0 else 1; y=LV[k]+(LV[k+1]-LV[k])*u+chev*cf; y=y+top*np.clip((y-.60)/.24,0,1); rows.append(y); E.append(e); off.append(.004+.006*u+.006*(1-(k+u)/5))
Y=np.array(rows); C=HP+(KN-HP)*((Y-HP[1])/(KN[1]-HP[1]))[...,None]; C[...,1]=Y
R=fix(cast(leg,C.reshape(-1,3),np.tile(dirs,(len(Y),1)),False).reshape(Y.shape)); _h=np.load('work/m3.npz'); _hp=_h['pos'].astype(float); _hf=_h['idx'].reshape(-1,3).astype(int)[_h['pc']==2]; RT=R+np.array(off)[:,None]
for sg in (1,-1):   # нижняя пластина — снаружи голени: стык закрыт
    _m=trimesh.Trimesh(_hp*[sg,1,1],_hf,process=False); _k=7; h,ri,_=_m.ray.intersects_location(C[:_k].reshape(-1,3),np.tile(dirs,(_k,1))); q_=np.linalg.norm(h-C[:_k].reshape(-1,3)[ri],axis=1); rr=np.zeros(_k*NP); np.maximum.at(rr,ri[q_<.115],q_[q_<.115]); rr=rr.reshape(_k,NP).max(0); rr=np.maximum(np.maximum(rr,np.roll(rr,1)),np.roll(rr,-1)); rr=gaussian_filter1d(rr,1.0,mode='wrap')
    w_=np.array([1,1,1,1,1,.85,.55])[:,None]; RT[:_k]=np.maximum(RT[:_k],w_*(rr+.008)+(1-w_)*RT[:_k])
G=C+dirs*(R+np.array(off)[:,None])[...,None]; add(G[:8],np.array(E[:8])*0,2,DVt[:8],8); pc[-1][:]=8; pc[-2][:]=8   # узкая нижняя пластина — под юбкой
G=C+dirs*RT[...,None]; add(G,np.array(E),2,DVt,8); thigh_top=G[-1]
# плечо
e1=np.cross(ax,[0,0,1]);e1/=np.linalg.norm(e1); e2=np.cross(e1,ax); da=np.cos(ph)[:,None]*e1+np.sin(ph)[:,None]*e2
if (G is not None) and e1[0]<0: pass
armm=sub(st('upperarm','lowerarm','shoulder','clavicle')&(B[:,0]>0)); rows=[];E=[];off=[];DVa=[]
LV=[.045,.085,.120,.155,.185]
for k in range(4):
    for u,e in zip(U,EU): DVa.append((1-u)*(LV[k+1]-LV[k])); rows.append(LV[k]+(LV[k+1]-LV[k])*u); E.append(e); off.append(.009+.006*u)
T=np.array(rows)[:,None]*np.ones(NP); C=EL+T[...,None]*ax
R=fix(cast(armm,C.reshape(-1,3),np.tile(da,(len(T),1)),False).reshape(T.shape)); G=C+da*(R+np.array(off)[:,None])[...,None]; add(G,np.array(E),3,DVa,6)
# воротник: кольцо на шее + раструб по плечам
nk=sub(st('neck','spine','clavicle','shoulder','head')); rows=[];E=[]
_h=np.load('work/m3.npz'); _hp=_h['pos'].astype(float); _hf=_h['idx'].reshape(-1,3).astype(int)[_h['pc']==0]; hm=trimesh.Trimesh(_hp,_hf,process=False)
yy=np.array([1.572,1.560,1.545,1.528,1.510,1.494,1.490,1.475]); NR=len(yy); C=np.zeros((NR,NP,3)); C[...,1]=yy[:,None]; C[...,2]=(.02+(1.535-yy)*-.25)[:,None]
R=fix(cast(nk,C.reshape(-1,3),np.tile(dirs,(NR,1)),False).reshape(NR,NP)); R=np.minimum(R,.085)+np.array([.013,.013,.013,.013,.012,.011,.015,.012])[:,None]
# верх ворота заходит внутрь шлема до его стенки; впереди поднимается под забрало — просвета и изнанки не видно
cz=.012; far=lambda y:cast(hm,np.column_stack([np.zeros(NP),y,np.full(NP,cz)]),dirs,True)
rv=np.full(NP,.075); sx=np.sin(ph)
for _ in range(12):
    yt=np.minimum(1.466+.863*np.abs(rv*sx)+.012,1.545); yt=np.where(af>np.radians(62),1.572,yt); h=far(yt); rv=np.where(np.isnan(h),rv,.5*rv+.5*h)
rv=np.minimum(rv,rv[(-np.arange(NP))%NP]); rm=np.minimum(np.minimum(rv,np.roll(rv,1)),np.roll(rv,-1)); rv=np.where(af<np.radians(50),rv,rm); rv=gaussian_filter1d(rv,.8,mode='wrap')-.005; yt=gaussian_filter1d(yt,1.0,mode='wrap')
print('under visor',[(int(a),round(r*1000),round(float(y),3)) for a,r,y in zip(np.degrees(ph[:16]),rv,yt)])
Tp=np.stack([rv*np.sin(ph),yt,cz+rv*np.cos(ph)],-1); G1=C+dirs*R[...,None]
lo=G1[6]*1.0; Lm=1.506+.012*np.clip((af-.4)/1.2,0,1)          # нижняя кромка верхней пластины
base=G1[5]; dr=Tp-base; tt=np.array([1,.8,.6,.42])[:,None,None]
up=base+dr*tt; e_=np.zeros((1,NP,3)); a_=base+dr*.30+dirs*.004; b_=base+dr*.265+dirs*.0045; c_=base+dr*.265; d_=base+dr*.1
G1=np.concatenate([up,a_[None],b_[None],c_[None],d_[None],G1[5:]]); E1=[0,0,0,0,1,1,0,0,0,1,0]
C0=np.array([0,1.375,0.0]); lim=np.radians(np.interp(af,[0,.5,1.1,1.6,2.4,np.pi],[82,72,60,57,64,70])); rows=np.array([0,.15,.3,.45,.6,.72,.84,.94,1.]); th=np.radians(38)+(lim-np.radians(38))*rows[:,None]
D=np.stack([np.sin(th)*np.sin(ph),np.cos(th),np.sin(th)*np.cos(ph)],-1); R=fix(cast(nk,np.tile(C0,(D.size//3,1)),D.reshape(-1,3)).reshape(th.shape)); R=gaussian_filter(R,(1,1.5),mode=('nearest','wrap'))
G2=C0+D*(R+.014+.010*rows[:,None])[...,None]; E2=[0]*8+[1]
rim=G2[-1:]-dirs[None]*0+np.array([0,-.006,0]); add(np.concatenate([G1,G2,rim]),np.array(E1+E2+[1]),0,[1]*len(E1)+list((1-np.array([0,.15,.3,.45,.6,.72,.84,.94,1.]))*.085)+[1],10)
P=np.concatenate(pos); np.savez('work/ext.npz',pos=P.astype(np.float32),idx=np.concatenate(idx),pc=np.concatenate(pc),ln=np.concatenate(ln),uv=np.concatenate(euv)); print('ext',len(P),sum(map(len,idx)))
# области тела: 0 голова, 1 торс, 2 нога, 3 рука, 4 бедро (поножи или юбка), 5 плечо (наручи или рукав)
br=np.full(len(B),1); br[st('head','neck')]=0; y=B[:,1]; L=st('upperleg','lowerleg','foot','toes'); Bm=B*[1,1,1]; Bm=np.column_stack([np.abs(B[:,0]),B[:,1],B[:,2]])
cc=HP+(KN-HP)*((y-HP[1])/(KN[1]-HP[1]))[:,None]; pf=np.arctan2(Bm[:,0]-cc[:,0],Bm[:,2]-cc[:,2]); tp=np.interp(pf%(2*np.pi),ph,thigh_top[:,1],period=2*np.pi)
br[(L|st('pelvis','spine05'))&(y<tp-.015)]=4; br[L&(y<.70)]=2
pr=(Bm-EL)@ax; A=st('upperarm','lowerarm','wrist','metacarpal','finger'); br[A&(pr<.172)]=5; br[A&(pr<.128)]=3
np.save('work/brg3.npy',br.astype(np.uint8))
# --- опорные точки: модель (м) → рисунок (px)
F={'h':[(0,1.80,0,49),(0,1.583,0,203),(.0655,1.617,57,183),(0,1.472,0,292),(.073,1.535,72,243),(.083,1.65,75,160),(.079,1.60,68,225)],
'a':[(.295,1.285,233,425),(.315,1.225,243,478),(.185,1.22,150,470),(.352,1.193,278,520),(.372,1.158,302,545),(.255,1.108,190,590),(.428,.938,326,703),(.328,.945,265,697),(.29,1.03,225,650),(.345,.858,258,787),(.405,.78,290,838),(.435,.88,332,770)],
't':[(.137,1.518,113,252),(.175,1.53,163,242),(.289,1.433,235,303),(.304,1.328,246,388),(.2,1.305,165,405),(.108,1.378,90,345),(0,1.352,0,400),(0,1.272,0,440),(.1,1.23,65,460),(.13,1.187,85,497),(.172,1.185,128,525),(.155,1.11,113,575),(.185,1.083,135,590),(.182,.995,150,645),(.222,.86,190,755),(.235,.77,205,825),(.242,.65,217,907),(.123,.68,145,850),(.112,.985,80,675),(0,.685,0,825),(.09,.735,62,768),(0,1.05,0,610),(0,1.47,0,290),(.295,1.285,233,425),(.315,1.225,243,478)],
'l':[(.204,.658,152,925),(.044,.667,30,895),(.209,.546,157,997),(.148,.537,112,983),(.088,.539,58,1010),(.151,.425,125,1085),(.16,.327,128,1153),(.23,.355,167,1110),(.098,.346,62,1150),(.223,.164,157,1255),(.151,.155,98,1255),(.198,.097,143,1290),(.244,.052,175,1318),(.151,.003,98,1370),(.272,.003,182,1400)]}
Sd={'h':[(.1986,1.575,1401,213),(.172,1.475,1386,290),(-.05,1.53,1209,235),(-.072,1.70,1222,130),(.118,1.617,1345,178),(.03,1.76,1330,78),(-.02,1.73,1260,98),(.19,1.65,1385,140)],
't':[(.204,1.279,1420,458),(.146,1.455,1370,312),(.165,1.046,1398,605),(-.128,1.25,1180,450),(-.074,1.078,1205,590),(.132,1.355,1355,375),(.02,1.327,1260,388),(-.123,1.353,1162,392),(.02,1.53,1257,240),(.063,.65,1278,910),(.169,.684,1390,895),(-.083,.675,1177,910),(.1,.73,1368,850),(-.04,.72,1204,850),(.04,.77,1285,825),(.165,1.0,1408,625),(-.08,1.067,1207,600),(.099,1.277,1314,430),(-.048,1.277,1192,430)],
'a':[(.099,1.277,1314,430),(-.048,1.277,1192,430),(.088,1.203,1300,478),(-.043,1.235,1202,465),(.174,.962,1341,697),(.083,.93,1265,715),(.046,1.156,1255,552),(0,1.077,1225,615),(.114,1.14,1308,545),(-.027,1.167,1192,530),(.198,.8,1365,843),(.125,.79,1318,843),(.227,.857,1395,790),(.083,.9,1287,760)],
'l':[(.117,.658,1371,925),(-.048,.658,1230,925),(.136,.534,1368,975),(-.064,.429,1232,1060),(.11,.439,1363,1050),(.062,.332,1323,1135),(-.075,.358,1202,1095),(.054,.2,1297,1225),(-.05,.2,1214,1225),(.075,.096,1308,1300),(-.043,.155,1204,1290),(.022,.036,1250,1345),(-.055,.003,1202,1398),(.239,.005,1414,1402),(.15,.063,1360,1357)]}
def tps(L):
    L=np.array(L,float); return RBFInterpolator(L[:,:2],L[:,2:],kernel='thin_plate_spline',degree=1,smoothing=2e-5)
m=np.load('work/m3.npz'); P=m['pos'].astype(float); I=m['idx'].reshape(-1,3).astype(int); PC=m['pc']; kp=~((PC==2)&(P[I,1].min(1)>.655)); I=I[kp]; PC=PC[kp]; # 29.12: передний шип шлема убран — гребень спускается к козырьку ровной линией
s_=(np.abs(P[:,0])<.016)&(P[:,2]>.148)&(P[:,1]>1.60)&np.isin(np.arange(len(P)),I[PC==0]); y_=1.632+(.186-P[:,2])/.032*.062-np.abs(P[:,0])*.6; c_=s_&(P[:,1]>y_); P[c_,1]=y_[c_]; print('spike',c_.sum())
# 29.12 (136c): низ шлема подрезан ровно — по нижней кромке забрала и по кромке назатыльника; обрывки под ним убраны
def clip(T,f):   # T — список многоугольников (точки), оставить f>0
    o=[]
    for q in T:
        v=[f(p) for p in q]; r=[]
        for i in range(len(q)):
            a,b=q[i],q[(i+1)%len(q)]; x,y=v[i],v[(i+1)%len(q)]
            if x>=0: r.append(a)
            if (x>=0)!=(y>=0): r.append(a+(b-a)*(x/(x-y)))
        if len(r)>2: o.append(r)
    return o
yf=lambda p:p[1]-(YF0+.863*abs(p[0])); ys_=lambda p:p[1]-(YS0-YS1*p[2]); zv=lambda p:p[2]-(.172-1.35*abs(p[0])-.004)
YF0,YS0,YS1=1.466,1.535,.10
hi=np.where(PC==0)[0]; tch=[t for t in hi if P[I[t],1].min()<1.56]; new_=[]; off_=[]   # off_ — подшлемник: показывается только вместе с нагрудником, закрывает стык с кирасой
for t in tch:
    q=clip([list(P[I[t]])],yf)
    new_+=clip(q,ys_)+clip(clip(q,lambda p:-ys_(p)),zv)
    off_+=clip([list(P[I[t]])],lambda p:-yf(p))+clip(clip(q,lambda p:-ys_(p)),lambda p:-zv(p))
kp=np.ones(len(I),bool); kp[tch]=False; I=I[kp]; PC=PC[kp]; P=list(P); ni=[]; npc=[]; mp_={}
def vid(p):
    k=tuple(np.round(p*1e5).astype(int))
    if k not in mp_: mp_[k]=len(P); P.append(p)
    return mp_[k]
for g_,q in [(0,q) for q in new_]+[(4,q) for q in off_]:
    j=[vid(p) for p in q]
    for i in range(1,len(j)-1):
        if len({j[0],j[i],j[i+1]})==3: ni.append([j[0],j[i],j[i+1]]); npc.append(g_)
P=np.array(P); I=np.vstack([I,ni]); PC=np.concatenate([PC,np.array(npc,PC.dtype)]); print('helmet cut: было',len(tch),'стало',len(ni))
# 29.12 (136c): ровные края отдельных частей. Обрезки — отдельные детали: 5 — низ рукавов, 7 — верх наручей (видны, когда надеты нагрудник и наручи), 9 — верх ворота кирасы (шлем и нагрудник)
TS,TG=.112,.066
def axt(p):
    q=np.array([abs(p[0]),p[1],p[2]])-EL; t=q@ax; return t,np.linalg.norm(q-t*ax)
cyh=lambda z:1.509-np.where(z>0,.262,.44)*z   # высота ворота: сзади выше, спереди ниже
cy_=lambda p:p[1]-float(cyh(p[2]))
def recut(sel,f,code):
    global P,I,PC
    keep_=np.ones(len(I),bool); L=list(P); mp={}; ni=[]; nc=[]
    def vid(p):
        k=tuple(np.round(p*1e5).astype(int))
        if k not in mp: mp[k]=len(L); L.append(p)
        return mp[k]
    for t in np.where(sel)[0]:
        T=[P[v] for v in I[t]]; v=[f(p) for p in T]
        if min(v)>=0: continue
        keep_[t]=False
        for q,c in [(q,PC[t]) for q in clip([T],f)]+[(q,code) for q in clip([T],lambda p:-f(p))]:
            j=[vid(p) for p in q]
            for i in range(1,len(j)-1):
                if len({j[0],j[i],j[i+1]})==3: ni.append([j[0],j[i],j[i+1]]); nc.append(c)
    P=np.array(L); I=np.vstack([I[keep_],ni]); PC=np.concatenate([PC[keep_],np.array(nc,PC.dtype)]); print('recut',code,sum(c==code for c in nc))
_c=P[I].mean(1); _a=np.array([axt(p) for p in _c])
_n=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); _q=_c*np.column_stack([np.sign(_c[:,0]),np.ones((len(_c),2))])-EL; _q-=(_q@ax)[:,None]*ax; _q[:,0]*=np.sign(_c[:,0]); out_=((_n*_q).sum(1)>0)|(np.abs(_c[:,0])>.215)   # бок кирасы под мышкой смотрит к руке — не трогать
recut((PC==1)&out_&(_a[:,1]<.092)&(_a[:,0]<TS+.05)&(np.abs(_c[:,0])>.15)&(_c[:,1]>1.1),lambda p:axt(p)[0]-TS,5)
_c=P[I].mean(1); _a=np.array([axt(p) for p in _c]); recut((PC==3)&(_a[:,0]>TG-.05)&(_c[:,1]>1.1),lambda p:TG-axt(p)[0],7)
_c=P[I].mean(1); recut((PC==1)&(np.hypot(_c[:,0],_c[:,2]-.02)<.125)&(_c[:,1]>1.46)&((np.hypot(_c[:,0],_c[:,2]-.02)<.10)|(_c[:,1]<1.53)),lambda p:-cy_(p),9)
# кромки: тонкое светящееся кольцо по срезу
RM={'pos':[],'idx':[],'pc':[],'ln':[]}
def ring(C,D,R,up,code,h=.0036):   # C — центры, D — лучи, up — вдоль среза внутрь детали
    n=len(D); R=np.asarray(R)[:,None]; rows=[C+D*(R-.004)+up*h,C+D*(R-.003),C+D*(R+.003),C+D*(R+.003)+up*h,C+D*(R-.001)+up*(h+.0015)]
    o=sum(len(p) for p in RM['pos']); RM['pos'].append(np.concatenate(rows)); RM['ln'].append(np.ones(5*n)); q=[]
    for i in range(4):
        for j in range(n): a,b,c,e=i*n+j,i*n+(j+1)%n,(i+1)*n+j,(i+1)*n+(j+1)%n; q+=[[a,b,c],[b,e,c]]
    q=np.array(q); T=RM['pos'][-1][q]; nn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); _o=slice(4*n,6*n); s=np.sign((nn[_o]*(T[_o].mean(1)-C.mean(0))).sum()); RM['idx'].append((q if s>0 else q[:,[0,2,1]])+o); RM['pc'].append(np.full(len(q),code))
def radii(mesh,C,D,lo,hi,far,sm):
    h,ri,_=mesh.ray.intersects_location(C,D); r=np.full(len(D),np.nan)
    if len(h):
        q=np.linalg.norm(h-C[ri],axis=1)
        for i,x in zip(ri,q):
            if lo<x<hi: r[i]=x if np.isnan(r[i]) else (max(r[i],x) if far else min(r[i],x))
    ok=~np.isnan(r); k=np.arange(len(r)); print('  лучей без попадания',int((~ok).sum()),'из',len(r),'r',np.nanmin(r).round(3),np.nanmax(r).round(3)); r=np.interp(k,k[ok],r[ok],period=len(r)); from scipy.ndimage import median_filter; r=median_filter(r,11,mode='wrap'); return gaussian_filter1d(r,sm+.8,mode='wrap')
M_=lambda *c:trimesh.Trimesh(P,I[np.isin(PC,c)],process=False)
nR=72; a_=np.arange(nR)/nR*2*np.pi
m1,m3=M_(1,5),M_(3,7); _e=np.load('work/ext.npz'); ml=trimesh.Trimesh(_e['pos'].astype(float),_e['idx'][_e['pc']==3],process=False)
for sg in (1,-1):
    S_=np.array([sg,1,1]); A_=ax*S_; D=(np.cos(a_)[:,None]*e1+np.sin(a_)[:,None]*e2)*S_
    C=np.tile((EL+(TS+.0005)*ax)*S_,(nR,1)); ring(C,D,radii(m1,C,D,.03,.088,True,.7),A_,5)
    C=np.tile((EL+(TG-.0005)*ax)*S_,(nR,1)); C2=C-.004*A_; ring(C,D,np.maximum(radii(m3,C2,D,.03,.078,True,1.0),radii(ml,C,D,.03,.09,True,1.0)+.001),-A_,3)
D=np.stack([np.sin(a_),0*a_,np.cos(a_)],1); r=np.full(nR,.112)
for _ in range(3):
    C=np.tile([0,1.45,.02],(nR,1)).astype(float); C[:,1]=cyh(.02+r*D[:,2])-.002; r=radii(m1,C,D,.035,.120,True,1.5)
ring(np.column_stack([0*a_,C[:,1],0*a_+.02]),D,r+.002,np.array([0,-1.,0]),6)
_c=P[I].mean(1); n0=len(I); recut((PC==2)&(_c[:,1]>.6),lambda p:.652-p[1],15); PC[PC==15]=10
vp=np.zeros(len(P),int); PQ=PC%4; [vp.__setitem__(I[PQ==k].ravel(),k) for k in (1,0,2,3)]
im=cv2.imread('source/view_arms_down.jpg').astype(np.float32)
_m=np.zeros(im.shape[:2],np.float32); cv2.fillPoly(_m,[np.array([[540,196],[600,222],[660,196],[660,248],[600,282],[540,248]],np.int32)],1.0); _m=cv2.GaussianBlur(_m,(0,0),4); _y=im@np.array([.11,.59,.3],np.float32); _g=np.clip((_y-24)/22,0,1)*np.clip(1-(np.minimum(im[...,0],im[...,2])-im[...,1]-25)/30,0,1); im=im*(1+(1.25*_g-.45*(1-np.clip((_y-24)/22,0,1)))*_m)[...,None]; im=np.clip(im,0,255)
im2=cv2.imread('source/view_arm_raised.jpg').astype(np.float32)
def lift(im,pl,g,bl,top,gray=0):
    mk=np.zeros(im.shape[:2],np.float32); cv2.fillPoly(mk,[np.array(p,np.int32) for p in pl],1.0); mk=cv2.GaussianBlur(mk,(0,0),bl); nz=np.clip(1-(np.minimum(im[...,0],im[...,2])-im[...,1]-18)/22,0,1); y=im@np.array([.11,.59,.3],np.float32); t=np.maximum(top*(np.clip(y,0,top)/top)**g,y)/np.maximum(y,1); t=np.clip(t,1,9); o=im*(1+(t-1)*mk*nz)[...,None]; yy=(o@np.array([.11,.59,.3],np.float32))[...,None]*np.array([1.06,.98,1.02],np.float32); k=(gray*.8*mk*nz)[...,None]; return o*(1-k)+yy*k
im2=lift(im2,[[[1178,478],[1215,488],[1262,486],[1330,470],[1362,480],[1362,585],[1178,572]]],.55,6,95)
im2=lift(im2,[[[1226,486],[1300,484],[1322,494],[1300,512],[1226,512]],[[1230,542],[1310,540],[1330,550],[1310,564],[1230,564]]],.50,2.5,235,1)
CR={'f':(262,938),'s':(1150,1432),'b':(1655,2332),'n':(1150,1432)}; W=sum(b-a for a,b in CR.values()); at=np.zeros((1449,W,3),np.float32); X0={}; x=0
for k,(a,b) in CR.items():
    c=(im2 if k=='n' else im)[:,a:b]; g=c.max(2); msk=(cv2.morphologyEx((g>26).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)))>0
    ff=np.zeros((c.shape[0]+2,c.shape[1]+2),np.uint8); bgm=(~msk).astype(np.uint8)*1; lb=cv2.connectedComponents(bgm,connectivity=4)[1]; edge=set(np.unique(lb[:, -1]))|set(np.unique(lb[0])); 
    edge|=set(np.unique(lb[:,0]))
    out=np.isin(lb,[e for e in edge if e])&(bgm>0); keep=cv2.erode((~out).astype(np.uint8),np.ones((3,3),np.uint8))>0
    _,ij=distance_transform_edt(~keep,return_indices=True); f=c[ij[0],ij[1]]; f=np.where(keep[...,None],c,cv2.GaussianBlur(f,(0,0),2)*.8); at[:,x:x+b-a]=f; X0[k]=x-a; x+=b-a
cv2.imwrite('work/atlas.jpg',at,[cv2.IMWRITE_JPEG_QUALITY,90]); print('atlas',at.shape)
gr={0:'h',1:'t',2:'l',3:'a'}; uvF=np.zeros((len(P),2)); uvS=uvF.copy(); uvB=uvF.copy(); ck=[]
for k,g in gr.items():
    s=vp==k; q=np.column_stack([np.abs(P[s,0]),P[s,1]]); f=tps(F[g])(q); f[:,0]=np.maximum(f[:,0],0); g_=np.sign(P[s,0]) if k!=0 else np.ones(s.sum()); uvF[s]=np.column_stack([600+X0['f']+f[:,0]*g_,np.where((k==1)&(f[:,0]<78),np.maximum(f[:,1],304-.68*f[:,0]),f[:,1])]); uvB[s]=np.column_stack([1994+X0['b']-f[:,0]*g_,f[:,1]]); uvS[s]=tps(Sd[g])(P[s][:,[2,1]])+[X0['s'],0]
    L=np.array(F[g],float); ck.append(np.abs(tps(F[g])(L[:,:2])-L[:,2:]).max())
print('max landmark err px',np.round(ck,1)); H=1449
# видимость сбоку (торс под рукой)
z=np.full((1000,700),-9.); px=lambda Q:np.column_stack([(Q[:,2]+.35)*700,(1.9-Q[:,1])*520])
for t in I[PC==3]:
    if P[t,0].mean()<0: continue
    q=px(P[t]); a=np.floor(q.min(0)).astype(int); b=np.ceil(q.max(0)).astype(int); z[a[1]:b[1]+1,a[0]:b[0]+1]=np.maximum(z[a[1]:b[1]+1,a[0]:b[0]+1],P[t,0].max())
q=px(P).astype(int); vs=np.ones(len(P)); occ=(vp==1)&(np.abs(P[:,0])<z[q[:,1],q[:,0]]-.02); vs[occ]=0; q2=(uvS-[X0['s'],0]).astype(np.float32); hp=np.array([[1218,625],[1200,540],[1240,480],[1312,520],[1318,610],[1348,700],[1405,800],[1372,855],[1300,850],[1270,770],[1258,717]],np.float32)
for i in np.where(vp==1)[0]:
    if cv2.pointPolygonTest(hp,(float(q2[i,0]),float(q2[i,1])),False)>=0: vs[i]=0
hz=vp==0; vs[hz]=np.maximum(np.clip((.085-P[hz,2])/.03,0,1),np.clip((P[hz,1]-1.655)/.02,0,1)); print('hidden side',occ.sum())
# торс и юбка сбоку — с нового вида (рука поднята); наплечники и рукава — с прежнего
SN=[(.0616,.660,1278,908),(-.03,.705,1203,850),(.098,.714,1367,850),(-.08,.673,1177,915),(.172,.684,1391,905),(.045,.765,1284,826),(.045,.872,1286,752),(-.112,.887,1181,706),(.168,.80,1390,800),(-.08,1.067,1205,597),(.163,1.03,1403,618),(.055,1.06,1298,597),(.05,1.0,1296,645),(-.127,1.25,1180,450),(.205,1.278,1418,458),(.06,1.185,1290,528),(.03,1.11,1290,572),(.17,1.10,1405,560),(-.095,1.13,1192,540),(.146,1.455,1370,312),(-.123,1.353,1168,392)]
ce=P[I].mean(1); new=(PC==1)&~((ce[:,1]>1.36)|((np.abs(ce[:,0])>.195)&(ce[:,1]>1.215)))
u=np.unique(I[new]); mp={v:len(P)+i for i,v in enumerate(u)}; I[new]=np.vectorize(mp.get)(I[new])
q=tps(SN)(P[u][:,[2,1]]); arm2=np.array([[1160,200],[1330,230],[1420,340],[1432,340],[1432,452],[1375,452],[1300,442],[1262,428],[1225,392],[1160,392]],np.float32)
v2=np.array([0. if cv2.pointPolygonTest(arm2,(float(a),float(b)),False)>=0 else 1. for a,b in q])
P=np.vstack([P,P[u]]); uvF=np.vstack([uvF,uvF[u]]); uvB=np.vstack([uvB,uvB[u]]); uvS=np.vstack([uvS,q+[X0['n'],0]]); vs=np.concatenate([vs,v2]); print('new side tris',new.sum(),'arm masked',int((v2==0).sum()),'verts',len(P))
# 29.12 (136c): боковые пластины юбки — рисунок обёрнут вокруг пластины (угол от оси, высота), один вид: кромки не двоятся.
# Верхние три пластины и нижняя — отдельно (верхние её перекрывают); ткань под ними — тёмная
SU=[(-5,1.05,1293,597),(-5,1.0,1293,645),(28,.965,1232,669),(-35,.972,1355,673),(59,.967,1199,675),(-57,.963,1386,680),(60,1.005,1203,640),(-57,1.01,1388,645),
 (50,.880,1198,708),(-55,.888,1387,714),(28,.879,1233,728),(8,.853,1287,754),(-14,.874,1322,740),(-33,.879,1348,730),
 (38,.862,1212,722),(-48,.862,1371,728),(28,.793,1205,783),(-38,.793,1373,783),(18,.787,1235,800),(6,.767,1283,829),(-6,.779,1306,816),(-18,.784,1337,799),(33,.825,1208,752),(-43,.825,1371,752)]
SD=[(0,.79,1283,835),(20,.79,1235,812),(-25,.79,1330,812),(37,.795,1213,795),(47,.745,1211,820),(56,.689,1206,853),(62,.745,1195,820),(54,.82,1190,770),
 (-43,.79,1360,800),(-50,.735,1361,825),(-57,.684,1365,856),(-61,.76,1377,815),(-55,.83,1380,770),
 (-39,.690,1330,874),(-22,.707,1308,888),(-15,.682,1291,901),(-11,.652,1278,911),(0,.674,1263,899),(17,.693,1240,881),(28,.698,1228,872),(42,.694,1216,864)]
UPP=np.array([(61,1.03),(61,.965),(52,.875),(46,.869),(39,.872),(35,.838),(31,.818),(29,.788),(22,.783),(15,.783),(12,.767),(6,.762),(0,.774),(-14,.776),(-19,.781),(-39,.79),(-44,.825),(-50,.866),(-55.5,.878),(-55.5,.92),(-58.5,.945),(-58.5,1.03)],np.float32)
CLO=np.array([(-13.5,.60),(-13.5,.660),(-16,.678),(-21,.702),(-27,.698),(-40,.683),(-61,.677),(-75,.677),(-75,.60)],np.float32)
cyl=lambda Q:(np.degrees(np.arctan2(-(Q[:,2]-.03),np.abs(Q[:,0])-.05)),np.hypot(np.abs(Q[:,0])-.05,Q[:,2]-.03))
ins=lambda pl,F,Yy:np.array([cv2.pointPolygonTest((pl*np.array([1,400],np.float32)),(float(a),float(b)*400),False)>=0 for a,b in zip(F,Yy)])
ce=P[I].mean(1); fc,rc=cyl(ce); rgt=ce[:,0]<0
nm=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); nm/=np.linalg.norm(nm,axis=1)[:,None]+1e-12
rad=np.column_stack([np.sign(ce[:,0])*np.cos(np.radians(fc)),0*fc,-np.sin(np.radians(fc))]); fac=(nm*rad).sum(1)   # 1 — лицом наружу, 0 — торец пластины
def look(F,Yy,Rt):
    j=np.clip(((100-F)/200*559).round().astype(int),0,559); i=np.clip(((1.05-Yy)/.42*479).round().astype(int),0,479); return np.where(Rt,UWR[i,j],UWL[i,j])
UWL,UWR=np.load('work/unwrap_L.npz')['r'],np.load('work/unwrap_R.npz')['r']
SUr=[(-64,.960,1386,680) if p[:2]==(-57,.963) else (-65,1.01,1388,645) if p[:2]==(-57,1.01) else (-55,.873,1387,714) if p[:2]==(-55,.888) else p for p in SU]
SDr=[(-54.5,.682,1365,856) if p[:2]==(-57,.684) else (-49,.735,1361,825) if p[:2]==(-50,.735) else p for p in SD]
UPr=np.array([p for p in UPP.tolist() if p[0]>-52]+[(-56,.866),(-56.5,.912),(-66,.945),(-68,1.03)],np.float32)
CLr=CLO.copy(); CLr[:3]=[(-20.5,.60),(-20.5,.69),(-21,.697)]
big_=(PC==1)&(np.abs(ce[:,0])>.05)&(ce[:,1]<1.02)&(ce[:,1]>.62)
inU=np.where(rgt,ins(UPr,fc,ce[:,1]),ins(UPP,fc,ce[:,1])); inC=np.where(rgt,ins(CLr,fc,ce[:,1]),ins(CLO,fc,ce[:,1]))
gap=look(fc,ce[:,1],rgt)-rc; wall=np.abs(fac)<.45
up_=big_&inU&(gap<.012)
cl_=big_&inC&~up_&(gap<.03)
lo_=big_&~up_&~cl_&(gap<.012)&(ce[:,1]<.875)&(fc>np.where(rgt,-57,-59))&(fc<np.where(ce[:,1]<.80,61,54))
lo_|=big_&~up_&~cl_&(gap<.05)&(fac>-.2)&(ce[:,1]<.85)&(ce[:,1]>.70)&(fc>np.where(rgt,-55,-57))&(fc<50)   # лоскуты под третьей пластиной
fv=cyl(P[I.ravel()])[0].reshape(-1,3); lo_&=(fv.max(1)<68)&(fv.min(1)>-66)   # не заходить на передний и задний щитки
# торцы и зазоры: сосед пластины по двум вершинам — к той же пластине
key=lambda v:tuple(np.round(P[v]*1e4).astype(int))
for it in range(2):
    es={}
    for nmk,mk in (('u',up_),('l',lo_)):
        for t in np.where(mk)[0]:
            k=[key(v) for v in I[t]]
            for a in range(3): es[frozenset((k[a],k[(a+1)%3]))]=nmk
    ad=[]
    for t in np.where(big_&~up_&~lo_&~cl_&(np.abs(fc)<72)&wall)[0]:
        k=[key(v) for v in I[t]]
        for a in range(3):
            g_=es.get(frozenset((k[a],k[(a+1)%3])))
            if g_: ad.append((t,g_)); break
    for t,g_ in ad: (up_ if g_=='u' else lo_)[t]=True
def wrap(tr,S,kind):
    global P,uvF,uvS,uvB,vs
    u=np.unique(I[tr]); mp={v:len(P)+i for i,v in enumerate(u)}; I[tr]=np.vectorize(mp.get)(I[tr]); f_,_r=cyl(P[u])
    if kind=='c': q=np.column_stack([1376+np.clip((f_+60)*.2,-6,8),870+np.clip((.69-P[u,1])*300,0,20)])
    else:
        S_=np.array(S,float); q=RBFInterpolator(np.column_stack([np.radians(S_[:,0])*.2,S_[:,1]]),S_[:,2:],kernel='thin_plate_spline',degree=1,smoothing=2e-5)(np.column_stack([np.radians(f_)*.2,P[u,1]]))
        if kind=='u': q[:,1]=np.minimum(q[:,1],833-.55*np.abs(q[:,0]-1283))   # торцы под третьей пластиной — её же кромкой
        if kind=='l': q[:,1]=np.maximum(q[:,1],800); q[:,0]=np.clip(q[:,0],1188,1384)
    P=np.vstack([P,P[u]]); uvF=np.vstack([uvF,uvF[u]]); uvB=np.vstack([uvB,uvB[u]]); uvS=np.vstack([uvS,q+[X0['n'],0]]); vs=np.concatenate([vs,np.ones(len(u))])
vs=np.minimum(vs*200/255,200/255); wrap(up_&~rgt,SU,'u'); wrap(up_&rgt,SUr,'u'); wrap(lo_&~rgt,SD,'l'); wrap(lo_&rgt,SDr,'l'); wrap(cl_,None,'c'); print('skirt tris',up_.sum(),lo_.sum(),cl_.sum(),'verts',len(P))
b64=lambda a:base64.b64encode(a.tobytes()).decode(); q16=lambda a,s:np.clip(np.round(a*s),0,65535).astype(np.uint16)
uv=np.column_stack([uvF/[W,H],uvS/[W,H],uvB/[W,H]]); e=dict(np.load('work/ext.npz')); e['idx']=np.concatenate([e['idx']]+[q+len(e['pos']) for q in RM['idx']]); e['pos']=np.concatenate([e['pos']]+RM['pos']); e['pc']=np.concatenate([e['pc']]+RM['pc']); e['ln']=np.concatenate([e['ln']]+RM['ln']); e['uv']=np.vstack([e['uv'],np.zeros((len(e['pos'])-len(e['uv']),4))])
json.dump({'pos':b64(np.round(P*1e4).astype(np.int16)),'idx':b64(I.astype(np.uint16)),'pc':b64(PC),'uv':b64(q16(np.clip(uv,0,1),65535)),'vs':b64((vs*255).astype(np.uint8)),'brg':b64(np.load('work/brg3.npy')),
 'epos':b64(np.round(e['pos']*1e4).astype(np.int16)),'eidx':b64(e['idx'].astype(np.uint16)),'epc':b64(e['pc'].astype(np.uint8)),'euv':b64(np.round(np.clip(e['uv'],0,3.2)*1e4).astype(np.int16)),'eln':b64((e['ln']*255).astype(np.uint8)),'img':'data:image/jpeg;base64,'+base64.b64encode(open('work/atlas.jpg','rb').read()).decode()},open('armor.json','w'),separators=(',',':'))
