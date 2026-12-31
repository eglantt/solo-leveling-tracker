from PIL import Image,ImageOps
import numpy as np
from scipy import ndimage as nd
import sys
U='/mnt/user-data/uploads/'
for k,n in(('silver','523c53f8'),('gold','8e117268')):
    a=np.asarray(ImageOps.exif_transpose(Image.open(U+n+'-image.jpg')).convert('RGB')).astype('float32')/255; print(a.shape)
    mn=a.min(2); bg=mn>.90; lb,c=nd.label(bg); S=np.bincount(lb.ravel()); S[0]=0; H=[i for i in range(1,c+1) if S[i]>6000]; print(k,[int(S[i]) for i in H])
    out=nd.binary_dilation(np.isin(lb,H),iterations=1); m=~out; lb,c=nd.label(nd.binary_opening(m,iterations=2)); S=np.bincount(lb.ravel()); S[0]=0; m=nd.binary_fill_holes(lb==S.argmax())&~out if False else (lb==S.argmax()); m=nd.binary_erosion(m,iterations=3); al=nd.gaussian_filter(m.astype('float32'),1.3)
    ins=nd.binary_erosion(m,iterations=4); ix=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); C=np.where(ins[...,None],a,a[ix[0],ix[1]])
    ys,xs=np.where(m); s=round(max(np.ptp(xs),np.ptp(ys))*256/248); cx,cy=(xs.min()+xs.max())//2,(ys.min()+ys.max())//2; P=np.pad(np.dstack([C*al[...,None],al]),((200,200),(200,200),(0,0)))[cy+200-s//2:cy+200-s//2+s,cx+200-s//2:cx+200-s//2+s]
    for z,t in((512,'b'),(128,'s')):
        ch=np.dstack([np.asarray(Image.fromarray(P[...,q]).resize((z,z),Image.LANCZOS)) for q in range(4)]); q=np.clip(ch[...,3:],0,1); Image.fromarray((np.dstack([np.clip(ch[...,:3]/np.maximum(q,1e-3),0,1),q])*255).round().astype('uint8'),'RGBA').save(f'/tmp/cr/t_{k}_{t}.png',optimize=True)
