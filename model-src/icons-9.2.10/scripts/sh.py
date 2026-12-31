from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
a=np.asarray(Image.open('/tmp/ic/o_box_shadow.png')).astype('float32')/255; al=a[...,3]; col=np.array([.78,.10,.92])
yy,xx=np.mgrid[:256,:256]; edge=np.minimum.reduce([xx,yy,255-xx,255-yy]); fade=np.clip(edge/7,0,1)   # к границе картинки гаснет полностью
def mk(p):
    g=(nd.gaussian_filter(al,2.2)*.75+nd.gaussian_filter(al,6)*.65)*p*fade; g=np.clip(g,0,.85)*(1-al); A=al+g; C=(a[...,:3]*al[...,None]+col*g[...,None])/np.maximum(A,1e-3)[...,None]; return Image.fromarray((np.dstack([np.clip(C,0,1),A])*255).round().astype('uint8'),'RGBA')
def sm(im):
    b=np.asarray(im).astype('float32')/255; P=np.dstack([b[...,:3]*b[...,3:],b[...,3]]); c=np.dstack([np.asarray(Image.fromarray(P[...,t]).resize((128,128),Image.LANCZOS)) for t in range(4)]); w=np.clip(c[...,3:],0,1); return Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(w,1e-3),0,1),w])*255).round().astype('uint8'),'RGBA')
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22); L=[('было',Image.open('/tmp/vv/icons/items/box_shadow.png').convert('RGBA')),('без сияния',mk(0)),('А: 50%',mk(.5)),('Б: 65%',mk(.65)),('В: 80%',mk(.8))]
O=Image.new('RGB',(5*420,560),(5,13,26)); d=ImageDraw.Draw(O)
for i,(t,m) in enumerate(L):
    d.text((i*420+210,8),t,font=f,fill='white',anchor='mt'); v=m.resize((400,400),Image.LANCZOS); O.paste(v,(i*420+10,40),v); s=sm(m)
    for q,z in((110,96),(260,64)): x,y=i*420+q,490-z//2; d.rectangle((x-8,y-8,x+z+8,y+z+8),outline=(64,130,170)); v=s.resize((z,z),Image.LANCZOS); O.paste(v,(x,y),v)
    if t[0] in 'АБВ': m.save(f'/tmp/ic/shadow_{"ABV"["АБВ".index(t[0])]}.png',optimize=True)
O.save('/mnt/user-data/outputs/shkatulka_teney.png')
