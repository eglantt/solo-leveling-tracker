import cv2,numpy as np,potrace,sys,time,json
k=sys.argv[1]; t=time.time()
g=cv2.imread(f'/tmp/seal/src/{k}.jpg',0).astype(np.float32); S=2
u=cv2.resize(g,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); u=cv2.GaussianBlur(u,(0,0),1.1)
b=u<128
pl=potrace.Bitmap(~b).trace(turdsize=8,alphamax=1.0,opttolerance=0.9)
f=lambda p:f'{round(p.x/S,1):g} {round(p.y/S,1):g}'
out=[];n=0
for c in pl:
  d='M'+f(c.start_point)
  for s in c.segments:
    n+=1
    d+=('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else ('C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
  out.append(d+'Z')
json.dump(out,open(f'/tmp/seal/out/{k}.json','w'))
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048"><path fill="#000" fill-rule="evenodd" d="{"".join(out)}"/></svg>'
open(f'/tmp/seal/out/{k}.svg','w').write(svg)
import cairosvg,gzip
cairosvg.svg2png(bytestring=svg.encode(),write_to=f'/tmp/seal/out/{k}.png',output_width=2048,background_color='#fff')
r=cv2.imread(f'/tmp/seal/out/{k}.png',0); A=g<128; B=r<128
K=np.ones((3,3),np.uint8); near=lambda X,Y:(X&~cv2.dilate(Y.astype(np.uint8),K,iterations=2).astype(bool)).sum()
print(k,'контуров',len(out),'отрезков',n,'svg КБ',len(svg)//1024,'сжато',len(gzip.compress(svg.encode()))//1024,'несовпадение %.2f%% линий'%((A^B).sum()/A.sum()*100),'потеряно дальше 2 точек',near(A,B),'лишнего',near(B,A),'%.0f с'%(time.time()-t))
