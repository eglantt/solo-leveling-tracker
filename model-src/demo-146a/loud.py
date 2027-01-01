# выравнивание громкости: каждый голос — офлайн 20 с, К-взвешивание (как в громкости вещания), к «Колыбельной»
import sys,re,json,numpy as np; from scipy.signal import lfilter; from playwright.sync_api import sync_playwright; from engine import engine
A='/tmp/vv'; snd=open('sounds.js',encoding='utf8').read()
with sync_playwright() as p:
    pg=p.chromium.launch().new_page(); pg.set_content('x'); pg.on('pageerror',lambda e:print(e)); pg.add_script_tag(content=open(A+'/seals/sound.js').read()); pg.add_script_tag(content=engine(A,snd)); ids=pg.evaluate('SLSeal.bell.ids'); L={}; PK={}
    import base64; RUN=4; ALL={k:[] for k in ids}
    for k in [k for k in ids for _ in range(RUN)]:
        r=pg.evaluate("""async k=>{const c=new OfflineAudioContext(2,44100*14,44100);const X=SLSeal.sound.init(c);SLSeal.bell.play(k,.4,{},{c,bus:X.bus,rev:X.rev,len:14});const b=await c.startRendering();const o=[];for(let q=0;q<2;q++){const d=b.getChannelData(q);let s='';const u=new Uint8Array(new Int16Array(d.map(v=>Math.max(-1,Math.min(1,v))*32767)).buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));o.push(btoa(s))}return o}""",k)
        x=[np.frombuffer(base64.b64decode(z),'<i2')/32767 for z in r]; e=0
        for z in x:
            # К-фильтр 44,1 кГц (приближение)
            y=lfilter([1.5308,-2.6509,1.1690],[1,-1.6636,.7125],z); y=lfilter([1,-2,1],[1,-1.9891,.98920],y); n=17640; w=np.array([np.mean(y[i:i+n]**2) for i in range(0,len(y)-n,n//2)]); e=e+w
        w=e[e>1e-9]; w=w[w>np.mean(w)*.05]; ALL[k].append(np.mean(w)); L[k]=-.691+10*np.log10(np.mean(ALL[k])); PK[k]=max(PK.get(k,0),max(abs(z).max() for z in x))
K={k:float(re.search(k+r": \{ g: \d, n: '[^']*', d: '[^']*', k: ([\d.]+)",snd)[1]) for k in ids}; ref=L['b_lull']; out=snd
for k in ids:
    nk=round(K[k]*10**((ref-L[k])/20),2); print(f'{k:8} {L[k]:6.1f} пик {PK[k]:.2f} k {K[k]} -> {nk} пик станет {PK[k]*nk/K[k]:.2f}'); out=re.sub('('+k+r": \{ g: \d, n: '[^']*', d: '[^']*', k: )[\d.]+",lambda m:m[1]+str(nk),out)
if '--write' in sys.argv: open('sounds.js','w',encoding='utf8').write(out)
