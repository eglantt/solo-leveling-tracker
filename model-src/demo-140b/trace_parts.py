import pickle,cv2,numpy as np,potrace,json,sys
k=sys.argv[1]; SP,C,M=pickle.load(open('out/sp.pkl','rb')); g=cv2.imread(f'src/{k}.jpg',0).astype(np.float32); S=2; R={}
for n,m,c in SP[k]:
  ys,xs=np.where(m)
  if not len(xs): print('пусто',k,n); continue
  x0,x1,y0,y1=max(0,xs.min()-8),min(2048,xs.max()+9),max(0,ys.min()-8),min(2048,ys.max()+9)
  mm=m[y0:y1,x0:x1]
  if n.startswith('sil'): v=np.where(mm,0,255).astype(np.float32)
  else: v=np.where(cv2.dilate(mm.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0,g[y0:y1,x0:x1],255.)
  u=cv2.GaussianBlur(cv2.resize(v,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(0,0),1.1)
  f=lambda p:f'{round(p.x/S+x0,1):g} {round(p.y/S+y0,1):g}'; d=''
  for q in potrace.Bitmap(~(u<128)).trace(turdsize=8,alphamax=1.0,opttolerance=.9):
    d+='M'+f(q.start_point)
    for s in q.segments: d+=('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else ('C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
    d+='Z'
  R[n]=dict(d=d,c=[round(float(c[0]),1),round(float(c[1]),1)])
json.dump(R,open(f'out/parts_{k}.json','w')); print(k,len(R),sum(len(x['d']) for x in R.values())//1024,'КБ')
