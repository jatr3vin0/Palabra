import sys;sys.path.insert(0,'arm')
import boots as B
from boots import *
from multiprocessing import Pool
F=[tuple(x.split(':')) for x in sys.argv[3:]];t=int(sys.argv[1]);J={(v,i,f):m for v,i,f,m in targets()}
def one(a):
    (v,i,f),j=a;i=int(i);f=int(f);m=J[v,i,f];B.USE={k:[j] for k in G};r=fit((v,i,f,m))
    pickle.load;B._f={(v,i,f):(m,r)}
    A=Image.open(f'boy-{v}.png');c=A.crop((i%4*320,i//4*320,i%4*320+320,i//4*320+320));b=Image.new('RGB',(320,320),'#7fa0b8');b.paste(c,(0,0),c);l=Image.fromarray(B.boots(v,i,t,np.asarray(c)));b.paste(l,(0,0),l)
    x,y=int(r[3]),int(r[4]);b=b.crop((x-45,y-50,x+45,y+30)).resize((225,200),Image.LANCZOS);ImageDraw.Draw(b).text((4,4),f'{v}{i}.{f} from{j} {r[-1]:.2f} {r[8]:.0f}',fill='yellow');return b
if __name__=='__main__':
    Q=[(f,j) for f in F for j in (range(8) if f[0] in('side','act') else range(8,12))]
    with Pool(4) as p: L=p.map(one,Q)
    W=Image.new('RGB',(8*225,-(-len(L)//8)*200));[W.paste(b,(i%8*225,i//8*200)) for i,b in enumerate(L)];W.save(sys.argv[2])
