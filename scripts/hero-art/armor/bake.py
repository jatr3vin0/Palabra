# All chest, belt and boot layers: 8 armors × 4 views. bake2.py [out folder]
import sys;sys.path.insert(0,'arm')
from belts import belt;from dress import *;from boots import boots,G
from multiprocessing import Pool
OUT=sys.argv[1] if len(sys.argv)>1 else 'arm/out/'
def one(a):
    t,v=a;A=Image.open(f'boy-{v}.png');n=G[v];W={p:Image.new('RGBA',(1280,-(-n//4)*320)) for p in('chest','belt','boots')}
    for i in range(n):
        x,y=i%4*320,i//4*320;k=np.asarray(A.crop((x,y,x+320,y+320)))
        for p,l in (('chest',chest(f'{v}{i}',t,k)),('belt',belt(f'{v}{i}',t,k)),('boots',boots(v,i,t,k))): W[p].paste(Image.fromarray(l),(x,y))
    for p,im in W.items(): im.save(f'{OUT}{p}-{t}-{v}.webp',quality=86,method=4)
if __name__=="__main__":
    os.makedirs(OUT,exist_ok=True)
    with Pool(4) as p: p.map(one,[(t,v) for t in range(1,9) for v in G],chunksize=1)
