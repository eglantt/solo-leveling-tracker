import json,numpy as np
P=json.load(open('vplane.json')); n=np.array(P['n']); u=np.array(P['u']); v=np.array(P['v']); O=np.array(P['O'])
A=np.load('A1.npy').copy(); pc=np.load('pc.npy')
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
cnt=0
for sg in (1,-1):
    Q=A.copy(); Q[:,0]*=sg
    pm=Q-O; s=pm@u; t=pm@v; dn=pm@n
    w=ss(-0.004,0.006,s)*ss(0.125,0.10,s)*ss(0.0,0.008,t)*ss(0.12,0.10,t)*ss(0.016,0.008,np.abs(dn))*(Q[:,0]>0.004)
    Q=Q-np.outer(w*dn,n)
    Q[:,0]*=sg
    sel=(A[:,0]*sg>0)
    A[sel]=Q[sel]; cnt+=(w>0.5)[sel].sum()
print('flattened',cnt)
np.save('A2.npy',A)
