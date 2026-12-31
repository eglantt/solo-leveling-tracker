"""Сборка контуров печатей для приложения: model-src/demo-140d/{meta.json,parts/parts_<печать>.json} → seals/<печать>.js
Запуск из корня репозитория: python3 model-src/seals/build_app.py [--check]
--check — только сверить с тем, что лежит в seals/. Изменились файлы — поднять SEALS_VERSION в sw.js и обновить tests/seals-files.json (node tests/sw.test.js --seals-fp)."""
import json, os, sys
R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); S = R + '/model-src/demo-140d/'
J = lambda p: json.load(open(p, encoding='utf-8'))
meta = J(S + 'meta.json'); bad = 0
for k in ['contract', 'focus', 'transfer', 'renunciation', 'freeze']:
    d = {'meta': meta.get(k, {}), 'parts': J(S + f'parts/parts_{k}.json')}
    t = ('// v9.2.0: печать свитка — части контурами (model-src/seals, сборка — model-src/seals/build_app.py)\n'
         f'(self.SL_SEALS = self.SL_SEALS || {{}}).{k} = ' + json.dumps(d, separators=(',', ':')) + ';\n')
    p = f'{R}/seals/{k}.js'
    if '--check' in sys.argv:
        same = os.path.exists(p) and open(p, encoding='utf-8').read() == t; bad += not same; print(k, 'совпадает' if same else 'ОТЛИЧАЕТСЯ')
    else: open(p, 'w', encoding='utf-8').write(t); print(k, len(t) // 1024, 'КБ')
sys.exit(bad)
