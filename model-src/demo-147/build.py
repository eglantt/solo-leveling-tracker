"""Демо 147b — разделы Инвентаря. Настоящее приложение одним файлом; память своя, сеть и Service Worker отключены. Запуск: python3 build.py <папка приложения> <куда>"""
import base64,re,json,sys,os,glob
D=os.path.dirname(os.path.abspath(__file__))+'/'; R=sys.argv[1]+'/'; rd=lambda p:open(p,encoding='utf-8').read(); f64=lambda p:base64.b64encode(open(p,'rb').read()).decode(); b64=lambda p:'data:image/png;base64,'+f64(p)
s=rd(R+'index.html'); s=re.sub(r"url\('(fonts/[^']+)'\)",lambda m:"url('data:font/woff2;base64,"+f64(R+m[1])+"')",s); s=re.sub(r"url\('(icons/[^']+\.png)'\)",lambda m:"url('"+b64(R+m[1])+"')",s)
s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s); s=re.sub(r'<title>.*?</title>','<title>Демо 147b — разделы Инвентаря</title>',s,count=1,flags=re.S); s=re.sub(r'src="icons/items/box_gift\.png"','',s)
shim="""<script>(function(){const M=new Map();window.__LS={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v));},removeItem:k=>{M.delete(String(k));},clear:()=>M.clear(),key:i=>[...M.keys()][i]||null,get length(){return M.size}};window.fetch=()=>Promise.reject(new Error('demo'));})();</script>"""
ic={os.path.basename(f)[:-4]:b64(f) for f in glob.glob(R+'icons/items-s/*.png')}
s=s.replace('localStorage','__LS').replace("'serviceWorker' in navigator","false").replace('<head>','<head>'+shim+'<script>window.__IC='+json.dumps(ic)+';</script>',1)
for a,c in(("  function smallIconSrc(path) { ","{ const q = String(path).split('/').pop().replace('.png', ''); if (window.__IC && __IC[q]) return __IC[q]; } "),("  function iconS(id) { ","if (window.__IC && __IC[ICON_ALIAS(id)]) return __IC[ICON_ALIAS(id)]; ")): assert s.count(a)==1,a; s=s.replace(a,a+c)
a="pimg.src = `icons/items/${ICON_ALIAS(iconId)}.png`;"; assert s.count(a)==1; s=s.replace(a,"pimg.src = iconS(iconId);")
i=s.rindex('</body>'); s=s[:i]+'<script>'+rd(D+'demo.js')+'</script>\n'+s[i:]
open(sys.argv[2],'w',encoding='utf-8').write(s); print(len(s)//1024,'КБ')
