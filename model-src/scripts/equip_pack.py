#!/usr/bin/env python3
"""Файлы окна «Экипировка» для приложения: equip/*.js из мастер-моделей и сцены демо 138. Обычные скрипты — работают и из файла (file://).
Изменил любой файл equip/ — подними EQUIP_VERSION в sw.js и обнови отпечатки (node tests/sw.test.js --equip-fp).
python3 model-src/scripts/equip_pack.py   (из корня репозитория)"""
import base64, json, os
M = 'model-src/master/'; D = 'model-src/demo-138/'; O = 'equip/'; rd = lambda p: open(p, encoding='utf-8').read()
def put(n, s): open(O + n, 'w', encoding='utf-8').write(s); print(n, len(s) // 1024, 'КБ')
G = 'self.SL_GEAR = Object.assign(self.SL_GEAR || {}, %s);\n'
j = lambda d: '{ ' + ', '.join(f'{k}: {v}' for k, v in d.items()) + ' }'
os.makedirs(O, exist_ok=True)
put('armor.js', '// Доспех Монарха Теней: точные данные (model-src/master/sldt_armor_master.json) и шейдер\n' + G % j({'armor': rd(M + 'sldt_armor_master.json').strip(), 'frag': json.dumps(rd('model-src/demo-137/armor.frag'))}))
put('sword.js', '// Теневой меч (model-src/master/sldt_sword_master.json)\n' + G % j({'sword': rd(M + 'sldt_sword_master.json').strip()}))
put('rig.js', '// Привязка доспеха к руке, поза хвата, каменный пол\n' + G % j({'skin': rd(M + 'sldt_equipment_skin.json').strip(), 'grip': rd(M + 'sldt_equipment_grip.json').strip(), 'floor': json.dumps('data:image/webp;base64,' + base64.b64encode(open(D + 'floor.webp', 'rb').read()).decode())}))
put('sound.js', rd(D + 'sound.js')); put('scene.js', rd(D + 'scene.js'))
