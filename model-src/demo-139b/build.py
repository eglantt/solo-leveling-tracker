#!/usr/bin/env python3
"""Демо 139b — настоящее приложение одним файлом: python3 model-src/demo-139b/build.py (из корня) -> demo/demo_139b_name.html
Память — своя (не localStorage приложения: у сайта общий адрес), сеть и Service Worker отключены."""
import base64, re, glob, json
D='model-src/demo-139b/'; rd=lambda p: open(p,encoding='utf-8').read(); b64=lambda p: base64.b64encode(open(p,'rb').read()).decode()
s=rd('index.html')
s=re.sub(r"url\('(fonts/[^']+)'\)",lambda m:"url('data:font/woff2;base64,"+b64(m[1])+"')",s)
s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s)
s=re.sub(r'<title>.*?</title>','<title>Демо 139b — имя доспеха</title>',s,count=1,flags=re.S)
shim="""<script>(function(){const M=new Map();window.__LS={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v));},removeItem:k=>{M.delete(String(k));},clear:()=>M.clear(),key:i=>[...M.keys()][i]||null,get length(){return M.size}};window.fetch=()=>Promise.reject(new Error('demo'));})();</script>"""
s=s.replace('localStorage','__LS').replace("'serviceWorker' in navigator","false").replace('<head>','<head>'+shim,1)
names=['armor_pauldrons','armor_greaves','armor_bracers','armor_breastplate','armor_helmet','sword_shadow','armor_full']
ic={n:'data:image/png;base64,'+b64(f'icons/items-s/{n}.png') for n in names}
a="  function iconS(id) { "; assert s.count(a)==1; s=s.replace(a,a+"if (window.__IC && __IC[id]) return __IC[id]; ")
files=['tech/three.min.js','tech/model.js','tech/body.js','equip/armor.js','equip/sword.js','equip/rig.js','equip/sound.js','equip/scene.js']
pre='<script>window.__IC='+json.dumps(ic)+';window.__SRC={}</script>\n'+''.join(f'<script type="text/plain" data-src="{f}">'+rd(f).replace('</script','<\\/script')+'</script>\n' for f in files)
a="const sc = document.createElement('script'); sc.src = './' + src; sc.async = false;"; assert s.count(a)==1
s=s.replace(a,"const q = document.querySelector('script[data-src=\"' + src + '\"]'), sc = document.createElement('script'); sc.src = URL.createObjectURL(new Blob([q.textContent], { type: 'text/javascript' })); sc.async = false; q.remove();")
i=s.rindex('</body>'); s=s[:i]+pre+'<script>'+rd(D+'fx.js')+'</script>\n<script>'+rd(D+'demo.js')+'</script>\n'+s[i:]
open('demo/demo_139b_name.html','w',encoding='utf-8').write(s); print(len(s)//1024,'КБ')
