from PIL import Image,ImageOps
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'; P={'crystal_restoration':('e9582979','53779cf7'),'crystal_clarity':('b106450f','a562f60b'),'crystal_impulse':('b5649118','d8775d3a'),'shard_limit':('d7b757fb','65084a4c'),'shard_limit_double':('bd41c1de','df29e874')}
rd=lambda n:np.asarray(ImageOps.exif_transpose(Image.open(U+n+'-image.jpg')).convert('RGB')).astype('float32')/255
for k,(b,w) in P.items():
    B,W=rd(b),rd(w)
    A=np.clip(1-(W-B).mean(2),0,1)              # прозрачность по паре: фон → 0, предмет → 1
    core=A>.30; core=nd.binary_opening(core,iterations=2); lb,n=nd.label(core); S=np.bincount(lb.ravel()); S[0]=0; core=np.isin(lb,np.where(S>3000)[0]); m=nd.binary_fill_holes(core)
    holes=(m&~core); ho=nd.binary_opening((A<.12)&m,iterations=3); lb,n=nd.label(ho); S=np.bincount(lb.ravel()); big=[(i,int(S[i])) for i in range(1,n+1) if S[i]>1500]
    print(k,B.shape,'сдвиг пары',round(float(np.abs(W-B)[nd.binary_erosion(m,iterations=30)].mean()),3),'просветы',big)
    for i,_ in big: m&=~(lb==i)
    np.save(f'/tmp/cr/{k}_m.npy',m); m=nd.binary_erosion(m,iterations=2); al=nd.gaussian_filter(m.astype('float32'),1.3)
    # край: цвет берём изнутри, чтобы не было чёрной каймы
    ins=nd.binary_erosion(m,iterations=3); ix=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); C=np.where(ins[...,None],B,B[ix[0],ix[1]])
    ys,xs=np.where(m); x1,x2,y1,y2=xs.min(),xs.max(),ys.min(),ys.max(); s=round(max(x2-x1,y2-y1)*256/244); cx,cy=(x1+x2)//2,(y1+y2)//2
    P4=np.dstack([C*al[...,None],al]); pad=300; P4=np.pad(P4,((pad,pad),(pad,pad),(0,0))); P4=P4[cy+pad-s//2:cy+pad-s//2+s,cx+pad-s//2:cx+pad-s//2+s]
    for z,t in((512,'b'),(128,'s')):
        ch=np.dstack([np.asarray(Image.fromarray(P4[...,q]).resize((z,z),Image.LANCZOS)) for q in range(4)]); q=np.clip(ch[...,3:],0,1); Image.fromarray((np.dstack([np.clip(ch[...,:3]/np.maximum(q,1e-3),0,1),q])*255).round().astype('uint8'),'RGBA').save(f'/tmp/cr/{k}_{t}.png',optimize=True)
