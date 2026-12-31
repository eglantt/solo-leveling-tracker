from PIL import Image,ImageDraw,ImageFont
import numpy as np
V='/tmp/vv/icons/items/'; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24); O=Image.new('RGB',(4*520,3*560),(9,24,42)); d=ImageDraw.Draw(O)
for i,(k,t) in enumerate((('crystal_speed','Ускорения'),('crystal_insight','Прозрения'),('crystal_shadow','Теней'))):
    a,b=[np.asarray(Image.open(f'/tmp/ic/{z}_{k}.png').convert('RGBA')).astype(float) for z in 'om']; Image.fromarray(((a+b)/2).round().astype('uint8'),'RGBA').save(f'/tmp/ic/h_{k}.png',optimize=True)
    for j,(p,n) in enumerate(((V+k+'.png','сейчас'),(f'/tmp/ic/o_{k}.png','А: новый как есть'),(f'/tmp/ic/h_{k}.png','Б: чуть светлее'),(f'/tmp/ic/m_{k}.png','В: яркость как сейчас'))):
        m=Image.open(p).convert('RGBA').resize((500,500),Image.LANCZOS); O.paste(m,(j*520+10,i*560+48),m); d.text((j*520+260,i*560+10),n,font=f,fill='white',anchor='mt')
O.save('/mnt/user-data/outputs/artefakty_yarkost.png')
