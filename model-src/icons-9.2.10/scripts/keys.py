s=open('/tmp/ic/cut.py').read(); a,b=s.split("for k in S:\n    a=rd(k)"); exec(a)
def poly(P):
    i=Image.new('L',(1024,1024),0); ImageDraw.Draw(i).polygon([(x*4,y*4) for x,y in P],fill=255); return np.asarray(i)>0
ADD={'key_crimson':[[(17,239),(28,213),(43,226)],[(73,165),(79,163),(92,177),(87,182)],[(179,38),(191,45),(186,63),(179,60)]],'key_shadow':[[(14,238),(17,208),(44,232)],[(180,30)]*3]}
for k in('key_shadow','key_crimson','key_purple','key_scarlet'):
    a=rd(k); L0=a[...,:3].max(2); L=nd.gaussian_filter(up(L0,1024),2.2); dark=k in ADD
    t=.062 if dark else .10; m=L>t; lb,n=nd.label(m); keep=np.unique(lb[big(L>.25,400)]); m=np.isin(lb,keep[keep>0]); m=nd.binary_opening(m,iterations=5)
    for P in ADD.get(k,[]): m|=poly(P)
    st=nd.generate_binary_structure(2,1)
    if dark: m=nd.binary_fill_holes(nd.binary_closing(m,st,iterations=9))
    else:
        h=nd.binary_fill_holes(m)&~m; lb,n=nd.label(h); c=np.bincount(lb.ravel()); c[0]=0; deep=[i for i in range(1,n+1) if c[i]>=200 and np.percentile(L[lb==i],20)<.085]; m|=h&~np.isin(lb,deep)
    m=big(m,3000); m=nd.gaussian_filter(m.astype('float32'),4)>.5   # зубчики края — ровная линия
    save(k,a[...,:3],m,2.4)
