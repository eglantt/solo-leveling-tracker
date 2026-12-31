import base64,os
D=os.path.dirname(os.path.abspath(__file__)); R=D+'/../../'; r=lambda p:open(p,encoding='utf-8').read(); im=lambda n:'data:image/png;base64,'+base64.b64encode(open(R+f'icons/items-s/{n}.png','rb').read()).decode()
h=r(D+'/shell.html').replace('ENGINE',r(R+'seals/layers.js')+r(R+'seals/sound.js')+r(D+'/voices.js')).replace('IMG_W',im('effect_anomaly_burden_wait')).replace('IMG_A',im('effect_anomaly_burden')).replace('IMG_P',im('effect_limit_break'))
open(R+'demo/demo_141_sounds.html','w',encoding='utf-8').write(h); print(len(h)//1024,'КБ')
