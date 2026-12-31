from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
import sys
for w in(50,75,100):
    p=f'/tmp/ic/{w}_sphere_growth.png'; a=np.asarray(Image.open(p)).astype(float)/255; c=a[...,:3]
    if w==75:
        for y in range(218,300,6): print(y,[round(float(c[y:y+4,x:x+8].min(2).mean()),3) for x in range(84,160,8)])
    # серая добавка: минимум каналов, сглаженный вдоль; вычитаем внутри окна с мягкими боками и чётким низом
    g=np.zeros((512,512)); lo=c.min(2)
    yb=286; ref=np.median(lo[yb+4:yb+14,95:125]); 
    for y in range(205,yb):
        q=np.percentile(lo[max(205,y-3):y+1,96:122],25); g[y,:]=max(0,q-ref)
    xx=np.arange(512); mx=np.clip((xx-91)/3,0,1)*np.clip((149-xx)/10,0,1); g*=mx; o=np.clip(c-g[...,None],0,1); o=np.where(a[...,3:]>0,o,c); Image.fromarray((np.dstack([o,a[...,3]])*255).round().astype('uint8'),'RGBA').save(f'/tmp/ic/fix{w}_sphere_growth.png',optimize=True)
O=Image.new('RGB',(1230,620),(9,24,42))
for i,n in enumerate(('75','fix75')): m=Image.open(f'/tmp/ic/{n}_sphere_growth.png'); t=Image.new('RGBA',m.size,(9,24,42,255)); t.alpha_composite(m); O.paste(t.crop((60,180,310,430)).convert('RGB').resize((600,600),Image.LANCZOS),(5+i*615,10))
O.save('/tmp/ic/sz.png')
