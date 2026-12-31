from PIL import Image,ImageDraw,ImageFont
import numpy as np,shutil
V='/tmp/vv/icons/items/'; M={'crystal_speed':'crystal_speed','crystal_insight':'crystal_insight','crystal_shadow':'crystal_shadow','s1':'seal_growth','s2':'seal_limit','bone_bead':'bone_bead'}
def med(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(float)/255; m=a[...,3]>.9; c=a[...,:3][m]; return c.mean(),[round(float(np.quantile(c.max(1),q)),3) for q in(.1,.5,.9)]
for k,n in M.items(): print(n,'было',med(V+n+'.png'),'стало',med(f'/tmp/ic/o_{k}.png'))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22); O=Image.new('RGB',(3*3*400,560),(9,24,42)); d=ImageDraw.Draw(O)
def small(p,o):
    a=np.asarray(Image.open(p)).astype('float32')/255; P=np.dstack([a[...,:3]*a[...,3:],a[...,3]]); c=np.dstack([np.asarray(Image.fromarray(P[...,i]).resize((128,128),Image.LANCZOS)) for i in range(4)]); w=np.clip(c[...,3:],0,1); Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(w,1e-3),0,1),w])*255).round().astype('uint8'),'RGBA').save(o,optimize=True)
for i,(k,t) in enumerate((('crystal_speed','Ускорения'),('crystal_insight','Прозрения'),('crystal_shadow','Теней'))):
    o=np.asarray(Image.open(V+k+'.png').convert('RGBA')).astype(float)/255; n=np.asarray(Image.open(f'/tmp/ic/o_{k}.png').convert('RGBA')).astype(float)/255; q=np.linspace(0,1,41); vo=o[...,:3].max(2)[o[...,3]>.9]; vn=n[...,:3].max(2)[n[...,3]>.9]; X=np.quantile(vn,q); Y=np.quantile(vo,q); X[0]=Y[0]=0; X[-1]=Y[-1]=1; X=np.maximum.accumulate(X+np.arange(41)*1e-6); Y=np.convolve(np.pad(Y,2,mode='edge'),np.ones(5)/5,'valid'); Y[0]=0; Y[-1]=1; Y=np.maximum.accumulate(Y)
    v=n[...,:3].max(2); r=np.interp(v,X,Y)/np.maximum(v,1e-3); so=np.median((o[...,:3].max(2)-o[...,:3].min(2))[o[...,3]>.9]/np.maximum(vo,.05)); c=np.clip(n[...,:3]*np.clip(r,0,2.4)[...,None],0,1); Image.fromarray((np.dstack([c,n[...,3]])*255).round().astype('uint8'),'RGBA').save(f'/tmp/ic/m_{k}.png',optimize=True); print(k,'подогнан',med(f'/tmp/ic/m_{k}.png'))
    for j,(p,tt) in enumerate(((V+k+'.png','сейчас'),(f'/tmp/ic/o_{k}.png','новый как есть'),(f'/tmp/ic/m_{k}.png','новый, яркость как сейчас'))): x=(i*3+j)*400; m=Image.open(p).convert('RGBA').resize((390,390),Image.LANCZOS); O.paste(m,(x+5,50),m); d.text((x+200,10),tt,font=f,fill='white',anchor='mt'); s=m.resize((88,88),Image.LANCZOS); O.paste(s,(x+156,455),s)
O.save('/mnt/user-data/outputs/artefakty_yarkost.png')
K=['crystal_speed','crystal_insight','crystal_shadow','seal_growth','seal_limit','potion_growth','bone_bead']
for a,b in(('s1','seal_growth'),('s2','seal_limit')):
    for z in 'os': shutil.copyfile(f'/tmp/ic/{z}_{a}.png',f'/tmp/ic/{z}_{b}.png')
