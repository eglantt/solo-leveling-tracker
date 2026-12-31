import sys; sys.path.insert(0,'/tmp/cr'); import numpy as np,re
from PIL import Image,ImageDraw,ImageFont
S=open('/tmp/cr/app2.py').read(); exec(S[S.index('def small'):S.index('for k,p in QQ')])
def lift(p,o,e):
    a=np.asarray(Image.open(p)).astype(float)/255; c=1-(1-a[...,:3])**e; m=a[...,3]>.5; r=c.mean(2)[m].mean()/a[...,:3].mean(2)[m].mean(); Image.fromarray((np.dstack([c,a[...,3]])*255).round().astype('uint8'),'RGBA').save(o,optimize=True); return r
# подбираем показатель под нужное осветление
def to(p,o,t):
    lo,hi=1,2
    for _ in range(12):
        e=(lo+hi)/2; r=lift(p,o,e); lo,hi=(e,hi) if r<t else (lo,e)
    print(o,round(r,3))
to('/tmp/cr/t_silver_b.png','/tmp/cr/F_title_limitbreaker_b.png',1.10); to('/tmp/cr/t_gold_b.png','/tmp/cr/F_title_limit_conqueror_b.png',1.075)
for k in('title_limitbreaker','title_limit_conqueror'): small(f'/tmp/cr/F_{k}_b.png',f'/tmp/cr/F_{k}_s.png')
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24); O=Image.new('RGB',(4*520,690),(3,10,20)); d=ImageDraw.Draw(O)
for q,(t,p) in enumerate([('серебряная как есть','t_silver_b'),('серебряная +10%','F_title_limitbreaker_b'),('золотая как есть','t_gold_b'),('золотая +7,5%','F_title_limit_conqueror_b')]):
    m=Image.open(f'/tmp/cr/{p}.png'); O.paste(m,(q*520+4,45),m); d.text((q*520+260,10),t,font=f,fill='white',anchor='mt'); s=m.resize((128,128),Image.LANCZOS)
    for x,z in((130,100),(260,64),(350,36)): v=s.resize((z,z),Image.LANCZOS); O.paste(v,(q*520+x,620-z//2),v)
O.save('/mnt/user-data/outputs/tituly_osvetlenie.png')
exec(open('/tmp/bx/perf.py').read().split("with sync_playwright() as p:")[0])
ORG=open('/home/claude/v928/index.html',encoding='utf8').read()
G=['crystal_clarity','crystal_restoration','crystal_impulse']; COL=dict(zip(G,('#1fd6ae','#ff6a24','#6a7cff')))
OWN=ORG
for k,o in zip(G,('#ffffff','#ffee44','#44ddff')): OWN=OWN.replace(f"{k}: '{o}'",f"{k}: '{COL[k]}'")
def al(p): 
    h=OWN
    for k in G: h=h.replace(COL[k],COL[k]+format(round(255*p),'02x'))
    return h
J=[]; L=[('100%',1),('75%',.75),('60%',.6)]
with sync_playwright() as p:
  b=p.chromium.launch()
  for t,a in L:
    h=al(a) if a<1 else OWN; c=b.new_context(viewport={'width':375,'height':1000},device_scale_factor=3,service_workers='block'); pg=c.new_page(); pg.route('**/index.html',lambda r,q=None,h=h:r.fulfill(body=h,content_type='text/html; charset=utf-8'))
    for k in G:
      pg.route(f'**/items/{k}.png',lambda r,q=None,k=k:r.fulfill(path=f'/tmp/cr/F_{k}_b.png')); pg.route(f'**/items-s/{k}.png',lambda r,q=None,k=k:r.fulfill(path=f'/tmp/cr/F_{k}_s.png'))
    pg.goto('http://127.0.0.1:8771/index.html'); pg.wait_for_timeout(900)
    pg.evaluate("()=>{syncToLeaderboard=()=>{};localStorage.setItem('sl_gift_v8','2099');document.querySelectorAll('.status-overlay').forEach(e=>e.style.display='none');Object.assign(data,{rulesAcknowledged:true,playerName:'И',level:40,giftNy:2099});data.dailyNotices.morning=true;data.gear=gearClean({have:[],on:[],v:1});data.consumables={crystal_restoration:1,crystal_clarity:1,crystal_impulse:1};render();openInv()}"); pg.wait_for_timeout(1200)
    R=[]
    for ph in(0,.5):
     for k in G:
      e=pg.evaluate("([k,ph])=>{const i=[...document.querySelectorAll('.item-card img')].find(i=>i.src.includes(k));i.scrollIntoView({block:'center'});i.getAnimations().forEach(a=>{a.pause();const t=a.effect.getTiming();a.currentTime=t.delay+t.duration*(1+ph)});const r=(i.closest('.item-icon')||i).getBoundingClientRect();return [r.x,r.y,r.width,r.height]}",[k,ph]); pg.wait_for_timeout(250); pg.screenshot(path='/tmp/cr/t.png',clip={'x':e[0]-10,'y':e[1]-10,'width':e[2]+20,'height':e[3]+20}); R.append(Image.open('/tmp/cr/t.png').convert('RGB').resize((234,234),Image.LANCZOS))
    J.append(R); c.close()
o=Image.new('RGB',(6*240+140,3*244+40),(3,10,20)); d=ImageDraw.Draw(o); d.text((140+360,8),'свечение на минимуме',font=f,fill='#8fb6d8',anchor='mt'); d.text((140+1080,8),'свечение на максимуме',font=f,fill='#8fb6d8',anchor='mt')
for r,(R,(t,_)) in enumerate(zip(J,L)):
    d.text((20,40+r*244+108),t,font=f,fill='white')
    for q,i in enumerate(R): o.paste(i,(140+q*240,40+r*244+5))
o.save('/mnt/user-data/outputs/kristally_pulsatsiya.png')
