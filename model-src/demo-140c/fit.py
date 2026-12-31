import cv2,numpy as np,json
from scipy import ndimage as ndi
from scipy.optimize import minimize
C={'contract':(1023.4,1023.7),'freeze':(1023.2,1024.3),'focus':(1023.3,1024.3),'renunciation':(1023.5,1026.2),'transfer':(1023.3,1024.9)}
Y,X=np.mgrid[0:2048,0:2048].astype(np.float32); T=np.linspace(0,2*np.pi,720,endpoint=False)
G={k:cv2.imread(f'/tmp/seal/src/{k}.jpg',0) for k in C}; B={k:G[k]<128 for k in C}; meta={}
def sc(I,x,y,r): return float(cv2.remap(I,(x+r*np.cos(T)).astype(np.float32)[None],(y+r*np.sin(T)).astype(np.float32)[None],1).mean())
def fit(k,x,y,r0,r1):   # самый внешний полный круг около (x,y)
  I=cv2.GaussianBlur(B[k].astype(np.float32),(0,0),2.5); best=(0,)
  for r in np.arange(r0,r1,2.):
    for dx in range(-10,11,2):
      for dy in range(-10,11,2):
        s=sc(I,x+dx,y+dy,r)+r*2e-4
        if s>best[0]: best=(s,x+dx,y+dy,r)
  m=minimize(lambda p:-sc(I,*p),best[1:],method='Nelder-Mead'); return [round(float(v),1) for v in m.x]+[round(-m.fun,2)]
S=2048/1932
disc=lambda c,g=0: np.hypot(X-c[0],Y-c[1])<c[2]+g
out={}
def save(k,n,m): out.setdefault(k,{})[n]=m; cv2.imwrite(f'/tmp/seal/out/L_{k}_{n}.png',np.where(m,0,255).astype(np.uint8))
def R(k): return np.hypot(X-C[k][0],Y-C[k][1])
def ann(k,a,b): r=R(k); return (r>a)&(r<b)
for k,(cy_,xs) in {'contract':(0,[(966,402),(1530,966),(966,1531),(402,966)]),'focus':(0,[(966,397),(1535,966),(966,1536),(397,966)])}.items():
  big=[fit(k,x*S,y*S,205,240) for x,y in xs]; sx=[(966,154),(1777,966),(966,1778),(154,966)] if k=='contract' else [(966,149),(1782,966),(966,1783),(149,966)]
  sm=[fit(k,x*S,y*S,84,104) for x,y in sx]; inn=[fit(k,x*S,y*S,146,175) for x,y in xs]; print(k,'большие',big,'малые',sm,'внутр',inn)
  meta[k]={'big':big,'small':sm,'inn':inn}
for k in ['freeze']:
  v=[fit(k,C[k][0]+861*np.sin(a),C[k][1]-861*np.cos(a),78,100) for a in np.arange(6)*np.pi/3]; print(k,v); meta[k]={'vor':v}
k='renunciation'; med=[fit(k,966*S,358*S,290,312),fit(k,1462*S,1246*S,250,276),fit(k,966*S,1572*S,290,312),fit(k,470*S,1246*S,250,276)]; print(k,med); meta[k]={'med':med}
json.dump(meta,open('/tmp/seal/meta.json','w'))
