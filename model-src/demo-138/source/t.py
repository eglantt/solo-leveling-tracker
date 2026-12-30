import sys,json,cv2,numpy as np
from playwright.sync_api import sync_playwright
def page(p,w=393,h=800,d=2,mob=True):
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,has_touch=mob); pg=c.new_page(); er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:600])); pg.on('console',lambda m:er.append(m.text[:700]) if m.type=='error' and 'ERR_FILE' not in m.text else None)
    pg.goto('file:///home/claude/ekip/d138d/demo_138d_equipment.html',wait_until='commit'); pg.wait_for_function('!!window.EKS||!!window.EKERR',timeout=120000); e=pg.evaluate('window.EKERR||null'); print('ошибка сцены:',e); return b,pg,er
img=lambda x:cv2.imdecode(np.frombuffer(x,np.uint8),1)
