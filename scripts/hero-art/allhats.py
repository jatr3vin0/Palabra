# every pose with every helmet: 56 rows x 8, head close-ups, in 4 sheets
from PIL import Image,ImageDraw
import json
A=json.load(open('anchors.json'))
for v,n in(('side',16),('act',16),('front',8),('rear',16)):
    b0=Image.open(f'boyh-{v}.png').convert('RGBA');b1=Image.open(f'boyc-{v}.png').convert('RGBA');hs=[Image.open(f'helmet-{t}-{v}.webp').convert('RGBA') for t in range(1,9)]
    o=Image.new('RGB',(16*124,(n//2)*124),'#7fa0b8');d=ImageDraw.Draw(o)
    for f in range(n):
        x,y=f%4*320,f//4*320;hx,hy=A[v][f]['h']
        for t in range(8):
            c=(b0 if t<3 else b1).crop((x,y,x+320,y+320));c.alpha_composite(hs[t].crop((x,y,x+320,y+320)));X=int(max(0,min(196,hx-62)));Y=int(max(0,min(196,hy-60)));c=c.crop((X,Y,X+124,Y+124));o.paste(c,((f%2*8+t)*124,f//2*124),c)
        d.text((f%2*992+3,f//2*124+3),f'{v} {f}',fill='#000')
    o.save(f'all_{v}.png')
