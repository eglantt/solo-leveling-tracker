"""Демо 144b — печать Свитка Исключения. Настоящее приложение одним файлом; память своя, сеть и Service Worker отключены."""
import base64,re,json,io,os
from PIL import Image
from playwright.sync_api import sync_playwright
R='/tmp/vv/'; D='/tmp/d144b/'; rd=lambda p:open(p,encoding='utf-8').read(); b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
P=rd('/tmp/ex/parts_exclusion.json')
with sync_playwright() as p:   # маленький значок печати — тем же движком
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':300,'height':300}); pg.set_content('<body style="margin:0;background:transparent"><canvas id=c width=128 height=128></canvas>'); pg.add_script_tag(content=rd(R+'seals/seal.js')+';SL_SEALS={exclusion:{meta:{},parts:'+P+'}};SLSeal.bake.COL.exclusion=["#58ffa0","#12d468"];{const b=SLSeal.bake.get("exclusion",615,1,.9),x=document.getElementById("c").getContext("2d"),t=document.createElement("canvas");t.width=t.height=512;const y=t.getContext("2d");for(const n in b.sp){const q=b.sp[n];y.drawImage(q.c,256+q.dx-q.x,256+q.dy-q.y)}window.U=t.toDataURL()}'); im=Image.open(io.BytesIO(base64.b64decode(pg.evaluate('U').split(',')[1]))).convert('RGBA').resize((128,128),Image.LANCZOS); im.save(D+'mag_seal_exclusion.png')
s=rd(R+'index.html'); s=re.sub(r"url\('(fonts/[^']+)'\)",lambda m:"url('data:font/woff2;base64,"+b64(R+m[1])+"')",s); s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s); s=re.sub(r'<title>.*?</title>','<title>Демо 144b — печать Исключения</title>',s,count=1,flags=re.S)
shim="""<script>(function(){const M=new Map();window.__LS={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v));},removeItem:k=>{M.delete(String(k));},clear:()=>M.clear(),key:i=>[...M.keys()][i]||null,get length(){return M.size}};window.fetch=()=>Promise.reject(new Error('demo'));})();</script>"""
s=s.replace('localStorage','__LS').replace("'serviceWorker' in navigator","false").replace('<head>','<head>'+shim,1)
ic={n:'data:image/png;base64,'+b64(R+f'icons/items-s/{n}.png') for n in('crystal_speed','amulet_will','title_determined','title_novice')}; ic['mag_seal_exclusion']='data:image/png;base64,'+b64(D+'mag_seal_exclusion.png')
for a,c in(("  function smallIconSrc(path) { ","{ const q = String(path).split('/').pop().replace('.png', ''); if (window.__IC && __IC[q]) return __IC[q]; } "),("  function iconS(id) { ","if (window.__IC && __IC[id]) return __IC[id]; ")): assert s.count(a)==1,a; s=s.replace(a,a+c)
i=s.rindex('</body>'); J=lambda *f:''.join('<script>'+rd(x)+'</script>\n' for x in f)
s=s[:i]+'<script>window.__IC='+json.dumps(ic)+';window.EX_PARTS='+P+';</script>\n'+J(R+'seals/seal.js',R+'seals/layers.js',R+'seals/sound.js',D+'exclusion.js',D+'demo.js')+s[i:]
open('/mnt/user-data/outputs/demo_144b_isklyuchenie.html','w',encoding='utf-8').write(s); print(len(s)//1024,'КБ')
