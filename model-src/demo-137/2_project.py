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
br[(br==1)&(Bm[:,0]>.150)&(y>1.24)]=7   # плечо под наплечником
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
    C=np.tile((EL+(TG-.0005)*ax)*S_,(nR,1)); C2=C-.004*A_; ring(C,D,np.maximum(radii(m3,C2,D,.03,.078,True,1.0),radii(ml,C,D,.03,.09,True,1.0)+.001),-A_,3)
D=np.stack([np.sin(a_),0*a_,np.cos(a_)],1); r=np.full(nR,.112)
for _ in range(3):
    C=np.tile([0,1.45,.02],(nR,1)).astype(float); C[:,1]=cyh(.02+r*D[:,2])-.002; r=radii(m1,C,D,.035,.120,True,1.5)
RC=r*1.0; ring(np.column_stack([0*a_,C[:,1],0*a_+.02]),D,r+.002,np.array([0,-1.,0]),6)
_c=P[I].mean(1); n0=len(I); recut((PC==2)&(_c[:,1]>.6),lambda p:.652-p[1],15); PC[PC==15]=10
# 29.12 (137): пятая часть — наплечники (код 13: купол с шипами и пластины рукава). Граница — по кромке наплечника, отдельно спереди и сзади: (|x|, y)
PF=[(.119,1.505),(.113,1.445),(.094,1.405),(.100,1.373),(.130,1.347),(.152,1.335),(.183,1.300),(.183,1.10),(.60,1.10),(.60,1.70),(.119,1.70)]
PB=[(.122,1.505),(.121,1.45),(.112,1.405),(.117,1.349),(.150,1.343),(.183,1.314),(.183,1.10),(.60,1.10),(.60,1.70),(.122,1.70)]
_pf,_pb=[np.array(q,np.float32)*1000 for q in (PF,PB)]
sdp=lambda p:cv2.pointPolygonTest(_pf if p[2]>0 else _pb,(float(abs(p[0])*1000),float(p[1]*1000)),True)/1000
def subdiv(sel):   # мельче у границы, чтобы срез шёл по кривой
    global P,I,PC
    L=list(P); mp={}; ni=[]; nc=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in mp: mp[k]=len(L); L.append((P[a]+P[b])/2)
        return mp[k]
    for t in np.where(sel)[0]:
        a,b,c=I[t]; x,y,z=mid(a,b),mid(b,c),mid(c,a); ni+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]; nc+=[PC[t]]*4
    P=np.array(L); I=np.vstack([I[~sel],ni]); PC=np.concatenate([PC[~sel],np.array(nc,PC.dtype)])
near=lambda:np.isin(PC,[1,5])&(P[I,1].max(1)>1.15)
def cross():
    v=np.array([[sdp(P[j]) for j in t] if n else [1,1,1] for t,n in zip(I,near())]); e=np.linalg.norm(P[I[:,0]]-P[I[:,1]],axis=1); return (v.min(1)<0)&(v.max(1)>0)&(e>.012)
for _ in range(2): subdiv(cross())
_c=P[I].mean(1); recut(np.isin(PC,[1])&(P[I,1].max(1)>1.15),lambda p:-sdp(p),13)   # f>0 остаётся кирасе, остальное — наплечник
# мелкие обрывки у шеи — убрать
_i=np.where(PC==13)[0]; _,_w=np.unique(np.round(P*1e4).astype(int),axis=0,return_inverse=True); _w=_w.ravel(); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_e=np.vstack([_w[I[_i][:,[0,1]]],_w[I[_i][:,[1,2]]]]); _n,_l=connected_components(coo_matrix((np.ones(len(_e)),(_e[:,0],_e[:,1])),shape=(len(P),)*2),directed=False); _t=_l[_w[I[_i][:,0]]]; _ar=np.linalg.norm(np.cross(P[I[_i,1]]-P[I[_i,0]],P[I[_i,2]]-P[I[_i,0]]),axis=1)/2; _s=np.bincount(_t,_ar,_n); _m=(_s[_t]<.0012)&(P[I[_i]].mean(1)[:,1]>1.42); PC[_i[_m]]=25; print('обрывков',_m.sum())
# щитки рукава: срез по нарисованным кромкам — уголок снаружи, ступеньки по бокам; со стороны тела рука открыта. (угол вокруг руки: 0 — наружу, + вперёд; высота от локтя)
LC=np.array([(-180,.225),(-126,.222),(-98,.212),(-93,.190),(-89,.110),(-86,.103),(-79,.100),(7,.073),(80,.100),(86,.103),(90,.110),(94,.190),(99,.212),(126,.222),(180,.225)])
def aph(p):
    q=np.array([abs(p[0]),p[1],p[2]])-EL; t=q@ax; q=q-t*ax; return np.degrees(np.arctan2(q@e2,q@e1)),t,np.linalg.norm(q)
def lame(p): f_,t,_r=aph(p); return t-float(np.interp(f_,LC[:,0],LC[:,1]))
def slv(): c=P[I].mean(1); a=np.array([aph(p) if k==13 else (0,9,9) for p,k in zip(c,PC)]); return (PC==13)&(a[:,1]<.25)&(a[:,2]<.135)
for _ in range(2):
    m_=slv(); v=np.array([[lame(P[j]) for j in t] if k else [1,1,1] for t,k in zip(I,m_)]); e=np.linalg.norm(P[I[:,0]]-P[I[:,1]],axis=1); subdiv((v.min(1)<.004)&(v.max(1)>-.004)&(e>.008)&m_)
recut(slv(),lame,5)
# швы под копию нижнего щитка (третий щиток)
_z=lambda: slv()&np.array([lame(p)<.06 for p in P[I].mean(1)])
for f_ in (lambda p:86-abs(aph(p)[0]),lambda p:.046-lame(p)): recut(_z(),f_,13)
_c=P[I].mean(1); PC[(PC==9)&(np.abs(_c[:,0])>.04)]=25   # верх ворота со стороны наплечника
print('наплечники',(PC==13).sum(),'кираса',(PC==1).sum())
# --- плечевая накладка кирасы с проймой: видна, когда наплечников нет
XE={'pos':[],'idx':[],'pc':[],'ln':[],'uv':[]}
def grid(G,E,code,UVE,flip=False,wrapc=True):   # G: ряды×столбцы×3 (по кругу), UVE — то же ×4
    n,m=G.shape[:2]; G=np.concatenate([G,G[:,:1]],1) if wrapc else G; M=G.shape[1]; o=sum(len(p) for p in XE['pos']); XE['pos'].append(G.reshape(-1,3)); E=np.asarray(E,float); XE['ln'].append(np.repeat(E,M) if E.ndim==1 else np.concatenate([E,E[:,:1]],1).ravel()); XE['uv'].append(UVE.reshape(-1,4)); q=[]
    for i in range(n-1):
        for j in range(M-1): a,b,c,e=i*M+j,i*M+j+1,(i+1)*M+j,(i+1)*M+j+1; q+=[[a,b,c],[b,e,c]] if not flip else [[a,c,b],[b,c,e]]
    XE['idx'].append(np.array(q)+o); XE['pc'].append(np.full(len(q),code))
tb=sub(st('spine','clavicle','shoulder','breast','neck')); O_=np.array([.075,1.325,-.005]); nC=56; al=np.arange(nC)/nC*2*np.pi   # угол вокруг оси руки: 0 — верх, + вперёд
KB=np.array([(0,.073,1.50,.0),(40,.073,1.455,.08),(75,.080,1.375,.12),(105,.118,1.325,.12),(140,.160,1.262,.085),(180,.170,1.205,.0),(220,.160,1.262,-.085),(255,.128,1.325,-.115),(285,.090,1.375,-.12),(320,.075,1.45,-.09)])
from scipy.interpolate import CubicSpline
kp_=CubicSpline(np.radians(np.append(KB[:,0],360)),np.vstack([KB[:,1:],KB[:1,1:]]),bc_type='periodic')
bodyall=trimesh.Trimesh(B,BI,process=False); XA=.166; cA=np.array([XA,1.345,.0])
D=np.stack([0*al,np.cos(al),np.sin(al)],1); rA=cast(bodyall,np.tile(cA,(nC,1)),D,False); print('пройма r',rA[::7].round(3)); rA=np.where(np.isnan(rA),.09,np.clip(rA,.05,.115)); rA=gaussian_filter1d(rA,2.0,mode='wrap')+.010
xa=XA-.012*np.clip(-np.cos(al),0,1); loop=np.column_stack([xa,cA[1]+rA*np.cos(al),cA[2]+rA*np.sin(al)])
KD=[]; PLT=[]
for sg in (1,-1):
    S_=np.array([sg,1,1]); sh_=trimesh.Trimesh(P*S_,I[PC==1],process=False)
    dl=loop-O_; db=kp_(al)-O_; ss=np.array([0,.12,.28,.45,.62,.78,.9,.96,1.]); rl=np.linalg.norm(dl,axis=1); dl/=rl[:,None]; dbn=db/np.linalg.norm(db,axis=1)[:,None]
    Ds=dl[None]*(1-ss[:,None,None])+dbn[None]*ss[:,None,None]; Ds/=np.linalg.norm(Ds,axis=2)[...,None]; o_=np.tile(O_,(Ds.size//3,1))
    rs=cast(sh_,o_,Ds.reshape(-1,3),True).reshape(Ds.shape[:2]); rb=cast(tb,o_,Ds.reshape(-1,3),True).reshape(Ds.shape[:2]); rb=np.where(np.isnan(rb),.12,rb)
    base_=rl[None]*(1-ss[:,None])+(np.where(np.isnan(rs[-1]),rb[-1]+.012,rs[-1]))[None]*ss[:,None]
    r=np.maximum(base_,rb+.011*np.clip(ss*6,0,1)[:,None]); r[1:]=np.fmax(r[1:],np.where(np.isnan(rs[1:]),0,rs[1:]+.004)); r[0]=rl
    r=gaussian_filter(r,(.7,1.3),mode=('nearest','wrap')); r[1:]=np.fmax(r[1:],np.where(np.isnan(rs[1:]),0,rs[1:]+.0025)); r[0]=rl
    for k_,h_ in ((-1,.0006),(-2,.0012),(-3,.0022)): r[k_]=np.where(np.isnan(rs[k_]),r[k_],rs[k_]+h_)   # край накладки лежит на металле — без щели
    G=O_+Ds*r[...,None]; w_=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(G,axis=0),axis=2).mean(1))])
    KD.append((Ds,ss)); ed=G[-1]-Ds[-1]*.006; rim0=G[0]+np.array([.006,0,0]); inn=loop+np.array([.002,0,0])-D*.007   # кромка вниз к груди; валик проймы
    G=np.concatenate([inn[None],rim0[None],(G[0]+D*.003)[None],G,ed[None]]); E=[1,1,1]+[.9]+[0]*(len(ss)-3)+[1,1]+[1]
    PLT.append((G[2:-1]*S_,sg)); G=G*S_
    _g=G[:4]; jj=np.arange(nC+1)/nC; UVE=np.stack([np.broadcast_to(jj*4*.14,(4,nC+1)),np.zeros((4,nC+1)),np.zeros((4,nC+1)),np.ones((4,nC+1))],-1); grid(_g,[0]*4,9,UVE,flip=(sg>0))   # подкладка проймы
# металл кирасы под накладкой — деталь 17: виден, только когда надеты и кираса, и наплечники
from scipy.spatial import cKDTree
_D,_s=KD[0]; tt=np.linspace(0,1,41); F_=np.stack([[np.interp(tt,_s,_D[:,c_,k]) for k in range(3)] for c_ in range(nC)]); F_=np.concatenate([F_,(F_+np.roll(F_,-1,0))/2]); F_=F_.transpose(0,2,1).reshape(-1,3); F_/=np.linalg.norm(F_,axis=1)[:,None]; SV=np.tile(tt,2*nC); kd=cKDTree(F_)
def cov(p):   # >0 — остаётся кирасе
    if p[1]<1.14: return .1
    q=np.array([abs(p[0]),p[1],p[2]])-O_; d_,k=kd.query(q/np.linalg.norm(q),k=4); w=1/(d_+1e-3); return float((SV[k]*w).sum()/w.sum())-.80
for _ in range(2):
    v=np.array([[cov(P[j]) for j in t] if pc_==1 and P[t,1].max()>1.14 else [1,1,1] for t,pc_ in zip(I,PC)]); e=np.linalg.norm(P[I[:,0]]-P[I[:,1]],axis=1); subdiv((v.min(1)<0)&(v.max(1)>0)&(e>.010))
recut((PC==1)&(P[I,1].max(1)>1.14),cov,17)
# --- ремни: петля через плечо и под противоположную руку, спереди и сзади крест; натянуты (выпуклый контур тела)
from scipy.spatial import ConvexHull
TB=B[st('spine','clavicle','shoulder','breast','pelvis')]; WD=.034
BK=[]
for sg in (1,-1):
    a_s,b_s=np.array([sg*.128,1.46,0]),np.array([-sg*.165,1.205,0]); t_=(a_s-b_s)/np.linalg.norm(a_s-b_s); w=np.cross(t_,[0,0,1.]); c0=(a_s+b_s)/2; q=TB-c0; s_=np.abs(q@w)<WD/2+.004; q=q[s_&(np.abs(TB[:,0])<.185)]; h=np.column_stack([q@t_,q[:,2]]); h=h[ConvexHull(h).vertices]
    h=np.vstack([h,h[:1]]); L_=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))]); nS=96; u=np.arange(nS)/nS*L_[-1]; c=np.column_stack([np.interp(u,L_,h[:,k]) for k in (0,1)]); c=gaussian_filter1d(c,1.2,axis=0,mode='wrap')
    tn=np.roll(c,-1,0)-np.roll(c,1,0); tn/=np.linalg.norm(tn,axis=1)[:,None]; nn=np.column_stack([tn[:,1],-tn[:,0]]); nn*=np.sign((nn*(c-c.mean(0))).sum(1))[:,None]
    pt=c0+c[:,:1]*t_+c[:,1:]*np.array([0,0,1.]); N3=nn[:,:1]*t_+nn[:,1:]*np.array([0,0,1.]); lift_=(.0065 if sg<0 else .002)*1.0; lift_=np.where(True,.003+(lift_-.002)*np.clip(1-(np.abs(pt[:,0])-.035)/.035,0,1),0)
    pt=pt+N3*(lift_+.002)[:,None]; TH=.004; rows=[pt-w*WD/2,pt-w*WD/2+N3*TH,pt-w*(WD/2-.002)+N3*(TH+.0008),pt+w*(WD/2-.002)+N3*(TH+.0008),pt+w*WD/2+N3*TH,pt+w*WD/2]
    G=np.stack(rows); jj=np.arange(nS+1)/nS*L_[-1]; vv=np.array([0,0,.002,WD-.002,WD,WD]); UVE=np.stack([np.broadcast_to(jj*round(L_[-1]/.14)*.14/L_[-1],(6,nS+1)),np.broadcast_to(vv[:,None],(6,nS+1)),np.broadcast_to(jj,(6,nS+1)),np.broadcast_to(vv[:,None],(6,nS+1))],-1)
    tst=np.cross(tn[:,:1]*t_+tn[:,1:]*np.array([0,0,1.]),w); grid(G,[0]*6,11,UVE,flip=(tst*N3).sum()<0); T3=tn[:,:1]*t_+tn[:,1:]*np.array([0,0,1.])
    BK.append((pt,N3,T3,w,TH)); print('ремень',sg,'длина',round(L_[-1],2))
# ворот кирасы по бокам (в модели его закрывали наплечники): трубка от кромки до накладки, спереди и сзади — под металлом
_g=[]; yb=np.array([0,.25,.5,.75,1.])
D=np.stack([np.sin(a_),0*a_,np.cos(a_)],1); top_=np.column_stack([0*a_,cyh(.02+RC*D[:,2])-.002,0*a_+.02]); si=np.abs(np.sin(a_))**2
for u in yb: _g.append(top_+D*(RC-.001-.004*(1-si)*np.sign(u)+.016*u*u*si)[:,None]-np.array([0,.062,0])*u)
G=np.array(_g); n_=len(G); jj=np.arange(nR+1)/nR; UVE=np.stack([np.broadcast_to(jj*3*.14,(n_,nR+1)),np.broadcast_to((yb*.062)[:,None],(n_,nR+1)),np.broadcast_to(jj*10*.065,(n_,nR+1)),np.broadcast_to((yb*.062)[:,None],(n_,nR+1))],-1); grid(G,[0]*5,10,UVE,flip=True)

# линия пояса: выше — новый рисунок
from scipy.optimize import fsolve
_ft=RBFInterpolator(np.array(F['t'],float)[:,:2],np.array(F['t'],float)[:,2:],kernel='thin_plate_spline',degree=1,smoothing=2e-5); inv=lambda L:np.array([fsolve(lambda q:_ft([q])[0]-np.array(t_),(.0013*t_[0]+.001,1.08)) for t_ in L]); wl=inv(((0,618),(40,603),(58,588),(90,578),(118,570))); wb=inv(((0,583),(40,582),(60,573),(118,573))); print('пояс',wl.round(3).tolist(),wb.round(3).tolist())
wy=lambda p:float(np.interp(abs(p[0]),wl[:,0],wl[:,1])) if p[2]>0 else float(np.interp(abs(p[0]),wb[:,0],wb[:,1]))
_v=np.array([[P[j][1]-wy(P[j]) for j in t] if c_==1 and .98<P[t,1].mean()<1.2 else [1,1,1] for t,c_ in zip(I,PC)]); subdiv((_v.min(1)<0)&(_v.max(1)>0)&(np.linalg.norm(P[I[:,0]]-P[I[:,1]],axis=1)>.015))
recut((PC==1)&(P[I,1].max(1)>1.0),lambda p:wy(p)-p[1],21); _c=P[I].mean(1); PC[(PC==1)&(_c[:,1]>1.2)]=21

# третий щиток: сдвиг второго вниз по руке, чуть уже
def third(Q): q=np.asarray(Q)-EL; t=(q@ax)[...,None]; return EL+(t-.037)*ax+(q-t*ax)*.945
# юбка: передняя и задняя пластины по контуру рисунка; лохмотья ткани и всё лишнее ниже пояса — убрать (|x|: слева отрицательные)
KF=[(-.20,1.037),(-.137,1.037),(-.103,1.022),(-.100,1.0),(-.084,.985),(-.099,.900),(-.119,.888),(-.119,.800),(-.099,.790),(-.0975,.770),(-.0935,.737),(0,.6845),(.0935,.737),(.0965,.765),(.0985,.80),(.0945,.84),(.0875,.90),(.084,.930),(.113,.962),(.114,.972),(.103,1.022),(.137,1.037),(.20,1.037),(.20,1.3),(-.20,1.3)]
KB_=[(.095,1.0),(.0975,.960),(.1035,.900),(.1075,.862),(.1030,.834),(.0915,.803),(.0760,.776),(.0560,.758),(.0300,.747),(0,.738)]
KB2=[(-.20,1.037),(-.137,1.037),(-.10,1.022)]+[(-x,y) for x,y in KB_]+[(x,y) for x,y in KB_[::-1][1:]]+[(.10,1.022),(.137,1.037),(.20,1.037),(.20,1.3),(-.20,1.3)]
_kf,_kb=[np.array(q,np.float32)*1000 for q in (KF,KB2)]
def skp(p): return cv2.pointPolygonTest(_kf if p[2]>.01 else _kb,(float(p[0]*1000),float(p[1]*1000)),True)/1000
for _ in range(3):
    m_=(PC==1)&(P[I,1].min(1)<1.045); v=np.array([[skp(P[j]) for j in t] if k else [1,1,1] for t,k in zip(I,m_)]); e=np.max([np.linalg.norm(P[I[:,a]]-P[I[:,(a+1)%3]],axis=1) for a in range(3)],0); subdiv((v.min(1)<0)&(v.max(1)>0)&(e>.012)&m_)
recut((PC==1)&(P[I,1].min(1)<1.045),skp,25)
_c=P[I].mean(1); PC[(PC==1)&(_c[:,1]<1.02)&(np.abs(_c[:,2]-.01)<.045)&(np.abs(_c[:,0])<.125)]=25
for s_ in (1,-1):   # внутренние слои — целиком закрытые наружным
    _c=P[I].mean(1); k_=np.where((PC==1)&(_c[:,1]<1.02)&((_c[:,2]-.01)*s_>0))[0]; m_=trimesh.Trimesh(P,I[(PC==1)&(P[I,1].min(1)<1.05)],process=False); hid=np.ones(len(k_),bool)
    for w_ in ((1/3,)*3,(.9,.05,.05),(.05,.9,.05),(.05,.05,.9)): O=np.einsum('k,ikj->ij',np.array(w_),P[I[k_]])+[0,0,s_*.0025]; hid&=m_.ray.intersects_any(O,np.tile([0,0,float(s_)],(len(O),1)))
    PC[k_[hid]]=25; print('юбка: внутренний слой',hid.sum())


# мелкие обрывки
_i=np.where((PC==1)&(P[I].mean(1)[:,1]<1.03))[0]; _u,_w=np.unique(np.round(P*1e4).astype(int),axis=0,return_inverse=True); _w=_w.ravel(); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_t=_w[I[_i]]; _ed=np.vstack([_t[:,[0,1]],_t[:,[1,2]]]); _n,_l=connected_components(coo_matrix((np.ones(len(_ed)),(_ed[:,0],_ed[:,1])),shape=(len(_u),)*2),directed=False); _ar=np.linalg.norm(np.cross(P[I[_i,1]]-P[I[_i,0]],P[I[_i,2]]-P[I[_i,0]]),axis=1)/2; _s=np.bincount(_l[_t[:,0]],_ar,_n); _m=_s[_l[_t[:,0]]]<.0006; PC[_i[_m]]=25; print('юбка: обрывков',_m.sum())
# правый край передней пластины в модели ступенькой — выровнять по плавной поверхности
_c=P[I].mean(1); k_=np.where((PC==1)&(_c[:,1]<.90)&(_c[:,2]>.03)&(_c[:,0]>.015)&(_c[:,0]<.105))[0]; m_=trimesh.Trimesh(P,I[k_],process=False); gx,gy=np.meshgrid(np.linspace(.02,.093,30),np.linspace(.70,.89,50)); O=np.column_stack([gx.ravel(),gy.ravel(),np.full(gx.size,1.)]); z=1-cast(m_,O,np.tile([0,0,-1.],(len(O),1)),False); ok=~np.isnan(z)
fx=lambda p:np.column_stack([np.ones(len(p)),p[:,0]*10,p[:,1]*10-8,(p[:,0]*10)**2,(p[:,1]*10-8)**2,(p[:,0]*10)*(p[:,1]*10-8),(p[:,0]*10)**3]); A_=fx(O[ok]); w=np.ones(ok.sum())
for _ in range(8): cf=np.linalg.lstsq(A_*w[:,None],z[ok]*w,rcond=None)[0]; rs_=z[ok]-A_@cf; w=np.where(rs_>0,1.,.3)
u=np.unique(I[k_]); t=np.clip((P[u,0]-.045)/.02,0,1)*np.clip((.89-P[u,1])/.03,0,1); P[u,2]=P[u,2]*(1-t)+(fx(P[u])@cf)*t; print('юбка: край выровнен, вершин',(t>0).sum())
# лоскуты позади передней и задней пластин (торцы, загибы) — убрать
for s_ in (1,-1):
    _c=P[I].mean(1); k_=np.where((PC==1)&(_c[:,1]<(.96 if s_>0 else .985))&((_c[:,2]-.01)*s_>0)&(np.abs(_c[:,0])<.118))[0]; m_=trimesh.Trimesh(P,I[k_],process=False); O=np.column_stack([_c[k_][:,:2],np.full(len(k_),s_*1.)]); z=1-cast(m_,O,np.tile([0,0,-float(s_)],(len(O),1)),False)
    nn=np.cross(P[I[k_,1]]-P[I[k_,0]],P[I[k_,2]]-P[I[k_,0]]); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-12; bad=(z-_c[k_][:,2]*s_>.006)|((nn[:,2]*s_<.12)&(s_<0)); PC[k_[bad]]=25; print('юбка: позади',bad.sum(),'из',len(k_))
# поножи: выше нарисованной кромки верхнего щитка спереди — срезать, там новые щитки
_LA=np.array([(.04,.590),(.07,.580),(.08,.577),(.10,.577),(.11,.580),(.12,.586),(.13,.597),(.14,.613),(.148,.630),(.16,.617),(.17,.607),(.18,.601),(.20,.600),(.23,.600)])
def gcut(p):
    t=(p[1]-HP[1])/(KN[1]-HP[1]); c=HP+(KN-HP)*t; f_=np.arctan2(abs(p[0])-c[0],p[2]-c[2]); return max(np.interp(abs(p[0]),_LA[:,0],_LA[:,1])+.007-p[1],(abs(f_)-1.70)*.09)
for _ in range(2):
    m_=(PC==2)&(P[I,1].max(1)>.57); v=np.array([[gcut(P[j]) for j in t] if k else [1,1,1] for t,k in zip(I,m_)]); e=np.max([np.linalg.norm(P[I[:,a]]-P[I[:,(a+1)%3]],axis=1) for a in range(3)],0); subdiv((v.min(1)<0)&(v.max(1)>0)&(e>.012)&m_)
recut((PC==2)&(P[I,1].max(1)>.57),gcut,25); print('поножи: срезано',(PC==25).sum())
# наручи: верх — по нарисованной дуге налокотника (угол вокруг руки → высота от локтя); выше — рука, туда садятся щитки наплечников
GC=np.array([(-180,.037),(-160,.034),(-140,.035),(-120,.044),(-100,.052),(-80,.056),(-60,.054),(-40,.0495),(-20,.0435),(0,.0385),(15,.0385),(30,.040),(45,.042),(57,.044),(80,.0485),(95,.0495),(120,.044),(140,.039),(160,.037),(180,.037)])
def ncut(p): f_,t,_r=aph(p); return float(np.interp(f_,GC[:,0],GC[:,1]))-t
nm_=lambda: (PC==3)&(np.array([aph(p)[1] for p in P[I].mean(1)])>.0)
for _ in range(2):
    m_=nm_(); v=np.array([[ncut(P[j]) for j in t] if k else [1,1,1] for t,k in zip(I,m_)]); e=np.max([np.linalg.norm(P[I[:,a]]-P[I[:,(a+1)%3]],axis=1) for a in range(3)],0); subdiv((v.min(1)<0)&(v.max(1)>0)&(e>.010)&m_)
recut(nm_(),ncut,25); PC[(PC==5)|(PC==7)]=25; print('наручи: срезано')

# кромка щитков
for sg in (1,-1):
    S_=np.array([sg,1,1]); k_=(LC[:,0]>=-79)&(LC[:,0]<=80); L_=LC[k_]*[1,1]; sc=np.column_stack([L_[:,0]/57.3*.075,L_[:,1]]); d_=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(sc,axis=0),axis=1))]); u=np.linspace(0,d_[-1],90); ff=np.radians(np.interp(u,d_,L_[:,0])); tt=np.interp(u,d_,L_[:,1])
    D=(np.cos(ff)[:,None]*e1+np.sin(ff)[:,None]*e2); C=EL+(tt+.003)[:,None]*ax; ms=trimesh.Trimesh(P*S_,I[PC==13],process=False); r_=.14-cast(ms,C+.14*D,-D,False); ok=~np.isnan(r_)&(r_>.04); r_=np.interp(u,u[ok],r_[ok]); from scipy.ndimage import median_filter as _mf; r_=_mf(r_,5); from scipy.ndimage import maximum_filter1d as _mx; r_=gaussian_filter1d(_mx(r_,9),2.5)
    C=EL+tt[:,None]*ax+D*(r_+.0008)[:,None]; T_=np.gradient(C,axis=0); T_/=np.linalg.norm(T_,axis=1)[:,None]; N_=D-(D*T_).sum(1)[:,None]*T_; N_/=np.linalg.norm(N_,axis=1)[:,None]; B_=np.cross(T_,N_); rr=.0021
    G=np.stack([C+rr*(np.cos(a)*N_+np.sin(a)*B_) for a in np.arange(7)/6*2*np.pi])*S_; grid(G,[1]*7,5,np.concatenate([np.zeros(G.shape[:2]+(3,)),np.ones(G.shape[:2]+(1,))],-1),flip=(sg>0),wrapc=False); print('щитки: кромка, попаданий',ok.sum())
    Q_=third(G*S_)*S_; grid(Q_,[1]*7,5,np.concatenate([np.zeros(G.shape[:2]+(3,)),np.ones(G.shape[:2]+(1,))],-1),flip=(sg>0),wrapc=False)
# ремешок вокруг руки на уровне второго щитка: по руке, концы — под щиток
nA=72; fa=(np.arange(nA)/nA*360-180); fr=np.radians(fa); TA=.131; WA=.022; TH=.0036
for sg in (1,-1):
    S_=np.array([sg,1,1]); D=np.cos(fr)[:,None]*e1+np.sin(fr)[:,None]*e2; bm=trimesh.Trimesh(B*S_,BI,process=False); lm=trimesh.Trimesh(P*S_,I[PC==13],process=False)
    ra=np.nanmax([cast(bm,np.tile(EL+(TA+k*WA/2)*ax,(nA,1)),D,False) for k in (-1,0,1)],0)+.0015; rl=np.nanmin([cast(lm,np.tile(EL+(TA+k*WA/2)*ax,(nA,1)),D,False) for k in (-1,0,1)],0)
    in_=np.abs(fa)<96; ok=~np.isnan(rl)&(np.abs(fa)<86); r_=np.where(in_,np.maximum(ra,np.interp(fa,fa[ok],rl[ok])-TH-.004),ra); r_=np.maximum(gaussian_filter1d(r_,1.6,mode='wrap'),ra); print('ремешок руки',(ra[::9]*1e3).round(),(r_[::9]*1e3).round())
    rows=[(-.5,0),(-.5,1),(-.41,1.2),(.41,1.2),(.5,1),(.5,0)]; G=np.stack([EL+(TA+a*WA)*ax+D*(r_+h*TH)[:,None] for a,h in rows])*S_; jj=np.arange(nA+1)/nA*.42
    UVE=np.stack([np.stack([jj,0*jj+a*WA,0*jj,0*jj+(a+.5)*.034],-1) for a,_ in rows]); T_=np.roll(G[2],-1,0)-G[2]; grid(G,[0]*6,14,UVE,flip=(np.cross(T_,G[3]-G[2])*(D*S_)).sum()<0)

# пояс под кромкой ворота (когда шлем снят): закрывает неровный верх металла, кромка ложится на него
_D=np.stack([np.sin(a_),0*a_,np.cos(a_)],1); _t=np.column_stack([0*a_,cyh(.02+RC*_D[:,2])-.002,0*a_+.02]); _m=np.max([radii(m1,_t-[0,d,0],_D,.035,.125,True,1.0) for d in (.004,.008,.012)],0); RB=RC+np.clip(_m-RC,0,.010); print('ворот: сдвиг кромки, мм',((RB-RC)[::6]*1e3).round(1))
G=np.array([_t+_D*(RB+a)[:,None]-[0,d,0] for d,a in ((0,-.003),(.0005,.0012),(.013,.0014),(.0145,-.004))]); jj=np.arange(nR+1)/nR; UVE=np.stack([np.stack([jj*.42,0*jj+d,0*jj,0*jj+.03],-1) for d in (0,.001,.013,.015)]); grid(G,[0]*4,6,UVE,flip=True)
k_=[i for i,c in enumerate(RM['pc']) if c[0]==6]; assert len(k_)==1; q=RM['pos'][k_[0]].reshape(5,nR,3); q+=(_D*(RB-RC+.0012)[:,None])[None]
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
ce=P[I].mean(1); new=np.isin(PC,[1,13,17,21,25])&~((ce[:,1]>1.36)|((np.abs(ce[:,0])>.195)&(ce[:,1]>1.215)))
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
PC[up_|lo_|cl_]=25; vs=np.minimum(vs*200/255,200/255); print('skirt tris',up_.sum(),lo_.sum(),cl_.sum(),'verts',len(P))
# --- 29.12 (137): верх кирасы — рисунок source/cuirass_three_views.jpg (спереди, сбоку, сзади), выше линии пояса; по парам одинаковых точек «прежний рисунок → новый»
TP=lambda A_,B_,s=.5:RBFInterpolator(np.array(A_,float),np.array(B_,float),kernel='thin_plate_spline',degree=1,smoothing=s)
O2N=[(0,398,0,500),(43,371,68,465),(83,354,130,433),(0,463,0,597),(33,437,45,562),(60,447,90,573),(83,484,130,629),(118,520,188,682),(96,385,153,478),(115,447,177,570),(65,470,100,611),(40,600,60,805),(98,500,155,656),(78,580,125,772),(118,570,184,752),(58,588,90,783),(0,618,0,830),(0,350,0,422),(0,328,0,392),(0,302,0,376),(48,312,65,372),(48,342,75,403)]
B2N=[(0,583,0,768),(40,582,50,757),(60,573,90,755),(118,573,182,752),(120,525,187,680),(78,487,125,640),(40,455,62,601),(18,441,28,583),(0,441,0,574),(0,417,0,538),(0,520,0,672),(20,373,30,457),(78,345,133,414),(0,385,0,482),(0,290,0,322),(50,290,85,318),(0,250,0,280),(45,252,88,288),(115,450,185,590)]
o2n=TP([q[:2] for q in O2N],[q[2:] for q in O2N]); b2n=TP([q[:2] for q in B2N],[q[2:] for q in B2N])
xf=[(.166,1.45,197,365),(.166,1.41,198,420),(.166,1.37,199,490),(.164,1.33,204,545),(.160,1.295,215,592),(.135,1.47,165,350),(.105,1.49,130,335),(.078,1.50,108,328),(.105,1.43,135,378),(.170,1.24,193,640)]
FT=tps(F['t'])
def fit(px,y0,ycut):
    gx,gy=np.meshgrid(np.linspace(0,.17,18),np.linspace(1.04,y0,40)); gm=np.column_stack([gx.ravel(),gy.ravel()]); go=FT(gm); k_=(go[:,0]<92)&(go[:,1]>ycut)&~((go[:,0]>78)&(go[:,1]<352)); gm,go=gm[k_],go[k_]; gn=px(go); j=np.linspace(0,len(gm)-1,150).astype(int)
    return TP(np.vstack([gm[j],[q[:2] for q in xf]])*1000,np.vstack([gn[j],[q[2:] for q in xf]]),2.)
n_f=fit(o2n,1.49,300); n_b=fit(b2n,1.525,250)
S2N=[(1372,484,1160,632),(1390,455,1130,580),(1270,528,1290,683),(1195,492,1435,640),(1222,575,1405,752),(1282,572,1290,753),(1355,585,1200,770),(1390,590,1147,780),(1406,618,1115,818),(1250,498,1335,650),(1292,493,1270,650),(1260,552,1325,725),(1308,550,1260,725),(1350,505,1195,660),(1360,570,1186,766),(1392,480,1137,615),(1395,580,1135,795),(1268,473,1310,605),(1205,430,1420,560),(1340,450,1215,560),(1180,455,1458,590)]
s2n=TP([q[:2] for q in S2N],[q[2:] for q in S2N]); FS=tps(SN); gz,gy=np.meshgrid(np.linspace(-.12,.19,14),np.linspace(1.08,1.25,9)); gm=np.column_stack([gz.ravel(),gy.ravel()]); gn=s2n(FS(gm))
xs=[(0,1.456,1318,388),(.05,1.44,1272,408),(.085,1.38,1236,480),(.07,1.32,1253,542),(0,1.290,1315,576),(-.06,1.32,1374,542),(-.072,1.38,1395,480),(-.045,1.44,1366,412),(0,1.50,1315,325),(.06,1.48,1230,365),(.115,1.40,1180,440),(-.06,1.49,1390,335),(-.105,1.42,1440,440)]
n_s=TP(np.vstack([gm,[q[:2] for q in xs]])*1000,np.vstack([gn,[q[2:] for q in xs]]),2.)
nim=cv2.imread('source/cuirass_three_views.jpg').astype(np.float32); NG=.86; QS=.8; W0=at.shape[1]; HC=480
VW_={'f':(280,712,262,850,495,0),'s':(1075,1487,262,850,0,HC),'b':(1860,2296,262,850,2077,2*HC)}   # x0,x1,y0,y1, ось, строка в атласе
col=np.zeros((1449,352,3),np.float32)
for k,(x0,x1,y0,y1,_c0,row) in VW_.items():
    c=nim[y0:y1,x0:x1]; wh=(c.min(2)>205).astype(np.uint8); lb=cv2.connectedComponents(wh,connectivity=4)[1]; e_=set(np.unique(lb[0]))|set(np.unique(lb[:,0]))|set(np.unique(lb[:,-1]))
    if k=='s': e_.add(int(lb[482-y0,1315-x0]))
    bad=cv2.dilate(np.isin(lb,[v for v in e_ if v]).astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0; _,ij=distance_transform_edt(bad,return_indices=True); c=np.where(bad[...,None],c[ij[0],ij[1]],c)*NG
    c=cv2.resize(c.astype(np.float32),None,fx=QS,fy=QS,interpolation=cv2.INTER_AREA); col[row:row+c.shape[0],:c.shape[1]]=c; col[row:row+c.shape[0],c.shape[1]:]=c[:,-1:]
at=np.concatenate([at,col],1); W=at.shape[1]; cv2.imwrite('work/atlas.jpg',at,[cv2.IMWRITE_JPEG_QUALITY,90])
def put(k,x,y): x0,x1,y0,y1,_c0,row=VW_[k]; return np.column_stack([(np.clip(x,x0+1,x1-2)-x0)*QS+W0,(np.clip(y,y0+1,y1-2)-y0)*QS+row])
def front_uv(Q,sg):
    f=n_f(np.column_stack([np.abs(Q[:,0]),Q[:,1]])*1000); dx=np.maximum(f[:,0],0); return put('f',495+dx*sg,np.maximum(f[:,1],np.interp(dx,[0,45,80,102,118,140,200],[386,369,347,321,334,344,360])))
def back_uv(Q,sg):
    f=n_b(np.column_stack([np.abs(Q[:,0]),Q[:,1]])*1000); dx=np.maximum(f[:,0],0); return put('b',2077-dx*sg,np.maximum(f[:,1],np.interp(dx,[0,80,88,112,140,200],[285,290,327,334,344,360])))
def side_uv(Q): f=n_s(Q[:,[2,1]]*1000); return put('s',f[:,0],f[:,1])
tr=np.isin(PC,[17,21]); u=np.unique(I[tr]); mp={v:len(P)+i for i,v in enumerate(u)}; I[tr]=np.vectorize(mp.get)(I[tr]); Q=P[u]; sg_=np.where(Q[:,0]<0,-1.,1.)
P=np.vstack([P,Q]); uvF=np.vstack([uvF,front_uv(Q,sg_)]); uvS=np.vstack([uvS,side_uv(Q)]); uvB=np.vstack([uvB,back_uv(Q,sg_)]); vs=np.concatenate([vs,np.full(len(u),220/255)]); PC[PC==21]=1
# накладка с проймой — в той же сетке (деталь 29)
for G_,sg in PLT:
    n_,m_=G_.shape[:2]; o=len(P); Q=G_.reshape(-1,3); q=[]
    for i in range(n_-1):
        for j in range(m_): a,b,c,e_=i*m_+j,i*m_+(j+1)%m_,(i+1)*m_+j,(i+1)*m_+(j+1)%m_; q+=[[a,c,b],[b,c,e_]] if sg>0 else [[a,b,c],[b,e_,c]]
    s_1=np.full(len(Q),float(sg)); P=np.vstack([P,Q]); uvF=np.vstack([uvF,front_uv(Q,s_1)]); uvB=np.vstack([uvB,back_uv(Q,s_1)]); uvS=np.vstack([uvS,side_uv(Q)]); vs=np.concatenate([vs,np.full(len(Q),220/255)]); I=np.vstack([I,np.array(q)+o]); PC=np.concatenate([PC,np.full(len(q),29,PC.dtype)])
# третий щиток наплечника — копия второго с его рисунком (деталь 30, без наручей)
c_=P[I].mean(1); k_=np.array([k==13 and p[1]>.9 and aph(p)[1]<.2 and abs(aph(p)[0])<86.01 and lame(p)<.0461 for p,k in zip(c_,PC)]); T_=I[k_]; u=np.unique(T_); mp={v:len(P)+i for i,v in enumerate(u)}; Q=P[u]; S3=np.where(Q[:,:1]<0,-1.,1.)*[1,0,0]+[0,1,1]
P=np.vstack([P,third(Q*S3)*S3]); uvF=np.vstack([uvF,uvF[u]]); uvS=np.vstack([uvS,uvS[u]]); uvB=np.vstack([uvB,uvB[u]]); vs=np.concatenate([vs,vs[u]]); I=np.vstack([I,np.vectorize(mp.get)(T_)]); PC=np.concatenate([PC,np.full(len(T_),30,PC.dtype)]); print('третий щиток',len(T_))
print('новый рисунок: треугольников',tr.sum(),'накладка',(PC==29).sum())
# щитки рукава: только боковой рисунок — без границы между видами
c_=P[I].mean(1); k_=np.array([c in (5,13,30) and p[1]>.9 and p[1]<1.5 and (lambda f:abs(f[0])<108 and f[1]<.158+.022*min(1,abs(f[0]-6)/60) and f[2]<.14)(aph(p)) for p,c in zip(c_,PC)]); T_=I[k_]; u=np.unique(T_); mp={v:len(P)+i for i,v in enumerate(u)}
I[k_]=np.vectorize(mp.get)(T_); P=np.vstack([P,P[u]]); uvF=np.vstack([uvF,uvF[u]]); uvS=np.vstack([uvS,uvS[u]]); uvB=np.vstack([uvB,uvB[u]]); vs=np.concatenate([vs,np.ones(len(u))]); print('щитки: боковой рисунок',k_.sum())
# 29.12 (138): боковые щитки юбки — новые, по рисунку пользователя (source/cuirass_three_views.jpg, вид сбоку); расклёш — как в прежней модели
PXS=.32857; px_=lambda c:(1073.3+c[...,0]*PXS,737.9+c[...,1]*PXS)      # точки контура (крупный кадр) → точки рисунка
tx0,tx1,ty0,ty1=1118,1452,765,1290; c=nim[ty0:ty1,tx0:tx1]; wh=(c.min(2)>205).astype(np.uint8); lb=cv2.connectedComponents(wh,connectivity=4)[1]; e_=set(np.unique(lb[0]))|set(np.unique(lb[:,0]))|set(np.unique(lb[:,-1]))|set(np.unique(lb[-1]))
bad=cv2.dilate(np.isin(lb,[v for v in e_ if v]).astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0; _,ij=distance_transform_edt(bad,return_indices=True); c=np.where(bad[...,None],c[ij[0],ij[1]],c)*NG
TK=1.0; col=np.zeros((at.shape[0],int((tx1-tx0)*TK),3)); c=c.astype(np.float32); col[:c.shape[0],:c.shape[1]]=c; T0=at.shape[1]; at=np.concatenate([at,col],1); W=at.shape[1]; cv2.imwrite('work/atlas.jpg',at,[cv2.IMWRITE_JPEG_QUALITY,90])
tuv=lambda c:np.column_stack([(np.clip(px_(c)[0],tx0+1,tx1-2)-tx0)+T0,np.clip(px_(c)[1],ty0+1,ty1-2)-ty0])
# контуры: верх и низ слева направо, бока сверху вниз; слева — перёд
LM=[dict(o=.0045,t=[(222,392),(350,312),(470,264),(540,217),(600,167),(658,140),(720,174),(800,234),(940,287),(1062,350)],b=[(236,562),(330,580),(660,590),(985,552),(1066,526)],l=[(222,392),(236,562)],r=[(1062,350),(1066,526)],c=(658,672)),
 dict(o=.0125,t=[(246,710),(292,642),(352,562),(432,492),(550,427),(661,378),(780,432),(888,487),(968,552),(1028,622),(1078,686)],b=[(246,710),(340,743),(410,780),(500,793),(590,838),(673,893),(760,838),(820,793),(930,763),(1000,720),(1078,686)],l=None,r=None,c=(661,673)),
 dict(o=.0070,t=[(318,700),(420,730),(673,820),(900,720),(1002,690)],b=[(294,1038),(440,1078),(560,1153),(682,1240),(800,1153),(900,1068),(1040,1021)],l=[(318,700),(314,800),(306,920),(294,1038)],r=[(1002,690),(1010,800),(1022,920),(1040,1021)],c=(675,682)),
 dict(o=.0015,t=[(364,1000),(480,1040),(681,1160),(860,1040),(978,980)],b=[(328,1355),(470,1457),(580,1545),(689,1630),(780,1552),(880,1467),(1020,1343)],l=[(364,1000),(364,1100),(352,1230),(328,1355)],r=[(978,980),(980,1080),(995,1200),(1020,1343)],c=(681,689))]
YT,YK=1.043,.405/1500; DEG=.1300; CPH=-3.
RY=np.array([(1.06,.128),(1.03,.128),(.99,.136),(.95,.148),(.91,.161),(.87,.170),(.83,.176),(.79,.181),(.75,.183),(.71,.185),(.67,.188),(.62,.191)])[::-1]
_d=np.array([(1.03,12),(1.0,18),(.97,21),(.94,22),(.91,23),(.88,21),(.85,20),(.82,17),(.79,15),(.76,15),(.73,13),(.70,12),(.67,10)])[::-1]; RY[:,1]-=np.interp(RY[:,0],_d[:,0],_d[:,1])/1e3   # ширина — как у прежних щитков
def fr(f,Y): d=f-CPH; return np.interp(Y,RY[:,0],RY[:,1])*np.where(d<0,1-.21*(np.abs(d)/54)**1.25,1-.27*(np.abs(d)/54)**1.2)
def rs(pl,u): pl=np.array(pl,float); return np.column_stack([np.interp(u,np.linspace(0,1,len(pl)) if 0 else (pl[:,0]-pl[0,0])/(pl[-1,0]-pl[0,0]),pl[:,k]) for k in (0,1)])
def rv(pl,v): pl=np.array(pl,float); q=(pl[:,1]-pl[0,1])/(pl[-1,1]-pl[0,1]); return np.column_stack([np.interp(v,q,pl[:,k]) for k in (0,1)])
# центральные пластины — только свой вид: боковой оставлял пурпурные пятна у края
c_=P[I].mean(1); k_=(PC==1)&(c_[:,1]<1.0); T_=I[k_]; u=np.unique(T_); mp={v:len(P)+i for i,v in enumerate(u)}; I[k_]=np.vectorize(mp.get)(T_); P=np.vstack([P,P[u]]); uvF=np.vstack([uvF,uvF[u]]); uvS=np.vstack([uvS,uvS[u]]); uvB=np.vstack([uvB,uvB[u]]); vs=np.concatenate([vs,np.zeros(len(u))])
SP=[]; nU,nV=48,14
for li,L in enumerate(LM):
    t_,b_=np.array(L['t'],float),np.array(L['b'],float); tip=max(L['b'],key=lambda p:p[1]) if li else (658,140)
    ub=np.interp(np.linspace(0,1,nU+1),[0,.5,1],[0,(tip[0]-b_[0,0])/(b_[-1,0]-b_[0,0]),1]) if li else np.linspace(0,1,nU+1)
    ut=np.interp(np.linspace(0,1,nU+1),[0,.5,1],[0,(L['c'][0]-t_[0,0])/(t_[-1,0]-t_[0,0]),1])
    if not li: ub=ut
    T_,B_=rs(t_,ut),rs(b_,ub); vv=np.linspace(0,1,nV+1); s_=np.linspace(0,1,nU+1)[None,:,None]; v_=vv[:,None,None]; G=(1-v_)*T_[None]+v_*B_[None]
    if L['l']:
        l_,r_=rv(L['l'],vv),rv(L['r'],vv); G+=(1-s_)*(l_[:,None]-((1-v_)*T_[None,:1]+v_*B_[None,:1]))+s_*(r_[:,None]-((1-v_)*T_[None,-1:]+v_*B_[None,-1:]))
    cx=(1-vv)*L['c'][0]+vv*L['c'][1]; f=CPH+(G[...,0]-cx[:,None])*DEG; Y=YT-(G[...,1]-140)*YK
    k=1-np.abs(np.linspace(-1,1,nU+1)); r=fr(f,Y)+(.014*np.clip((Y-.985)/.03,0,1) if li==0 else 0)+L['o']+(vv[:,None]-.5)*.008+.007*np.maximum(k,0)[None]**1.0; SP.append((G,f,Y,r))
kill=(PC==1)&(up_K if 'up_K' in globals() else False); print('старых щитков',kill.sum()); PC[kill]=25
for sg in (1,-1):
    for G,f,Y,r in SP:
        a=np.radians(f); mk=lambda dr:np.stack([sg*(.05+(r-dr)*np.cos(a)),Y,.03-(r-dr)*np.sin(a)],-1)
        for dr,fl in ((0,1),):
            Q=mk(0); n_,m_=Q.shape[:2]; o=len(P); q=[]
            for i in range(n_-1):
                for j in range(m_-1): A_,B2,C_,D_=i*m_+j,i*m_+j+1,(i+1)*m_+j,(i+1)*m_+j+1; q+=[[A_,B2,C_],[B2,D_,C_]] if sg<0 else [[A_,C_,B2],[B2,C_,D_]]
            uvt=tuv(G.reshape(-1,2)); Qa=[Q.reshape(-1,3)]; Ua=[uvt]
            # торец: край пластины загнут внутрь на 5 мм
            Qi=mk(.005); ed=[(0,j) for j in range(m_)]+[(i,m_-1) for i in range(1,n_)]+[(n_-1,j) for j in range(m_-2,-1,-1)]+[(i,0) for i in range(n_-2,0,-1)]; e0=n_*m_; Ne=len(ed)
            Qa+=[np.array([Q[e] for e in ed]),np.array([Qi[e] for e in ed])]; Ua+=[np.array([uvt[e[0]*m_+e[1]] for e in ed])]*2
            for j in range(Ne): A_,B2=e0+j,e0+(j+1)%Ne; C_,D_=A_+Ne,B2+Ne; q+=[[A_,C_,B2],[B2,C_,D_]] if sg>0 else [[A_,B2,C_],[B2,D_,C_]]
            q=np.array(q); Qa=np.vstack(Qa); Ua=np.vstack(Ua)
            nn=np.cross(Qa[q[:,1]]-Qa[q[:,0]],Qa[q[:,2]]-Qa[q[:,0]]); nq=2*(n_-1)*(m_-1); s0=np.sign((nn[:nq,0]*sg).sum()); 
            if s0<0: q=q[:,[0,2,1]]
            P=np.vstack([P,Qa]); uvF=np.vstack([uvF,Ua]); uvS=np.vstack([uvS,Ua]); uvB=np.vstack([uvB,Ua]); vs=np.concatenate([vs,np.ones(len(Qa))]); I=np.vstack([I,q+o]); PC=np.concatenate([PC,np.full(len(q),1,PC.dtype)])
        # внутренняя сторона — тёмный металл
        Qn=mk(.005)[::2,::3]; n_,m_=Qn.shape[:2]; UVE=np.stack([np.broadcast_to(np.linspace(0,.28,m_),(n_,m_)),np.broadcast_to(np.linspace(0,.1,n_)[:,None],(n_,m_)),np.zeros((n_,m_)),np.full((n_,m_),.03)],-1); grid(Qn,np.zeros((n_,m_)),15,UVE,flip=(sg<0),wrapc=False)
print('новые щитки: вершин',len(P))
# ровная кромка задней пластины — на месте нарисованной
from scipy.ndimage import median_filter as _mf
_q=np.array([(-x,y) for x,y in KB_]+KB_[::-1][1:]); _d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(_q,axis=0),axis=1))]); u=np.linspace(0,_d[-1],150); xy=np.column_stack([np.interp(u,_d,_q[:,k]) for k in (0,1)]); xy=np.vstack([xy[:1],gaussian_filter1d(xy,1.6,axis=0,mode='nearest')[1:-1],xy[-1:]])
bk_=trimesh.Trimesh(P,I[(PC==1)&(P[I,2].mean(1)<.0)&(P[I,1].mean(1)<1.05)],process=False); z_=[]
for x,y in xy*[.965,1]+[0,.003]:
    h,_,_=bk_.ray.intersects_location([[x,y,-1.]],[[0,0,1.]]); z_.append(h[:,2].min() if len(h) else np.nan)
z_=np.array(z_); ok=~np.isnan(z_); z_=gaussian_filter1d(_mf(np.interp(u,u[ok],z_[ok]),9),2.5)-.0006; C=np.column_stack([xy,z_]); T_=np.gradient(C,axis=0); T_/=np.linalg.norm(T_,axis=1)[:,None]; N_=np.array([0,0,-1.])-T_*(-T_[:,2:]); N_/=np.linalg.norm(N_,axis=1)[:,None]; B_=np.cross(T_,N_)
G=np.stack([C+.0020*(np.cos(a)*N_+np.sin(a)*B_) for a in np.arange(7)/6*2*np.pi]); grid(G,[1]*7,15,np.concatenate([np.zeros(G.shape[:2]+(3,)),np.ones(G.shape[:2]+(1,))],-1),flip=True,wrapc=False)
# подложка у края пластины: в модели там выщерблины
_ce=np.array([0,.87]); _in=xy+(_ce-xy)/np.linalg.norm(_ce-xy,axis=1)[:,None]*.030; zi=[]
for x,y in _in:
    h,_,_=bk_.ray.intersects_location([[x,y,-1.]],[[0,0,1.]]); zi.append(h[:,2].min() if len(h) else np.nan)
zi=np.array(zi); ok=~np.isnan(zi); zi=gaussian_filter1d(_mf(np.interp(u,u[ok],zi[ok]),9),3)
_s=np.linspace(0,1,5)[:,None]; G=np.stack([np.column_stack([xy+(_in-xy)*t,z_+(zi-z_)*t+.0022+.004*t]) for t in _s[:,0]]); UVE=np.stack([np.stack([u,0*u+t*.03,0*u,0*u+.03],-1) for t in _s[:,0]]); grid(G,[0]*5,15,UVE,flip=True,wrapc=False)
# ткань под щитками: ровная юбка со складками
from scipy.spatial import ConvexHull
from scipy.ndimage import maximum_filter1d as _mx
nC2=168; th=np.arange(nC2)/nC2*2*np.pi; Ys=np.linspace(1.056,.716,15); D=np.column_stack([np.sin(th),0*th,np.cos(th)]); c0=np.array([0,0,.012])
thg=np.vstack([B[(B[:,1]>.6)&(B[:,1]<1.08)&(np.abs(B[:,0])<.24)&~st('hand','finger','wrist','lowerarm','upperarm','metacarpal')], P[np.unique(I[np.isin(PC,[2,10])])]]); thg=thg[thg[:,1]>.6]
ot=trimesh.Trimesh(P,I[(PC==1)&(P[I,1].mean(1)<1.06)],process=False); R_=[]
for Yy in Ys:
    s=thg[np.abs(thg[:,1]-Yy)<.018][:,[0,2]]-c0[[0,2]]; h=s[ConvexHull(s).vertices]; h=np.vstack([h,h[:1]]); ri=np.zeros(nC2)
    for a,b_ in zip(h[:-1],h[1:]):
        den=D[:,0]*(b_-a)[1]-D[:,2]*(b_-a)[0]; t=(a[0]*(b_-a)[1]-a[1]*(b_-a)[0])/np.where(np.abs(den)<1e-9,1e-9,den); q=D[:,[0,2]]*t[:,None]; w=((q-a)@(b_-a))/((b_-a)@(b_-a)); ri=np.where((w>=-1e-6)&(w<=1+1e-6)&(t>0),np.maximum(ri,t),ri)
    R_.append(ri)
R_=np.maximum.accumulate(np.array(R_),0); R_=gaussian_filter1d(gaussian_filter1d(R_,3,axis=1,mode='wrap'),1.2,axis=0)+.006
q=np.linspace(0,1,15)[:,None]; fold=(.0005+.0085*q)*(np.cos(17*th+.6*np.sin(3*th))+.45*np.cos(29*th+1.3))[None]; Rd=R_+.010*q+fold
yy=Ys[:,None]+(np.linspace(0,1,15)**3)[:,None]*(.006*np.cos(5*th+.7)+.003*np.cos(17*th))[None]
O=np.stack([c0[0]+D[None,:,0]*.6,yy,c0[2]+D[None,:,2]*.6],-1) if 0 else np.stack([np.broadcast_to(D[:,0]*.6,yy.shape),yy,np.broadcast_to(c0[2]+D[:,2]*.6,yy.shape)],-1)
ro=.6-cast(ot,O.reshape(-1,3),np.tile(-D,(15,1)),False).reshape(15,nC2); ro=np.where(np.isnan(ro)|(ro<R_-.050),9,ro)
from scipy.ndimage import minimum_filter as _mn
lim=_mn(ro,(3,9),mode=('nearest','wrap'))-.007; Rc=np.minimum(Rd,lim)
for i_ in range(1,15): Rc[i_]=np.minimum(Rc[i_],Rc[i_-1]+.010)   # подол не выбивается из-под пластин
Rc=gaussian_filter1d(Rc,1.0,axis=1,mode='wrap'); print('ткань: сжата щитками, мм',((Rd-Rc).max()*1e3).round(1),'внутрь ноги',((R_-.006-Rc).max()*1e3).round(1))
G=np.stack([D[None,:,0]*Rc,yy,c0[2]+D[None,:,2]*Rc],-1); # пояс под ремнём — металл до низа верхнего щитка
_rb=[0,1,2,3,4]; Gb=np.stack([np.stack([D[:,0]*(Rc[i]+.0022),yy[i],c0[2]+D[:,2]*(Rc[i]+.0022)],-1) for i in _rb]+[np.stack([D[:,0]*(Rc[4]-.004),yy[4],c0[2]+D[:,2]*(Rc[4]-.004)],-1)]); jj=np.arange(nC2+1)/nC2; grid(Gb,[0]*6,15,np.stack([np.stack([jj*1.12,0*jj+.03*i,0*jj,0*jj+.05],-1) for i in range(6)]),flip=True)
Gf=np.cos(17*th+.6*np.sin(3*th))+.45*np.cos(29*th+1.3); Gf=np.append(Gf,Gf[0]); UVE=np.stack([np.stack([jj*1.12,0*jj+(1.04-y),np.clip(.5+.5*Gf/1.2,0,1),0*jj],-1) for y in Ys]); grid(G,[0]*15,16,UVE,flip=True)
# верх поножей: щитки с рисунком соседнего нижнего щитка; все границы — уголком вверх, как нарисованная кромка (LA: |x| → высота)
LA=np.array([(.04,.590),(.07,.580),(.08,.577),(.10,.577),(.11,.580),(.12,.586),(.13,.597),(.14,.613),(.148,.630),(.16,.617),(.17,.607),(.18,.601),(.20,.600),(.23,.600)])
_h0=np.load('work/m3.npz')['pos'][:0]; lgB=sub(st('upperleg','lowerleg','pelvis','spine05')&(B[:,0]>-.0005)); HB=.0675; NL=4
FO,FI=np.radians(104),np.radians(-98); pF=np.concatenate([np.linspace(FI,FI+.07,4)[:-1],np.linspace(FI+.07,FO-.07,58),np.linspace(FO-.07,FO,4)[1:]]); pB=np.linspace(FO,2*np.pi+FI,26); pA=np.concatenate([pF,pB[1:-1]]); nA_=len(pA); nF=len(pF)
def ax_(y): t=(y-HP[1])/(KN[1]-HP[1]); c=HP+(KN-HP)*np.asarray(t)[...,None]; c[...,1]=y; return c
DA=np.stack([np.sin(pA),0*pA,np.cos(pA)],1); side_=np.minimum(np.sin(pA),0)
_g=lambda R,s:gaussian_filter1d(R,s,axis=1,mode='wrap')
yB=np.linspace(.56,.95,40); RBd=cast(lgB,ax_(np.repeat(yB,nA_)),np.tile(DA,(40,1)),False).reshape(40,nA_); RBd=gaussian_filter1d(_g(np.where(np.isnan(RBd),np.nanmedian(RBd),RBd),1.5),1.0,axis=0)
def smp(R,ys,Y): f=np.clip((Y-ys[0])/(ys[1]-ys[0]),0,len(ys)-1.001); i=f.astype(int); j=np.broadcast_to(np.arange(nA_),Y.shape); return R[i,j]*(1-(f-i))+R[i+1,j]*(f-i)
PC[PC==8]=25
for sg in (1,-1):
    S_=np.array([sg,1,1]); T2=I[PC==2]; T2=T2[(P[T2][:,:,0]*sg).min(1)>-.02]; lm=trimesh.Trimesh(P*S_,T2,process=False); yL=np.linspace(.57,.650,17); RL=cast(lm,ax_(np.repeat(yL,nA_)),np.tile(DA,(17,1)),True).reshape(17,nA_)
    RL=np.where((RL<.03)|(RL>.125),np.nan,RL)
    for q in RL: ok=~np.isnan(q); q[:]=np.interp(np.arange(nA_),np.arange(nA_)[ok],q[ok])
    RL=gaussian_filter1d(_g(np.maximum(RL,_g(RL,1.5)),1.0),1.0,axis=0)
    xr=np.abs(ax_(np.array(.60))[0]+DA[:,0]*smp(RL,yL,np.full((1,nA_),.60))[0]); lo=np.interp(xr,LA[:,0],LA[:,1]); lo=np.where(np.arange(nA_)>=nF,np.interp(pA,[FO,2*np.pi+FI],[lo[nF-1],lo[0]]),lo); lo=gaussian_filter1d(lo,.6,mode='wrap')
    line=lambda k:(lambda y:y-.066*side_**2*np.clip((y-.60)/.24,0,1))(lo+k*HB)
    rows=[];rr=[];src=[]
    VV=[0,.10,.25,.45,.65,.82,.93,1.0]
    for k in range(NL):
        for v in VV:
            y=line(k)*(1-v)+line(k+1)*v; h=y-lo; w=np.clip(h/.11,0,1); w=w*w*(3-2*w); off=.0035+.0055*v
            rl=smp(RL,yL,y)+np.minimum(-.0025+.0060*np.clip(h/.012,0,1),.0035)+(.0035*v if k else .002*v)+.0035*(np.arange(nA_)>=nF)*np.clip(h/.015,0,1); rb=smp(RBd,yB,y)+off; r=(1-w)*rl+w*rb; r=np.maximum(r,smp(RBd,yB,y)+.0025); rows.append(y); rr.append(r); src.append(v)
    rows.append(rows[-1]); rr.append(rr[-1]-.007); src.append(1.0); rows,rr=np.array(rows),np.array(rr); print('поножи, верх:',rows[-1].min().round(3),rows[-1].max().round(3),'r',rr.min().round(3),rr.max().round(3))
    # точки рисунка
    def fit(uv,m): v_=np.unique(I[PC==2]); v_=v_[(P[v_,1]>.50)&(P[v_,1]<.655)&(P[v_,0]*sg>.05)&m(P[v_])]; _,w_=np.unique(np.round(P[v_,:2]*400),axis=0,return_index=True); v_=v_[w_]; return RBFInterpolator(P[v_,:2]*10,uv[v_],kernel='thin_plate_spline',degree=1,smoothing=1e-4)
    fu=fit(uvF,lambda q:q[:,2]>.03); sf=sg; sg=-1; fb=fit(uvB,lambda q:q[:,2]<.0); sg=sf   # сзади рисунок ровнее на правой ноге — берём его для обеих
    xs=np.clip(xr,.104,.1900); t=np.maximum((FI+.07-pA)/.07,(pA-FO+.07)/.07); t[:nF//2]=0; xs=np.where((np.arange(nA_)<nF)&(t>0),.1945+.0060*np.clip(t,0,1),xs); A_=np.interp(xs,LA[:,0],LA[:,1])
    s_=np.array(src)[:,None]; yS=A_[None]+.0045-(1-s_)*(A_[None]+.0045-.549); UF=fu(np.column_stack([np.broadcast_to(xs*sg,yS.shape).ravel(),yS.ravel()])*10).reshape(yS.shape+(2,))
    xb=np.clip(xr,.10,.160); yb=.606+.010*np.abs(((rows-.60)/.03)%2-1); UB=fb(np.column_stack([np.broadcast_to(-xb,yb.shape).ravel(),yb.ravel()])*10).reshape(yb.shape+(2,))
    pt=ax_(rows)+DA[None]*rr[...,None]
    def put_(Gp,Ug,code):
        global P,I,PC,uvF,uvS,uvB,vs
        n_,m_=Gp.shape[:2]; a_1=np.arange(n_*m_).reshape(n_,m_); A1,B1,C1,D1=a_1[:-1,:-1].ravel(),a_1[:-1,1:].ravel(),a_1[1:,:-1].ravel(),a_1[1:,1:].ravel(); q=np.concatenate([np.column_stack([A1,B1,C1]),np.column_stack([B1,D1,C1])]); q=q if sg>0 else q[:,[0,2,1]]
        U=Ug.reshape(-1,2); I=np.vstack([I,q+len(P)]); PC=np.concatenate([PC,np.full(len(q),code,PC.dtype)]); P=np.vstack([P,Gp.reshape(-1,3)*S_]); uvF=np.vstack([uvF,U]); uvS=np.vstack([uvS,U]); uvB=np.vstack([uvB,U]); vs=np.concatenate([vs,np.ones(len(U))])
    bi=np.r_[nF-1:nA_,0]; put_(pt[:,:nF],UF[:,:nF],31); put_(pt[:,bi],UB[:,bi],31)
    # под юбкой — то же до подола, верх подобран внутрь
    yk=np.minimum(rows,.738); ins_=.030*np.clip((yk-.700)/.03,0,1)**1.5; rk=rr-ins_; nk=2*len(VV)+3; pk=ax_(yk)+DA[None]*rk[...,None]; put_(pk[:nk,:nF],UF[:nk,:nF],8); put_(pk[:nk,bi],UB[:nk,bi],8)
PC[PC==10]=25   # прежний неровный верх поножей больше не нужен
# наручи: кромка по срезу; прежние пластины и кольцо руки — убрать
k_=[i for i,c in enumerate(RM['pc']) if c[0]!=3]
for q in ('pos','idx','pc'): pass
for sg in (1,-1):
    S_=np.array([sg,1,1]); nR2=96; ff=np.arange(nR2)/nR2*360-180; fr=np.radians(ff); tt=np.interp(ff,GC[:,0],GC[:,1]); tt=gaussian_filter1d(tt,1.5,mode='wrap'); D=np.cos(fr)[:,None]*e1+np.sin(fr)[:,None]*e2
    T3=I[PC==3]; ms=trimesh.Trimesh(P*S_,T3[(P[T3][:,:,0]*sg).min(1)>.05],process=False); q=[]
    for dt in (.0015,.004,.007): r_=.10-cast(ms,EL+(tt-dt)[:,None]*ax+.10*D,-D,False); q.append(np.where((r_<.03)|(r_>.09),np.nan,r_))
    r_=np.nanmax(np.array(q),0); ok=~np.isnan(r_); r_=np.interp(ff,ff[ok],r_[ok],period=360); from scipy.ndimage import median_filter as _mf; r_=_mf(r_,5,mode='wrap'); r_=gaussian_filter1d(np.maximum(r_,gaussian_filter1d(r_,3,mode='wrap')),1.6,mode='wrap')+.0004; print('наручи: кромка r',r_.min().round(3),r_.max().round(3),'попаданий',ok.sum())
    C=EL+tt[:,None]*ax+D*r_[:,None]; T_=np.roll(C,-1,0)-np.roll(C,1,0); T_/=np.linalg.norm(T_,axis=1)[:,None]; N_=D-(D*T_).sum(1)[:,None]*T_; N_/=np.linalg.norm(N_,axis=1)[:,None]; B_=np.cross(T_,N_); rr=.0021
    G=np.stack([C+rr*(np.cos(a)*N_+np.sin(a)*B_) for a in np.arange(7)/6*2*np.pi])*S_; grid(G,[1]*7,18,np.concatenate([np.zeros((7,nR2+1,3)),np.ones((7,nR2+1,1))],-1),flip=(sg>0))
    # стенка внутрь — край металла имеет толщину
    G=np.stack([EL+(tt-d_)[:,None]*ax+D*(r_-x)[:,None] for d_,x in ((0,0),(.0005,.004),(.012,.006))])*S_; jj=np.arange(nR2+1)/nR2; UVE=np.stack([np.stack([jj*.3,0*jj+.01*i,0*jj,0*jj+.03],-1) for i in range(3)]); grid(G,[0]*3,18,UVE,flip=(sg<0))
# тёмный рукав под щитками — только когда надеты и наплечники, и наручи
nS=72; qS=np.arange(nS)/nS*2*np.pi-np.pi; DS=np.cos(qS)[:,None]*e1+np.sin(qS)[:,None]*e2; arB=sub(st('upperarm','lowerarm','shoulder','clavicle')&(B[:,0]>0)); tq=np.linspace(.015,.245,30)
RS=cast(arB,EL+np.repeat(tq,nS)[:,None]*ax,np.tile(DS,(30,1)),False).reshape(30,nS); RS=np.where((RS<.02)|(RS>.075),np.nan,RS)
for q in RS: ok=~np.isnan(q); q[:]=np.interp(np.arange(nS),np.arange(nS)[ok],q[ok],period=nS)
RS=np.maximum(RS,gaussian_filter1d(RS,1.5,axis=1,mode='wrap')); top_=.200+.045*np.clip(np.cos(qS)*.5+.6,0,1); vv=np.linspace(0,1,22)[:,None]; TT=.015+(top_[None]-.015)*vv
fi_=(TT-tq[0])/(tq[1]-tq[0]); i0=np.clip(fi_.astype(int),0,28); jx=np.broadcast_to(np.arange(nS),TT.shape); rS=RS[i0,jx]*(1-(fi_-i0))+RS[i0+1,jx]*(fi_-i0)
fd=np.cos(TT*2*np.pi/.021+1.6*np.sin(2*qS)[None]+.8*np.sin(3*qS+1)[None]); rS=rS+.0016+.0007*fd; rS[-1]-=.004
for sg in (1,-1):
    G=(EL+TT[...,None]*ax+DS[None]*rS[...,None])*np.array([sg,1,1]); jj=np.arange(nS+1)/nS*.4; UVE=np.stack([np.stack([jj,np.append(TT[i],TT[i,0]),np.clip(.42+.30*np.append(fd[i],fd[i,0]),0,1),0*jj],-1) for i in range(22)]); grid(G,[0]*22,19,UVE,flip=(sg>0))
# убрать то, что никогда не показывается, и лишние вершины (номера — 16 бит)
_k=PC!=25; I,PC=I[_k],PC[_k]; _a=np.column_stack([np.round(P*1e4),np.round(uvF*8),np.round(uvS*8),np.round(uvB*8),np.round(vs*255)]).astype(np.int64); _u,_f,_n=np.unique(_a,axis=0,return_index=True,return_inverse=True); I=_n.ravel()[I]; P,uvF,uvS,uvB,vs=P[_f],uvF[_f],uvS[_f],uvB[_f],vs[_f]
_u,_n=np.unique(I,return_inverse=True); I=_n.reshape(-1,3); P,uvF,uvS,uvB,vs=P[_u],uvF[_u],uvS[_u],uvB[_u],vs[_u]; assert len(P)<65536,len(P)
b64=lambda a:base64.b64encode(a.tobytes()).decode(); q16=lambda a,s:np.clip(np.round(a*s),0,65535).astype(np.uint16)
uv=np.column_stack([uvF/[W,H],uvS/[W,H],uvB/[W,H]]); e=dict(np.load('work/ext.npz')); k8=(e['pc']!=8)&(e['pc']!=2)&(e['pc']!=3); e['idx'],e['pc']=e['idx'][k8],e['pc'][k8]; e['idx']=np.concatenate([e['idx']]+[q+len(e['pos']) for q in RM['idx']]); e['pos']=np.concatenate([e['pos']]+RM['pos']); e['pc']=np.concatenate([e['pc']]+RM['pc']); e['ln']=np.concatenate([e['ln']]+RM['ln']); e['uv']=np.vstack([e['uv'],np.zeros((len(e['pos'])-len(e['uv']),4))]); e['idx']=np.concatenate([e['idx']]+[q+len(e['pos']) for q in XE['idx']]); e['pos']=np.concatenate([e['pos']]+XE['pos']); [e.__setitem__(k,np.concatenate([e[k]]+XE[k])) for k in ('pc','ln')]; e['uv']=np.vstack([e['uv']]+XE['uv']); print('всего',len(P),len(I),len(e['pos']),len(e['idx']))
json.dump({'pos':b64(np.round(P*1e4).astype(np.int16)),'idx':b64(I.astype(np.uint16)),'pc':b64(PC),'uv':b64(q16(np.clip(uv,0,1),65535)),'vs':b64((vs*255).astype(np.uint8)),'brg':b64(np.load('work/brg3.npy')),
 'epos':b64(np.round(e['pos']*1e4).astype(np.int16)),'eidx':b64(e['idx'].astype(np.uint16)),'epc':b64(e['pc'].astype(np.uint8)),'euv':b64(np.round(np.clip(e['uv'],0,3.2)*1e4).astype(np.int16)),'eln':b64((e['ln']*255).astype(np.uint8)),'img':'data:image/jpeg;base64,'+base64.b64encode(open('work/atlas.jpg','rb').read()).decode()},open('armor.json','w'),separators=(',',':'))
