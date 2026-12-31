from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
def rd(n):
    im=Image.open(U+n).convert('RGB'); im=im.resize((2048,2048),Image.LANCZOS) if im.size[0]!=2048 else im; return np.asarray(im).astype('float32')/255
def big(m): lb,n=nd.label(m); return lb==1+np.argmax(np.bincount(lb.ravel())[1:])
P={'crystal_speed':('b8f6a551-image.jpg','9d48f412-image.jpg'),'crystal_insight':('b1dcab5c-image.jpg','05daca33-image.jpg'),'crystal_shadow':('927df810-image.jpg','52fe77c8-image.jpg'),'s1':('458d45d1-image.jpg',None),'s2':('f64bf824-image.jpg',None),'potion_growth':('976e545e-image.jpg',None),'bone_bead':(None,'420d4ebb-image.png')}
FR={'bone_bead':168,'potion_growth':216}
def run():
  for k,(w,b) in P.items():
    if w and b: W,B=rd(w),rd(b); A=1-(W-B).mean(2); m=big(nd.binary_opening(A>.35,iterations=3)); C=B; er=3; print(k,'сдвиг',round(float(np.abs(W-B)[nd.binary_erosion(m,iterations=30)].mean()),3))
    elif w:
        C=rd(w); mn=C.min(2); sat=C.max(2)-mn; lb,n=nd.label((mn>(.90 if k=='potion_growth' else .82))&(sat<.10)); e=np.setdiff1d(np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]),[0]); m=big(nd.binary_opening(~np.isin(lb,e),iterations=6)); er=5
    else:
        C=rd(b); L=nd.gaussian_filter(C.max(2),2); m=big(L>.10); yy,xx=np.mgrid[:2048,:2048]; Y,X=np.where(m); cx,cy=(X.min()+X.max())/2,(Y.min()+Y.max())/2; print('бусина',np.ptp(X),np.ptp(Y)); m=((xx-cx)/(np.ptp(X)/2))**2+((yy-cy)/(np.ptp(Y)/2))**2<1; er=8
    m=nd.binary_fill_holes(m); m=nd.binary_closing(np.pad(m,30),iterations=5)[30:-30,30:-30]; m=nd.gaussian_filter(m.astype('float32'),4)>.5; m=nd.binary_erosion(m,iterations=er); al=nd.gaussian_filter(m.astype('float32'),1.6); ins=nd.binary_erosion(m,iterations=5); ix=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); D=np.where(ins[...,None],C,C[ix[0],ix[1]])
    ys,xs=np.where(m); s=round(max(np.ptp(xs),np.ptp(ys))*256/FR.get(k,248)); cx,cy=(xs.min()+xs.max())//2,(ys.min()+ys.max())//2; q0=np.pad(np.dstack([D*al[...,None],al]),((700,700),(700,700),(0,0)))[cy+700-s//2:cy+700-s//2+s,cx+700-s//2:cx+700-s//2+s]
    for z,t in((512,'o'),(128,'s')):
        c=np.dstack([np.asarray(Image.fromarray(q0[...,i]).resize((z,z),Image.LANCZOS)) for i in range(4)]); w_=np.clip(c[...,3:],0,1); Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(w_,1e-3),0,1),w_])*255).round().astype('uint8'),'RGBA').save(f'/tmp/ic/{t}_{k}.png',optimize=True)
run()
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20); V='/tmp/vv/icons/items/'
K=[('crystal_speed','Кристалл Ускорения'),('crystal_insight','Кристалл Прозрения'),('crystal_shadow','Кристалл Теней'),('s1','первая печать'),('s2','вторая печать'),('potion_growth','Зелье Роста'),('bone_bead','Костяная бусина')]
O=Image.new('RGB',(7*360,2*400+20),(9,24,42)); d=ImageDraw.Draw(O)
old={'s1':'seal_growth','s2':'seal_limit'}
for i,(k,t) in enumerate(K):
    for r,p in enumerate((V+old.get(k,k)+'.png',f'/tmp/ic/o_{k}.png')): m=Image.open(p).convert('RGBA').resize((340,340),Image.LANCZOS); O.paste(m,(i*360+10,r*400+36),m); d.text((i*360+180,r*400+8),(t)+(': было' if not r else ': стало'),font=f,fill='white',anchor='mt')
O.save('/tmp/ic/art.png')
