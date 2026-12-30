# Сборка демо 138i: приложение 8.2.33 + окно «Экипировка» одним файлом. Запуск: python3 build.py [куда.html]
import base64,io,json,re,sys,os
from PIL import Image
R=os.environ.get('APP','../../'); rd=lambda p:open(p,encoding='utf-8').read(); s=rd(R+'index.html')
def r(a,b,n=1):
    global s; assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
s=re.sub(r"url\('fonts/([^']+)'\)",lambda m:"url(data:font/woff2;base64,%s)"%base64.b64encode(open(R+'fonts/'+m[1],'rb').read()).decode(),s)
s=re.sub(r'\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>','',s); s=re.sub(r'<title>[^<]*</title>','<title>Демо 138i — окно «Экипировка»</title>',s,count=1)
r("if ('serviceWorker' in navigator) {","if (false) {"); s=re.sub(r"const LEADERBOARD_URL = '[^']*'","const LEADERBOARD_URL = ''",s)
# демо не трогает сохранение приложения на том же адресе и никуда ничего не отправляет
shim="<script>(function(){const m=new Map(),L={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}};Object.defineProperty(window,'localStorage',{value:L,configurable:true});window.fetch=()=>new Promise(()=>{});})();</script>"
i=s.index('<head>')+6; s=s[:i]+shim+s[i:]
i=s.rindex('</style>',0,s.index('\n<body')); s=s[:i]+rd('ek.css')+s[i:]
r('<div class="status-overlay" id="equipOverlay"',rd('win.html')+'<div class="status-overlay" id="equipOverlay"')
def ic(n):
    b=io.BytesIO(); Image.open(f'icons/armor_{n}.png').convert('RGBA').resize((192,192),Image.LANCZOS).save(b,'PNG',optimize=True); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
IC={k:ic(v) for k,v in dict(h='helmet',p='pauldrons',c='breastplate',b='bracers',g='greaves',s='sword').items()}
def big(n):
    t=io.BytesIO(); Image.open(f'icons/armor_{n}.png').convert('RGBA').resize((400,400),Image.LANCZOS).save(t,'WEBP',quality=92); return 'data:image/webp;base64,'+base64.b64encode(t.getvalue()).decode()
BIG={k:big(v) for k,v in dict(h='helmet',p='pauldrons',c='breastplate',b='bracers',g='greaves',s='sword').items()}
APP={n:'data:image/png;base64,'+base64.b64encode(open(R+'icons/items/'+n,'rb').read()).decode() for n in ['title_novice.png']}   # картинки приложения, которые видны в Инвентаре демо
stubs='''try{enqueueNotification=function(){};showNotice=function(){};showSystemPopup=function(){};syncToLeaderboard=function(){};playSound=function(){};}catch(e){}
document.querySelectorAll('.status-overlay').forEach(e=>{e.style.display='none';e.classList.remove('sys-boot-black')});
function dmTheme(t){setTheme(t);} function dmStatus(){try{updateStatusUI();fillStatusBlock&&fillStatusBlock();}catch(e){} document.getElementById('statusOverlay').style.display='flex';}'''
data='const EK_IC=%s,EK_BIG=%s,EK_APP=%s;\nconst EK_DATA={floor:%s,armor:%s,frag:%s,sword:%s,skin:%s,grip:%s};'%(json.dumps(IC),json.dumps(BIG),json.dumps(APP),json.dumps('data:image/webp;base64,'+base64.b64encode(open('floor.webp','rb').read()).decode()),rd('../master/sldt_armor_master.json'),json.dumps(rd('../demo-137/armor.frag')),rd('../master/sldt_sword_master.json'),rd('../master/sldt_equipment_skin.json'),rd('../master/sldt_equipment_grip.json'))
tail=''.join('<script>%s</script>\n'%x for x in (rd(R+'tech/three.min.js'),rd(R+'tech/model.js'),rd('../demo-137/body.js'),data,rd('sound.js'),rd('scene.js'),stubs,rd('win.js')+'\nsetTimeout(()=>{document.querySelectorAll(".status-overlay").forEach(e=>{e.style.display="none"});ekOpen();},400);'))
i=s.rindex('</body>'); s=s[:i]+tail+s[i:]
o=sys.argv[1] if len(sys.argv)>1 else '../../demo/demo_138i_equipment.html'; open(o,'w',encoding='utf-8').write(s); print(o,len(s)//1024,'КБ')
