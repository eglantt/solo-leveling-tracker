# Лёгкие сетки для движения: meshoptimizer (npm i meshoptimizer) убирает треугольники, точки не трогает. python3 lod.py → lod.json
import os,subprocess,sys,json
if os.path.exists('lod.json'): os.remove('lod.json')
subprocess.run([sys.executable,'build.py','demo_138d_equipment.html'],check=True)
from t import *
JS=open('node_modules/meshoptimizer/meshopt_simplifier.js').read()
with sync_playwright() as p:
    b,pg,er=page(p,d=1); pg.add_script_tag(content=JS)
    r=pg.evaluate('''async()=>{await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true;const out=[];let a=0,z=0,z2=0;for(const m of EKS._LM){const g=m.userData.g[0],P=g.attributes.position.array,N=g.attributes.normal.array,ix=new Uint32Array(g.index.array);const n=ix.length;let r=ix,r2=ix;
      const body=!g.attributes.uA&&!g.attributes.ln&&!g.attributes.uv, sw=!!g.attributes.uv; if(n>90){ const mapN=N instanceof Float32Array?N:Float32Array.from(N,v=>v/127);
       let y0=9,x1=0;for(const v of ix){y0=Math.min(y0,P[v*3+1]);x1=Math.max(x1,Math.abs(P[v*3]))}const pl=!body&&!sw&&!g.attributes.ln&&y0>1.05&&x1>.15; const R=k=>MeshoptSimplifier.simplifyWithAttributes(ix,P,3,mapN,3,[1.2,1.2,1.2],null,Math.floor(n*k/3)*3,sw?.02:body?.004:pl?.03:.05,body?['LockBorder']:[])[0]; r=R(sw?.3:body?.4:pl?.7:.40); r2=R(sw?.18:body?.3:pl?.5:.2); }
      a+=n/3;z+=r.length/3;const B=q=>{const u=new Uint8Array(new Uint16Array(q).buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};z2+=r2.length/3;out.push({n,i:B(r),j:B(r2),k:sw?'меч':body?'тело':g.attributes.ln?'достройка':'доспех',z:r.length/3}) }return [out,a,z,z2]}''')
    o,a,z,z2=r; print('треугольников',int(a),'→',int(z),'→',int(z2)); t={}
    for q in o: e=t.setdefault(q['k'],[0,0]); e[0]+=q['n']//3; e[1]+=int(q['z'])
    print(t,er); json.dump([{'n':q['n'],'i':q['i'],'j':q['j']} for q in o],open('lod.json','w')); b.close()
