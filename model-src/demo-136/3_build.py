# Шаг 3. Сборка одного файла демо. Запуск: python3 3_build.py [куда.html]
import base64,json,sys
R='../../'; F=R+'fonts/'; f=lambda n:'data:font/woff2;base64,'+base64.b64encode(open(F+n,'rb').read()).decode()
rd=lambda p:open(p,encoding='utf-8').read(); s=rd('page.html')
for k,v in {'__ORB__':f('orbitron-latin-700-normal.woff2'),'__EXC__':f('exo-2-cyrillic-400-normal.woff2'),'__EXB__':f('exo-2-cyrillic-700-normal.woff2'),'__EXL__':f('exo-2-latin-400-normal.woff2'),
 '__THREE__':rd(R+'tech/three.min.js'),'__MODEL__':rd(R+'tech/model.js'),'__BODY__':rd('body.js'),'__ARMOR__':rd('armor.json'),'__FRAG__':json.dumps(rd('armor.frag')),'__APP__':rd('app.js')}.items():
    assert s.count(k)==1,k; s=s.replace(k,v)
o=sys.argv[1] if len(sys.argv)>1 else '../../demo/demo_136c_armor.html'; open(o,'w',encoding='utf-8').write(s); print(o,len(s)//1024,'КБ')
