import base64,io,json,os,re,sys
from PIL import Image
from playwright.sync_api import sync_playwright
R='/tmp/vv/'; D='/tmp/d143/'; rd=lambda p:open(p,encoding='utf8').read()
src=rd(R+'model-src/demo-141/voices.js'); src=src.replace('function base(X, vol, k, wet)','function base(X, vol, k, wet, p)').replace('const H = { m,','const H = { p: p || { f: 1, t: 2 }, m,',1)
i=src.index('  const V = {'); j=src.index('  function start(id, X, vol)'); src=src[:i]+'  const V = V2;\n'+src[j:]; src=src.replace('function start(id, X, vol) { const v = V[id], H = base(X, vol, v.k, v.wet);','function start(id, X, vol, p) { const v = V[id], H = base(X, vol, v.k, v.wet, p);').replace('const VOICES','const VOICES',1); assert 'v.wet, p)' in src
snd=rd(R+'seals/sound.js'); eng=rd(R+'seals/seal.js')+'\n'+rd(R+'seals/layers.js')+'\n'+snd; vo=rd(D+'new.js')+'\n'+src
T=re.search(r'T="""(.*?)"""',rd(R+'model-src/demo-141/measure.py'),re.S).group(1).replace('VOICES.start(id,X,.55)','VOICES.start(id,X,.55,{f:1,t:2})').replace('S=14','S=13')
js=eng+vo+';window.VOICES=VOICES;window.V2=V2'; K={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); pg.goto('about:blank'); pg.add_script_tag(content=js); r0=pg.evaluate(T,'burden'); pg.evaluate("Object.values(V2).forEach(v=>v.k=1)")
    for v in pg.evaluate('Object.keys(V2)'):
        r=pg.evaluate(T,v); k=.9*r0[1]/r[1]; k=min(k,.80/r[2]); k=min(k,1.7)*.8 if v[0]=='b' else min(k,1.8) if v=='a_core' else k; K[v]=round(k,2); print(v,'%.4f пик %.2f'%(r[1],r[2]),'k',K[v],'пик итог %.2f'%(r[2]*k),'скачок %.3f'%(r[3]*k))
def im(p,z,q):
    m=Image.open(p).convert('RGBA'); m=m.resize((z,z),Image.LANCZOS) if m.size[0]!=z else m; o=io.BytesIO(); m.save(o,'WEBP',quality=q,method=5,alpha_quality=95); return base64.b64encode(o.getvalue()).decode()
def f(k):
    p=f'/tmp/ic/o_{k}.png'; return p if os.path.exists(p) and k!='box_shadow' else R+f'icons/items/{k}.png'
g,b_,w,v,y,o='#3FD37A','#38B6F5','#E9F1FA','#A97BFF','#F2C43D','#FF6A3A'
G=[('rune','Руны',45,['r_stone','r_sign','r_pulse','r_bell'],[('rune_protection','Руна Защиты',g,1),('rune_stability','Руна Стабильности',g,.944),('rune_protection_charged','Руна Надёжной Защиты',g,.891),('rune_protection_absolute','Руна Абсолютной Защиты',g,.794),('rune_growth_charged','Руна Роста',y,1.335),('rune_return','Руна Возврата',b_,1.189),('rune_freedom','Руна Освобождения',v,1.122),('rune_burden_release','Руна Снятия Бремени',v,1.06)]),
('crys','Кристаллы',45,['c_glass','c_spark','c_ring','c_light'],[('crystal_clarity','Кристалл Ясности','#1fd6ae',1),('crystal_impulse','Кристалл Импульса','#6a7cff',.841)]),
('zel','Зелье',45,['z_bub','z_swirl','z_drop','z_warm'],[('potion_growth','Зелье Роста','#3fd36a',1)]),
('bead','Бусина',45,['b_calm','b_bone','b_lull','b_wind'],[('bone_bead','Костяная бусина','#7fc4e8',1)]),
('art','Артефакты',45,['a_hum','a_orbit','a_core','a_echo'],[('crystal_speed','Кристалл Ускорения','#4fc3ff',1.189),('crystal_insight','Кристалл Прозрения','#8f7bff',1.06),('crystal_shadow','Кристалл Теней','#a050ff',.749),('amulet_will','Амулет Воли','#ffb040',.891),('amulet_continuity','Амулет Непрерывности','#50d0c0',1),('sphere_growth','Сфера Роста','#2fd6c0',1.335),('seal_growth','Печать Развития','#ffc850',.944),('seal_limit','Печать Предела','#ff7a3a',.841)]),
('ttl','Титулы',45,['t_horn','t_choir','t_bells','t_str'],[('title_awakened','Пробужденный','#30c8f0',1),('title_gate_trader','Торговец Врат','#ffb840',1),('title_determined','Целеустремлённый','#ffb030',1),('title_limitbreaker','Преодолевший предел','#4a90ff',1),('title_wanderer','Бегущий','#40b8ff',1),('title_tireless','Неутомимый','#ffb040',1),('title_unyielding','Непреклонный','#80c8ff',2),('title_unbreakable','Несокрушимый','#ff5a28',2),('title_marathoner','Марафонец','#30e0b0',2),('title_limit_conqueror','Покоритель предела','#ff4a30',3),('title_breaker','Сокрушитель','#ff6028',3),('title_horizon_conqueror','Покоритель горизонта','#ffa030',3)]),
('gear','Доспех и меч',50,['e_plate','e_steel','e_forge','e_dark'],[('armor_full','Доспех Монарха Теней','#8a4dff',.794),('armor_helmet','Шлем','#8a4dff',1.189),('armor_breastplate','Нагрудник','#8a4dff',.891),('armor_pauldrons','Наплечники','#8a4dff',1.06),('armor_bracers','Наручи','#8a4dff',1.335),('armor_greaves','Поножи','#8a4dff',1),('sword_shadow','Теневой меч','#8a4dff',1.498)])]
out=[{'id':a,'n':n,'z':z,'v':vv,'it':[{'n':m,'c':c,'p':({'f':1,'t':q} if a=='ttl' else {'f':q,'t':1}),'b':im(f(k),512,88),'s':im(f(k),96,85)} for k,m,c,q in L]} for a,n,z,vv,L in G]
h=rd(D+'shell.html').replace('/*ENGINE*/',eng+'\n'+vo+'\nObject.entries('+json.dumps(K)+').forEach(([a,b])=>V2[a].k=b);').replace('/*G*/',json.dumps(out,ensure_ascii=False))
open('/mnt/user-data/outputs/demo_143_pokaz.html','w',encoding='utf8').write(h); print(len(h)//1024,'КБ',sum(len(x['it']) for x in out),'предметов')
