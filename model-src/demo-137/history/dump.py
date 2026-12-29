import json,numpy as np,sys
from playwright.sync_api import sync_playwright
arm=sys.argv[1] if len(sys.argv)>1 else 'null'
head='<!doctype html><html><head><meta charset="utf-8"></head><body><div id="h" style="width:100px;height:100px"></div>'
out=head+''.join('<script>'+open(f).read()+'</script>\n' for f in ('three.js','model.js','body.js'))
out+='<script>self.CFG={arm:'+arm+'}</script><script>'+open('app2.js').read()+'</script></body></html>'
open('dump.html','w').write(out)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    pg=b.new_page(); pg.goto('file:///tmp/kn2/dump.html',wait_until='commit')
    for i in range(120):
        pg.wait_for_timeout(300)
        if pg.evaluate('!!(self.D&&self.D.ready)||!!self.DERR'): break
    print(pg.evaluate('self.DERR||null'))
    r=pg.evaluate('({BN:NS.data().bones.map(x=>x.n),SI:Array.from(NS.data().hi.si),SW:Array.from(NS.data().hi.sw),P:Array.from(D.P),N:Array.from(D.NRM),I:Array.from(D.IDX),j:Object.fromEntries(["head","neck01","spine01","upperarm01.L","lowerarm01.L","wrist.L","upperarm01.R","wrist.R","upperleg01.L","lowerleg01.L","foot.L","toe1-1.L"].map(n=>{try{return [n,JNT(n)]}catch(e){return [n,null]}}))})')
    b.close()
np.savez('body.npz',SI=np.array(r['SI']).reshape(-1,4),SW=np.array(r['SW'],np.float32).reshape(-1,4),BN=np.array(r['BN']),P=np.array(r['P'],np.float32).reshape(-1,3),N=np.array(r['N'],np.float32).reshape(-1,3),I=np.array(r['I'],np.int32).reshape(-1,3))
json.dump(r['j'],open('joints.json','w'),indent=0); print(r['j'])
