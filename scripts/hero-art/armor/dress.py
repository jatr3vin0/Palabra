# Cuts the drawn armor off the bodies (shoulders and chest apart) and puts it on every pose.
import sys;sys.path.insert(0,'arm')
from lib import *;from points import *
# where the shoulder pieces end and the chest begins, in the 512 cell of each drawing: (A = viewer's left, B = right)
R_=(345,250);Q={}
def q(s,t,a=None,b=None): Q[s,t]=(a,b)
q('run',1,[(180,165),(232,174),(240,190),(242,218),(222,232),(212,245),(180,245)],[(326,182),(328,196),(322,222),(315,250),(330,268),(375,262),(375,182)])
q('run',3,[(170,160),(238,160),(250,175),(258,200),(255,210),(243,220),(240,232),(226,243),(214,243),(205,252),(170,262)],[(312,180),(324,194),(327,215),(322,232),(318,250),(322,262),(345,275),(375,262),(375,180)])
q('run',4,[(170,160),(220,165),(235,181),(250,194),(259,212),(257,224),(247,231),(238,229),(226,238),(214,236),(205,250),(170,250)],[(312,176),(318,190),(318,208),(313,221),(318,234),(323,238),(332,236),(342,244),(350,244),(357,236),(357,176)])
q('run',5,[(170,160),(238,160),(252,168),(262,195),(258,221),(240,223),(225,222),(218,240),(205,250),(170,250)],[(313,180),(319,196),(317,215),(316,232),(320,245),(326,262),(350,275),(375,262),(375,180)])
q('run',6,[(170,160),(238,160),(252,168),(262,195),(262,222),(252,231),(240,228),(226,222),(218,240),(205,250),(170,250)],[(308,178),(316,192),(314,212),(310,225),(316,237),(320,250),(326,262),(350,275),(375,262),(375,178)])
q('run',7,[(170,160),(236,160),(250,165),(262,190),(263,222),(250,234),(238,232),(226,236),(218,243),(205,250),(170,250)],[(310,178),(317,192),(316,210),(313,223),(318,235),(320,250),(326,262),(350,275),(375,262),(375,178)])
q('run',8,[(165,160),(236,160),(250,165),(261,190),(261,218),(248,228),(236,226),(224,232),(212,240),(200,245),(165,245)],[(312,176),(318,190),(318,206),(314,219),(318,231),(321,245),(326,262),(350,275),(375,262),(375,176)])
q('stand',1,[(150,170),(198,183),(208,190),(217,205),(217,232),(213,252),(150,252)],[(303,182),(304,204),(301,238),(312,246),(340,240),(340,182)])
q('stand',3,[(150,160),(206,160),(222,176),(228,196),(227,209),(218,226),(218,240),(214,254),(150,254)],[(297,162),(303,172),(306,190),(305,212),(307,246),(345,250),(345,162)])
q('stand',4,[(150,165),(190,172),(205,184),(216,192),(228,198),(238,212),(230,226),(218,228),(214,240),(214,254),(150,254)],[(297,165),(300,180),(300,200),(293,212),(299,224),(302,232),(306,248),(345,250),(345,165)])
q('stand',5,[(150,158),(210,158),(226,170),(236,195),(236,212),(222,221),(220,236),(212,250),(150,250)],[(284,158),(292,166),(299,180),(299,216),(306,240),(310,250),(345,250),(345,158)])
q('stand',6,[(150,158),(210,158),(226,170),(235,192),(243,208),(236,222),(222,224),(220,238),(212,250),(150,250)],[(282,158),(290,170),(296,190),(290,210),(297,222),(306,236),(310,250),(345,250),(345,158)])
q('stand',7,[(150,158),(210,158),(226,170),(236,195),(242,214),(232,227),(221,228),(216,250),(210,254),(150,254)],[(282,158),(290,170),(295,192),(293,212),(300,224),(306,238),(310,250),(345,250),(345,158)])
q('stand',8,[(150,158),(208,158),(224,168),(234,190),(240,210),(230,224),(218,226),(210,242),(150,245)],[(283,158),(291,170),(296,190),(295,208),(302,220),(308,238),(345,245),(345,158)])
q('reach',1,[(180,185),(208,180),(218,186),(213,215),(205,236),(180,240)],[(286,180),(272,192),(265,210),(268,234),(285,240),(315,252),(345,245),(345,180)])
q('reach',3,[(185,165),(240,163),(250,172),(232,176),(222,186),(212,206),(200,222),(185,215)],[(272,165),(262,182),(257,205),(262,220),(280,226),(290,236),(325,250),(335,240),(335,165)])
q('reach',4,[(185,162),(225,160),(240,166),(228,178),(216,190),(210,207),(200,222),(185,215)],[(272,160),(258,180),(254,200),(254,220),(270,229),(283,232),(316,240),(318,190),(310,170)])
q('reach',5,[(180,165),(235,163),(250,172),(236,181),(224,196),(216,206),(205,215),(180,215)],[(280,162),(262,175),(254,195),(253,218),(268,227),(290,224),(325,230),(355,200),(355,162)])
q('reach',6,[(180,165),(235,163),(250,172),(236,181),(224,196),(216,206),(205,215),(180,215)],[(280,162),(262,175),(256,195),(256,215),(266,225),(278,222),(295,225),(325,230),(355,200),(355,162)])
q('reach',7,[(175,165),(235,160),(250,168),(232,180),(222,196),(214,214),(200,222),(175,222)],[(280,162),(264,172),(254,195),(252,222),(264,237),(280,232),(292,226),(325,234),(355,200),(355,162)])
q('reach',8,[(175,165),(230,160),(246,165),(228,180),(216,195),(210,210),(200,214),(180,214)],[(275,162),(260,175),(253,195),(252,214),(262,224),(276,224),(292,228),(325,234),(355,200),(355,162)])
FAR=[(298,208),(290,232),(284,262),(335,262),(335,200)]
q('bend',1,[(218,205),(235,194),(255,195),(268,205),(273,220),(273,262),(250,262),(220,270)],[(300,215),(285,250),(280,270),(330,270),(330,200)])
q('bend',3,[(205,185),(225,168),(255,168),(275,185),(278,232),(275,254),(222,254),(218,236),(206,225)],FAR)
q('bend',4,[(203,185),(222,172),(250,172),(272,190),(280,232),(268,262),(224,264),(216,235),(204,226)],FAR)
q('bend',5,[(203,190),(220,175),(245,168),(268,180),(280,215),(278,232),(270,262),(226,268),(220,240),(203,226)],FAR)
q('bend',6,[(200,200),(215,178),(243,168),(268,180),(282,222),(278,236),(272,266),(228,270),(222,245),(200,236)],FAR)
q('bend',7,[(192,205),(208,180),(232,164),(260,172),(276,205),(280,228),(266,264),(262,272),(224,272),(216,242),(196,228)],FAR)
q('bend',8,[(194,200),(208,180),(232,163),(260,170),(280,205),(280,235),(264,276),(224,276),(218,248),(196,238)],FAR)
q('backrun',1,[(170,165),(205,165),(211,185),(211,226),(170,226)],[(303,165),(306,185),(302,226),(335,215),(340,165)])
q('backrun',3,[(160,150),(206,150),(213,160),(217,180),(214,198),(212,215),(206,240),(160,245)],[(302,150),(297,160),(294,180),(297,198),(301,215),(305,240),(345,245),(350,150)])
q('backrun',4,[(160,150),(207,150),(213,162),(219,180),(223,200),(214,213),(206,222),(204,236),(160,240)],[(303,150),(297,160),(292,180),(287,200),(297,213),(304,222),(307,238),(345,240),(350,150)])
q('backrun',5,[(160,148),(213,148),(218,165),(225,195),(216,209),(211,214),(206,232),(160,236)],[(300,148),(296,165),(287,195),(296,209),(302,214),(306,232),(350,236),(350,148)])
q('backrun',6,[(160,148),(211,148),(218,165),(227,190),(224,206),(212,213),(210,222),(206,232),(160,236)],[(301,148),(296,165),(285,190),(287,206),(299,213),(302,222),(306,232),(350,236),(350,148)])
q('backrun',7,[(160,148),(211,148),(218,165),(226,190),(226,206),(214,214),(208,222),(206,238),(160,240)],[(302,148),(297,165),(287,190),(285,206),(297,214),(304,222),(307,238),(350,240),(352,148)])
q('backrun',8,[(160,148),(209,148),(217,165),(225,188),(225,204),(213,213),(206,222),(205,238),(160,240)],[(301,148),(296,165),(287,188),(286,204),(298,213),(304,222),(308,238),(352,240),(352,148)])
BODY={'run':[(214,150),(330,150),(330,262),(345,350),(330,372),(175,372),(175,300),(205,262)],'stand':[(190,150),(320,150),(308,262),(318,372),(198,372),(203,300),(206,262)],
'reach':[(185,150),(300,165),(320,235),(290,262),(300,372),(150,372),(150,300),(190,260)],'bend':[(290,150),(320,215),(308,262),(262,300),(268,372),(125,372),(125,200),(200,150)],'backrun':[(200,140),(310,140),(312,250),(312,280),(345,336),(262,362),(240,362),(170,336),(190,280),(200,250)]}
def poly(p,n=512):
    im=Image.new('L',(n*2,n*2));ImageDraw.Draw(im).polygon([(x*2,y*2) for x,y in p],fill=255);return np.asarray(im.resize((n,n),Image.LANCZOS))>127
def comps(m,least=80):
    lb,n=nd.label(m);sz=np.bincount(lb.ravel());sz[0]=0;return sz[lb]>=least
def biggest(m):
    lb,n=nd.label(m);sz=np.bincount(lb.ravel());sz[0]=0;return lb==int(np.argmax(sz))
def cutout(p,m,s=.7):
    o=p.astype(float).copy();o[...,3]=np.minimum(p[...,3],255*np.clip(nd.gaussian_filter(m.astype(float),s)*1.6-.3,0,1));return o
def edge(o,m,cut): # a dark outline where the piece was cut off
    line=m&nd.binary_dilation(cut&~m,iterations=2);o[line,:3]=o[line,:3]*.25+np.array([38,26,30])*.75;return o
def smooth(c,hole): # fills a hole from its rim, evenly
    c=c.astype(float);d,(iy,ix)=nd.distance_transform_edt(hole,return_indices=True);c[hole]=c[iy,ix][hole]
    for i in range(500): b=nd.uniform_filter(c,(3,3,1));c[hole]=b[hole]
    return np.clip(c,0,255).astype(np.uint8)
VN=[(151,246),(169,229),(186,209),(205,187),(221,175),(240,172),(275,172),(274,182),(275,195),(280,215),(290,230),(298,223),(302,210),(313,208),(310,235),(298,259),(285,267),(268,271),(265,262),(261,240),(259,218),(255,200),(247,188),(236,182),(225,183),(213,190),(205,203),(201,217),(203,232),(210,239),(217,245),(220,262),(225,285),(233,315),(222,315),(205,304),(195,291),(180,280),(168,273),(158,273),(151,250)]
VO=[(151,245),(169,228),(186,208),(205,187),(225,175),(245,172),(275,173),(274,182),(276,195),(281,215),(291,231),(299,223),(302,210),(313,208),(310,235),(298,258),(283,267),(270,277),(260,285),(256,291),(260,297),(250,306),(240,315),(225,318),(212,314),(200,301),(185,286),(168,274),(158,273),(151,250)]
VH=[(233,182),(248,187),(253,200),(250,215),(240,229),(221,235),(206,230),(200,215),(203,200),(213,187)]
_p={}
def pieces(s,t):
    if s=='back': s='backrun'
    if (s,t) in _p: return _p[s,t]
    if s.endswith('M'):
        a=pieces(s[:-1],t);r=[None if x is None else x[:,::-1] for x in a];_p[s,t]=(r[0],r[2],r[1]);return _p[s,t]
    p,q_,on,bare,m=worn(s,t);a,b=Q.get((s,t),(None,None));A_=poly(a) if a else np.zeros((512,512),bool);B_=poly(b) if b else A_&False
    if s=='reach' and t in(5,6): # no emblem on the back
        c=p[...,:3].astype(int);box=np.zeros((512,512),bool);box[196:267,196:245]=True;gold=box&(c[...,0]-c[...,2]>45)&(c[...,0]>120);gold=comps(nd.binary_dilation(gold,iterations=1)&box,150);gold=nd.binary_dilation(gold,iterations=4)
        p=p.copy();p[...,:3]=smooth(p[...,:3],gold);m=m|gold
    T_=poly(BODY[s])&~A_&~B_
    if s=='bend' and t>2: T_&=~poly([(226,236),(272,236),(284,262),(290,350),(262,342),(240,318),(226,300)])&~poly([(290,240),(330,240),(330,300),(262,300),(268,268),(280,256)]) # both forearms with their gloves
    if (s,t)==('run',4): T_&=~poly([(321,230),(350,230),(350,275),(313,275),(318,262)]) # the strap on the far arm
    tm=nd.binary_closing(m&T_,iterations=2)&T_&on;tm=nd.binary_fill_holes(tm)&T_&on;tm=comps(tm&nd.binary_dilation(nd.binary_opening(tm,iterations=3 if t>2 else 2),iterations=3),150)
    if s=='bend' and t==2: # two drawings of the bronze vest: with the sleeve over it, and the same vest seen whole (for the poses where that arm is elsewhere)
        w=key(Image.open(A+'bend-bronze-under-arm.png').convert('RGB'));o1=cutout(p,poly(VN)&on);o2=cutout(w,poly(VO)&~poly(VH)&(w[...,3]>110));_p[s,t]=(o1,None,None);_p['bendopen',t]=(o2,None,None);return _p[s,t]
    if s in('run','stand','backrun'): tm=biggest(tm) # one piece: no scrap of an elbow or a glove
    elif s=='reach': tm=comps(tm,500)
    elif s=='bend': # the strip of chest in front of the arm counts, the neck does not
        z=p[...,:3].astype(int);tm&=~nd.binary_dilation(nd.binary_opening((z[...,0]>165)&(z[...,0]-z[...,1]>40)&(z[...,1]-z[...,2]<62)&(z[...,1]-z[...,2]>5)&poly([(262,150),(330,150),(330,232),(284,232),(262,200)]),iterations=1),iterations=2);tm=comps(tm,110)
    torso=cutout(p,tm)
    out=[torso]
    for K in(A_,B_):
        if not K.any(): out.append(None);continue
        k=nd.binary_closing(m&K,iterations=2)&K&on;k=nd.binary_fill_holes(k)&K&on;lb,n=nd.label(nd.binary_opening(k,nd.generate_binary_structure(2,2),iterations=2 if t>1 else 1));sz=np.bincount(lb.ravel());sz[0]=0;k=nd.binary_dilation(lb==int(np.argmax(sz)),nd.generate_binary_structure(2,2),iterations=2)&k
        o=cutout(p,k);out.append(edge(o,k,on&~K&m) if s=='bend' or s=='reach' else o)
    _p[s,t]=tuple(out);return _p[s,t]
def tps(dst,src,shape,scale): # for each target pixel, where it comes from
    P0=np.array(dst,float);Y=np.array(src,float);n=len(P0);U=lambda r2:np.where(r2>0,r2*np.log(np.maximum(r2,1e-9)),0)
    K=U(((P0[:,None]-P0[None])**2).sum(-1))+np.eye(n)*60.;L=np.zeros((n+3,n+3));L[:n,:n]=K;L[:n,n]=1;L[:n,n+1:]=P0;L[n,:n]=1;L[n+1:,:n]=P0.T;w=np.linalg.solve(L,np.vstack([Y,np.zeros((3,2))]))
    ys,xs=np.indices(shape);G=np.stack([(xs+.5)/scale,(ys+.5)/scale],-1).reshape(-1,2);o=np.zeros_like(G)
    for i in range(n): o+=U(((G-P0[i])**2).sum(-1))[:,None]*w[i]
    return (o+w[n]+G@w[n+1:]).reshape(*shape,2)
def sample(img,M):
    a=img[...,3:]/255;pm=np.concatenate([img[...,:3]*a,img[...,3:]],-1);c=[M[...,1]-.5,M[...,0]-.5];o=np.stack([nd.map_coordinates(pm[...,j],c,order=1,mode='constant') for j in range(4)],-1);al=o[...,3:];o[...,:3]=np.where(al>1,o[...,:3]/np.maximum(al/255,1e-3),0);return np.clip(o,0,255)
def over(d,s):
    a=s[...,3:]/255;b=d[...,3:]/255;al=a+b*(1-a);c=np.where(al>0,(s[...,:3]*a+d[...,:3]*b*(1-a))/np.maximum(al,1e-6),0);return np.concatenate([c,al*255],-1)
SS=2
def headmask(k,pt): # face and hair, never the neck
    c=k[...,:3].astype(float);on=k[...,3]>110;r,g,b=c[...,0],c[...,1],c[...,2];rob=on&(np.minimum(np.minimum(r,g),b)>120)&(r-b<62);ys,xs=np.indices(on.shape);nx=(pt['NL'][0]+pt['NR'][0])/2;ny=(pt['NL'][1]+pt['NR'][1])/2
    m=on&~rob&(ys<max(pt['NL'][1],pt['NR'][1])+16)&(np.abs(xs-nx)<62);v=pt.get('V',pt['NR']);neck=poly([(pt['NL'][0]-3,pt['NL'][1]-10),((pt['NL'][0]+pt['NR'][0])/2,(pt['NL'][1]+pt['NR'][1])/2-3),(pt['NR'][0]+3,pt['NR'][1]-3),(pt['NR'][0]+4,pt['NR'][1]+6),(v[0],v[1]+4),(pt['NL'][0]-4,pt['NL'][1]+6)],320)
    m&=~neck;m=nd.binary_opening(m,iterations=2);lb,n=nd.label(m);
    if not n: return m
    d=nd.minimum(np.hypot(xs-nx,(ys-ny+45)),lb,np.arange(1,n+1));return nd.binary_dilation(lb==1+int(np.argmin(d)),iterations=1)
SKEY=('NL','NR','V','WL','WM','WR','HL','HR','A','B');PRO=('NL','NR','WL','WM','WR','HL','HR','CB','CF')
def chest(name,t,cell_):
    pt=PT[name];s=pt['src'];sp=srcpts('backrun' if s=='back' else s);T,A_,B_=pieces(s,t);
    if s=='bend' and t==2 and name!='act0': T,A_,B_=_p['bendopen',t]
    prof=s in('reach','bend')
    keys=[k for k in (PRO if prof else SKEY) if k in pt and k in sp and not(s=='bend' and k in('HR',))]
    M=tps([pt[k] for k in keys],[sp[k] for k in keys],(320*SS,320*SS),SS);tor=sample(T,M)
    if 'arm' in pt and not(s=='bend' and name=='act0' and t!=2 and False): tor[...,3]*=1-nd.gaussian_filter(poly([(x*SS,y*SS) for x,y in pt['arm']],320*SS).astype(float),1.)
    big=lambda m:np.kron(m,np.ones((SS,SS)));on1=cell_[...,3]>110;low=np.indices((320*SS,320*SS))[0]>SS*(min(pt['WL'][1],pt['WR'][1])-2);tor[...,3]*=np.maximum(nd.gaussian_filter(big(nd.binary_dilation(on1,iterations=4)),1.),low)
    if t!=2: # chest still bare after the move: continued from the armor next to it, inside the body's own outline
        c=cell_[...,:3].astype(float);robe=on1&(c.min(-1)>120)&(c[...,0]-c[...,2]<62);ln=['NL','NR','CF','WR','WM','WL','CB'] if prof else ['NL','NR','B','WR','WM','WL','A'];G=poly([pt[k] for k in ln if k in pt],320)&nd.binary_erosion(on1,iterations=1)&(nd.binary_dilation(robe,iterations=1)|(np.indices((320,320))[0]>(pt['NL'][1]+pt['NR'][1])/2+9))
        if 'arm' in pt: G&=~poly(pt['arm'],320)
        have=tor[::SS,::SS,3]>150;solid=nd.binary_erosion(have,iterations=2);gap=G&~nd.binary_erosion(have,iterations=1)
        if gap.any() and solid.any():
            _,(iy,ix)=nd.distance_transform_edt(~solid,return_indices=True);f=tor[::SS,::SS,:3][iy,ix].copy();ref=nd.gaussian_filter(f,(5,5,0));lum=np.clip((c@[.3,.59,.11])/222,.35,1.05)[...,None];f=(f*.25+ref*.75)*lum*.97
            u=np.zeros((320*SS,320*SS,4));u[...,:3]=np.kron(f,np.ones((SS,SS,1)));u[...,3]=255*nd.gaussian_filter(big(gap),1.);tor=over(u,tor)
    o=tor
    def sh(K,a,b):
        S0,E0,S1,E1=sp[a],sp[b],pt[a],pt[b];r0=math.atan2(E0[1]-S0[1],E0[0]-S0[0]);r1=math.atan2(E1[1]-S1[1],E1[0]-S1[0]);d=(r1-r0+math.pi)%(2*math.pi)-math.pi;d=math.copysign(.35*min(abs(d),.9)+max(0,abs(d)-.9)*.95,d);ys,xs=np.indices((320*SS,320*SS));x=(xs+.5)/SS-S1[0];y=(ys+.5)/SS-S1[1];c,s_=math.cos(-d),math.sin(-d);r=sample(K,np.stack([S0[0]+(x*c-y*s_)*1.6,S0[1]+(x*s_+y*c)*1.6],-1));ok=nd.binary_dilation(on1,iterations=3 if abs(d)>.35 else 5)
        for j in range(1,9): ok|=np.roll(ok,-1,0)
        r[...,3]*=nd.gaussian_filter(big(ok),1.);return r
    for K,a,b in((B_,'B','B2'),(A_,'A','A2')) if s!='reach' else ((A_,'A','A2'),(B_,'B','B2')):
        if K is not None and a in pt and b in pt and a in sp and b in sp: o=over(o,sh(K,a,b))
    h=np.kron(headmask(cell_,pt),np.ones((SS,SS)))>0;o[...,3]*=1-nd.gaussian_filter(h.astype(float),1.)
    a=o[...,3:]/255;pm=np.concatenate([o[...,:3]*a,o[...,3:]],-1);sm=np.stack([np.asarray(Image.fromarray(pm[...,j].astype(np.float32),'F').resize((320,320),Image.LANCZOS)) for j in range(4)],-1);al=np.clip(sm[...,3:],0,255);return np.concatenate([np.clip(np.where(al>2,sm[...,:3]/np.maximum(al/255,.01),0),0,255),al],-1).astype(np.uint8)
