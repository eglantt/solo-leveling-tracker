# Темп прокачки до 100-го уровня без Предела и без пропусков (30.12.2026). Числа — из index.html 8.2.35; при правке наград, титулов, артефактов — обновить. Ход: python3 pace.py
# Приближения: титул «Целеустремлённый» с 8-го дня, артефакты сразу с их уровня, все кредиты — на самый выгодный расходник; без свитков (кроме строк «Договор»), штрафов и обмена уровня.
# mode: 0 — до 8.2.34, 1 — 8.2.34, 2 — 8.2.35: ещё и титулы с артефактами от фактической награды; eq — экипировка (доля, растёт до 45-го уровня).
def gain(L): return 5+(3 if L>=30 else 0)+(4 if L>=50 else 0)+(6 if L>=80 else 0)
RT={0:{'potion':(.20,3000,9),'growth':(.35,5000,20),'clar':(.55,15000,40)},1:{'potion':(.10,3000,9),'growth':(.15,5000,20),'clar':(.25,15000,40)}}
def sim(mode,al,eq=0,buy='best',ki=.01,contract=False,curve=150):
    L=1;x=0;d=0;I=S=T=0;cr=0;free=0
    while L<100:
        d+=1; lv=1+(L-1)*.05+I*ki; g=(.05 if d>7 else 0)+(.08 if L>=70 else 0)+(.05 if L>=80 else 0)
        c=RT[1 if mode else 0]; bo=0
        cr+=260*(1.25)*(1+min(.4,.001*T))
        k=1
        if contract and L>=8 and cr>=2800: cr-=2800; k=1.5; cr+=130
        elif buy!='no':
            op=[(b,p) for b,p,l in c.values() if L>=l]
            if op:
                b,p=max(op,key=lambda q:q[0]/q[1])
                if cr>=p: cr-=p; bo=b
        q=1+min(.4,.001*T); s=1+.0015*S
        base=(370*s+150)*q
        if mode==0: e=base*(lv+g+bo)
        elif mode==1: e=base*(lv+g)*(1+bo)
        else: e=base*lv*(1+g+bo)
        e*=k*(1+eq*min(1,L/45)); x+=e
        while x>=curve*L:
            x-=curve*L;L+=1;n=gain(L);I+=n*al[0];S+=n*al[1];T+=n*al[2]
    return d
bl=(.2,.2,.2)
grid=[(i/10,s/10,(10-i-s)/10) for i in range(11) for s in range(11-i)]
print('без очков', [sim(m,(0,0,0),buy=b) for m in (0,1,2) for b in ('no','best')])
for nm,f in (('поровну',lambda *a,**k:(sim(*((a[0],bl)+a[1:]),**k),'')),('лучшая сборка',lambda *a,**k:min((sim(a[0],al,*a[1:],**k),al) for al in grid))):
    for con in (False,True):
        print(nm,'Договор' if con else 'рост', 'сейчас',f(0,contract=con),'расх.',f(1,contract=con),'расх+тит',f(2,contract=con),'без расх сейчас',f(0,buy='no'),*[('экип',e,f(1,e,contract=con)[0],f(2,e,contract=con)[0]) for e in (.1,.15,.2)])
for ki in (.007,.005,.004): print('инт',ki,min((sim(1,al,ki=ki),al) for al in grid),min((sim(2,al,.15,ki=ki),al) for al in grid),sim(1,bl,ki=ki))
