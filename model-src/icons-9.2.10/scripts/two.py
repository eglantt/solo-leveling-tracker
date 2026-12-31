from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'; rd=lambda n:np.asarray(Image.open(U+n).convert('RGB')).astype('float32')/255
def out(k,C,m,er,z=512,fr=244):
    m=nd.binary_erosion(m,iterations=er); al=nd.gaussian_filter(m.astype('float32'),1.3); ins=nd.binary_erosion(m,iterations=3); ix=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); C=np.where(ins[...,None],C,C[ix[0],ix[1]])
    ys,xs=np.where(m); s=round(max(np.ptp(xs),np.ptp(ys))*256/fr); cx,cy=(xs.min()+xs.max())//2,(ys.min()+ys.max())//2; P=np.pad(np.dstack([C*al[...,None],al]),((400,400),(400,400),(0,0)))[cy+400-s//2:cy+400-s//2+s,cx+400-s//2:cx+400-s//2+s]
    for z,t in((512,'o'),(128,'s')):
        c=np.dstack([np.asarray(Image.fromarray(P[...,q]).resize((z,z),Image.LANCZOS)) for q in range(4)]); w=np.clip(c[...,3:],0,1); Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(w,1e-3),0,1),w])*255).round().astype('uint8'),'RGBA').save(f'/tmp/ic/{t}_{k}.png',optimize=True)
W,B=rd('427daaa5-image.jpg'),rd('a4d3140c-image.jpg'); A=1-(W-B).mean(2); m=A>.35; m=nd.binary_opening(m,iterations=3); lb,n=nd.label(m); m=nd.binary_fill_holes(lb==1+np.argmax(np.bincount(lb.ravel())[1:])); out('tablet_of_reassessment',B,m,2)
g=np.asarray(Image.open(U+'89a977c1-image.png').convert('RGBA')).astype('float32')/255; print(g.shape,'прозр',round(float((g[...,3]<.5).mean()),2)); m=g[...,3]>.5; m=nd.binary_opening(m,iterations=2); lb,n=nd.label(m); m=lb==1+np.argmax(np.bincount(lb.ravel())[1:])
h=nd.binary_fill_holes(m)&~m; lb,n=nd.label(h); c=np.bincount(lb.ravel()); print('просветы',sorted(c[1:],reverse=True)[:8]); m|=np.isin(lb,[i for i in range(1,n+1) if c[i]<3000]); m=nd.gaussian_filter(m.astype('float32'),4)>.5; out('box_gift_blue',g[...,:3],m,7,fr=248)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22); O=Image.new('RGB',(4*530,690),(9,24,42)); d=ImageDraw.Draw(O)
for i,(t,p) in enumerate([('Скрижаль: было','/tmp/vv/icons/items/tablet_of_reassessment.png'),('Скрижаль: стало','/tmp/ic/o_tablet_of_reassessment.png'),('Подарочная: в приложении','/tmp/vv/icons/items/box_gift.png'),('Новая, в запас','/tmp/ic/o_box_gift_blue.png')]):
    d.text((i*530+265,8),t,font=f,fill='white',anchor='mt'); x=Image.open(p).convert('RGBA'); v=x.resize((512,512),Image.LANCZOS); O.paste(v,(i*530+9,40),v); s=x.resize((128,128),Image.LANCZOS)
    for q,z in((150,88),(300,64)): v=s.resize((z,z),Image.LANCZOS); O.paste(v,(i*530+q,620-z//2),v)
O.save('/mnt/user-data/outputs/skrizhal_i_shkatulka.png')
