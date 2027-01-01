# Колокол и обруч — отдельными слоями (2048): обруч — кольцо между двумя овалами, участок под звеном закрыт соседним; колокол — задний слой (всё, кроме обруча) и передняя ветвь звена поверх обруча.
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as N
exec(open('/tmp/bell/cut.py').read().replace("F={'light':'106c45b3','plain':'f38aaf67','dark':'f3d5fa5f'}","F={'light':'106c45b3'}").replace("o=o.crop(","FULL=o; o=o.crop("))
a=np.asarray(FULL).astype(float); y,x=np.mgrid[:2048,:2048]; A=a[...,3]; CX,CY=1024,1057; P=[];Q=[]
for t in np.radians(np.arange(-70,250,2)):
    c,s=np.cos(t),np.sin(t); r=np.arange(700,960); v=A[np.clip(np.rint(CY+s*r).astype(int),0,2047),np.clip(np.rint(CX+c*r).astype(int),0,2047)]>128; k=np.nonzero(v)[0]; e=i=k[-1]
    while i>0 and v[i-1]: i-=1
    if 50<e-i<130: P.append((CX+c*r[e],CY+s*r[e])); Q.append((CX+c*r[i],CY+s*r[i]))
def ell(p):
    p=np.array(p); X=(p-1024)/1000
    for _ in range(3):
        M=np.c_[X[:,0]**2,X[:,0]*X[:,1],X[:,1]**2,X]; s=np.linalg.lstsq(M,np.ones(len(X)),rcond=None)[0]; d=abs(M@s-1); X=X[d<=max(.004,np.quantile(d,.93))]
    return s,len(X),d.mean()
def val(s): u=(x-1024)/1000; v=(y-1024)/1000; f=s[0]*u*u+s[1]*u*v+s[2]*v*v+s[3]*u+s[4]*v-1; g=np.hypot(2*s[0]*u+s[1]*v+s[3],s[1]*u+2*s[2]*v+s[4])/1000; return f/g   # приблизительно расстояние до овала, точки
so,no,do=ell(P); si,ni,di=ell(Q); print('точек',no,ni,'отклонение',round(do,4),round(di,4)); O=val(so); I=val(si)
band=np.clip(3-O,0,1)*np.clip(I+3,0,1)
pol=Image.new('L',(2048*2,)*2,0); p=[(462,60),(466,180),(474,232),(478,300),(480,345),(560,345),(564,270),(556,200),(540,140),(520,100)]; ImageDraw.Draw(pol).polygon([((760+u/1.56)*2,(40+v/1.56)*2) for u,v in p],fill=255); pol=np.asarray(pol.resize((2048,2048),Image.LANCZOS))/255.
# белые просветы у звена, не снятые вырезкой
w=(a[...,:3].min(2)>225)&(x>900)&(x<1150)&(y<420); lb,n=N.label(w); z=np.bincount(lb.ravel()); hole=np.isin(lb,[i for i in range(1,n+1) if z[i]>150]); hole&=N.binary_dilation(hole,iterations=1); print('просветы',[int(v) for v in z[1:] if v>150])
hoop=a.copy(); hoop[...,3]*=band
# участок под звеном — сдвигом вдоль самого обруча (угол меняется, место поперёк кольца прежнее): края сходятся без ступеньки
cx,cy=1024,1057; th=np.arctan2(y-cy,x-cx); R=np.hypot(x-cx,y-cy); TT=np.radians(np.arange(-180,181,1.)); 
def rad(s):   # радиус овала по направлению
    out=[]
    for t in TT:
        c_,s_=np.cos(t)/1000,np.sin(t)/1000; u0,v0=(cx-1024)/1000,(cy-1024)/1000; qa=s[0]*c_*c_+s[1]*c_*s_+s[2]*s_*s_; qb=2*s[0]*u0*c_+s[1]*(u0*s_+v0*c_)+2*s[2]*v0*s_+s[3]*c_+s[4]*s_; qc=s[0]*u0*u0+s[1]*u0*v0+s[2]*v0*v0+s[3]*u0+s[4]*v0-1; out.append((-qb+np.sqrt(qb*qb-4*qa*qc))/(2*qa))
    return np.array(out)
RO,RI=rad(so),rad(si); g=lambda T,t:np.interp(t,TT,T); d=np.radians(17); t2=np.where(x<1030,th-d,th+d); uu=(R-g(RI,th))/(g(RO,th)-g(RI,th)); r2=g(RI,t2)+uu*(g(RO,t2)-g(RI,t2)); X=cx+r2*np.cos(t2); Y=cy+r2*np.sin(t2)
src=np.dstack([N.map_coordinates(a[...,k],[Y,X],order=1) for k in range(4)]); src[...,3]*=band
m=np.clip(np.minimum(x-890,1180-x)/30,0,1)*(y<330); hoop=hoop*(1-m[...,None])+src*m[...,None]
a[...,3]=np.where(hole&((O>-4)|(I<4)|(y<420)),0,a[...,3]) if 0 else a[...,3]; back=a.copy(); back[...,3]*=1-np.clip(7-O,0,1)*np.clip(I+7,0,1); inside=(I<0)|((O>0)&(x>900)&(x<1150)&(y<220)); back[...,3]*=inside
front=a.copy(); front[...,3]*=pol*np.clip(14-O,0,1)*np.clip(I+14,0,1)
S=[Image.fromarray(q.clip(0,255).astype('uint8'),'RGBA') for q in(hoop,back,front)]
for n_,q in zip(('hoop','back','front'),S): q.save(f'/tmp/bell/L_{n_}.png')
T=Image.new('RGB',(2100,720),(60,20,70)); px,py=int(1024),int(200)
for k,ang in enumerate((0,7,-7)):
    f=Image.new('RGBA',(2048,2048),(0,0,0,0)); R=lambda q:q.rotate(ang,Image.BICUBIC,center=(px,py)); [f.alpha_composite(q) for q in(R(S[1]),S[0],R(S[2]))]; g=f.resize((690,690),Image.LANCZOS); T.paste(g,(k*700+5,15),g)
T.save('/tmp/bell/chk3.png'); f=Image.new('RGBA',(2048,2048),(60,20,70,255)); R=lambda q:q.rotate(7,Image.BICUBIC,center=(px,py)); [f.alpha_composite(q) for q in(R(S[1]),S[0],R(S[2]))]; f.crop((780,60,1280,560)).resize((700,700)).convert('RGB').save('/tmp/bell/chk4.png')

# тот же кадр, что у light.png, 512 и 128
bb=FULL.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); w_,h_=bb[2]-bb[0],bb[3]-bb[1]; q_=int(max(w_,h_)/.94); ox,oy=(q_-w_)//2-bb[0],(q_-h_)//2-bb[1]
for n_,q in zip(('hoop','back','front'),S):
    f=Image.new('RGBA',(q_,q_)); f.paste(q,(ox,oy)); g5=f.resize((512,512),Image.LANCZOS); g5.save(f'/tmp/bell/{n_}.png',optimize=True); g5.resize((128,128),Image.LANCZOS).save(f'/tmp/bell/s_{n_}.png',optimize=True)
print('ось качания, %:',round((1024+ox)/q_*100,2),round((200+oy)/q_*100,2))
f=Image.new('RGBA',(512,512)); [f.alpha_composite(Image.open(f'/tmp/bell/{n}.png')) for n in('back','hoop','front')]; L=np.asarray(Image.open('/tmp/bell/light.png')).astype(float); D=np.abs(np.asarray(f).astype(float)-L)[...,3]; print('прямо: отличие прозрачности от исходной, точек >40:',int((D>40).sum()))
