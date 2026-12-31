import numpy as np
from scipy import ndimage as nd
C=np.load('/tmp/rz/mask.npy'); C=nd.binary_erosion(C,iterations=10); cx,cy=85+936,93+936; P=[]
for t in np.linspace(0,2*np.pi,720,endpoint=False):
    r=np.arange(0,1100); X=(cx+r*np.cos(t)).astype(int).clip(0,2047); Y=(cy+r*np.sin(t)).astype(int).clip(0,2047); R=r[C[Y,X]].max(); P.append(((cx+R*np.cos(t)-85)/1872*32+4,(cy+R*np.sin(t)-93)/1872*32+4))
def dp(p,e):
    if len(p)<3:return p
    a,b=np.array(p[0]),np.array(p[-1]); v=b-a; q=np.array(p); L=np.hypot(*v); D=np.abs(v[0]*(q[:,1]-a[1])-v[1]*(q[:,0]-a[0]))/L if L>1e-9 else np.hypot(*(q-a).T); k=D.argmax()
    return [p[0],p[-1]] if D[k]<e else dp(p[:k+1],e)[:-1]+dp(p[k:],e)
q=dp(P[:360],.22)[:-1]+dp(P[359:]+P[:1],.22)[:-1]; s='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in q)+' Z'; print(len(q),s); open('/tmp/rz/poly.txt','w').write(s)
print('старый круг выходит за камень на', round(max(16.5-np.hypot(x-20,y-20) for x,y in P),1),'не достаёт',round(max(np.hypot(x-20,y-20)-16.5 for x,y in P),1),'из 32')
