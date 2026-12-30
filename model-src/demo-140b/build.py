#!/usr/bin/env python3
"""Демо 140b — печати свитков: python3 model-src/demo-140b/build.py (из корня) -> demo/demo_140b_seals.html
Настоящее приложение одним файлом; память своя, сеть и Service Worker отключены. Части печатей — parts/ (split.py + trace_parts.py из рисунков model-src/seals/src)."""
import base64, re, json, os
D='model-src/demo-140b/'; rd=lambda p: open(p,encoding='utf-8').read(); b64=lambda p: base64.b64encode(open(p,'rb').read()).decode()
s=rd('index.html')
s=re.sub(r"url\('(fonts/[^']+)'\)",lambda m:"url('data:font/woff2;base64,"+b64(m[1])+"')",s)
s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s)
s=re.sub(r'<title>.*?</title>','<title>Демо 140b — печати свитков</title>',s,count=1,flags=re.S)
shim="""<script>(function(){const M=new Map();window.__LS={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v));},removeItem:k=>{M.delete(String(k));},clear:()=>M.clear(),key:i=>[...M.keys()][i]||null,get length(){return M.size}};window.fetch=()=>Promise.reject(new Error('demo'));})();</script>"""
s=s.replace('localStorage','__LS').replace("'serviceWorker' in navigator","false").replace('<head>','<head>'+shim,1)
K=['contract','focus','transfer','renunciation','freeze']
names=['amulet_will','crystal_speed','amulet_continuity','rune_stability','title_novice']+['mag_seal_'+k for k in K]
ic={n:'data:image/png;base64,'+b64(f'icons/items-s/{n}.png') for n in names}; ic.update({f'mag_seal_{k}_big':'data:image/png;base64,'+b64(f'icons/items/mag_seal_{k}.png') for k in K})
from PIL import Image; import io
def sm(p):
    m=Image.open(p); o=io.BytesIO(); m.convert('RGBA').resize((128,128),Image.LANCZOS).save(o,'PNG',icc_profile=m.info.get('icc_profile')); return base64.b64encode(o.getvalue()).decode()
for k,p in (('burden',D+'burden.png'),('limit','icons/items/effect_limit_break.png')): ic[k]='data:image/png;base64,'+b64(p); ic[k+'_s']='data:image/png;base64,'+sm(p)
a="  function smallIconSrc(path) { "; assert s.count(a)==1; s=s.replace(a,a+"{ const q = String(path).split('/').pop().replace('.png', ''); if (window.__IC && __IC[q]) return __IC[q]; } ")
a="  function iconS(id) { "; assert s.count(a)==1; s=s.replace(a,a+"if (window.__IC && __IC[id]) return __IC[id]; ")
seals='window.__IC='+json.dumps(ic)+';window.SEALS='+json.dumps({k:json.loads(rd(D+f'parts/parts_{k}.json')) for k in K},separators=(',',':'))+';window.SEAL_META='+rd(D+'meta.json')+';window.SEAL_GLYPHS='+rd(D+'parts/glyphs.json')+';'
i=s.rindex('</body>'); s=s[:i]+'<script>'+seals+'</script>\n'+''.join('<script>'+rd(D+f)+'</script>\n' for f in('seal.js','layers.js','sound.js','demo.js'))+s[i:]
open('demo/demo_140b_seals.html','w',encoding='utf-8').write(s); print(len(s)//1024,'КБ')
