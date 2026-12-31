import json,os,re,shutil,hashlib,glob
from PIL import Image
import numpy as np
R='/tmp/vv/'; D='/tmp/ic/'
rd=lambda f:open(R+f,encoding='utf8').read()
def wr(f,s): open(R+f,'w',encoding='utf8').write(s)
def sub(f,*prs):
    s=rd(f)
    for a,b,n in prs: assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    wr(f,s)
def small(p,o):
    a=np.asarray(Image.open(p).convert('RGBA')).astype('float32')/255; P=np.dstack([a[...,:3]*a[...,3:],a[...,3]]); c=np.dstack([np.asarray(Image.fromarray(P[...,i]).resize((128,128),Image.LANCZOS)) for i in range(4)]); w=np.clip(c[...,3:],0,1); Image.fromarray((np.dstack([np.clip(c[...,:3]/np.maximum(w,1e-3),0,1),w])*255).round().astype('uint8'),'RGBA').save(o,optimize=True)
SRC={f'box_{b}':f'o_box_{b}' for b in 'basalt onyx obsidian dark_quartz scarlet crimson purple'.split()}; SRC['box_shadow']='shadow_B'
for k in 'key_scarlet key_crimson key_purple key_shadow potion_growth potion_restoration potion_restoration_full tablet_of_reassessment'.split(): SRC[k]='o_'+k
for t in 'novice awakened determined unyielding tireless unbreakable breaker wanderer marathoner horizon_conqueror gate_trader'.split(): SRC['title_'+t]='o_title_'+t
for k in('speed','insight','shadow'): SRC['crystal_'+k]='h_crystal_'+k
SRC.update(amulet_will='75_amulet_will',amulet_continuity='75_amulet_continuity',sphere_growth='fix75_sphere_growth',seal_growth='o_seal_growth',seal_limit='o_seal_limit',bone_bead='o_bone_bead')
assert len(SRC)==36
for k,s in SRC.items():
    assert os.path.exists(R+f'icons/items/{k}.png'),k; shutil.copyfile(D+s+'.png',R+f'icons/items/{k}.png'); small(D+s+'.png',R+f'icons/items-s/{k}.png')
GEAR=['armor_full','armor_helmet','armor_breastplate','armor_pauldrons','armor_bracers','armor_greaves','sword_shadow']
for k in GEAR: shutil.copyfile(R+f'model-src/master/icons/source/{k}.png',R+f'icons/items/{k}.png')
b=open('/tmp/d143/build.py').read(); g,b_,w,v,y,o='#3FD37A','#38B6F5','#E9F1FA','#A97BFF','#F2C43D','#FF6A3A'; G=eval(b[b.index('G=[')+2:b.index('\nout=[')]); N=dict(rune='rune',crys='crystal',zel='potion',bead='bead',art='art',ttl='title',gear='gear')
rows=[]
for a,_,_,_,L in G: rows.append('    '+', '.join(f"{k}: ['{N[a]}', '{c}', {str(q).lstrip('0') if q<1 else q}]" for k,_,c,q in L))
T='''  // v9.2.10 (демо 143, сборка пользователя): предметы, титулы, артефакты и экипировка из «Активных эффектов» — картинка в цвете своего свечения и звук группы (seals/items.js).
  // Действующий — цветной, со свечением и звуком; ожидающий — затемнён до wait; подавленный — чёрно-белый (sup); у обоих ни свечения, ни звука. Третье число — высота звука, у титулов — ступень (1…3).
  const SHOW_LOOK = { size: .45, gear: .5, glow: [.65, .6], sup: .8, vol: .55 };
  const SHOW_ITEMS = {
'''+',\n'.join(rows)+' };\n'
sub('index.html',('v9.2.9 (System Codex)','v9.2.10 (System Codex)',1),("APP_VERSION = '9.2.9'","APP_VERSION = '9.2.10'",1),
 ("  function sealKeyOf(e) { const m = /mag_seal_",T+"  function sealKeyOf(e) { const m = /mag_seal_",1),
 ("/effect_limit_break/.test(e.icon) ? 'limit' : ''; }","/effect_limit_break/.test(e.icon) ? 'limit' : showIdOf(e); }\n  function showIdOf(e) { const m = /icons\\/items\\/(\\w+)\\.png/.exec(e.icon); return m && SHOW_ITEMS[m[1]] ? m[1] : ''; }",1),
 ("SEAL_LOOK.size * (SEAL_PICS[k] ? SEAL_LOOK.pics : 1)","SEAL_LOOK.size * (SEAL_PICS[k] ? SEAL_LOOK.pics : SHOW_ITEMS[k] ? (SHOW_ITEMS[k][0] === 'gear' ? SHOW_LOOK.gear : SHOW_LOOK.size) : 1)",1),
 ("solid = k => k === 'burden' || k === 'burden_wait';   // Бремя — камень, всегда плотное","item = k => SHOW_ITEMS[k], isPic = k => !!(SEAL_PICS[k] || SHOW_ITEMS[k]), solid = k => k === 'burden' || k === 'burden_wait' || !!item(k);   // Бремя и предметы — всегда плотные",1),
 (".concat(SEAL_PICS[k] ? [] : [`seals/${k}.js`]), hum = k === 'burden_wait' || k === 'limit' ? [techScript('seals/hum.js').catch(() => {})] : [], pic = SEAL_PICS[k] &&",".concat(isPic(k) ? [] : [`seals/${k}.js`]), hum = k === 'burden_wait' || k === 'limit' ? [techScript('seals/hum.js').catch(() => {})] : item(k) ? [techScript('seals/items.js').catch(() => {})] : [], pic = isPic(k) &&",1),
 ("i.src = `icons/items/${SEAL_PICS[k][0]}.png`;","i.src = `icons/items/${SEAL_PICS[k] ? SEAL_PICS[k][0] : k}.png`;",1),
 ("if (!cur && !SEAL_PICS[k]) { clearTimeout(freeT); bakeOf(k); later(); }","if (!cur && !isPic(k)) { clearTimeout(freeT); bakeOf(k); later(); }",1),
 ("bx.style.filter = o.sleep && !SEAL_PICS[k] ?","bx.style.filter = o.sleep && !isPic(k) ?",1),
 ("act: !!o.act, sleep: !!o.sleep, btn: b,","act: !!o.act, sleep: !!o.sleep, sup: !!o.sup, btn: b,",1),
 ("    const vis = (c, p) => solid(c.k)","    function gray(e, img) { const x = e.getContext && e.getContext('2d'); if (!x) return; const p = e.width, z = p * .8, m = (p - z) / 2; x.save(); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#000'; x.fillRect(0, 0, p, p); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, m, m, z, z); x.restore(); }   // v9.2.10: подавленный предмет — чёрно-белый, без отдельной картинки\n    const vis = (c, p) => solid(c.k)",1),
 ("    function fill(c, img) {   // печать или картинка\n","    function fill(c, img) {   // печать или картинка\n      if (item(c.k)) { const on = !c.sleep && !c.sup; c.pic = self.SLSeal.layers.pic(c.bx, img, pxOf(c.k), item(c.k)[1], on ? SHOW_LOOK.glow[0] : 0, SHOW_LOOK.glow[1]); if (!on) { c.pic.g.remove(); if (c.sup) gray(c.pic.c, img); shade(c.pic.c, c.sup ? SHOW_LOOK.sup : SEAL_LOOK.wait); } return; }\n",1),
 ("if (c.btn) c.btn.style.visibility = ''; cur = null;","if (c.btn) c.btn.style.visibility = ''; if (item(c.k)) delete imgs[c.k]; cur = null;",1),
 ("hum = () => self.SLSeal && self.SLSeal.hum;","hum = () => self.SLSeal && self.SLSeal.hum, voice = () => self.SLSeal && self.SLSeal.items;",1),
 ("if (hum()) hum().stop(tm); }","if (hum()) hum().stop(tm); if (voice()) voice().stop(tm); }",1),
 ("      if (c.pic && c.k !== 'burden' && data.soundEnabled && hum())","      if (item(c.k)) { const [g, , q] = item(c.k); if (!c.sleep && !c.sup && data.soundEnabled && voice()) voice().play(g, SHOW_LOOK.vol, g === 'title' ? { t: q } : { f: q }); return; }   // v9.2.10\n      if (c.pic && c.k !== 'burden' && data.soundEnabled && hum())",1),
 ("begin(keyOf(e), { btn, sleep: e.isPending })","begin(keyOf(e), { btn, sleep: e.isPending, sup: e.isSuppressed })",1),
 ("// v9.2.0: касание описания — печать","// v9.2.0: касание описания — печать; v9.2.10: и предмет",1))
ALL=[f'./icons/{d}/{k}.png' for d in('items','items-s') for k in SRC]+[f'./icons/items/{k}.png' for k in GEAR]
sw=rd('sw.js'); tail="    './icons/items-s/title_limit_conqueror.png'\n  ] }\n];"
sub('sw.js',("'v9-2-9';","'v9-2-10';",1),(tail,tail[:-3]+",\n  // v9.2.10: плотные шкатулки, ключи, зелья, Скрижаль, титулы; крупные артефакты и бусина; экипировка — только большие картинки (512)\n  { id: 'v9-2-10', files: [\n"+',\n'.join(f"    '{u}'" for u in ALL)+"\n  ] }\n];",1),("  './seals/hum.js',\n","  './seals/hum.js',\n  './seals/items.js',\n",1))
j=json.loads(rd('tests/seals-files.json')); j['files']['items.js']=hashlib.sha256(open(R+'seals/items.js','rb').read()).hexdigest(); wr('tests/seals-files.json',json.dumps(j,ensure_ascii=False,indent=2))
sub('README.md',('v9.2.9','v9.2.10',1))
for f in('gift','tech','track','equip'): wr(f'tests/{f}.test.js',rd(f'tests/{f}.test.js').replace('9.2.9','9.2.10').replace('v9-2-9','v9-2-10').replace(r'v9\.2\.9',r'v9\.2\.10'))
s=rd('tests/sw.test.js').replace('app-v9-2-8','app-v9-2-9'); wr('tests/sw.test.js',s)
s=rd('tests/sw.test.js'); old=int(re.search(r'ALL\.length === (\d+)',s).group(1)); print('others в тесте:',re.search(r"const others = .*",s).group(0)[:200]); 
code=rd('sw.js'); L=re.search(r'const ASSET_REFRESHES = \[(.*?)\n\];',code,re.S).group(1); U=set(); 
for blk in re.findall(r'files: \[(.*?)\]',L,re.S): U|=set(re.findall(r"'(\./[^']+)'",blk))
print(old,'->',len(U)); K=json.dumps(list(SRC)).replace('"',"'"); GG=json.dumps(GEAR).replace('"',"'")
sub('tests/sw.test.js',("v9-2-8,v9-2-9'","v9-2-8,v9-2-9,v9-2-10'",1),(f'ALL.length === {old}',f'ALL.length === {len(U)}',1),('LOG[12].files.length === 14\n',"LOG[12].files.length === 14\n      && "+K+".every(n => both(LOG[13], n)) && "+GG+".every(n => LOG[13].files.includes(`./icons/items/${n}.png`)) && LOG[13].files.length === 79\n",1),("['9.2.8', 12]]","['9.2.8', 12], ['9.2.9', 13]]",1),('и два титула;','и два титула, 9.2.10 — 36 плотных и крупных картинок и экипировка;',1))
