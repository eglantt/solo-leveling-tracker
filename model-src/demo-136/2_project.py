# Шаг 2. Воротник, верх рук и бёдра; перенос рисунка с трёх видов по опорным точкам → armor.json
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
pos=[];idx=[];ln=[];pc=[];pu=[]
def add(G,E,part):   # G: ряды×угол×3; E — «линия» на ряду
    n,m=G.shape[:2]
    for sg in ((1,-1) if part!=0 else (1,)):
        o=sum(len(p) for p in pos); H=G.copy(); H[...,0]*=sg; pos.append(H.reshape(-1,3)); ln.append(np.repeat(E,m)); q=[]
        for i in range(n-1):
            for j in range(m):
                a,b,c,e=i*m+j,i*m+(j+1)%m,(i+1)*m+j,(i+1)*m+(j+1)%m; q+=[[a,c,b],[b,c,e]] if (sg==1)==(part!=2) else [[a,b,c],[b,e,c]]
        idx.append(np.array(q)+o); pc.append(np.full(len(q),part))
NP=56; ph=np.arange(NP)/NP*2*np.pi
U=[0,.3,.55,.82,1.0]; EU=[0,0,0,0,1]
# бедро: 0 — вперёд, пластины «ёлочкой»
dirs=np.stack([np.sin(ph),0*ph,np.cos(ph)],1); af=np.abs((ph+np.pi)%(2*np.pi)-np.pi)
leg=sub(st('upperleg','lowerleg','pelvis','spine05')&(B[:,0]>-.0005))
chev=.050*np.clip(1-af/(np.pi*.55),0,1); side=np.sin(ph)   # +1 — наружу
top=np.where(side<0,-.055*side**2,0)
rows=[];E=[];off=[]
LV=[.622,.668,.712,.755,.797,.836]
for k in range(5):
    for u,e in zip(U,EU):
        y=LV[k]+(LV[k+1]-LV[k])*u+chev; y=y+top*np.clip((y-.60)/.24,0,1); rows.append(y); E.append(e); off.append(.004+.006*u+.006*(1-(k+u)/5))
Y=np.array(rows); C=HP+(KN-HP)*((Y-HP[1])/(KN[1]-HP[1]))[...,None]; C[...,1]=Y
R=fix(cast(leg,C.reshape(-1,3),np.tile(dirs,(len(Y),1)),False).reshape(Y.shape)); G=C+dirs*(R+np.array(off)[:,None])[...,None]; add(G,np.array(E),2); thigh_top=G[-1]
# плечо
e1=np.cross(ax,[0,0,1]);e1/=np.linalg.norm(e1); e2=np.cross(e1,ax); da=np.cos(ph)[:,None]*e1+np.sin(ph)[:,None]*e2
if (G is not None) and e1[0]<0: pass
armm=sub(st('upperarm','lowerarm','shoulder','clavicle')&(B[:,0]>0)); rows=[];E=[];off=[]
LV=[.045,.085,.120,.155,.185]
for k in range(4):
    for u,e in zip(U,EU): rows.append(LV[k]+(LV[k+1]-LV[k])*u); E.append(e); off.append(.009+.006*u)
T=np.array(rows)[:,None]*np.ones(NP); C=EL+T[...,None]*ax
R=fix(cast(armm,C.reshape(-1,3),np.tile(da,(len(T),1)),False).reshape(T.shape)); G=C+da*(R+np.array(off)[:,None])[...,None]; add(G,np.array(E),3)
# воротник: кольцо на шее + раструб по плечам
nk=sub(st('neck','spine','clavicle','shoulder','head')); rows=[];E=[]
yy=np.array([1.535,1.530,1.512,1.494,1.490,1.475]); C=np.zeros((6,NP,3)); C[...,1]=yy[:,None]; C[...,2]=(.02+(1.535-yy)*-.25)[:,None]
R=fix(cast(nk,C.reshape(-1,3),np.tile(dirs,(6,1)),False).reshape(6,NP)); R=np.minimum(R,.085); G1=C+dirs*(R+np.array([.016,.016,.013,.011,.015,.012])[:,None])[...,None]; E1=[1,0,0,0,1,0]
C0=np.array([0,1.375,0.0]); lim=np.radians(np.interp(af,[0,.5,1.1,1.6,2.4,np.pi],[82,72,60,57,64,70])); rows=np.array([0,.15,.3,.45,.6,.72,.84,.94,1.]); th=np.radians(38)+(lim-np.radians(38))*rows[:,None]
D=np.stack([np.sin(th)*np.sin(ph),np.cos(th),np.sin(th)*np.cos(ph)],-1); R=fix(cast(nk,np.tile(C0,(D.size//3,1)),D.reshape(-1,3)).reshape(th.shape)); R=gaussian_filter(R,(1,1.5),mode=('nearest','wrap'))
G2=C0+D*(R+.014+.010*rows[:,None])[...,None]; E2=[0]*8+[1]
rim=G2[-1:]-dirs[None]*0+np.array([0,-.006,0]); add(np.concatenate([G1,G2,rim]),np.array(E1+E2+[1]),0)
P=np.concatenate(pos); np.savez('work/ext.npz',pos=P.astype(np.float32),idx=np.concatenate(idx),pc=np.concatenate(pc),ln=np.concatenate(ln)); print('ext',len(P),sum(map(len,idx)))
# области тела: 0 голова, 1 торс, 2 нога, 3 рука, 4 бедро (поножи или юбка), 5 плечо (наручи или рукав)
br=np.full(len(B),1); br[st('head','neck')]=0; y=B[:,1]; L=st('upperleg','lowerleg','foot','toes'); Bm=B*[1,1,1]; Bm=np.column_stack([np.abs(B[:,0]),B[:,1],B[:,2]])
cc=HP+(KN-HP)*((y-HP[1])/(KN[1]-HP[1]))[:,None]; pf=np.arctan2(Bm[:,0]-cc[:,0],Bm[:,2]-cc[:,2]); tp=np.interp(pf%(2*np.pi),ph,thigh_top[:,1],period=2*np.pi)
br[(L|st('pelvis','spine05'))&(y<tp-.015)]=4; br[L&(y<.70)]=2
pr=(Bm-EL)@ax; A=st('upperarm','lowerarm','wrist','metacarpal','finger'); br[A&(pr<.172)]=5; br[A&(y<1.25)]=3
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
vp=np.zeros(len(P),int); [vp.__setitem__(I[PC==k].ravel(),k) for k in (1,0,2,3)]
im=cv2.imread('source/view_arms_down.jpg').astype(np.float32)
_m=np.zeros(im.shape[:2],np.float32); cv2.fillPoly(_m,[np.array([[540,196],[600,222],[660,196],[660,248],[600,282],[540,248]],np.int32)],1.0); _m=cv2.GaussianBlur(_m,(0,0),4); _y=im@np.array([.11,.59,.3],np.float32); _g=np.clip((_y-24)/22,0,1)*np.clip(1-(np.minimum(im[...,0],im[...,2])-im[...,1]-25)/30,0,1); im=im*(1+(1.25*_g-.45*(1-np.clip((_y-24)/22,0,1)))*_m)[...,None]; im=np.clip(im,0,255)
im2=cv2.imread('source/view_arm_raised.jpg').astype(np.float32)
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
    s=vp==k; q=np.column_stack([np.abs(P[s,0]),P[s,1]]); f=tps(F[g])(q); f[:,0]=np.maximum(f[:,0],0); g_=np.sign(P[s,0]) if k!=0 else np.ones(s.sum()); uvF[s]=np.column_stack([600+X0['f']+f[:,0]*g_,f[:,1]]); uvB[s]=np.column_stack([1994+X0['b']-f[:,0]*g_,f[:,1]]); uvS[s]=tps(Sd[g])(P[s][:,[2,1]])+[X0['s'],0]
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
b64=lambda a:base64.b64encode(a.tobytes()).decode(); q16=lambda a,s:np.clip(np.round(a*s),0,65535).astype(np.uint16)
uv=np.column_stack([uvF/[W,H],uvS/[W,H],uvB/[W,H]]); e=np.load('work/ext.npz')
json.dump({'pos':b64(np.round(P*1e4).astype(np.int16)),'idx':b64(I.astype(np.uint16)),'pc':b64(PC),'uv':b64(q16(np.clip(uv,0,1),65535)),'vs':b64((vs*255).astype(np.uint8)),'brg':b64(np.load('work/brg3.npy')),
 'epos':b64(np.round(e['pos']*1e4).astype(np.int16)),'eidx':b64(e['idx'].astype(np.uint16)),'epc':b64(e['pc'].astype(np.uint8)),'eln':b64((e['ln']*255).astype(np.uint8)),'img':'data:image/jpeg;base64,'+base64.b64encode(open('work/atlas.jpg','rb').read()).decode()},open('armor.json','w'),separators=(',',':'))
