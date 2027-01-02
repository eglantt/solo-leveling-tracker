from playwright.sync_api import sync_playwright
from PIL import Image
SET="""()=>{document.querySelectorAll('.status-overlay').forEach(e=>e.style.display='none');giftTick=()=>{};gearTick=()=>{};checkMissedDays=()=>{};syncToLeaderboard=()=>{};
Object.assign(data,{rulesAcknowledged:true,playerName:'Игрок',level:37,exp:2220,credits:8420,consecutiveDays:12,bestStreak:21,giftNy:2099,notificationsEnabled:true,soundEnabled:false,titlesUnlocked:['Новичок','Бегущий','Неутомимый','Целеустремлённый'],activeTitle:'Целеустремлённый',dailyTargetLevel:37,inventory:['amulet_will','crystal_speed','ring_haste'],equippedArtifacts:['amulet_will','crystal_speed',null,null],rank:'c',
consumables:{rune_protection:2,rune_cleansing:1,potion_growth:3,potion_restoration:1,crystal_clarity:1,scroll_contract:1,scroll_transfer:1,rune_growth_charged:1},completed:{pushups:137,squats:95},insurance:true,insuranceSourceId:'rune_protection',expBoostToday:.1,expBoostSourceId:'potion_growth'});data.dailyNotices.morning=true;data.dailyNotices.reminder=true;notificationQueue.length=0;render()}"""
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-angle=swiftshader']);
  def pg(w=393,h=851,d=3):
    g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=d); g.on('pageerror',lambda e:print('ERR',str(e)[:200])); g.goto('file:///tmp/vv/index.html'); g.wait_for_timeout(1200); g.evaluate("localStorage.setItem('sl_gift_v8','2099')"); g.evaluate(SET); g.wait_for_timeout(1500); return g
  g=pg(); g.evaluate("()=>{const t=document.querySelector('#resetTimerContainer')||0}"); g.screenshot(path='/tmp/r10/s_main.png')
  g.evaluate("openInv();document.getElementById('invOverlay').style.display='flex'"); g.wait_for_timeout(1300)
  print(g.evaluate("[...document.querySelectorAll('#invContent .section-title')].map(x=>x.textContent)")); g.screenshot(path='/tmp/r10/s_inv0.png')
  g.evaluate("[...document.querySelectorAll('#invContent .acS')].find(x=>/Расход/.test(x.dataset.s)).querySelector('.acH').click()"); g.wait_for_timeout(1500); g.screenshot(path='/tmp/r10/s_inv.png')
  g=pg(); g.evaluate("()=>{data.level=38;render();levelUpFx(37,38)}")
  for i,t in enumerate((500,700,700,900)): g.wait_for_timeout(t); g.screenshot(path=f'/tmp/r10/s_lv{i}.png')
  S=Image.new('RGB',(7*400,870))
  for i,n in enumerate(('s_main','s_inv0','s_inv','s_lv0','s_lv1','s_lv2','s_lv3')): S.paste(Image.open(f'/tmp/r10/{n}.png').convert('RGB').resize((393,851)),(i*400,0))
  S.save('/tmp/r10/caps.png')
