# громкость (упрощённая: срез ниже 150 Гц, как у динамика телефона) и пик каждого звука; печатает множители k под активное Бремя
from playwright.sync_api import sync_playwright
import os,re
D=os.path.dirname(os.path.abspath(__file__)); R=D+'/../../seals/'
JS=open(R+'layers.js').read()+open(R+'sound.js').read()+open(D+'/voices.js').read()+";window.VOICES=VOICES"
T="""async id=>{const S=14,sr=44100,c=new OfflineAudioContext(2,S*sr,sr),X={...SLSeal.sound.init(c),offline:S};if(id==='burden')SLSeal.sound.burden(SLSeal.layers.rhythm(S),S+5,.55,X);else VOICES.start(id,X,.55);const b=await c.startRendering();const rms=async cut=>{const o=new OfflineAudioContext(1,S*sr,sr),n=o.createBufferSource();n.buffer=b;let q=n;if(cut)for(let i=0;i<2;i++){const f=o.createBiquadFilter();f.type='highpass';f.frequency.value=cut;f.Q.value=-3;q.connect(f);q=f}q.connect(o.destination);n.start();const d=(await o.startRendering()).getChannelData(0);let s=0,k=0;for(let i=3*sr;i<d.length;i++){s+=d[i]*d[i];k++}return Math.sqrt(s/k)};let pk=0;for(const h of[0,1])for(const v of b.getChannelData(h))pk=Math.max(pk,Math.abs(v));const L=b.getChannelData(0);let J=0;for(let i=1;i<L.length;i++)J=Math.max(J,Math.abs(L[i]-L[i-1]));return [await rms(0),await rms(150),pk,J]}"""
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(); pg.goto('about:blank'); pg.add_script_tag(content=JS); r0=pg.evaluate(T,'burden'); print('burden',['%.4f'%x for x in r0])
  for id in pg.evaluate("Object.keys(VOICES.V)"): r=pg.evaluate(T,id); print(id,['%.4f'%x for x in r],'k× %.2f'%(r0[1]/r[1]))
