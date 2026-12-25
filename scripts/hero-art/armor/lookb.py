import sys;sys.path.insert(0,'arm')
from boots import *
t=int(sys.argv[1]);o=sys.argv[2];from multiprocessing import Pool
def one(n):
    v,i=n;A=Image.open(f'boy-{v}.png');c=A.crop((i%4*320,i//4*320,i%4*320+320,i//4*320+320));b=Image.new('RGB',(320,320),'#7fa0b8');b.paste(c,(0,0),c);l=Image.fromarray(boots(v,i,t,np.asarray(c)));b.paste(l,(0,0),l);b=b.crop((40,190,320,316));ImageDraw.Draw(b).text((4,4),f'{v}{i} t{t}',fill='yellow');return b
if __name__=='__main__':
    N_=[(v,i) for v,n in G.items() for i in range(n)]
    with Pool(4) as p: L=p.map(one,N_)
    W=Image.new('RGB',(7*280,8*126));[W.paste(b,(i%7*280,i//7*126)) for i,b in enumerate(L)];W.save(o)
