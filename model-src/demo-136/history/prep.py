import json,base64,numpy as np
k=json.load(open('/tmp/kn/k.json'))
A=np.frombuffer(base64.b64decode(k['pos']),np.float32).reshape(-1,3).astype(np.float64)
bd=np.load('body.npz'); B=bd['P'].astype(np.float64)
H=A[:,1].max()-A[:,1].min(); s=1.80/H
A=A.copy(); A[:,0]-= (A[:,0].min()+A[:,0].max())/2; A[:,1]-=A[:,1].min(); A*=s
mb=(B[:,1]>1.0)&(B[:,1]<1.4); ma=(A[:,1]>1.0)&(A[:,1]<1.4)
A[:,2]+=B[mb,2].mean()-A[ma,2].mean()
np.save('A0.npy',A)
