# The girl: same poses as the boy (same anchors, same armor layers), her own painted head with a bun; the game draws the swinging braid. Makes girl-, girlh- (open helmets) and girlc- (closed helmets).
import sys,os
src=open(os.path.join(os.environ['S'],'hero/bake.py')).read();sys.argv=['bake.py','5'];i=src.index("# helmet: width in cells of 400");j=src.index("for v,(cx,cy) in GRID.items():");exec(src[:j])
AN=json.load(open(H+'anchors.json'));views=[v for v in GRID if os.path.exists(H+f'girl-{v}.png') and v in os.environ.get('V','side,act,rear,front').split(',')]
def p80(a):
    a=a.astype(float);r,g,b=a[...,0],a[...,1],a[...,2];m=(a[...,3]>200)&(r>170)&(r-b>55)&(r-b<150)&(g-b>18);return np.percentile(a[m][:,:3],80,axis=0)
for v in views:
    cx,cy=GRID[v];B=Image.open(H+f'boy-{v}.png');G=np.asarray(Image.open(H+f'girl-{v}.png').convert('RGBA')).copy();k0=p80(np.asarray(B))/p80(G);R,Gr,Bl=[G[...,j].astype(float) for j in range(3)]
    sk=(R>120)&(R-Bl>48)&(R-Bl<150)&(Gr-Bl>12)&(np.maximum(np.maximum(R,Gr),Bl)>150) # her skin → the boy's base tone: the game tints both the same way
    w=nd.gaussian_filter(sk.astype(float),.8)[...,None];G[...,:3]=np.clip(G[...,:3]*(1+w*(k0-1)),0,255).astype(np.uint8)
    out={n:Image.new('RGBA',B.size) for n in('girl','girlh','girlc')}
    for i in range(cx*cy):
        ox,oy=(i%cx)*C,(i//cx)*C;f=frame(v,i,np.asarray(B.crop((ox,oy,ox+C,oy+C))));k=G[oy:oy+C,ox:ox+C];ys,xs=np.indices((C,C));hx,hy=f['head'];nx,ny=f['neck'];tilt=f['tilt']
        r,g,b,a=[k[...,j].astype(float) for j in range(4)];on=a>120;mx=np.maximum(np.maximum(r,g),b);rad=np.hypot(xs-hx,ys-hy)
        dark=on&(mx<135)&(r-b>8)&(r>=g);core=nd.binary_opening(dark,iterations=2);lb,n=nd.label(nd.binary_dilation(core,iterations=1));sz=np.bincount(lb.ravel());near=nd.minimum(rad,lb,np.arange(n+1));big=(lb>0)&(sz[lb]>60)&(np.nan_to_num(near,nan=999)[lb]<72)
        hair=nd.binary_dilation(big,iterations=2)&on&(mx<150)
        def under(ts):
            m=np.ones(on.shape,bool)
            for t in ts: ww,ax_,ay_,x_,y_,rot=place(v,t,f);m&=sil(v,t,x_,y_,ww,ax_,ay_,rot,-5 if v=='front' else -3)
            return m
        skin=on&sk[oy:oy+C,ox:ox+C];sl,n=nd.label(nd.binary_opening(skin,iterations=1));sz=np.bincount(sl.ravel());md=nd.mean(rad,sl,np.arange(n+1));head=(np.nan_to_num(md,nan=99)[sl]<40)&(sl>0)
        cream=on&(mx>195)&(r-b<62)&~skin;limb=nd.binary_dilation((skin&~head&(sz[sl]>60))|(cream&(rad>27)),iterations=1)
        disc=on&(rad<50)&(ys<ny+3)&~limb;neck_=(np.abs(xs-nx)<13)&(ys>hy+(12 if v!='front' else 24));back=(xs<hx-6) if v in('side','act') else np.ones_like(on)
        def cut(gone):
            z=k.copy();col=(np.abs(xs-nx)<14)&(ys>hy+12)&(ys<ny+12);nape=gone&(np.abs(xs-nx)<11)&col
            nape|=nd.binary_closing(nape|(skin&col),iterations=3)&col&(gone|~on)
            z[...,3]=np.where(gone&~nape,0,z[...,3]);tone=np.median(k[skin][:,:3],axis=0)
            if nape.any(): z[nape,:3]=tone*np.clip(1.02-.2*((ny+12-ys[nape])/40),.72,1)[:,None];z[nape,3]=255
            if v in('side','act'):
                full=z[...,3]>100;gap=nd.binary_closing(full,iterations=5)&~full&(np.hypot(xs-nx,(ys-ny+4)*1.3)<24)&(ys>hy+18)
                if gap.any(): z[gap,:3]=tone*.8;z[gap,3]=255
            lb,n=nd.label(z[...,3]>100,np.ones((3,3)));sz=np.bincount(lb.ravel());keep=nd.binary_dilation((lb>0)&(sz[lb]>=170),iterations=2);z[~keep,3]=0
            return Image.fromarray(z)
        hh=hair&~limb
        out['girl'].paste(Image.fromarray(k),(ox,oy));out['girlh'].paste(cut((hh|disc&back)&~under((1,2,3))),(ox,oy))
        out['girlc'].paste(cut((hh|disc)&~under(range(4,9)) if v=='front' else (hh|disc)&~neck_),(ox,oy))
    for n,im in out.items(): im.save(H+f'{n}2-{v}.png')
