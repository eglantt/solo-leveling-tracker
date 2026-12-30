import cv2,numpy as np,json
from scipy import ndimage as ndi
exec(open('/tmp/seal/split.py').read().split("for k,(cy_,xs)")[0]); M=json.load(open('/tmp/seal/meta.json'))
lab8=np.ones((3,3)); Q=np.sqrt(.5)
def rest(k,ms): r=B[k].copy(); [np.logical_and(r,~m,out=r) for m in ms]; return r
# ---- Договор, Сосредоточение
for k in ('contract','focus'):
  b=B[k]; r=R(k); cx,cy=C[k]; m=M[k]; D=np.zeros_like(b)
  for c in m['big']: D|=disc(c,7)
  for c in m['small']: D|=disc(c,7)
  L=[]
  rune=b&ann(k,822 if k=='contract' else 829,917 if k=='contract' else 925)&~D; rune0=rune
  stars=b&np.any([disc([*c[:2],147]) for c in m['big']],0); mr=b&np.any([(np.hypot(X-c[0],Y-c[1])>173)&(np.hypot(X-c[0],Y-c[1])<214) for c in m['big']],0)&~np.any([disc(c,7) for c in m['small']],0)
  # мечи / стрелы: белые области, целиком лежащие в коридоре диагонали
  blades=np.zeros_like(b); lw,_=ndi.label(~b)
  sil=[]
  for q,(ux,uy) in enumerate(((1,-1),(1,1),(-1,1),(-1,-1))):   # СВ, ЮВ, ЮЗ, СЗ
    s=((X-cx)*ux+(Y-cy)*uy)*Q; t=((X-cx)*-uy+(Y-cy)*ux)*Q; a=abs(t)
    if k=='contract': cor=(s>255)&(s<812)&(((a<46))|((s>520)&(s<668)&(a<128)))
    else:
      up=uy<0; cor=(s>285)&(s<(905 if up else 850))&((a<22)|((s>640)&(s<905)&(a<95) if up else (s>590)&(s<850)&(a<100)))
    ids=np.unique(lw[cor]); ids=ids[ids>0]; n=np.bincount(lw.ravel()); inn=np.bincount(lw[cor],minlength=len(n))
    ok=[i for i in ids if inn[i]>=.985*n[i]]
    w=np.isin(lw,ok); g=ndi.binary_dilation(w,lab8,iterations=9)
    z=ndi.binary_fill_holes(ndi.binary_closing(g,lab8,iterations=6)); z=ndi.binary_erosion(z,lab8,iterations=1)
    l,nn=ndi.label(z); 
    if nn>1: sz=ndi.sum(z,l,range(1,nn+1)); z=l==1+int(np.argmax(sz))
    if k=='focus' and not up: pass
    if k=='focus': z=z|((a<15.5)&(s>286)&(s<(700 if up else 800)))
    sil.append(z); blades|=z
  rune=rune&~blades; sw=b&blades
  sun=b&(r<305)&~blades; spi=sun&(r<(126 if k=='contract' else 153)); sun=sun&~spi
  inner=b&ann(k,325 if k=='contract' else 327,379 if k=='contract' else 382)&~D&~blades
  for n,x in(('rune',rune),('star',stars),('mrune',mr),('blade',sw),('sun',sun),('spi',spi),('inner',inner)): save(k,n,x)
  save(k,'body',rest(k,[rune,stars,mr,blades,sun,spi,inner])); np.save(f'out/sil_{k}.npy',np.array(sil))
# ---- Перенос
k='transfer'; b=B[k]; r=R(k)
P=[('out',ann(k,905,2000)),('rune',ann(k,789,905)),('star',ann(k,378,789)),('text',ann(k,313.5,364.5)),('istar',ann(k,146,303)),('core',r<131)]
for n,x in P: save(k,n,b&x)
save(k,'circ',rest(k,[x for _,x in P]))
# ---- Отречение
k='renunciation'; b=B[k]; r=R(k); D=np.any([disc(c,8) for c in M[k]['med']],0)
P=[('out',ann(k,927,2000)&~np.any([disc(c,0) for c in M[k]['med']],0)),('rune',ann(k,845,926)&~D),('inner',ann(k,324,372)&~D),('star',r<303)]
for n,x in P: save(k,n,b&x)
save(k,'body',rest(k,[x for _,x in P]))
# ---- Заморозка
k='freeze'; b=B[k]; r=R(k); cx,cy=C[k]; D=np.any([disc(c,5) for c in M[k]['vor']],0)
hx=np.maximum(abs(X-cx),abs((X-cx)*.5+(Y-cy)*.8660254)); hx=np.maximum(hx,abs((X-cx)*.5-(Y-cy)*.8660254)); print('шестигранник', [int(v) for v in np.unique(np.where(b[:, 1023]& (R(k)[:,1023]<300))[0])][:4])
P=[('vor',D),('out',ann(k,929,2000)&~D),('rune',ann(k,822,929)&~D),('cry',hx<229),]
wave=ann(k,689,777)&~D; P+=[('wave',wave)]; ice=(r<648)&~(hx<229); P+=[('ice',ice)]
for n,x in P: save(k,n,b&x)
save(k,'circ',rest(k,[x for _,x in P]))

import pickle
SP={}
for k,o in out.items():
  c=C[k]; A=[]
  for n,m in o.items():
    if n in('star','mrune') and k in('contract','focus'):
      for q,d in enumerate(M[k]['big']): A.append((n+str(q),m&disc([d[0],d[1],235]),[(d[0]),(d[1])]))
    elif n=='blade':
      z=np.load(f'out/sil_{k}.npy')
      for q in range(4): A.append((n+str(q),m&z[q],list(c))); A.append(('sil'+str(q),z[q],list(c)))
    elif n=='vor':
      for q,d in enumerate(M[k]['vor']): A.append((n+str(q),m&disc([d[0],d[1],100]),[d[0],d[1]]))
    else: A.append((n,m,list(c)))
  SP[k]=A
pickle.dump((SP,C,M),open('out/sp.pkl','wb'))
k='renunciation'; g={}
for n in('rune','inner'):
  m=out[k][n]; l,q=ndi.label(ndi.binary_dilation(m,lab8,iterations=9)); g[n]=[[int(x.start) for x in reversed(sl)]+[int(x.stop) for x in reversed(sl)] for sl in ndi.find_objects(l)]
print({n:len(v) for n,v in g.items()}); json.dump(g,open('out/glyphs.json','w'))
