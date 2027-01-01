"""Демо 146a — «Колокол Спокойствия». Настоящее приложение одним файлом; память своя, сеть и Service Worker отключены. Запуск: python3 build.py <папка приложения> <куда>; рядом — слои колокола (bell/split.py)"""
import base64,re,json,sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,D); from engine import engine
R=sys.argv[1]+'/'; rd=lambda p:open(p,encoding='utf-8').read(); b64=lambda p:'data:image/png;base64,'+base64.b64encode(open(p,'rb').read()).decode(); f64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
s=rd(R+'index.html'); s=re.sub(r"url\('(fonts/[^']+)'\)",lambda m:"url('data:font/woff2;base64,"+f64(R+m[1])+"')",s); s=re.sub(r"url\('(icons/[^']+\.png)'\)",lambda m:"url('"+b64(R+m[1])+"')",s)
s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s); s=re.sub(r'<title>.*?</title>','<title>Демо 146a — Колокол Спокойствия</title>',s,count=1,flags=re.S); s=re.sub(r'src="icons/items/box_gift\.png"','',s)
shim="""<script>(function(){const M=new Map();window.__LS={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v));},removeItem:k=>{M.delete(String(k));},clear:()=>M.clear(),key:i=>[...M.keys()][i]||null,get length(){return M.size}};window.fetch=()=>Promise.reject(new Error('demo'));})();</script>"""
s=s.replace('localStorage','__LS').replace("'serviceWorker' in navigator","false").replace('<head>','<head>'+shim,1).replace('Костяная бусина','Колокол Спокойствия').replace('Костяной бусины','Колокола Спокойствия')
bell={k:b64(D+k+'.png') for k in('light','hoop','back','front','s_hoop','s_back','s_front')}
ic={n:b64(R+f'icons/items-s/{n}.png') for n in('crystal_speed','amulet_will','title_determined')}; ic['bone_bead']=b64(D+'s_light.png'); ic['title_novice']=ic['title_determined']
big={n:b64(R+f'icons/items/{n}.png') for n in('crystal_speed','amulet_will','title_determined')}
for a,c in(("  function smallIconSrc(path) { ","{ const q = String(path).split('/').pop().replace('.png', ''); if (window.__IC && __IC[q]) return __IC[q]; } "),("  function iconS(id) { ","if (window.__IC && __IC[id]) return __IC[id]; ")): assert s.count(a)==1,a; s=s.replace(a,a+c)
a="i.src = `icons/items/${SEAL_PICS[k] ? SEAL_PICS[k][0] : k}.png`;"; assert s.count(a)==1; s=s.replace(a,"i.src = window.__BIG[k];")
i=s.rindex('</body>'); J=''.join('<script>'+rd(R+f'seals/{x}.js')+'</script>\n' for x in('seal','layers','sound','items'))
s=s[:i]+'<script>window.__IC='+json.dumps(ic)+';window.BELL='+json.dumps(bell)+';window.__BIG=Object.assign('+json.dumps(big)+',{bone_bead:BELL.light});</script>\n'+J+'<script>'+engine(R,rd(D+'sounds.js'))+'</script>\n<script>'+rd(D+'demo.js')+'</script>\n'+s[i:]
open(sys.argv[2],'w',encoding='utf-8').write(s); print(len(s)//1024,'КБ')
