import numpy as np,base64,json,re
from scipy import ndimage as nd
s=open('/tmp/fb/poly.py').read(); exec(s[s.index('def dp'):s.index('q=dp')])
C=np.load('/tmp/rz/mask.npy'); C=np.pad(C,200); ins=nd.distance_transform_edt(C); out=nd.distance_transform_edt(~C); k=1872/32; cx,cy=85+936+200,93+936+200
def poly(off):
    M=(ins>10) if off==0 else (out<=off*k); P=[]
    for t in np.linspace(0,2*np.pi,720,endpoint=False):
        r=np.arange(0,1200); X=(cx+r*np.cos(t)).astype(int); Y=(cy+r*np.sin(t)).astype(int); R=r[M[Y,X]].max(); P.append(((R*np.cos(t))/k+20,(R*np.sin(t))/k+20))
    q=dp(P[:360],.22)[:-1]+dp(P[359:]+P[:1],.22)[:-1]; return 'M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in q)+' Z'
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
V=[('А','Точно по краю','0',poly(0)),('Б','За край на 1 px','1 px',poly(1)),('В','За край на 2 px','2 px',poly(2)),('Г','За край на 3 px','3 px',poly(3)),('Д','Круг, как в приложении сейчас','круг','')]
R=[('Защиты',1),('Абсолютной Защиты',3),('Возврата',6),('Очищения',25),('Освобождения',13),('Роста',20)]
code=open('/tmp/vv/index.html',encoding='utf8').read(); i=code.index('  function pickRuneBoltDirection()'); fn=code[code.index('  function runRuneBolt(svg)'):code.index('  function renderActiveEffects()')]
# та же функция приложения; изломы и направление общие для всех вариантов
import glob
F=[p for p in glob.glob('/tmp/vv/fonts/*') if re.search(r'[Ee]xo.*(cyr|400|text|Text)',p)]; print(F,len(fn))
H=open('/tmp/fb/d142.html',encoding='utf8').read()
H=H.replace('/*V*/',json.dumps(V,ensure_ascii=False)).replace('/*R*/',json.dumps([[n,b(f'/tmp/rz/o/{i:02d}m.png'),b(f'/tmp/rz/o/{i:02d}s.png'),int(i==3)] for n,i in R],ensure_ascii=False)).replace('/*FN*/',json.dumps(fn,ensure_ascii=False))
open('/mnt/user-data/outputs/demo_142_molniya.html','w',encoding='utf8').write(H); print(len(H)//1024,'КБ')
