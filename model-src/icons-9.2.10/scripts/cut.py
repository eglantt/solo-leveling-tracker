exec(open('/tmp/ic/look.py').read().split("for k,n in S.items()")[0]); import glob
from PIL import ImageFont
rd=lambda k:np.asarray(Image.open(U+S[k]+'-image.png').convert('RGBA')).astype('float32')/255
up=lambda x,z:np.asarray(Image.fromarray(x.astype('float32')).resize((z,z),Image.BICUBIC))
def big(m,lo=60*16):
    lb,n=nd.label(m); c=np.bincount(lb.ravel()); c[0]=0; return np.isin(lb,np.where(c>=lo)[0])
def save(k,rgb,m4,er=1.6,z=256):
    # m4 — маска ×4; край чуть внутрь, цвет края — изнутри
    m4=nd.gaussian_filter(m4.astype('float32'),2.2)>.5; D=nd.distance_transform_edt(m4); m=nd.gaussian_filter((D>er).astype('float32'),1.6); al=np.asarray(Image.fromarray(m).resize((z,z),Image.BOX))
    ins=al>.97; ix=nd.distance_transform_edt(~ins,return_distances=False,return_indices=True); C=np.where(ins[...,None],rgb,rgb[ix[0],ix[1]])
    Image.fromarray((np.dstack([np.clip(C,0,1),np.clip(al,0,1)])*255).round().astype('uint8'),'RGBA').save(f'/tmp/ic/o_{k}.png',optimize=True)
box=np.mean([up(rd(k)[...,3],1024) for k in('box_onyx','box_dark_quartz','box_basalt','box_obsidian')],0)>.5; box=nd.binary_fill_holes(big(box))
for k in S:
    a=rd(k); z=a.shape[0]
    if k.startswith('box_'): save(k,a[...,:3],box,2.4)
    elif k.startswith('key_') or k=='title_novice':
        L=up(a[...,:3].max(2)*a[...,3],1024); t={'title_novice':.085}.get(k,.10); hi=L>.25; m=L>t; lb,n=nd.label(m); keep=np.unique(lb[big(hi,400)]); m=np.isin(lb,keep[keep>0]); m=big(nd.binary_opening(m,iterations=3),3000)
        if k=='title_novice': m=nd.binary_fill_holes(m)
        else:   # настоящие сквозные отверстия оставить, тёмные точки металла закрыть
            h=nd.binary_fill_holes(m)&~m; lb,n=nd.label(h); c=np.bincount(lb.ravel()); c[0]=0; deep=[i for i in range(1,n+1) if c[i]>=330 and L[lb==i].min()<.05]; print(k,'отверстия',[int(c[i])//16 for i in deep]); m|=h&~np.isin(lb,deep)
        save(k,a[...,:3],m,1.2)
    else: save(k,a[...,:3],big(up(a[...,3],z*4)>.5,2000 if z==256 else 1200),3.0,z)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
def sheet(bg,o):
    K=list(S); O=Image.new('RGB',(6*330,3*365),(3,10,20)); d=ImageDraw.Draw(O)
    for i,k in enumerate(K):
        x,y=i%6*330,i//6*365
        if bg:
            for u in range(0,330,22):
                for v in range(0,340,22): d.rectangle((x+u,y+v,x+u+21,y+v+21),fill=(150,150,150) if (u+v)//22%2 else (105,105,105))
        m=Image.open(f'/tmp/ic/o_{k}.png').resize((320,320),Image.LANCZOS); O.paste(m,(x+5,y+8),m); d.text((x+165,y+342),k,font=f,fill='white',anchor='mt')
    O.save(o)
sheet(True,'/tmp/ic/s1.png'); sheet(False,'/tmp/ic/s2.png')
