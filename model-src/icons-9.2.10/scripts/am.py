s=open('/tmp/ic/art.py').read(); a=s.split("P={'crystal")[0]; r=s[s.index("FR={"):s.index("\nrun()\n")]; exec(a)
P={'amulet_will':('22d04bea-image.jpg','e3e8e931-image.jpg'),'amulet_continuity':('e05a68c3-image.jpg','fdf5e506-image.jpg'),'sphere_growth':(None,'38879a3f-image.jpg')}
r=r.replace("FR={'bone_bead':168,'potion_growth':216}","FR={'amulet_will':252,'amulet_continuity':251,'sphere_growth':232}").replace("L>.10","L>.12"); exec(r); run()
from PIL import ImageDraw,ImageFont
V='/tmp/vv/icons/items/'; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24); O=Image.new('RGB',(5*520,3*660),(9,24,42)); d=ImageDraw.Draw(O)
for i,k in enumerate(P):
    ref=V+k+'.png' if 'sphere' not in k else '/tmp/ic/ref_sphere.png'
    if 'sphere' in k:   # эталон — плотная сфера 256 из присланного раньше, на тёмном
        import os,shutil
        if not os.path.exists(ref): shutil.copyfile('/tmp/ic/keep_sphere.png',ref)
    o=np.asarray(Image.open(ref).convert('RGBA')).astype(float)/255; n=np.asarray(Image.open(f'/tmp/ic/o_{k}.png').convert('RGBA')).astype(float)/255; q=np.linspace(0,1,41); vo=o[...,:3].max(2)[o[...,3]>.9]; v=n[...,:3].max(2); vn=v[n[...,3]>.9]; X=np.quantile(vn,q); Y=np.quantile(vo,q); X[0]=Y[0]=0; X[-1]=Y[-1]=1; X=np.maximum.accumulate(X+np.arange(41)*1e-6); Y=np.convolve(np.pad(Y,2,mode='edge'),np.ones(5)/5,'valid'); Y[0]=0; Y[-1]=1; Y=np.maximum.accumulate(Y); R=np.clip(np.interp(v,X,Y)/np.maximum(v,1e-3),0,2.6)
    print(k,'медиана: сейчас',round(float(np.median(vo)),2),'новый',round(float(np.median(vn)),2))
    L=[('сейчас',V+k+'.png'),('А: новый как есть',f'/tmp/ic/o_{k}.png')]
    for t,w in(('Б: 50%',.5),('В: 75%',.75),('Г: 100%, как сейчас',1)):
        c=np.clip(n[...,:3]*(1+(R-1)*w)[...,None],0,1); p=f'/tmp/ic/{int(w*100)}_{k}.png'; Image.fromarray((np.dstack([c,n[...,3]])*255).round().astype('uint8'),'RGBA').save(p,optimize=True); L.append((t,p))
    for j,(t,p) in enumerate(L):
        m=Image.open(p).convert('RGBA').resize((500,500),Image.LANCZOS); O.paste(m,(j*520+10,i*660+44),m); d.text((j*520+260,i*660+8),t,font=f,fill='white',anchor='mt'); s2=m.resize((88,88),Image.LANCZOS); O.paste(s2,(j*520+216,i*660+555),s2)
O.save('/mnt/user-data/outputs/amulety_i_sfera.png')
