# whole hero, every pose, one full outfit per row pair
from PIL import Image,ImageDraw
import sys
v,n,tiers=sys.argv[1],int(sys.argv[2]),[int(x) for x in sys.argv[3]];W=n if n<9 else 16;o=Image.new('RGB',(W*124,len(tiers)*150),'#7fa0b8')
for r,t in enumerate(tiers):
    L=[Image.open(f'boy{"h" if t<4 else "c"}-{v}.png').convert('RGBA')]+[Image.open(f'{p}-{t}-{v}.webp').convert('RGBA') for p in('boots','chest','belt','helmet')]
    for f in range(n):
        x,y=f%4*320,f//4*320;c=Image.new('RGBA',(320,320))
        for l in L:c.alpha_composite(l.crop((x,y,x+320,y+320)))
        c=c.crop((30,0,290,320)).resize((122,150),Image.LANCZOS);o.paste(c,(f*124,r*150),c)
o.save(f'full_{v}.png')
