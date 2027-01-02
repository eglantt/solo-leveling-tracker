import sys,base64
from playwright.sync_api import sync_playwright
R='/tmp/vv/'
s=open(R+'equip/scene.js',encoding='utf8').read()
def r(a,b,n=1):
    global s; assert s.count(a)>=1,a; s=s.replace(a,b)
r("antialias: true, preserveDrawingBuffer: !!self.SHOT }","antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }"); r("R.setClearColor(0x03080f, 1)","R.setClearColor(0, 0)")
r("new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), fMat); scene.add(m);","new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), fMat); scene.add(m); m.visible = !!self.FLOOR;")
i=s.rindex('return {'); s=s[:i]+"self.__K = { setA: (a, e) => { az = a; el = e; camera(); ver++; verV++; }, aMat, setView, sword, R, scene, cam, pose, armSet, q1, swordState, aura, flash, fMat, bodyM, AS, q0 };\n"+s[i:]
FS=[R+f for f in('tech/three.min.js','tech/model.js','tech/body.js','equip/armor.js','equip/sword.js','equip/rig.js')]
def shots(L,W,H,pr=1):
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':W,'height':H},device_scale_factor=pr); g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.on('console',lambda m:print('C',m.text[:200]) if m.type=='error' else 0)
    g.set_content('<body style="margin:0"><div id=h style="width:%dpx;height:%dpx"></div>'%(W,H))
    for f in FS: g.add_script_tag(path=f)
    g.add_script_tag(content=s)
    g.evaluate("async()=>{ self.__s = await makeEkScene(document.getElementById('h'), self.SL_GEAR, {}); return 1 }")
    for n,o in L:
      u=g.evaluate("""o=>{const K=self.__K;self.EKCAM=o.cam;K.setA(o.az,o.el);K.setView((o.k??63)|(o.glow?64:0));const up=o.up??1;K.pose(1,!!up,up?K.q1:K.q0);K.armSet(up?1:2);K.swordState(1,0,-1);if(!(((o.k??63))&32))K.sword.visible=false;K.aura.visible=false;K.flash.visible=false;if(o.nobody)K.bodyM.forEach(m=>m.visible=false);K.scene.traverse(m=>{if(m.geometry&&/Plane|Circle|Ring/.test(m.geometry.type))m.visible=false});if(o.rim){K.aMat.uniforms.uR.value=o.rim[0];K.aMat.uniforms.uL.value=o.rim[1]}if(o.m)K.aMat.uniforms.uM.value=o.m;K.cam.layers.enableAll();K.R.setRenderTarget(null);K.R.clear();K.R.render(K.scene,K.cam);return K.R.domElement.toDataURL('image/png')}""",o)
      open(n,'wb').write(base64.b64decode(u.split(',')[1])); print(n)
import re as _re
