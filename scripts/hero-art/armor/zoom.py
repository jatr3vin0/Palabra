# zoom.py out tierlist x0 y0 x1 y1 poses… from fresh layers
import sys;sys.path.insert(0,'arm')
import re
from belts import *;from dress import chest;from boots import boots
from multiprocessing import Pool
o,ts=sys.argv[1:3];bx=tuple(map(int,sys.argv[3:7]));names=sys.argv[7:]
def one(a):
    t,n=a;v,i=re.match(r'([a-z]+)(\d+)',n).groups();i=int(i);q=(i%4*320,i//4*320,i%4*320+320,i//4*320+320);c=Image.open(f'boy-{v}.png').convert('RGBA').crop(q);k=np.asarray(c);b=Image.new('RGB',(320,320),'#7fa0b8');b.paste(c,(0,0),c)
    for l in (boots(v,i,t,k),chest(n,t,k),belt(n,t,k)): l=Image.fromarray(l);b.paste(l,(0,0),l)
    w,h=bx[2]-bx[0],bx[3]-bx[1];b=b.crop(bx).resize((300,300*h//w),Image.LANCZOS);ImageDraw.Draw(b).text((3,3),f'{n} t{t}',fill='yellow');return b
if __name__=='__main__':
    Q=[(int(t),n) for t in ts for n in names]
    with Pool(4) as p: L=p.map(one,Q)
    k=len(names) if len(names)<=7 else 7;h=L[0].height;W=Image.new('RGB',(k*300,-(-len(L)//k)*h));[W.paste(b,(i%k*300,i//k*h)) for i,b in enumerate(L)];W.save(o)
