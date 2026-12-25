# full.py out.png who tier view : the finished figure from the baked files (body, boots, chest, belt)
import sys
from PIL import Image,ImageDraw
o,who,t=sys.argv[1:4];F=sys.argv[4:]
L=[]
for v in F:
    A=Image.open(f'{who}-{v}.png').convert('RGBA');b=Image.new('RGBA',A.size,'#7fa0b8');b.alpha_composite(A)
    for p in('boots','chest','belt'): b.alpha_composite(Image.open(f'arm/out/{p}-{t}-{v}.webp').convert('RGBA'))
    for i in range((A.height//320)*4): c=b.crop((i%4*320+25,i//4*320+15,i%4*320+305,i//4*320+320));ImageDraw.Draw(c).text((3,3),f'{v}{i}',fill='yellow');L.append(c)
k=8;W=Image.new('RGB',(k*280,-(-len(L)//k)*305));[W.paste(c.convert('RGB'),(i%k*280,i//k*305)) for i,c in enumerate(L)];W.save(o)
