import cv2,numpy as np,potrace,json
from scipy import ndimage as nd
g=cv2.imread('/mnt/user-data/uploads/37a49f24-image.jpg',0).astype(np.float32); m=g<128; l,n=nd.label(m,np.ones((3,3))); ob=nd.find_objects(l); CX,CY=1023.5,1025.
P={}
def add(k,i): P.setdefault(k,np.zeros_like(m))[ob[i-1]]|=(l[ob[i-1]]==i)
cent=[]
for i in range(1,n+1):
    o=ob[i-1]; yy,xx=np.nonzero(l[o]==i)
    if len(yy)<6: continue
    xx=xx+o[1].start; yy=yy+o[0].start; r=np.hypot(xx-CX,yy-CY); a=np.degrees(np.arctan2(yy.mean()-CY,xx.mean()-CX)); near=abs((a+22.5)%45-22.5); rm=np.hypot(xx.mean()-CX,yy.mean()-CY)
    if r.min()>900: add('out',i)
    elif r.min()>795: add('sol%d'%(int(round(a/45))%8) if near<4.5 and 825<rm<880 and max(o[0].stop-o[0].start,o[1].stop-o[1].start)<105 else 'rune',i)
    elif r.max()>800 and len(yy)>1e5: add('frame',i)
    elif rm>600: add('gem%d'%(int(round(a/45))%8),i)
    elif r.max()<97: add('sun',i)
    elif r.max()<290: add('flower',i)
    elif rm<400: add('oct',i)
    else: add('inner',i)
S=2; R={}
for k,mm in sorted(P.items()):
    ys,xs=np.where(mm); x0,x1,y0,y1=max(0,xs.min()-8),min(2048,xs.max()+9),max(0,ys.min()-8),min(2048,ys.max()+9); c=(CX,CY)
    if k[:3] in('sol','gem'): c=((xs.min()+xs.max())/2,(ys.min()+ys.max())/2)
    if k[:3]=='gem':   # центр луны — по кругу рамки: окружность вокруг знака
        q=nd.distance_transform_edt(~P['frame'] if 'frame' in P else ~m); 
        Y,X=np.mgrid[int(c[1])-45:int(c[1])+46,int(c[0])-45:int(c[0])+46]; f=q[Y,X]; j=np.unravel_index(f.argmax(),f.shape); c=(float(X[j]),float(Y[j])); rr=float(f.max()); print(k,'центр луны',c,'радиус просвета',round(rr),'знак',round(float(np.hypot(xs-c[0],ys-c[1]).max())))
    v=np.where(cv2.dilate(mm[y0:y1,x0:x1].astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0,g[y0:y1,x0:x1],255.).astype(np.float32); u=cv2.GaussianBlur(cv2.resize(v,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(0,0),1.1); F=lambda p:f'{round(p.x/S+x0,1):g} {round(p.y/S+y0,1):g}'; d=''
    for q in potrace.Bitmap(~(u<128)).trace(turdsize=8,alphamax=1.0,opttolerance=.9):
        d+='M'+F(q.start_point)
        for t in q.segments: d+=('L'+F(t.c)+'L'+F(t.end_point)) if t.is_corner else ('C'+F(t.c1)+' '+F(t.c2)+' '+F(t.end_point))
        d+='Z'
    R[k]=dict(d=d,c=[round(c[0],1),round(c[1],1)])
json.dump(R,open('/tmp/ex/parts_exclusion.json','w')); print({k:len(v['d'])//1024 for k,v in R.items()},'всего КБ',sum(len(v['d']) for v in R.values())//1024)
open('/tmp/ex/seal_exclusion.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048">'+''.join(f'<path id="{k}" fill-rule="evenodd" d="{v["d"]}"/>' for k,v in R.items())+'</svg>')
