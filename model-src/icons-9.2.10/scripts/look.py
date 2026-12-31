from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
S=dict(box_onyx='13fff1fe',box_dark_quartz='2cfa4325',potion_restoration='87f7753c',potion_growth='cfce1d62',potion_restoration_full='eaa6e7d3',box_basalt='dc1b9b43',box_obsidian='03c419c6',box_crimson='c7cbe3a3',box_purple='3b2babcf',box_scarlet='83de7cb6',box_shadow='84565c2c',sphere_growth='26259de3',key_purple='e38355ef',key_scarlet='b0d18e1a',key_shadow='8f9fc37d',key_crimson='648c5fc8',title_novice='a07f00ba',title_determined='8fa36588')
for k,n in S.items():
    im=Image.open(U+n+'-image.png'); a=np.asarray(im.convert('RGBA')); al=a[...,3]; L=a[...,:3].max(2); 
    i=''
    if al.min()<255: m=al>127; ys,xs=np.where(m); i=f'прозр: контур {xs.min()},{ys.min()}-{xs.max()},{ys.max()}; полупрозрачных {((al>8)&(al<247)).mean()*100:.1f}%'
    else: c=np.r_[L[:12].ravel(),L[-8:].ravel()]; i=f'фон чёрный: шум средний {c.mean():.1f} макс {c.max()}'
    print(k,im.size,im.mode,i)
# чёрный фон, сильно осветлить тени — где настоящий край
B=['box_crimson','box_purple','box_scarlet','box_shadow','key_purple','key_scarlet','key_shadow','key_crimson','title_novice']
O=Image.new('RGB',(5*520,2*520))
for i,k in enumerate(B):
    a=np.asarray(Image.open(U+S[k]+'-image.png').convert('RGB')).astype(float)/255; b=np.clip(a*1.0,0,1)**.35; O.paste(Image.fromarray((b*255).astype('uint8')).resize((512,512),Image.LANCZOS),(i%5*520,i//5*520))
O.save('/tmp/ic/look.png')
