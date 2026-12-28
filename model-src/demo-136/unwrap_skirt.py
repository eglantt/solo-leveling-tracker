# Справка. Развёртка юбки вокруг оси (угол × высота): радиус наружной поверхности → work/unwrap_L.npz / unwrap_R.npz и картинка unwrap.png с сеткой —
# по ней выбраны опорные точки SU / SD в 2_project.py. Повторять нужно, только если меняется форма юбки.
# Запуск: python3 unwrap_skirt.py [R]
import numpy as np,json,base64,trimesh,cv2,sys
A=json.load(open('armor.json')); g=lambda k,t:np.frombuffer(base64.b64decode(A[k]),t)
P=g('pos',np.int16).reshape(-1,3).astype(float)*1e-4; I=g('idx',np.uint16).reshape(-1,3).astype(int); PC=g('pc',np.uint8)
R=len(sys.argv)>1 and sys.argv[1]=='R'
if R: P=P*[-1,1,1]
m=trimesh.Trimesh(P,np.ascontiguousarray(I[PC==1][:,[0,2,1]] if R else I[PC==1]),process=False)
W,H=560,480; ph=np.radians(np.linspace(100,-100,W)); y=np.linspace(1.05,.63,H)   # слева — зад, справа — перед? phi=0 наружу, + к заду
AX=(.05,.03)
D=np.stack([np.cos(ph),0*ph,-np.sin(ph)],1)  # phi>0 → z<0 (зад)
r=np.zeros((H,W)); nn=np.zeros((H,W,3))
for i in range(0,H,8):
    yy=np.repeat(y[i:i+8],W); O=np.column_stack([np.full(len(yy),AX[0]),yy,np.full(len(yy),AX[1])]); d=np.tile(D,(len(y[i:i+8]),1))
    h,ri,ti=m.ray.intersects_location(O,d); ri=np.asarray(ri,int); h=np.asarray(h).reshape(-1,3); q=np.linalg.norm(h-O[ri],axis=1)
    rr=np.zeros(len(yy)); tt=np.full(len(yy),-1)
    for a,b,c in zip(ri,q,ti):
        if b>rr[a]: rr[a]=b;tt[a]=c
    r[i:i+8]=rr.reshape(-1,W); n_=m.face_normals[tt]; n_[tt<0]=0; nn[i:i+8]=n_.reshape(-1,W,3)
np.savez('work/unwrap_%s.npz'%('R' if R else 'L'),r=r,n=nn)
c=((nn+1)*110).astype(np.uint8); c[r==0]=0
e=np.abs(np.diff(r,axis=0,prepend=r[:1]))>.004; c[e]=(0,0,255)
c=cv2.resize(c,None,fx=3,fy=3,interpolation=0)
for k in range(-100,101,20):
    x=int((100-k)/200*W*3); cv2.line(c,(x,0),(x,H*3),(255,255,255),1); cv2.putText(c,str(k),(x+3,20),0,.7,(255,255,255),2)
for v in np.arange(.65,1.05,.05):
    j=int((1.05-v)/.42*H*3); cv2.line(c,(0,j),(W*3,j),(255,255,255),1); cv2.putText(c,f'{v:.2f}',(3,j-3),0,.7,(255,255,255),2)
cv2.imwrite('unwrap.png',c)
