# Belts: only the front of the drawn ring, laid along the waist of every pose. From behind (and on turned backs) a plain strap, no buckle.
import sys;sys.path.insert(0,'arm')
from lib import *;from points import *
IT=os.environ['PALABRA']+'/public/hero/items/'
# per belt, on its 256 picture: upper edge of the front (everything above is the inside of the ring); height of the strap's middle at the ends and at the centre; strap thickness; plain piece for the back (x from, x to, middle y, thickness)
R={1:([(8,65),(20,72),(40,82),(70,94),(86,105),(92,95),(130,94),(160,97),(200,90),(225,80),(248,64)],98,120,50,(85,195,58,32)),
2:([(8,98),(20,116),(45,126),(92,131),(98,124),(148,124),(151,131),(165,126),(185,127),(215,127),(238,115),(249,98)],118,152,40,(70,190,89,30)),
3:([(8,72),(20,84),(55,88),(72,95),(75,103),(95,104),(98,98),(140,98),(165,100),(178,102),(200,107),(205,90),(222,87),(232,92),(242,82),(249,72)],100,127,42,(82,176,64,34)),
4:([(8,73),(30,88),(60,93),(85,97),(88,110),(96,102),(148,102),(152,108),(166,108),(170,96),(200,90),(225,87),(249,71)],102,133,48,(92,162,74,30)),
5:([(8,76),(40,90),(93,104),(94,110),(110,104),(128,97),(145,104),(163,110),(164,104),(200,93),(249,76)],103,132,46,(48,60,113,46)),
6:([(8,47),(40,62),(75,72),(75,55),(82,56),(100,75),(128,55),(155,75),(175,57),(180,70),(215,62),(249,46)],83,107,58,(36,48,96,58)),
7:([(8,50),(30,65),(70,75),(92,80),(96,72),(128,55),(160,70),(165,80),(200,73),(225,65),(249,50)],85,108,56,(28,62,95,56)),
8:([(8,86),(30,98),(47,100),(45,60),(60,75),(90,95),(110,92),(128,82),(146,92),(170,95),(195,78),(209,60),(207,100),(225,98),(249,84)],118,136,56,(18,42,126,56))}
_b={}
def art(t):
    if t in _b: return _b[t]
    a=np.asarray(Image.open(f'{IT}belt-{t}.webp').convert('RGBA')).astype(float);e=R[t][0];im=Image.new('L',(1024,1024));ImageDraw.Draw(im).polygon([(x*4,y*4) for x,y in [(-4,e[0][1])]+e+[(260,e[-1][1]),(260,260),(-4,260)]],fill=255);m=np.asarray(im.resize((256,256),Image.LANCZOS))/255.
    f=a.copy();f[...,3]*=m;_b[t]=(f,a);return _b[t]
def smp(img,x,y):
    al=img[...,3:]/255;pm=np.concatenate([img[...,:3]*al,img[...,3:]],-1);o=np.stack([nd.map_coordinates(pm[...,j],[y-.5,x-.5],order=1,mode='constant') for j in range(4)],-1);A=o[...,3:];o[...,:3]=np.where(A>1,o[...,:3]/np.maximum(A/255,1e-3),0);return np.clip(o,0,255)
def skinof(k):
    r,g,b,a=[k[...,j].astype(float) for j in range(4)];on=a>120;mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b);return nd.binary_dilation(nd.binary_opening(on&(r>150)&(r-b>62)&(g-b>18)&((mx-mn)/np.maximum(mx,1)>.28),iterations=1),iterations=1)
def belt(name,t,cell_,VS=.31):
    pt=PT[name];s=pt['src'];SS=3;f,whole=art(t);_,ye,yc,th,(xa,xb,yb,tb)=R[t]
    L,Rr=np.array(pt['WL'],float),np.array(pt['WR'],float);M=np.array(pt.get('WM',(L+Rr)/2+[0,3]),float);c=(L+Rr)/2;e1=(Rr-L)/np.hypot(*(Rr-L));e2=np.array([-e1[1],e1[0]]);W=np.hypot(*(Rr-L))/2;s0=float((M-c)@e1/W);sag=float((M-c)@e2)/max(.3,1-s0*s0)
    ys,xs=np.indices((320*SS,320*SS));X=(xs+.5)/SS-c[0];Y=(ys+.5)/SS-c[1];u=(X*e1[0]+Y*e1[1])/W;d=X*e2[0]+Y*e2[1]-sag*(1-np.clip(u,-1.2,1.2)**2)
    v=re.match('[a-z]+',name).group();plain=s in('back','backrun','backrunM','reach') or (s=='bend' and t>4);H=th*VS # strap height on the body
    lam=max(8,xb-xa);w=(u*W/VS*1.0)%(2*lam);xx=xa+np.where(w<lam,w,2*lam-w)
    if t<5: strap=smp(whole,xx,yb+d/H*tb)
    else: # the metal ones: one clean cross-section of the band, all the way round
        n=96;gx=np.linspace(xa,xb,25);gy=np.linspace(-.5,.5,n);GX,GY=np.meshgrid(gx,gy);row=np.median(smp(f,GX,yc+(ye-yc)*((GX-128)/119)**2+GY*th),axis=1);row[:,3]=255;q=np.clip((d/H+.5)*(n-1),0,n-1);strap=np.stack([np.interp(q,np.arange(n),row[:,j]) for j in range(4)],-1)
        strap[...,:3]*=(1.06-.16*np.abs(u))[...,None]
    strap[...,3]*=np.clip(H/2+.4-np.abs(d),0,1)
    if plain or s=='bend': # round off the strap: dark edges like the rest of the drawing
        ed=np.clip((np.abs(d)-(H/2-1.1))/.8,0,1)[...,None];strap[...,:3]=strap[...,:3]*(1-ed)+np.array([52,28,26.])*ed
    if plain: o=strap
    else:
        if s=='bend': x=128+(u-.62)*W/VS;yy=yc+(ye-yc)*np.clip((x-128)/119,-1,1)**2+d/VS;o=smp(f,x,yy);cut=np.clip((x-{1:92,2:92,3:92,4:90,5:92,6:70,7:92,8:50}[t])*VS+.5,0,1);o[...,3]*=cut;strap[...,3]*=1-cut*(o[...,3]>0);o=over(strap,o)
        else: x=128+u*119;yy=yc+(ye-yc)*u**2+d/VS;o=smp(f,x,yy)
    o[...,:3]*=(1-.28*np.clip((np.abs(u)-.55)/.5,0,1)**1.5)[...,None] # rounds away at the sides
    o[...,3]*=np.clip((1.05-np.abs(u))*W+.5,0,1);on=cell_[...,3]>110;hold=nd.binary_dilation(on,iterations=2)&~skinof(cell_)
    if 'arm' in pt: hold&=~poly(pt['arm'],320)
    o=o.reshape(320,SS,320,SS,4);al=o[...,3:]/255;pm=np.concatenate([o[...,:3]*al,o[...,3:]],-1).mean((1,3));A=pm[...,3:];C=np.where(A>1,pm[...,:3]/np.maximum(A/255,1e-3),0);A=A*nd.gaussian_filter(hold.astype(float),.6)[...,None];return np.clip(np.concatenate([C,A],-1),0,255).astype(np.uint8)
import re
from dress import poly,over
