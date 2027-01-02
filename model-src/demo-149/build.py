"""Демо 149 — две поправки печатей и стрелы Сосредоточения. Настоящее приложение одним файлом; память своя, сеть и Service Worker отключены. Запуск: python3 build.py <папка приложения> <куда>"""
import base64,re,json,sys,os
R=sys.argv[1]+'/'; D=os.path.dirname(os.path.abspath(__file__))+'/'; rd=lambda p:open(p,encoding='utf-8').read(); b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
s=rd(R+'index.html'); s=re.sub(r"url\('(fonts/[^']+)'\)",lambda m:"url('data:font/woff2;base64,"+b64(R+m[1])+"')",s); s=re.sub(r"url\('(icons/[^']+\.png)'\)",lambda m:"url('data:image/png;base64,"+b64(R+m[1])+"')",s)
s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s); s=re.sub(r'<title>.*?</title>','<title>Демо 149 — поправки печатей</title>',s,count=1,flags=re.S)
shim="""<script>(function(){const M=new Map();window.__LS={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v));},removeItem:k=>{M.delete(String(k));},clear:()=>M.clear(),key:i=>[...M.keys()][i]||null,get length(){return M.size}};window.fetch=()=>Promise.reject(new Error('demo'));})();</script>"""
s=s.replace('localStorage','__LS').replace("'serviceWorker' in navigator","false").replace('<head>','<head>'+shim,1)
K=('contract','focus','renunciation')
ic={n:'data:image/png;base64,'+b64(R+f'icons/items-s/{n}.png') for n in ['crystal_speed','amulet_will','title_determined','title_novice']+['mag_seal_'+k for k in K]}
for a,c in(("  function smallIconSrc(path) { ","{ const q = String(path).split('/').pop().replace('.png', ''); if (window.__IC && __IC[q]) return __IC[q]; } "),("  function iconS(id) { ","if (window.__IC && __IC[id]) return __IC[id]; ")): assert s.count(a)==1,a; s=s.replace(a,a+c)
F={x:rd(R+f'seals/{x}.js') for x in('seal','layers','sound')+K}
# было / стало: переключает демо (__OLD)
def p(f,a,b): assert F[f].count(a)==1,a; F[f]=F[f].replace(a,b)
p('seal',"function free() { ","function free() { for (const q in P2) delete P2[q]; ")
p('layers','fly(o.A - .3)','fly(self.__OLD ? o.A - .3 : (FADE[k].sun / 5.7 * .6 + .4) * o.A)')   # мечи и стрелы — когда солнце проявилось полностью
import subprocess,tempfile; t=tempfile.mktemp(); subprocess.run([sys.executable,D+'fix.py',R+'seals/renunciation.js',t],check=True)
F['renunciation']+=';self.__RO=self.SL_SEALS.renunciation;\n'+rd(t)+';self.__RN=self.SL_SEALS.renunciation;'
i=s.rindex('</body>'); J=''.join('<script>'+v+'</script>\n' for v in F.values())
s=s[:i]+'<script>window.__IC='+json.dumps(ic)+';</script>\n'+J+'<script>'+rd(D+'demo.js')+'</script>\n'+s[i:]
open(sys.argv[2],'w',encoding='utf-8').write(s); print(len(s)//1024,'КБ')
