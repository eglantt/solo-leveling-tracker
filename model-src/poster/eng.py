import numpy as np, cv2
from PIL import Image
import os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; SRC=HERE+'src/'; REPO=os.path.abspath(HERE+'../..')+'/'
W,H=2400,1600
def L(p):
    p=p if os.path.isabs(p) else SRC+p
    a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255; return a
def trim(a,t=.05):
    ys,xs=np.where(a[...,3]>t); return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
def rs(a,w,h):
    w,h=max(1,int(round(w))),max(1,int(round(h))); b=a.copy(); b[...,:3]*=b[...,3:]; b=cv2.resize(b,(w,h),interpolation=cv2.INTER_AREA if w<a.shape[1] else cv2.INTER_CUBIC); b=np.clip(b,0,1); return b   # premult
def blur(x,s): return cv2.GaussianBlur(x,(0,0),s)
class Cam:
    def __init__(s,el,D,T,f,cx=W/2,cy=H/2):
        e=np.radians(el); T=np.array(T,float); s.C=T+D*np.array([0,np.sin(e),np.cos(e)]); s.F=(T-s.C)/D; s.R=np.array([1.,0,0]); s.U=np.cross(s.R,s.F); s.f=f; s.c=(cx,cy)
    def p(s,P):
        d=np.asarray(P,float)-s.C; z=d@s.F; return np.array([s.c[0]+s.f*(d@s.R)/z, s.c[1]-s.f*(d@s.U)/z])
    def px(s,P): return s.f/((np.asarray(P,float)-s.C)@s.F)
def warp(img,pts,prem=False):   # img -> четырёхугольник pts (лв, пв, пн, лн), премультиплицировано
    a=img.copy()
    if not prem: a[...,:3]*=a[...,3:]
    h,w=a.shape[:2]; M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(pts)); M=np.diag([2,2,1.])@M; d=max(1,w/(2*max(np.hypot(*(np.array(pts[1])-pts[0])),1))); a=blur(a,d*.42) if d>1.25 else a; return cv2.resize(cv2.warpPerspective(a,M,(W*2,H*2),flags=cv2.INTER_LINEAR),(W,H),interpolation=cv2.INTER_AREA)
def over(c,l,op=1,br=1):
    a=l[...,3:]*op; return c*(1-a)+l[...,:3]*op*br
def scr(c,x): return 1-(1-np.clip(c,0,1))*(1-np.clip(x,0,1))
def put(im,x,y):   # небольшая картинка (премульт.) -> слой кадра
    l=np.zeros((H,W,4),np.float32); h,w=im.shape[:2]; x,y=int(round(x)),int(round(y)); x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
    if x1>x0 and y1>y0: l[y0:y1,x0:x1]=im[y0-y:y1-y,x0-x:x1-x]
    return l
def rr(w,h,r):
    m=np.zeros((h*2,w*2),np.uint8); R=r*2; cv2.rectangle(m,(R,0),(w*2-R,h*2),255,-1); cv2.rectangle(m,(0,R),(w*2,h*2-R),255,-1)
    for x in(R,w*2-R-1):
        for y in(R,h*2-R-1): cv2.circle(m,(x,y),R,255,-1)
    return cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
SW,SH=1179,2553; BZ=34
def phone_face(scr_png,br=1.12):
    s=L(scr_png)[...,:3]; w,h=SW+2*BZ,SH+2*BZ; o=np.zeros((h,w,4),np.float32); m=rr(w,h,150); m2=rr(w-10,h-10,145); o[...,3]=m
    o[...,:3]=np.array([.30,.40,.58])*m[...,None]; b=np.zeros((h,w),np.float32); b[5:-5,5:-5]=m2; o[...,:3]=o[...,:3]*(1-b[...,None])+np.array([.012,.016,.028])*b[...,None]
    sm=rr(SW,SH,118)[...,None]; o[BZ:-BZ,BZ:-BZ,:3]=o[BZ:-BZ,BZ:-BZ,:3]*(1-sm)+np.clip(s*br,0,1)*sm
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); g=np.clip(1-np.abs((xx+yy*.42)/w-1.05)/.30,0,1)**2*.05; o[...,:3]=np.clip(o[...,:3]+g[...,None]*np.array([.6,.8,1]),0,1)*(m[...,None]>0); return o
class Plane:   # плоскость телефона: центр, поворот, ширина
    def __init__(s,cam,C,yaw,pitch,roll,w):
        y,p,r=np.radians([yaw,pitch,roll]); Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]); Rx=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]]); Rz=np.array([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0],[0,0,1]])
        s.M=np.stack([cam.R,cam.U,-cam.F],1)@Ry@Rx@Rz; s.C=np.array(C,float); s.cam=cam; s.w=w; s.h=w*(SH+2*BZ)/(SW+2*BZ)
    def q(s,x,y,w,h,z=0):   # доли ширины телефона от левого верхнего угла
        o=[]
        for u,v in((x,y),(x+w,y),(x+w,y+h),(x,y+h)): o.append(s.cam.p(s.C+s.M@np.array([(u-.5)*s.w,s.h/2-v*s.w,z*s.w])))
        return np.float32(o)
def phone(c,pl,face,gl=(.18,.5,1),gop=.5,th=.075):
    hh=pl.h/pl.w; m=face[...,3:]*1; fr=warp(face,pl.q(0,0,1,hh))
    g=blur(fr[...,3],70)[...,None]*np.array(gl)*gop; c=scr(c,g)
    n=14
    for i in range(n,0,-1):
        t=i/n; col=np.array([.05,.075,.12])*(1.0 if 0<i<n else .7)+(np.array([.22,.34,.55]) if i in(2,n-1) else 0); s=np.concatenate([np.ones_like(face[...,:3])*col*m,m],2).astype(np.float32); c=over(c,warp(s,pl.q(0,0,1,hh,-th*t),True))
    return over(c,fr)
def notice(c,pl,png,x,y,w,z,op=.84,gl=(.2,.55,1)):
    a=L(png); h=w*a.shape[0]/a.shape[1]; l=warp(a,pl.q(x,y,w,h,z)); k=pl.cam.px(pl.C)*pl.w/600
    sh=warp(a,pl.q(x+.03,y+.05,w,h,0.01)); inside=warp(np.ones((400,200,4),np.float32),pl.q(0,0,1,pl.h/pl.w),True)[...,3:]
    c=c*(1-blur(sh[...,3],16*k)[...,None]*.5*inside)      # тень уведомления на экране
    c=scr(c,blur(l[...,3],26*k)[...,None]*np.array(gl)*.42*(1-l[...,3:]*.8)); return over(c,l,op,1.18)
def stone(N,M,seed=4):   # N px на сторону, M метров; высота и цвет
    r=np.random.default_rng(seed); px=N/M; h=np.zeros((N,N),np.float32); tone=np.zeros((N,N),np.float32); bh=.62
    yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/px
    def no(s,sd): 
        g=np.random.default_rng(sd).standard_normal((int(N/s)+3,int(N/s)+3)).astype(np.float32); return cv2.resize(g,(N,N),interpolation=cv2.INTER_CUBIC)
    wb=no(60,1)*.012+no(20,2)*.005; gap=np.ones((N,N),np.float32)
    nr=int(M/bh)+1
    for i in range(nr):
        x=-r.uniform(0,1.2); y0,y1=i*bh,(i+1)*bh; a,b=int(y0*px),min(N,int(y1*px)); 
        if a>=N: break
        while x<M:
            w=r.uniform(.85,1.7); s=slice(a,b),slice(max(0,int(x*px)),min(N,int((x+w)*px)))
            if s[1].stop>s[1].start:
                X=xx[s]+wb[s]; Y=yy[s]+wb[s]; d=np.minimum(np.minimum(X-x,x+w-X),np.minimum(Y-y0,y1-Y)); gap[s]=np.clip((d-.008)/.028,0,1); tone[s]=r.uniform(-.14,.14); h[s]=r.uniform(-.008,.008)+(xx[s]-x)*r.uniform(-.01,.01)
            x+=w
    cr=np.zeros((N,N),np.uint8)   # трещины
    for _ in range(130):
        p=r.uniform(0,N,2); a=r.uniform(0,6.28); 
        for k in range(int(r.integers(5,16))):
            a+=r.normal(0,.55); q=p+np.array([np.cos(a),np.sin(a)])*r.uniform(.05,.14)*px; cv2.line(cr,tuple(int(v) for v in p),tuple(int(v) for v in q),255,int(r.integers(2,6)),cv2.LINE_AA)
            if r.random()<.25:
                b=a+r.choice([-1,1])*r.uniform(.6,1.2); z=p+np.array([np.cos(b),np.sin(b)])*r.uniform(.05,.2)*px; cv2.line(cr,tuple(int(v) for v in p),tuple(int(v) for v in z),255,2,cv2.LINE_AA)
            p=q
    cr=blur(cr.astype(np.float32)/255,1.1); n=no(160,5)*.35+no(50,6)*.25+no(14,7)*.2+no(4,8)*.16
    hh=h+gap*.05+n*.006-cr*.03; alb=(.36+tone*.55+n*.045)*(.16+.84*gap)*(1-.8*cr)
    return hh,np.clip(alb,0.01,1),px
def bolts(c,segs,seed,col=(.55,.8,1),w=3):
    r=np.random.default_rng(seed); m=np.zeros((H,W),np.float32)
    def go(p,q,d,w):
        pts=[np.array(p,float),np.array(q,float)]; 
        for k in range(7):
            n=[]; 
            for a,b in zip(pts,pts[1:]): v=b-a; n+=[a,(a+b)/2+np.array([-v[1],v[0]])*r.normal(0,.13)]
            pts=n+[pts[-1]]
        cv2.polylines(m,[np.int32(np.array(pts)*8)],False,1.,max(1,int(w)),cv2.LINE_AA,3)
        if d:
            for _ in range(3): a=pts[int(r.integers(10,len(pts)-10))]; v=(np.array(q)-p)*.35; an=r.choice([-1,1])*r.uniform(.4,.9); go(a,a+np.array([v[0]*np.cos(an)-v[1]*np.sin(an),v[0]*np.sin(an)+v[1]*np.cos(an)]),d-1,w*.5)
    for p,q,ww in segs: go(p,q,2,ww*w)
    g=np.clip(blur(m,5)*1.3,0,1)[...,None]*np.array(col)*.9+blur(m,26)[...,None]*np.array(col)*1.6; return scr(scr(c,g),np.clip(m,0,1)[...,None]*np.array([.93,.98,1]))
def sparks(c,seed,n,col,reg=(0,0,W,H),sz=(1,4)):
    r=np.random.default_rng(seed); m=np.zeros((H,W),np.float32)
    for _ in range(n):
        x,y=r.uniform(reg[0],reg[2]),r.uniform(reg[1],reg[3]); s=r.uniform(*sz)*r.uniform(.4,1); cv2.ellipse(m,((x,y),(s,s*r.uniform(1.5,5)),r.uniform(-25,25)),float(r.uniform(.3,1)),-1,cv2.LINE_AA)
    return scr(c,(m[...,None]+blur(m,6)[...,None]*2.2)*np.array(col))
ITEMS=REPO+'icons/items/'
def item(n,h=None,w=None,rot=0,gain=1.0):
    a=trim(L(ITEMS+n+'.png'),.12); k=h/a.shape[0] if h else w/a.shape[1]; b=rs(a,a.shape[1]*k,a.shape[0]*k)
    if rot:
        hh,ww=b.shape[:2]; d=int(np.hypot(hh,ww))+4; o=np.zeros((d,d,4),np.float32); o[(d-hh)//2:(d-hh)//2+hh,(d-ww)//2:(d-ww)//2+ww]=b; b=cv2.warpAffine(o,cv2.getRotationMatrix2D((d/2,d/2),rot,1),(d,d),flags=cv2.INTER_CUBIC); b=np.clip(b,0,1); ys,xs=np.where(b[...,3]>.06); b=b[ys.min():ys.max()+1,xs.min():xs.max()+1]
    b[...,:3]=np.minimum(b[...,:3]*gain,b[...,3:]); return b
def items(c,cx,by,u,LST,rim=(.45,.72,1),lit=1.0):   # (имя, вид размера, dx, основание dy, поворот) в долях u (высота кристалла)
    SZ=dict(c=('h',1.),p=('h',.9),r=('h',.74),b=('w',1.95),s=('w',1.35),B=('w',237/196),S=('h',1.32),e=('h',1.22),m=('h',1.02),k=('h',1.10),e2=('h',1.037),m2=('h',.867)); ls=[]; 
    for n,k,dx,dy,rot in LST:
        t,v=SZ[k]; im=item(n,**{t:v*u},rot=rot); x=cx+dx*u-im.shape[1]/2; y=by+dy*u-im.shape[0]; ls.append((im,x,y,k))
    for im,x,y,k in ls:   # тень к зрителю
        h,w=im.shape[:2]; l=np.zeros((H,W),np.float32); cv2.ellipse(l,(int(x+w/2),int(y+h-.05*u)),(int(w*.56),int(.15*u)),0,0,360,1.,-1,cv2.LINE_AA); c=c*(1-blur(l,.06*u)[...,None]*.85)
        al=cv2.resize(im[::-1,:,3],(w,int(h*.55))); s=np.zeros((int(h*.55),w,4),np.float32); s[...,3]=al*np.linspace(.75,0,int(h*.55))[:,None]; c=over(c,put(s,x,y+h-.10*u)*1.0)
    for im,x,y,k in ls:
        l=put(im,x,y); a=l[...,3]; up=np.clip(a-np.roll(a,int(max(2,.016*u)),0),0,1); up=np.minimum(blur(up,1.6)*1.5,1)*a
        occ=blur(np.roll(a,int(.05*u),0),.06*u)[...,None]; c=c*(1-occ*.45*(1-l[...,3:])); sh=np.linspace(1.12,.72,im.shape[0]); g=np.ones((H,1),np.float32); y0=int(y); ya,yb=max(0,y0),min(H,y0+im.shape[0]); g[ya:yb,0]=sh[ya-y0:yb-y0]; l[...,:3]*=(g*lit)[...,None]; c=over(c,np.clip(l,0,1)); c=scr(c,up[...,None]*np.array(rim)*.8)
    return c
def seal_rgb(k): return L(SRC+f'seal_{k}.png')
def save(c,p): Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8)).save(p)
TCACHE={}
def title(size,y,k=.45,x=W/2,al='center'):
    from playwright.sync_api import sync_playwright
    import base64,tempfile
    TT=tempfile.mktemp('.png')
    f=base64.b64encode(open([p for p in __import__('glob').glob(REPO+'fonts/*') if 'rbitron' in p][-1],'rb').read()).decode()
    h=f'''<style>@font-face{{font-family:O;src:url(data:font/woff2;base64,{f});font-weight:400 900}}body{{margin:0;background:#0000}}.t{{position:absolute;left:0;width:{W}px;text-align:center;font-family:O;white-space:nowrap}}
    .g{{background:linear-gradient(#fff 18%,#d8ecff 50%,#6fb4ff 88%);-webkit-background-clip:text;color:#0000}}</style>
    <div class=t style="top:{y}px;font-size:{size}px;font-weight:900;letter-spacing:.06em;text-indent:.06em;line-height:1.1;filter:drop-shadow(0 0 3px #bfe0ffaa) drop-shadow(0 0 22px #2f8dffdd) drop-shadow(0 6px 30px #000c)"><span class=g>SOLO LEVELING</span></div>
    <div class=t style="top:{y+size*1.16}px;font-size:{size*k}px;font-weight:700;letter-spacing:.34em;text-indent:.34em;line-height:1.1;color:#cfe6ff;filter:drop-shadow(0 0 14px #2f8dffcc) drop-shadow(0 3px 14px #000d)">DAILY TRAINING</div>'''
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport={'width':W,'height':H}); g.set_content(h); g.evaluate('document.fonts.ready'); g.wait_for_timeout(500); g.screenshot(path=TT,omit_background=True)
    a=L(TT); a[...,:3]*=a[...,3:]; return a
