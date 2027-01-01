from PIL import Image
import numpy as np
from scipy import ndimage as nd
A=np.asarray(Image.open('/mnt/user-data/uploads/3effcda3-image.jpg').convert('RGB')).astype('float32'); B=np.asarray(Image.open('/mnt/user-data/uploads/a13503d0-image.jpg').convert('RGB')).astype('float32'); print(A.shape,B.shape)
def cut(I,holes=()):
    m=I.min(2); L,n=nd.label(m>222); sz=nd.sum(np.ones_like(m),L,range(1,n+1)); H,W=m.shape
    ed=set(np.unique(np.concatenate([L[0],L[-1],L[:,0],L[:,-1]])))
    H0=[L[o].flat[0]*0+i for i,o in enumerate(nd.find_objects(L),1) if any(abs(o[1].start-x)<2 and abs(o[0].start-y)<2 for x,y in holes)]; assert len(H0)==len(holes)
    if holes: H0+=[i for i,o in enumerate(nd.find_objects(L),1) if 1850<o[1].start<2010 and 560<o[0].start<660 and i not in ed and i not in H0]; print('пальцы',len(H0)-len(holes))
    bg=np.isin(L,[i+1 for i,s in enumerate(sz) if (i+1 in ed) or i+1 in H0]); 
    free=m>205; st=nd.generate_binary_structure(2,1); op=nd.binary_opening(np.pad(free,6,constant_values=True),iterations=2)[6:-6,6:-6]|(bg&(nd.uniform_filter(bg.astype(float),3)>.99)&np.isin(L,H0))
    L2,_=nd.label(op); keep=set(np.unique(L2[bg&op]))-{0}
    # участок считается фоном, если связан с краем листа или с настоящим просветом
    e2=set(np.unique(np.concatenate([L2[0],L2[-1],L2[:,0],L2[:,-1]])))|set(np.unique(L2[np.isin(L,H0)&op])); e2-={0}
    out=nd.binary_dilation(np.isin(L2,list(e2)),iterations=3,mask=free); out|=np.isin(L,H0); out|=nd.binary_propagation(out,structure=np.ones((3,3)),mask=m>226); out=nd.binary_dilation(out,mask=free); fg=~out
    q,k=nd.label(fg); sc=nd.sum(np.ones_like(m),q,range(1,k+1)); fg=np.isin(q,[i+1 for i,v in enumerate(sc) if v>400])
    # гладкий край: сглаженная граница, цвет крайних точек — без примеси белого
    al=np.clip((nd.gaussian_filter(fg.astype('float32'),1.0)-.38)/.4,0,1); inner=nd.binary_erosion(fg,iterations=2); ix=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True); ref=I[ix[0],ix[1]]; edge=~inner
    t=np.clip((m-ref.min(2))/40,0,1)[...,None]; C=np.where(edge[...,None],I*(1-t)+ref*t,I)
    return np.dstack([C,al*255]).clip(0,255).astype('uint8')
fa=cut(A); fb=cut(B,((1211,333),(1312,333),(1273,386),(1184,419),(1315,421),(580,1178))); s=A.shape[1]/2576
def box(f,x0,y0,x1,y1): 
    c=Image.fromarray(f).crop([int(v*s) for v in(x0,y0,x1,y1)]); b=c.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox(); return c.crop(b)
P={'armor_full':box(fa,230,20,980,1440),'armor_helmet':box(fb,470,30,880,700),'armor_pauldrons':box(fb,990,170,1590,550),'armor_bracers':box(fb,1600,60,2200,690),'armor_breastplate':box(fb,420,750,890,1440),'armor_greaves':box(fb,1660,750,2110,1449)}
for k,i in P.items():
    i.save(f'/tmp/arm/src_{k}.png'); print(k,i.size)
def fit(i,n,pad): 
    q=(n-2*pad)/max(i.size); w,h=[max(1,round(v*q)) for v in i.size]; a=np.asarray(i).astype('float32')/255; p=np.dstack([a[...,:3]*a[...,3:],a[...,3]]); c=np.dstack([np.asarray(Image.fromarray(p[...,j]).resize((w,h),Image.LANCZOS)) for j in range(4)]); al=np.clip(c[...,3:],0,1); o=Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(al,1e-3),0,1),al])*255).round().astype('uint8')); S=Image.new('RGBA',(n,n)); S.paste(o,((n-w)//2,(n-h)//2)); return S
if __name__=='__main__':
    for k,i in P.items():
        o=np.asarray(Image.open(f'/tmp/vv/icons/items/{k}.png').getchannel('A'))>12; yy,xx=np.where(o); print(k,'сейчас занимает',xx.min(),yy.min(),xx.max(),yy.max())
        fit(i,512,6).save(f'/tmp/arm/{k}.png'); fit(i,128,2).save(f'/tmp/arm/s_{k}.png')
    fit(P['armor_full'],1024,10).save('/tmp/arm/armor_full_1024.png')
    S=Image.new('RGB',(6*340,2*340)); 
    for r,bgc in enumerate(((10,12,20),(150,150,150))):
        for j,k in enumerate(P): t=Image.new('RGBA',(340,340),bgc+(255,)); q=Image.open(f'/tmp/arm/{k}.png').resize((340,340),Image.LANCZOS); t.alpha_composite(q); S.paste(t.convert('RGB'),(j*340,r*340))
    S.save('/tmp/arm/sheet.png')
