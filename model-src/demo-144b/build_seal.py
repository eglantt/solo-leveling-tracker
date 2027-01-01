# Меняет контуры печати Исключения в seals/exclusion.js на parts_exclusion.json (цвет, голос и движение остаются прежними). Запуск из корня репозитория.
# После правки файла — новый SEALS_VERSION в sw.js и отпечаток в tests/seals-files.json.
import json, re
f = 'seals/exclusion.js'; s = open(f, encoding='utf8').read(); i = s.index('  parts: ')
P = json.load(open('model-src/demo-144b/parts_exclusion.json', encoding='utf8'))
open(f, 'w', encoding='utf8').write(s[:i] + '  parts: ' + json.dumps(P, separators=(',', ':')) + '\n};\n')
