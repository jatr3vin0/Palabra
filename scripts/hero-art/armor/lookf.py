import sys;sys.path.insert(0,'arm')
import re
from belts import *;from dress import chest;from boots import boots
from multiprocessing import Pool
# lookf.py out.png chestTier beltTier bootTier [who] poses…
o,ct,bt,ft,who=sys.argv[1],*map(int,sys.argv[2:5]),sys.argv[5];names=sys.argv[6:]
def one(n):
    v,i=re.match(r'([a-z]+)(\d+)',n).groups();i=int(i);bx=(i%4*320,i//4*320,i%4*320+320,i//4*320+320);k=np.asarray(Image.open(f'boy-{v}.png').crop(bx));c=Image.open(f'{who}-{v}.png').convert('RGBA').crop(bx);b=Image.new('RGB',(320,320),'#7fa0b8');b.paste(c,(0,0),c)
    for l in ([boots(v,i,ft,k)] if ft else [])+([chest(n,ct,k)] if ct else [])+([belt(n,bt,k)] if bt else []): l=Image.fromarray(l);b.paste(l,(0,0),l)
    b=b.crop((45,55,295,320)).resize((400,424),Image.LANCZOS);ImageDraw.Draw(b).text((4,4),f'{n} c{ct} b{bt} f{ft}',fill='yellow');return b
if __name__=='__main__':
    with Pool(4) as p: L=p.map(one,names)
    k=min(6,len(L));W=Image.new('RGB',(k*400,-(-len(L)//k)*424));[W.paste(b,(i%k*400,i//k*424)) for i,b in enumerate(L)];W.save(o)
