# Лёгкие сетки для движения: meshoptimizer (npm i meshoptimizer) убирает треугольники, точки не трогает. python3 lod.py → lod.json
import os,subprocess,sys,json
if os.path.exists('lod.json'): os.remove('lod.json')
subprocess.run([sys.executable,'build.py','demo_138b_equipment.html'],check=True)
from t import *
JS=open('node_modules/meshoptimizer/meshopt_simplifier.js').read()
with sync_playwright() as p:
    b,pg,er=page(p,d=1); pg.add_script_tag(content=JS)
    r=pg.evaluate('''async()=>{await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true;const out=[];let a=0,z=0;for(const m of EKS._LM){const g=m.userData.g[0],P=g.attributes.position.array,N=g.attributes.normal.array,ix=new Uint32Array(g.index.array);const n=ix.length;let r=ix;
      const body=!g.attributes.uA&&!g.attributes.ln&&!g.attributes.uv, sw=!!g.attributes.uv; if(n>90){ const mapN=N instanceof Float32Array?N:Float32Array.from(N,v=>v/127);
       let y0=9,x1=0;for(const v of ix){y0=Math.min(y0,P[v*3+1]);x1=Math.max(x1,Math.abs(P[v*3]))}const pl=!body&&!sw&&!g.attributes.ln&&y0>1.05&&x1>.15; const tgt=Math.floor(n*(sw?.22:body?.35:pl?.62:.27)/3)*3; r=MeshoptSimplifier.simplifyWithAttributes(ix,P,3,mapN,3,[.25,.25,.25],null,tgt,sw?.02:body?.004:pl?.008:.022,body?['LockBorder']:[])[0]; }
      a+=n/3;z+=r.length/3;const u=new Uint8Array(new Uint16Array(r).buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));out.push({n,i:btoa(s),k:sw?'меч':body?'тело':g.attributes.ln?'достройка':'доспех',z:r.length/3}) }return [out,a,z]}''')
    o,a,z=r; print('треугольников',int(a),'→',int(z)); t={}
    for q in o: e=t.setdefault(q['k'],[0,0]); e[0]+=q['n']//3; e[1]+=int(q['z'])
    print(t,er); json.dump([{'n':q['n'],'i':q['i']} for q in o],open('lod.json','w')); b.close()
