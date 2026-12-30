import math
Q=dict(pu=80,sq=90,pl=120,pr=80,run=150); ST=('pu','sq','pl','pr'); GET=dict(b=7,g=12,p=21,c=31,h=41,s=52)
def gain(L): return 5+(3 if L>=30 else 0)+(4 if L>=50 else 0)+(6 if L>=80 else 0)
def bon(L,k,b0,step,setm,sw,res,have=None):
    H=have or {x for x in GET if L>=GET[x]}; p=b0+step*(L//20); full=set('bgpch')<=H; m=setm if full else 1; e=0
    if 'b' in H and k=='pu': e+=p*m
    if 'g' in H and k in('sq','run'): e+=p*m
    if 'p' in H and k=='pl': e+=p*m
    if 'c' in H and k=='pr': e+=p*m
    if 'h' in H: e+=p*m/2
    if 's' in H and k in ST: e+=res if full else sw
    return e
def days(cfg,al):
    L=1;x=d=I=S=T=0;cr=0
    while L<100:
        d+=1; lv=1+(L-1)*.05+I*.01; g=(.05 if d>7 else 0)+(.08 if L>=70 else 0)+(.05 if L>=80 else 0); q=1+min(.4,.001*T); cr+=325*q; bo=0
        op=[(b,p) for b,p,l in((.1,3000,9),(.15,5000,20)) if L>=l]
        if op:
            b,p=max(op,key=lambda z:z[0]/z[1])
            if cr>=p: cr-=p;bo=b
        for k,b in Q.items(): x+=b*lv*(1+g+(bon(L,k,*cfg) if cfg else 0))*(1+.0015*S if k in ST else 1)*q*(1+bo)
        while x>=150*L: x-=150*L;L+=1;n=gain(L);I+=n*al[0];S+=n*al[1];T+=n*al[2]
    return d
B=(.2,.2,.2); print('без',days(None,B),days(None,(1,0,0)))
for n,c in {'3%+1/20, x1.5, меч 10/15':(.03,.01,1.5,.10,.15),'3+1, x1.5, 8/12':(.03,.01,1.5,.08,.12),'3+1, x1.5, 5/10':(.03,.01,1.5,.05,.10),'4+1,x1.5,10/15':(.04,.01,1.5,.10,.15),'5+1,x1.5,10/15':(.05,.01,1.5,.10,.15),'6+2/20,x1.5,10/15':(.06,.02,1.5,.10,.15)}.items():
    f=lambda L,h=None:round(sum(b*bon(L,k,*c,h) for k,b in Q.items())/5.2,1)
    print(n,'дней',days(c,B),'инт',days(c,(1,0,0)),'доля дня: 41 без меча',f(41),'52',f(52),'80',f(80),'100',f(100),'комплект 100 без меча',f(100,set('bgpch')))
