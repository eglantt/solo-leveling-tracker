"""Отречение: второй обод — ровный круг (был разорван сверху, с зазубринами снизу), обрывки обода в части body убраны.
Запуск: python3 fix.py <было: seals/renunciation.js> <стало>. Числа круга — по точкам прежнего обода."""
import json,re,sys,math
H='.renunciation = '; s=open(sys.argv[1],encoding='utf-8').read(); i=s.index(H)+len(H); D=json.loads(s[i:].strip().rstrip(';')); P=D['parts']
subs=lambda d:['M'+x for x in d.split('M')[1:]]
def rad(x):
    v=[float(t) for t in re.findall(r'-?[\d.]+',x)]; r=[math.hypot(a-1023.93,b-1026.61) for a,b in zip(v[::2],v[1::2])]; return min(r),max(r)
def circle(r,n=16):
    c=lambda a:(1023.93+r*math.cos(a),1026.61+r*math.sin(a)); k=4/3*math.tan(math.pi/2/n)*r; f=lambda x:f'{x:.1f}'.rstrip('0').rstrip('.'); o='M'+' '.join(map(f,c(0)))
    for q in range(n):
        a,b=2*math.pi*q/n,2*math.pi*(q+1)/n; p,z=c(a),c(b); o+='C'+' '.join(map(f,(p[0]-k*math.sin(a),p[1]+k*math.cos(a),z[0]+k*math.sin(b),z[1]-k*math.cos(b),*z)))
    return o+'Z'
o=subs(P['out']['d']); assert len(o)==3; P['out']['d']=o[0]+o[1]+circle(940.17)+circle(927.82)
b=subs(P['body']['d']); cut=[x for x in b if rad(x)[0]>915 and rad(x)[1]<950]; print('обрывков убрано',len(cut),[tuple(round(t) for t in rad(x)) for x in cut])
P['body']['d']=''.join(x for x in b if x not in cut)
open(sys.argv[2],'w',encoding='utf-8').write(s[:i]+json.dumps(D,separators=(',',':'))+';\n')
