# Шаг 4. Готовая геометрия доспеха для Blender и других редакторов → armor_master.glb (метры, пол y = 0, вперёд +z)
import json,base64,numpy as np,trimesh
A=json.load(open('armor.json')); d=lambda k,t:np.frombuffer(base64.b64decode(A[k]),t)
N=['helmet','cuirass','greaves','gauntlets']; sc=trimesh.Scene()
from PIL import Image; import io
im=np.asarray(Image.open(io.BytesIO(base64.b64decode(A['img'].split(',')[1]))).convert('RGB')).astype(float); H,W=im.shape[:2]
P=d('pos',np.int16).reshape(-1,3)*1e-4; I=d('idx',np.uint16).reshape(-1,3).astype(int); pc=d('pc',np.uint8); uv=d('uv',np.uint16).reshape(-1,6)/65535; vs=d('vs',np.uint8)/200; side=vs>1.2; vs=np.minimum(vs,1)
n=trimesh.Trimesh(P,I,process=False).vertex_normals; sm=lambda q:im[np.clip((q[:,1]*H).astype(int),0,H-1),np.clip((q[:,0]*W).astype(int),0,W-1)]
f=np.maximum(n[:,2],0)**3; b=np.maximum(-n[:,2],0)**3; s=np.abs(n[:,0])**3*vs; f[side]=b[side]=0; s[side]=1; k=f+b+s+1e-4
C=((sm(uv[:,:2])*f[:,None]+sm(uv[:,2:4])*s[:,None]+sm(uv[:,4:6])*b[:,None])/k[:,None]).clip(0,255).astype(np.uint8)
def add(P,I,C,name):
    u,j=np.unique(I,return_inverse=True); sc.add_geometry(trimesh.Trimesh(P[u],j.reshape(-1,3),vertex_colors=C[u],process=False),node_name=name,geom_name=name)
for i in range(4): add(P,I[pc==i],C,N[i])
add(P,I[pc==13],C,'pauldrons')
for c,nm in ((4,'joint_helmet_cuirass_1'),(9,'joint_helmet_cuirass_2'),(5,'joint_pauldrons_gauntlets_1'),(7,'joint_pauldrons_gauntlets_2'),(31,'greaves_thigh'),(32,'gauntlets_upper'),(8,'greaves_thigh_under_skirt'),(17,'joint_cuirass_pauldrons'),(29,'cuirass_shoulder_plate'),(30,'pauldrons_third_lame')): add(P,I[pc==c],C,nm)   # обрезки на стыках
P=d('epos',np.int16).reshape(-1,3)*1e-4; I=d('eidx',np.uint16).reshape(-1,3).astype(int); pc=d('epc',np.uint8); l=d('eln',np.uint8)[:,None]/255; C=(np.array([[28,27,31]])*(1-l)+np.array([[184,77,255]])*l).astype(np.uint8)
for i in (0,3): add(P,I[pc==i],C,N[i]+'_ext')
for c,nm in ((5,'rim_pauldrons'),(6,'rim_collar'),(15,'cuirass_skirt_details'),(16,'cuirass_skirt_cloth'),(9,'cuirass_armhole'),(10,'cuirass_collar_inner'),(11,'straps_chest'),(14,'straps_arm')): add(P,I[pc==c],C,nm)
sc.export('armor_master.glb'); print({g:len(m.faces) for g,m in sc.geometry.items()})
