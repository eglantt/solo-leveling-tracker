from PIL import Image,ImageDraw,ImageFont,ImageOps
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
T=dict(title_marathoner=('a4225bc7','Марафонец'),title_unbreakable=('7a3b0042','Несокрушимый'),hz_A=('fa6d6667','Горизонт А'),title_wanderer=('09daa47a','Бегущий'),title_determined=('0a253442','Целеустремлённый'),title_unyielding=('8042e349','Непреклонный'),title_tireless=('8001810a','Неутомимый'),hz_B=('1a26af62','Горизонт Б'),title_awakened=('b0fbe1e7','Пробужденный'),title_breaker=('5bf8ee29','Сокрушитель'),title_gate_trader=('e37e7c89','Торговец Врат'))
if __name__=='__main__':
  for k,(n,t) in T.items():
    im=ImageOps.exif_transpose(Image.open(U+n+'-image.jpg')).convert('RGB'); z0=im.size[0]
    if z0<2048: im=im.resize((2048,2048),Image.LANCZOS)
    a=np.asarray(im).astype('float32')/255; mn=a.min(2); sat=a.max(2)-mn
    bg=(mn>.80)&(sat<.10); lb,q=nd.label(bg); e=np.setdiff1d(np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]),[0]); m=~np.isin(lb,e); m=nd.binary_opening(m,iterations=6); lb,q=nd.label(m); m=nd.binary_fill_holes(lb==1+np.argmax(np.bincount(lb.ravel())[1:]))
    m=nd.binary_closing(np.pad(m,30),iterations=6)[30:-30,30:-30]; m=nd.gaussian_filter(m.astype('float32'),4)>.5; m=nd.binary_erosion(m,iterations=5)
    al=nd.gaussian_filter(m.astype('float32'),1.6); ins=nd.binary_erosion(m,iterations=5); ix=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); C=np.where(ins[...,None],a,a[ix[0],ix[1]])
    ys,xs=np.where(m); s=round(max(np.ptp(xs),np.ptp(ys))*256/246); cx,cy=(xs.min()+xs.max())//2,(ys.min()+ys.max())//2; P=np.pad(np.dstack([C*al[...,None],al]),((200,200),(200,200),(0,0)))[cy+200-s//2:cy+200-s//2+s,cx+200-s//2:cx+200-s//2+s]
    for z,t2 in((512,'o'),(128,'s')):
        c=np.dstack([np.asarray(Image.fromarray(P[...,w]).resize((z,z),Image.LANCZOS)) for w in range(4)]); w=np.clip(c[...,3:],0,1); Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(w,1e-3),0,1),w])*255).round().astype('uint8'),'RGBA').save(f'/tmp/ic/{t2}_{k}.png',optimize=True)
    print(k,z0,np.ptp(xs),np.ptp(ys))
  f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22); O=Image.new('RGB',(6*400,2*540),(9,24,42)); d=ImageDraw.Draw(O)
  for i,(k,(n,t)) in enumerate(T.items()):
    x,y=i%6*400,i//6*540; d.text((x+200,y+8),t,font=f,fill='white',anchor='mt'); m=Image.open(f'/tmp/ic/o_{k}.png').resize((380,380),Image.LANCZOS); O.paste(m,(x+10,y+38),m); s=Image.open(f'/tmp/ic/s_{k}.png')
    for q,z in((60,88),(180,64),(280,32)): v=s.resize((z,z),Image.LANCZOS); O.paste(v,(x+q,y+475-z//2),v)
  O.save('/tmp/ic/tt.png')
