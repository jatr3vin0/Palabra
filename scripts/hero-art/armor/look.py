import sys;sys.path.insert(0,'arm')
from dress import *
BX=(50,60,290,300);t=int(sys.argv[1]);names=sys.argv[3:];o=sys.argv[2];from multiprocessing import Pool
def one(n):
    import re;v,i=re.match(r'([a-z]+)(\d+)',n).groups();i=int(i);A=Image.open(f'boy-{v}.png');c=A.crop((i%4*320,i//4*320,i%4*320+320,i//4*320+320));b=Image.new('RGB',(320,320),'#7fa0b8');b.paste(c,(0,0),c);l=Image.fromarray(chest(n,t,np.asarray(c)));b.paste(l,(0,0),l);b=b.crop(BX).resize((480,480),Image.LANCZOS);ImageDraw.Draw(b).text((4,4),f'{n} t{t}',fill='yellow');return b
if __name__=='__main__':
    with Pool(4) as p: L=p.map(one,names)
    k=min(4,len(L));W=Image.new('RGB',(k*480,-(-len(L)//k)*480));[W.paste(b,(i%k*480,i//k*480)) for i,b in enumerate(L)];W.save(o)
