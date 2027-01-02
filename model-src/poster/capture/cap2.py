import sys; src=open('/tmp/r10/cap.py').read(); SET=src.split('SET="""')[1].split('"""')[0].replace("checkMissedDays=()=>{};","")
from playwright.sync_api import sync_playwright
from PIL import Image
import io
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-angle=swiftshader'])
  def pg(w=393,h=851,d=3):
    g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=d); g.on('pageerror',lambda e:print('ERR',str(e)[:200])); g.goto('file:///tmp/vv/index.html'); g.wait_for_timeout(1200); g.evaluate("()=>{enqueueNotification=()=>{};displayNotificationNow=()=>{}}"); g.evaluate(SET); g.evaluate("()=>{try{updateTimer()}catch(e){}}"); g.wait_for_timeout(2500); return g
  g=pg(); print(g.evaluate("document.getElementById('timer')?document.getElementById('timer').textContent:'-'")); g.screenshot(path='s_main.png')
  g=pg(); g.evaluate("()=>{data.level=38;data.exp=340;render();levelUpFx()}"); g.wait_for_timeout(620); g.screenshot(path='s_lv.png')
  # печати на прозрачном фоне
  for k in('renunciation','contract','exclusion'):
    g=pg(900,900,2); g.evaluate("k=>{Object.assign(data,{exclusionId:'pushups'});SealUI.act(k)}",k); g.wait_for_function("SealUI._cur()&&SealUI._cur().v",timeout=9000); g.wait_for_timeout(6500)
    print(k,g.evaluate("()=>{const v=document.getElementById('sealView');[...document.body.children].forEach(x=>{if(x!==v&&!x.contains(v)&&!/STYLE|SCRIPT/.test(x.tagName))x.style.setProperty('visibility','hidden','important')});v.querySelectorAll('.sv-bg').forEach(e=>e.style.setProperty('visibility','hidden','important'));v.style.background='none';return [v.className,getComputedStyle(v).backgroundColor,[...v.children].map(c=>c.className)]}"))
    g.add_style_tag(content='html,body{background:transparent!important}body::before,body::after{display:none!important}'); g.wait_for_timeout(200)
    im=Image.open(io.BytesIO(g.screenshot(omit_background=True))); print(im.getbbox()); im.crop(im.getbbox()).save(f'seal_{k}.png')
S=Image.new('RGB',(2100,870),'#111')
for i,n in enumerate(('s_main','s_lv')): S.paste(Image.open(f'{n}.png').convert('RGB').resize((393,851)),(i*400,0))
for i,k in enumerate(('renunciation','contract','exclusion')): a=Image.open(f'seal_{k}.png').convert('RGBA'); a.thumbnail((420,420)); S.paste(a,(810+i*430,100),a)
S.save('caps.png')
