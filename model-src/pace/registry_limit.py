# Предел роста Реестра (уровней в сутки) при экипировке 9.0.0: python3 registry_limit.py
Q=dict(pu=80,sq=90,pl=120,pr=80,run=150); ST=('pu','sq','pl','pr')
gain=lambda L:5+(3 if L>=30 else 0)+(4 if L>=50 else 0)+(6 if L>=80 else 0)
def perday(L,rounds,intshare,gear,boost):
    pts=sum(gain(l)+(5 if gear and l>=40 else 0) for l in range(1,L)); I=pts*intshare; S=pts-I
    lv=1+(L-1)*.05+I*.01; k=min(5,L//20); b=.05+(.08 if L>=70 else 0)+(.05 if L>=80 else 0)
    x=0
    for q,v in Q.items(): x+=v*lv*(1+b+((.08+.02*k+(.15 if q in ST else 0)) if gear else 0))*(1+.0015*S if q in ST else 1)*(1+boost)
    x*=1+rounds; n=0; l=L
    while x>=150*l: x-=150*l; l+=1; n+=1
    return n+x/(150*l)
for nm,r,i,bo in(('обычный: 0 раундов',0,.2,0),('сильный: 3 раунда, Кристалл Ясности',3,.35,.25),('предел: 5 раундов, весь Интеллект, Кристалл',5,1,.25)):
    print(nm); [print('  ур.',L,'без',round(perday(L,r,i,False,bo),1),'с экипировкой',round(perday(L,r,i,True,bo),1)) for L in(40,60,80,100,150)]
