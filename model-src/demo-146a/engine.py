import re
def engine(app,snd):   # движок предметов из приложения с набором голосов колокола + шум
    s=open(app+'/seals/items.js',encoding='utf8').read(); a=s.index('  const V = {'); b=s.index('  function play('); s=s[:a]+snd+s[b:]
    s=s.replace('self.SLSeal.items = ','self.SLSeal.bell = '); assert s.count('      every(per, fn)')==1
    s=s.replace('      every(per, fn)',"      noise() { const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0), n = c.createBufferSource(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; n.start(t0); all.push(n); return n; },\n      every(per, fn)")
    return s.replace('return { play, stop, ids: Object.keys(V),','return { play, stop, V, ids: Object.keys(V),')
