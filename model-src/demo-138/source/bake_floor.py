# Каменный пол одной картинкой 3,8 × 3,8 м (stone.js — формула камня); без отсвета меча
import base64,json,cv2,numpy as np,sys
from playwright.sync_api import sync_playwright
src=open('stone.js').read(); i=src.index("fragmentShader: `")+17; fr=src[i:src.index("` });",i)]
fr=fr.replace("vec3 v=normalize(vV)","vec3 v=vec3(0,1,0)") if "vec3 v=normalize(vV)" in fr else fr.replace("v=normalize(vV)","v=normalize(vec3(0.0,0.45,1.0))"); fr=fr[:fr.index("gl_FragColor=")]+"gl_FragColor=vec4(c,1.0); }"
h='''<script src="/tmp/vv/tech/three.min.js"></script><script>THREE.ColorManagement.enabled=false;const N=1280,R=new THREE.WebGLRenderer({preserveDrawingBuffer:true});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.setSize(N,N);const s=new THREE.Scene(),m=new THREE.ShaderMaterial({uniforms:{uSw:{value:new THREE.Vector3(9,9,0)}},vertexShader:'varying vec3 vP;varying vec3 vV;void main(){vP=vec3((uv.x-.5)*3.8,0.0,(uv.y-.5)*3.8);vV=vec3(0,1,0);gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:%s});s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));R.render(s,new THREE.OrthographicCamera(-1,1,1,-1,0,1));self.U=R.domElement.toDataURL('image/png')</script>'''%json.dumps(fr)
open('/tmp/bf.html','w').write(h)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']); pg=b.new_page(); pg.on('console',lambda m:print(m.text[:900]) if m.type=='error' else None); pg.goto('file:///tmp/bf.html'); pg.wait_for_function('self.U',timeout=120000); u=pg.evaluate('U'); b.close()
im=cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1); print(im.shape,im.mean(),im.max()); im=np.clip(im.astype(float)*2,0,255).astype(np.uint8); cv2.imwrite('floor.webp',im,[cv2.IMWRITE_WEBP_QUALITY,82]); cv2.imwrite('/tmp/floor.png',im)
