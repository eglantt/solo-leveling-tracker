head=open('/tmp/d132/131d_head.html').read()
head=head.replace('<title>Демо 131d — редактор рук при беге</title>','<title>Демо 132a — редактор кисти</title>')
head=head.replace('.leg{','#skb{position:absolute;left:10px;top:10px;z-index:5;flex:none;width:auto;padding:8px 12px;font-size:13px;background:rgba(6,26,42,.85)}.hint{color:#6f8ea8;font-size:11.5px}.chk{flex:1;font-size:12.5px;color:#9fd8ff;display:flex;align-items:center;gap:5px;justify-content:center}button:disabled{opacity:.4}\n.leg{')
head=head.replace('<div class="leg"><span style="color:#ffd77a">●</span> левая рука (правка) &nbsp;<span style="color:#a0ffc8">┆</span> средняя линия (таз) &nbsp;<span style="color:#ff8c8c">┄</span> низ груди</div>',
 '<div class="leg"><span style="color:#ffd77a">●</span> кончики пальцев (тянуть) &nbsp;<span style="color:#ff9f5a">●</span> ладонь — сгиб кисти &nbsp;<span style="color:#a0ffc8">●</span> запястье (пресс)<br>Колесо мыши или два пальца — приближение</div>')
head=head.replace('oninput="setPhase(this.value/1000)"','oninput="D132.setPhase(this.value/1000)"').replace('value="400"','value="0"')
R='/home/claude/solo-leveling-tracker/tech/'
def sc(p): return '<script>\n'+open(p).read()+'\n</script>'
html=head+''.join(sc(p) for p in [R+'three.min.js',R+'model.js','/tmp/d132/hands.js',R+'body.js',R+'pose.js',R+'view.js','/tmp/d132/app.js'])+'</body></html>'
open('/tmp/d132/demo_132a_hands.html','w').write(html)
