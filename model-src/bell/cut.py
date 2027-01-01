# вырезка колокола с белого фона: фон — заливкой от краёв и внутри обруча; край — по белизне, цвет края очищен от белого
import numpy as np, sys
from PIL import Image, ImageOps
from scipy import ndimage as N
F={'light':'106c45b3','plain':'f38aaf67','dark':'f3d5fa5f'}
for k,f in F.items():
    im=ImageOps.exif_transpose(Image.open(f'/mnt/user-data/uploads/{f}-image.jpg')).convert('RGB'); a=np.asarray(im).astype(float); H,W,_=a.shape
    w=a.min(2)>=238; L,n=N.label(w); sz=np.bincount(L.ravel()); ids=[i for i in range(1,n+1) if sz[i]>H*W*.0015]
    bg=np.isin(L,ids); print(k,W,H,[(i,int(sz[i])) for i in ids][:8])
    bg=N.binary_closing(bg,iterations=2); near=N.binary_dilation(bg,iterations=5)
    al=np.ones((H,W)); mn=a.min(2); soft=np.clip((250-mn)/(250-170),0,1); al[near]=soft[near]; al[bg]=0
    al=np.where(N.binary_erosion(~bg,iterations=5),1,al)
    A=np.clip(al,1e-3,1)[...,None]; c=np.clip((a-255*(1-A))/A,0,255); c=np.where(al[...,None]>=.999,a,c)
    o=Image.fromarray(np.dstack([c,al*255]).astype('uint8'),'RGBA'); o=o.crop(o.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()); m=max(o.size); q=Image.new('RGBA',(int(m/.94),)*2); q.paste(o,((q.width-o.width)//2,(q.height-o.height)//2))
    q.resize((512,512),Image.LANCZOS).save(f'/tmp/bell/{k}.png'); q.resize((512,512),Image.LANCZOS).resize((128,128),Image.LANCZOS).save(f'/tmp/bell/s_{k}.png')
