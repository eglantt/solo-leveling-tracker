from playwright.sync_api import sync_playwright
from PIL import Image
L=[('a',dict(body='Дневное задание выполнено.',check=True)),('b',dict(body='Достигнут 38-й уровень.')),('c',dict(body='Новый титул: Целеустремлённый',sub='Ни один день не был потерян зря — семь дней подряд без единого срыва. Весь получаемый опыт увеличен на 5%.')),('d',dict(body='Получен предмет: Свиток Договора.'))]
with sync_playwright() as p:
  b=p.chromium.launch()
  for k,o in L:
    g=b.new_page(viewport={'width':393,'height':851},device_scale_factor=3); g.goto('file:///tmp/vv/index.html'); g.wait_for_timeout(1000)
    g.evaluate("()=>{window.__d=displayNotificationNow;document.querySelectorAll('.status-overlay').forEach(e=>e.style.display='none');giftTick=()=>{};gearTick=()=>{};enqueueNotification=()=>{};Object.assign(data,{rulesAcknowledged:true,playerName:'И',giftNy:2099,notificationsEnabled:true});data.dailyNotices.morning=true;render()}"); g.wait_for_timeout(600)
    g.evaluate("o=>displayNotificationNow(o)",o); g.wait_for_timeout(2600)
    print(k,g.evaluate("()=>{const h=document.querySelector('.sys-notice');[...document.body.children].forEach(x=>{if(x!==h&&!/STYLE/.test(x.tagName))x.style.setProperty('visibility','hidden','important')});return h&&h.innerText}"))
    g.add_style_tag(content='html,body{background:transparent!important}body::before,body::after{display:none!important}'); f=f'/tmp/r10/nt_{k}.png'; g.screenshot(path=f,omit_background=True); im=Image.open(f); im=im.crop(im.getbbox()); im.save(f); print(im.size)
