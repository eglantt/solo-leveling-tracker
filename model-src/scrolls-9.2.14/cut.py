from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/%s-image.jpg'
F={'blue':'a4374b76','freeze':'da23f705','freezeB':'3314734e','grey':'8b32a997','red_gold':'8fa70121','orange':'bd5a0115','green_glow':'7ad738c1','green':'35b10986','red':'194ad999','purple':'e0c93724','lava':'0e3b1fb8','black_blue':'a9376b12','red_green':'65cb5258','black_purple':'8d97e315'}
L={k:np.asarray(Image.open(U%v).convert('RGB')).astype('float32') for k,v in F.items()}; print({v.shape for v in L.values()})
def outer(I,t):
    m=I.min(2)>t; l,n=nd.label(m); e=set(np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])))-{0}; o=np.isin(l,list(e))
    # просветы внутри верёвки/под краем: крупные чисто белые
    sz=nd.sum(m,l,range(1,n+1)); mn=nd.mean(I.min(2),l,range(1,n+1)); 
    ob=nd.find_objects(l); H=[(i+1,int(s),round(float(q),1),(ob[i][1].start,ob[i][0].start)) for i,(s,q) in enumerate(zip(sz,mn)) if i+1 not in e and s>60 and q>248]; return o,H
fg={}
for k in F:
    if k=='freezeB': continue
    o,H=outer(L[k],236); fg[k]=~nd.binary_opening(np.pad(o,4,constant_values=True),iterations=1)[4:-4,4:-4]; print(k,'внутри белые',H[:6],'совпад. с синим',round(float((fg[k]&fg['blue']).sum()/(fg[k]|fg['blue']).sum()),4))
np.savez_compressed('/tmp/scr/fg.npz',**fg)
def small(a,n,pad,box):
    x0,y0,x1,y1=box; a=a[y0:y1,x0:x1]; s=max(a.shape[:2]); q=np.zeros((s,s,4),'float32'); oy,ox=(s-a.shape[0])//2,(s-a.shape[1])//2; q[oy:oy+a.shape[0],ox:ox+a.shape[1]]=a; z=n-2*pad
    c=np.dstack([np.asarray(Image.fromarray(q[...,j]).resize((z,z),Image.LANCZOS)) for j in range(4)]); w=np.clip(c[...,3:],0,1); r=np.zeros((n,n,4)); r[pad:-pad,pad:-pad]=np.dstack([np.clip(c[...,:3]/np.maximum(w,1e-3),0,1),w]); return Image.fromarray((r*255).round().astype('uint8'),'RGBA')
def rgba(k):
    I=L[k]
    if k=='freeze':
        W,B=L['freeze'],L['freezeB']; al=np.clip(1-(W-B).mean(2)/255,0,1); al=np.clip((al-.06)/.86,0,1); core=nd.binary_erosion(fg['freeze'],iterations=9); al=np.where(core,1,al); lb,n=nd.label(al>.15); sz=nd.sum(al>.15,lb,range(1,n+1)); al*=nd.binary_dilation(np.isin(lb,[i+1 for i,s in enumerate(sz) if s>3000]),iterations=2)
        C=np.where(core[...,None],W,np.clip(B/np.maximum(al,.25)[...,None],0,255)); return np.dstack([C/255*al[...,None],al]).astype('float32')
    g=fg['blue'] if k=='green_glow' else fg[k]
    l,n=nd.label(g); sz=nd.sum(g,l,range(1,n+1)); g=np.isin(l,[i+1 for i,s in enumerate(sz) if s>3000])
    m=I.min(2); w,n=nd.label(m>240); ob=nd.find_objects(w)
    for i,o in enumerate(ob):
        x,y=o[1].start,o[0].start
        if (1150<x<1670 and 1180<y<1520) or (685<x<775 and 770<y<900):
            if (w[o]==i+1).sum()>25: g&=~nd.binary_dilation(w==i+1,iterations=2)
    al=np.clip((nd.gaussian_filter(g.astype('float32'),1.3)-.45)/.45,0,1); inn=nd.binary_erosion(g,iterations=4); ix=nd.distance_transform_edt(~inn,return_distances=False,return_indices=True); ref=I[ix[0],ix[1]]
    rope=np.zeros_like(g); rope[1060:1540,1130:1680]=True; rope[760:900,670:790]=True
    t=np.where(inn,0,np.clip((m-ref.min(2)-8)/45,0,1))[...,None]; C=I*(1-t)+ref*t
    d=nd.distance_transform_edt(g); fr=rope&(d<22)&((I.max(2)-m)<34)&(m>95); a2=np.clip((232-m)/(232-95),0,1)
    al=np.where(fr,np.minimum(al,a2**1.3),al); C=np.where(fr[...,None],np.minimum(C,np.clip((I-(1-a2[...,None])*255)/np.maximum(a2,.3)[...,None],0,130)),C)
    return np.dstack([C/255*al[...,None],al]).astype('float32')
if __name__=='__main__':
    yy,xx=np.where(fg['blue']); box=(xx.min()-6,yy.min()-6,xx.max()+7,yy.max()+7); print(box)
    R=[k for k in F if k!='freezeB']
    for k in R: a=rgba(k); small(a,512,6,box).save(f'/tmp/scr/{k}.png'); small(a,128,2,box).save(f'/tmp/scr/s_{k}.png')
    S=Image.new('RGB',(5*400,3*400),(10,12,20))
    for i,k in enumerate(R):
        bg=(10,12,20) if (i+i//5)%2 else (70,75,85); t=Image.new('RGBA',(400,400),bg+(255,)); t.alpha_composite(Image.open(f'/tmp/scr/{k}.png').resize((400,400),Image.LANCZOS)); S.paste(t.convert('RGB'),(i%5*400,i//5*400))
    S.save('/tmp/scr/sheet.png')
    t=Image.new('RGBA',(1536,1024),(10,12,20,255))
    for i,(k,b) in enumerate((('freeze',(230,150,486,406)),('blue',(250,230,420,400)),('green_glow',(150,110,390,350)),('blue',(20,300,200,480)),('lava',(250,230,420,400)),('orange',(130,140,300,310)))): t.alpha_composite(Image.open(f'/tmp/scr/{k}.png').crop(b).resize((512,512),Image.LANCZOS),(i%3*512,i//3*512))
    t.convert('RGB').save('/tmp/scr/zoom.png')
