from eng import *
IT=[('crystal_clarity','c',-.50,-.36,5),('crystal_impulse','c',.84,-.36,-4),('box_purple','B',.17,-.05,0),
 ('potion_restoration','p',-.86,-.02,0),('potion_growth','p',-.56,.03,0),('crystal_restoration','c',1.40,.02,-4),('potion_restoration_full','p',.98,.03,0),
 ('rune_cleansing_full','r',-1.22,.20,6),('scroll_contract','s',-.38,.47,-35),('rune_growth_charged','r',.34,.44,-4),('rune_protection_absolute','r',1.04,.39,5)]
AR=[('seal_growth','e',-.66,-.22,9),('crystal_insight','e2',1.47,-.20,8),('seal_limit','e',.74,-.24,-9),('sphere_growth','S',.04,.06,0),('amulet_will','m',-.84,.34,-6),('amulet_continuity','m2',1.53,.30,6),('crystal_speed','k',.84,.38,4)]
cam=Cam(0,6,(0,0,0),2000,1200,800)   # камера прямо; 1 м ≈ 333 px
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); CX=1200
d=np.sqrt(((xx-CX)/1250)**2+((yy-720)/900)**2)
lx=np.clip((xx-CX)/900+.5,0,1)[...,None]
tint=np.array([.10,.42,1.])*(1-lx)+np.array([.46,.16,1.])*lx
c=np.exp(-d**2*2.0)[...,None]*tint*.95+np.array([.008,.014,.04])
ang=np.arctan2(yy-720,xx-CX); r=np.random.default_rng(3); ry=np.zeros_like(ang)
for _ in range(46): a0,w,o=r.uniform(-np.pi,np.pi),r.uniform(.008,.05),r.uniform(.15,1); q=np.angle(np.exp(1j*(ang-a0))); ry+=o*np.exp(-(q/w)**2)
c=scr(c,(np.clip(ry,0,1.4)*np.exp(-d*1.5)*np.clip(d*2.2,0,1))[...,None]*(tint*.55+.12))
def no(s,sd): return cv2.resize(np.random.default_rng(sd).standard_normal((int(H/s)+3,int(W/s)+3)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
fg=np.clip(no(260,1)*.5+no(110,2)*.3+no(45,3)*.15,0,1); c=scr(c,fg[...,None]*tint*.35*np.exp(-d)[...,None])
def vs(c,k,x,y,dd,op,bl=0,yaw=0):
    a=seal_rgb(k); a[...,:3]*=a[...,3:]; s=dd/2; t=np.radians(yaw); P=[]
    for u,v in((-1,1),(1,1),(1,-1),(-1,-1)): P.append(cam.p(((x-CX)/333.3+u*s*np.cos(t),(800-y)/333.3+v*s,-u*s*np.sin(t))))
    l=warp(a,P,True); l=blur(l,bl) if bl else l; return scr(scr(c,l[...,:3]*op*1.25),blur(l[...,:3],26)*op)
c=vs(c,'contract',420,640,2.9,.50,1.6,34); c=vs(c,'exclusion',1985,640,2.9,.50,1.6,-34); c=vs(c,'renunciation',CX,702,3.75,.70)
# осколки
def shards(c,seed,n,s0,s1,bl,op,keep):
    r=np.random.default_rng(seed); m=np.zeros((H,W),np.float32); e=m.copy()
    for _ in range(n):
        x,y=r.uniform(0,W),r.uniform(260,H)
        if abs(x-CX)<keep: continue
        s=r.uniform(s0,s1); a=np.sort(r.uniform(0,6.28,int(r.integers(3,6)))); p=np.int32(np.stack([x+np.cos(a)*s*r.uniform(.4,1),y+np.sin(a)*s],1)); cv2.fillPoly(m,[p],float(r.uniform(.15,.6)),cv2.LINE_AA); cv2.polylines(e,[p],True,1.,max(1,int(s/18)),cv2.LINE_AA)
    if bl: m,e=blur(m,bl),blur(e,bl)
    return scr(c,(m*.5+e*.9)[...,None]*tint*op)
c=shards(c,2,70,8,34,0,.8,380)
c=bolts(c,[((CX-330,560),(150,330),1),((CX+330,560),(2290,350),1),((CX-380,900),(120,1120),1),((CX+380,900),(2330,1130),1)],7,(.45,.62,1),4)
K=trim(L('knight.png')); hh=1185; s=hh/K.shape[0]; fx,fy=1238,352
# печать Переноса под ногами
FY=1478; sl=seal_rgb('transfer'); sl[...,:3]*=sl[...,3:]; w1,w2,ht=640,905,330
l=warp(sl,[(CX-w1,FY-ht*.43),(CX+w1,FY-ht*.43),(CX+w2,FY+ht*.57),(CX-w2,FY+ht*.57)],True)
c=c*(1-np.clip((yy-1330)/200,0,1)[...,None]*.55)
c=scr(c,np.exp(-(((xx-CX)/820)**2+((yy-FY)/130)**2))[...,None]*np.array([.14,.36,1.])*.8); c=scr(scr(c,l[...,:3]*1.5),blur(l[...,:3],14)*1.2)
im=rs(K,K.shape[1]*s,hh); ax=np.where(K[:int(K.shape[0]*.03),:,3].max(0)>.5)[0].mean()*s   # ось — по гребню шлема
fig=put(im,fx-ax,fy)*np.array([1.12,1.12,1.12,1]); fa=fig[...,3]
sh=np.zeros((H,W),np.float32); cv2.ellipse(sh,(int(fx),FY+14),(330,44),0,0,360,1.,-1); c=c*(1-blur(sh,22)[...,None]*.6)
def edge(dx):
    e=np.clip(fa-np.roll(fa,dx,1),0,1); return np.minimum(blur(e,3)*1.5,1)*fa
c=scr(c,blur(fa,46)[...,None]*tint*1.0*(1-fa[...,None])); c=over(c,fig); c=scr(c,edge(7)[...,None]*np.array([.15,.55,1])*.7)
# телефоны целиком в кадре
p1=Plane(cam,(-2.44,-.335,.30),25,0,2.5,1.42); c=phone(c,p1,phone_face('s_lv4.png',1.25))
p2=Plane(cam,(2.44,-.335,.30),-25,0,-2.5,1.42); c=phone(c,p2,phone_face('s_inv.png',1.2),(.35,.3,1))
c=notice(c,p2,'nt_d.png',-.47,.24,.80,.13)
c=notice(c,p1,'nt_a.png',.665,.24,.78,.16); c=notice(c,p1,'nt_b.png',.805,.78,.70,.20); c=notice(c,p1,'nt_c.png',.645,1.18,.84,.24)
v=np.clip((yy-1180)/420,0,1)*np.clip(np.abs(xx-CX)/500-.9,0,1); c=c*(1-v[...,None]*.55)
c=items(c,1765,1478,172,IT)
c=items(c,556,1494,160,AR)
c=shards(c,9,16,30,80,5,.7,620); c=sparks(c,5,170,(.55,.72,1),(150,300,2250,1550))
c=c*(1-.6*np.clip(((xx/W-.5)**2*1.5+(yy/H-.52)**2*1.5)*1.5-.28,0,1))[...,None]
c=c*(1-np.clip(1-yy/400.,0,1)[...,None]*.7)
c=over(c,title(182,40)); import sys; save(c,sys.argv[1] if len(sys.argv)>1 else 'poster_16.png')
