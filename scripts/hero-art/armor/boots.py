# Boots: every bare foot of every pose gets the drawn foot that fits it best (turned, moved, a little scaled; mirrored only from the front or behind).
import sys;sys.path.insert(0,'arm')
from lib import *
from points import PT,srcpts
import pickle
G={'side':16,'act':16,'rear':16,'front':8};N=112
def skin(k):
    r,g,b,a=[k[...,j].astype(float) for j in range(4)];on=a>120;mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b);return on&(r>120)&(r-b>45)&(g-b>8)&((mx-mn)/np.maximum(mx,1)>.24)&(r-g>20)
def feetof(k,least): # leg + foot below the robe: skin and its dark outline
    on=k[...,3]>120;s=nd.binary_opening(skin(k),iterations=1);robe=nd.binary_opening(on&(k[...,:3].min(-1)>125)&(k[...,0].astype(int)-k[...,2]<62),iterations=2);ys,xs=np.indices(on.shape);H=k.shape[0]
    y1=np.where(on)[0].max();lb,n=nd.label(nd.binary_closing(s,iterations=1));o=[]
    for j in range(1,n+1):
        m=lb==j
        if m.sum()<least: continue
        o.append((m,ys[m].max(),ys[m].mean(),xs[m].mean()))
    return on,robe,o
def whole(m,on,robe): # with the outline around it
    return nd.binary_dilation(m,iterations=2)&on&~robe
SRCF=[]
for s in ('run','stand','reach','bend','back','backrun'):
    q=cell(s,1)[1];on,robe,o=feetof(q,250);o=sorted(o,key=lambda z:-z[1])[:2]
    for m,_,_,cx in sorted(o,key=lambda z:z[3]): SRCF.append((s,m,whole(m,on,robe)))
TOES=(((189,424),(189,411),(207,403),(265,398),(330,403),(357,418),(363,440),(352,460),(300,468),(225,467),(198,455)),((781,408),(786,392),(806,372),(836,358),(870,370),(897,396),(890,404),(840,414),(800,414)))
def closed(p): # the iron boots: the standing drawing alone has bare toes and skin between the straps, all the others are closed → closed here too
    o=p.astype(float);g=o[...,:3];sk=skin(p)&(np.indices(p.shape[:2])[0]>428);a=nd.gaussian_filter(sk.astype(float),.6)[...,None]*.85;l=g@[.3,.59,.11];g=g*(1-a)+(l[...,None]/150*np.array([142,92,68.]))*a
    for P in TOES:
        P=[(152+x/5,402+y/5) for x,y in P];im=Image.new('L',(2048,2048));ImageDraw.Draw(im).polygon([(x*4,y*4) for x,y in P],fill=255);k=np.asarray(im.resize((512,512),Image.LANCZOS)).astype(float)/255
        X=[x for x,_ in P];Y=[y for _,y in P];ys,xs=np.indices(k.shape);u=(xs-min(X))/(max(X)-min(X));v=(ys-min(Y))/(max(Y)-min(Y));h=np.clip(1.12-.55*np.abs(v-.32)-.45*np.abs(u-.45),.55,1.15)[...,None]*np.array([140,90,67.])
        g=g*(1-k[...,None])+h*k[...,None]
    o[...,:3]=g;return np.clip(o,0,255).astype(np.uint8)
def boot(i,t):
    s,m,w=SRCF[i];p,q,on,bare,d=worn(s,t)
    if t==3 and s=='stand': p=closed(p)
    near=nd.binary_dilation(w,iterations=9 if t>2 else 4);oth=np.zeros_like(m)
    for j,(s2,m2,w2) in enumerate(SRCF):
        if s2==s and j!=i: oth|=nd.distance_transform_edt(~w)>nd.distance_transform_edt(~w2)
    r=p[...,:3].astype(float);robe=(r.min(-1)>165)&(r[...,0]-r[...,2]>9)&(r[...,0]-r[...,2]<62)&bare&~w
    k=d&near&~oth&~robe;ys=np.indices(m.shape)[0];
    if t in(1,2): k&=~(on&bare&~w&~nd.binary_dilation(w,iterations=1))
    elif t>4 and s not in('back','backrun'): k|=w&on&~skin(p)&~oth&nd.binary_dilation(nd.binary_opening(d,iterations=2),iterations=3)
    if t>2 and s in('back','backrun'): # the boot itself, without the threads of shadow on the leg above it
        c0=nd.binary_opening(k,iterations=2);lb,n=nd.label(c0);sz=np.bincount(lb.ravel());sz[0]=0;k&=nd.binary_dilation(sz[lb]>=.12*sz.max(),iterations=3)
    k=nd.binary_closing(k,iterations=1)&on;k=comps(k,40 if t<3 else 150);k=(nd.binary_fill_holes(nd.binary_closing(k,iterations=3))&on&~oth&~robe) if t>2 else k;return p,k
def comps(m,least):
    lb,n=nd.label(m,np.ones((3,3)));sz=np.bincount(lb.ravel());sz[0]=0;return sz[lb]>=least
def T(m,cx,cy,ang,sc,mir,tx,ty,n,order=1,ss=1): # source (512) → a square of n px around (tx,ty)
    ys,xs=np.indices((n*ss,n*ss));x=(xs+.5)/ss-n/2+tx;y=(ys+.5)/ss-n/2+ty;c,s=math.cos(-ang),math.sin(-ang);u=(x*c-y*s)/sc;v=(x*s+y*c)/sc
    if mir: u=-u
    return [v+cy-.5,u+cx-.5]
def cen(s,w): # the middle of the foot, not of the leg
    ys,xs=np.where(w);h=srcpts(s);hip=((h['HL'][0]+h['HR'][0])/2,(h['HL'][1]+h['HR'][1])/2) if 'HR' in h else (200,300);d=np.hypot(xs-hip[0],ys-hip[1]) if s not in('back','backrun') else ys.astype(float);k=d>np.percentile(d,98)-48;return xs[k].mean(),ys[k].mean()-6
CEN=[cen(s,w) for s,_,w in SRCF];SDF=[w.astype(np.float32) for _,_,w in SRCF]
USE={'side':range(8),'act':range(8),'rear':range(8,12),'front':(2,3)}
def fit(job): # tried twice: led by the foot, led by the whole leg; the better of both stays
    a=fit1(job,.25)
    if job[0] not in('side','act'): return a
    b=fit1(job,1.);return b if b[-1]>=a[-1]-.01 else a
def fit1(job,low):
    v,i,f,tm=job;sole=(v,i,f)==('act',14,0);use=range(12) if sole else USE[v];turn=180 if sole else 100;pen=.0002 if sole else .0012;ys,xs=np.where(tm)
    pt=PT.get(f'{v}{i}');hip=((pt['HL'][0]+pt['HR'][0])/2,(pt['HL'][1]+pt['HR'][1])/2) if pt and 'HL' in pt and 'HR' in pt else ((pt['WL'][0]+pt['WR'][0])/2,(pt['WL'][1]+pt['WR'][1])/2+25) if pt and 'WL' in pt and 'WR' in pt else (ANC[v][i]['n'][0],ANC[v][i]['n'][1]+95)
    dd=np.hypot(xs-hip[0],ys-hip[1]) if v in('side','act') else ys.astype(float);hi=np.percentile(dd,98);foot=dd>hi-30;cx,cy=xs[foot].mean(),ys[foot].mean()-4;sq=np.zeros((N,N),bool);x0,y0=round(cx)-N//2,round(cy)-N//2
    for y,x in zip(ys,xs):
        if 0<=y-y0<N and 0<=x-x0<N: sq[y-y0,x-x0]=True
    fx,fy=cx-round(cx),cy-round(cy);gy,gx=np.indices((N,N));gd=np.hypot(gx+x0-hip[0],gy+y0-hip[1]) if v in('side','act') else (gy+y0).astype(float);WT=low+(1.75 if low<1 else 0)/(1+np.exp((hi-30-gd)/5));small=sq[::2,::2];ws=WT[::2,::2];wt=ws[small].sum();best=[]
    for j in use:
        for mir in ((0,1) if v in('rear','front') or sole else (0,)):
            for a in range(-turn,turn+1,10):
                M=T(None,*CEN[j],math.radians(a),.625,mir,-fx,-fy,N);g=nd.map_coordinates(SDF[j],[M[0][::2,::2],M[1][::2,::2]],order=0)>.5
                for oy in range(-9,10,3):
                    for ox in range(-9,10,3):
                        g2=np.roll(g,(oy,ox),(0,1));it=ws[g2&small].sum();best.append((it/(ws[g2].sum()+wt-it)-abs(a)*pen,j,mir,a,ox*2,oy*2))
    best.sort(reverse=True);top=None
    pick=[] # the best few that really differ
    for z_ in best:
        if all((z_[1],z_[2])!=(q_[1],q_[2]) or abs(z_[3]-q_[3])>15 for q_ in pick): pick.append(z_)
        if len(pick)==6: break
    for sc0,j,mir,a,ox,oy in pick:
        cur=(0,a,.625,ox,oy)
        for step in ((6,.04,2),(3,.02,1),(1.5,.01,.5)):
            imp=True
            while imp:
                imp=False
                for da,ds,dx,dy in ((step[0],0,0,0),(-step[0],0,0,0),(0,step[1],0,0),(0,-step[1],0,0),(0,0,step[2],0),(0,0,-step[2],0),(0,0,0,step[2]),(0,0,0,-step[2]),(0,0,0,0)):
                    n=(0,cur[1]+da,min(.72,max(.54,cur[2]+ds)),cur[3]+dx,cur[4]+dy);M=T(None,*CEN[j],math.radians(n[1]),n[2],mir,-fx-n[3],-fy-n[4],N);g=nd.map_coordinates(SDF[j],M,order=1)>.5;sc=(WT*(g&sq)).sum()/(WT*(g|sq)).sum()-abs(n[1])*pen
                    if sc>cur[0]+1e-4: cur=(sc,*n[1:]);imp=True
        if top is None or cur[0]>top[0]: top=(cur[0],j,mir,*cur[1:])
    _,j,mir,an,z,dx,dy=top;M=T(None,*CEN[j],math.radians(an),z,mir,-fx-dx,-fy-dy,N);g=nd.map_coordinates(SDF[j],M,order=1)>.5;W2=.6+1.2/(1+np.exp((hi-30-gd)/5));q=(W2*(g&sq)).sum()/(W2*(g|sq)).sum()-abs(an)*pen
    return (v,i,f,cx,cy,*[float(z) for z in top],float(q))
def targets():
    J=[]
    for v,n in G.items():
        A=Image.open(f'boy-{v}.png')
        for i in range(n):
            k=np.asarray(A.crop((i%4*320,i//4*320,i%4*320+320,i//4*320+320)));on,robe,o=feetof(k,110);an=ANC[v][i]['n'];hem=nd.distance_transform_edt(~robe);hands=ANC[v][i]['H']
            c=[z for z in o if z[2]>an[1]+75 and min([99]+[math.hypot(z[3]-h[0],z[2]-h[1]) for h in hands])>14];c=sorted(c,key=lambda z:-z[1])[:2]
            c=[whole(z[0],on,robe) for z in c]
            if (v,i)==('act',14): m=c[0];ys,xs=np.indices(m.shape);l=(xs<222)&(ys>264+(xs-208)*.7);c=[m&l,m&~l]
            for f,m in enumerate(c): J.append((v,i,f,m))
            if len(c)!=2: print('feet',v,i,len(c))
    return J
ANC=json.load(open('anchors.json'))
def hipof(v,i):
    pt=PT.get(f'{v}{i}')
    if pt and 'HL' in pt and 'HR' in pt: return (pt['HL'][0]+pt['HR'][0])/2,(pt['HL'][1]+pt['HR'][1])/2
    if pt and 'WL' in pt and 'WR' in pt: return (pt['WL'][0]+pt['WR'][0])/2,(pt['WL'][1]+pt['WR'][1])/2+25
    return ANC[v][i]['n'][0],ANC[v][i]['n'][1]+95
_f=None
def boots(v,i,t,cell_): # the layer for one pose, 320 px
    global _f
    if _f is None: a,b=pickle.load(open('arm/feet.pkl','rb'));_f={(v_,i_,f):(np.unpackbits(m)[:320*320].reshape(320,320)>0,r) for (v_,i_,f,m),r in zip(a,b)}
    on=cell_[...,3]>110;c=cell_[...,:3].astype(float);robe=nd.binary_opening(on&(c.min(-1)>125)&(c[...,0]-c[...,2]<62),iterations=2);L=np.zeros((320,320,4));SS=2
    for f in (1,0):
        if (v,i,f) not in _f: continue
        m,r=_f[v,i,f];_,_,_,cx,cy,sc,j,mir,a,z,dx,dy=r[:12];p,k=boot(int(j),t);o=p.astype(float).copy();o[...,3]=np.minimum(p[...,3],255*np.clip(nd.gaussian_filter(k.astype(float),.7)*1.6-.3,0,1))
        ys,xs=np.indices((320*SS,320*SS));x=(xs+.5)/SS-cx-dx;y=(ys+.5)/SS-cy-dy;c_,s_=math.cos(-math.radians(a)),math.sin(-math.radians(a));u=(x*c_-y*s_)/z;w=(x*s_+y*c_)/z
        if mir: u=-u
        q=[w+CEN[int(j)][1]-.5,u+CEN[int(j)][0]-.5];al=o[...,3:]/255;pm=np.concatenate([o[...,:3]*al,o[...,3:]],-1);g=np.stack([nd.map_coordinates(pm[...,n],q,order=1) for n in range(4)],-1).reshape(320,SS,320,SS,4).mean((1,3))
        A=g[...,3];C=np.where(A[...,None]>2,g[...,:3]/np.maximum(A[...,None]/255,.01),0)
        other=_f.get((v,i,1-f));mine=nd.distance_transform_edt(~m)
        far=(nd.distance_transform_edt(~other[0])+1<mine) if other else np.zeros_like(m)
        ys0,xs0=np.where(m);hp=hipof(v,i);gd=np.hypot(xs-hp[0]*SS,ys-hp[1]*SS)[::SS,::SS]/SS if v in('side','act') else (np.indices((320,320))[0]).astype(float);hi=np.percentile(gd[m],98);toe=gd>hi-30
        lim=np.where(toe,5.5,3.2) if t>2 else np.where(toe,4.5,2.6);A=A*np.clip(lim+.5-mine,0,1)
        if t>2: # a closed boot: no toe, heel or skin may look out of it
            solid=nd.binary_erosion(A>200,iterations=1)
            if solid.any():
                d=nd.distance_transform_edt(~solid);lc=C@[.3,.59,.11];sw=solid*np.where(lc>np.percentile(lc[solid],45),1.,.02);w0=nd.gaussian_filter(sw,5)+1e-5;fc=np.dstack([nd.gaussian_filter(C[...,n]*sw,5)/w0 for n in range(3)]);ly=np.where(solid.any(1))[0]
                mm=nd.binary_dilation(m,iterations=1)&(on|m);top=np.percentile(gd[solid],2);hole=mm&(A<250)&(((d<7)&(gd>top+1))|toe);g0=c@[.3,.59,.11];mf=m.astype(float);lum=np.clip(nd.gaussian_filter(g0*mf,3)/(nd.gaussian_filter(mf,3)+1e-3)/185,.55,1.0)
                rim=.6*np.clip(1.9-nd.distance_transform_edt(mm),0,1);ink=np.array([58,30,26.]);f2=fc*lum[...,None]*.86;f2=f2*(1-rim[...,None])+ink*rim[...,None];w_=(1-A/255)[...,None]*hole[...,None];C=C*(1-w_)+f2*w_;A=np.where(hole,255.,A)
        hem=(nd.binary_dilation(robe,iterations=2)&~nd.binary_dilation(skin(cell_),iterations=1))|(robe&(mine>.7));A=A*(1-nd.gaussian_filter((hem|far).astype(float),.6)*1.0);A=np.where(hem|far,0,A);
        if v=='front': # walking towards us: nothing of a boot lies above the hem of the robe
            low=np.where(robe.any(0),319-np.argmax(robe[::-1],0),0);low=np.maximum(low,nd.median_filter(low,17));yy=np.indices(A.shape)[0];A=np.where(yy<=low[None]+1,0,A)
        A=np.where(mine>7,0,A)
        s2=np.dstack([np.clip(C,0,255),A]);al=s2[...,3:]/255;b=L[...,3:]/255;n=al+b*(1-al);L=np.concatenate([np.where(n>0,(s2[...,:3]*al+L[...,:3]*b*(1-al))/np.maximum(n,1e-6),0),n*255],-1)
    return np.clip(L,0,255).astype(np.uint8)
if __name__=='__main__':
    from multiprocessing import Pool
    print('source feet',[(s,int(w.sum())) for s,_,w in SRCF]);J=targets()
    with Pool(4) as p: R=p.map(fit,J,chunksize=4)
    pickle.dump(([(v,i,f,np.packbits(m)) for v,i,f,m in J],R),open('arm/feet.pkl','wb'))
    for r in R:
        if r[5]<.72: print(r[:3],'fit',round(r[5],2),'from',SRCF[int(r[6])][0],int(r[6]),'turn',round(r[8]))
    print(len(R),'feet, mean',round(float(np.mean([r[5] for r in R])),3))
