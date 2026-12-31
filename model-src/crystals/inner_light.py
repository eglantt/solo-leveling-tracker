from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage as nd
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
G={'crystal_clarity':((.525,.845),(.80,1,.94),(.12,.90,.70)),'crystal_restoration':((.50,.81),(1,.90,.66),(1,.45,.10)),'crystal_impulse':((.50,.81),(.86,.91,1),(.34,.46,1))}
yy,xx=np.mgrid[:512,:512]/512.
def glow(k,p):
    a=np.asarray(Image.open(f'/tmp/cr/{k}_b.png')).astype(float)/255; (cx,cy),near,far=G[k]; dx=(xx-cx)/1.45; dy=yy-cy; dy=np.where(dy<0,dy/1.15,dy); r=np.hypot(dx,dy)   # шире по горизонтали, вверх тянется по кристаллам
    c=a[...,:3]; L=c.mean(2); loc=nd.gaussian_filter(L*a[...,3],14)/np.maximum(nd.gaussian_filter(a[...,3],14),1e-3); tex=np.clip((L/np.maximum(loc,.05))**1.5,.25,1.9)[...,None]   # грани остаются видны
    add=(np.exp(-(r/.105)**2)*.80)[...,None]*np.array(near)+(np.exp(-(r/.215)**2)*.62)[...,None]*np.array(far)
    add=np.clip(add*tex*p,0,.97); o=1-(1-c)*(1-add); return Image.fromarray((np.dstack([np.clip(o,0,1),a[...,3]])*255).round().astype('uint8'),'RGBA')
if __name__=='__main__':
    O=Image.new('RGB',(4*520,3*690+40),(3,10,20)); d=ImageDraw.Draw(O)
    for q,t in enumerate(['прежний','без света','65%','70%']): d.text((q*520+260,10),t,font=f,fill='white',anchor='mt')
    for r,k in enumerate(G):
        for q,m in enumerate([Image.open(f'/home/claude/v928/icons/items/{k}.png').convert('RGBA'),glow(k,0),glow(k,.65),glow(k,.70)]):
            x,y=q*520,40+r*690; b=m.resize((512,512),Image.LANCZOS); O.paste(b,(x+4,y+5),b); s=m.resize((128,128),Image.LANCZOS); O.paste(s,(x+196,y+540),s)
    O.save('/mnt/user-data/outputs/kristally_svet_2.png')
