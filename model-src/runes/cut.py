from PIL import Image,ImageOps
import numpy as np,glob,os
from scipy import ndimage as nd
F=sorted(glob.glob('/tmp/rz/a/*.jpeg'))+sorted(glob.glob('/tmp/rz/b/*.jpeg')); M=[];A=[]
def mask(a):
    bg=a.min(2)>232; lb,n=nd.label(bg); e=np.setdiff1d(np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]),[0]); st=nd.binary_opening(~np.isin(lb,e),iterations=4); lb,n=nd.label(st); st=lb==1+np.argmax(np.bincount(lb.ravel())[1:]); return nd.binary_fill_holes(st)
for p in F:
    a=np.asarray(Image.open(p).convert('RGB')); m=mask(a); M.append(m)
S=sum(m.astype(np.uint8) for m in M); C=S>=13; ys,xs=np.where(C); print('общий контур',xs.min(),ys.min(),xs.max(),ys.max())
for i,m in enumerate(M): print(i+1,round((m&C).sum()/(m|C).sum(),4),end='; ')
np.save('/tmp/rz/mask.npy',C)
C=nd.binary_erosion(C,iterations=4); al=nd.gaussian_filter(C.astype('float32'),1.5)
w=max(xs.max()-xs.min(),ys.max()-ys.min()); k=round(w*256/244); cx,cy=(xs.min()+xs.max())//2,(ys.min()+ys.max())//2; x0,y0=cx-k//2,cy-k//2; print('\nкадр',x0,y0,k)
os.makedirs('/tmp/rz/o',exist_ok=True)
for i,p in enumerate(F):
    a=np.asarray(Image.open(p).convert('RGB')).astype('float32')/255; P=np.dstack([a*al[...,None],al])[y0:y0+k,x0:x0+k]
    for s,t in((512,'b'),(256,'m'),(128,'s')):
        ch=np.dstack([np.asarray(Image.fromarray(P[...,q]).resize((s,s),Image.LANCZOS)) for q in range(4)]); q=np.clip(ch[...,3:],0,1); o=np.dstack([np.clip(ch[...,:3]/np.maximum(q,1e-3),0,1),q]); Image.fromarray((o*255).round().astype('uint8'),'RGBA').save(f'/tmp/rz/o/{i+1:02d}{t}.png',optimize=True)
