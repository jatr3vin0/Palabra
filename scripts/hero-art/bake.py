# Bakes the hero's layers: for every pose of every sheet, chest / belt / boots of the 8 tiers, exactly on the body; and anchors.json for helmet, sword, shield. CHEST, BELT AND BOOTS now come from armor/run.sh (drawn for every body position); from here only the helmets, bald heads and anchors are used.
import json,os,sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
S=os.environ['S'];H=S+'/hero/';IT='/home/user/palabra/public/hero/items/';C=320
D=json.load(open(H+'draft.json'));GRID={'side':(4,4),'act':(4,4),'rear':(4,4),'front':(4,2)}
ov=json.load(open(H+'fix.json')) if os.path.exists(H+'fix.json') else {}
def masks(k):
    r,g,b,a=[k[...,j].astype(float) for j in range(4)];on=a>120;mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b);sat=(mx-mn)/np.maximum(mx,1)
    skin=on&(r>185)&(r-b>62)&(r-b<150)&(g-b>18)&(sat>.28);return on,nd.binary_opening(skin,iterations=2)
def frame(v,i,k):
    p=D[v][i];x0,y0,x1,y1=p['bb'];hx,hy=p['hair'];on,skin=masks(k)
    bl=[q for q in p['blobs']];face=None
    if v!='rear':
        face=min(bl,key=lambda q:math.hypot(q[0]-hx,q[1]-hy-32));hc=[(hx*.5+face[0]*.5),(hy*.42+face[1]*.58)]
    else: hc=[hx,hy-2]
    rest=[q for q in bl if q is not face]
    neck=[hc[0]-(6 if v in('side','act') else 0),hc[1]+38]
    feet=[q for q in sorted(rest,key=lambda q:-q[1]) if q[2]>280 and q[1]>hc[1]+88][:2]
    if v=='front': feet=[q for q in rest if q[1]>232 and q[2]>90][:3]
    if v=='act' and i in(0,1): feet=[q for q in sorted(rest,key=lambda q:-q[1])][:2]
    hands=[q for q in rest if q not in feet and math.hypot(q[0]-neck[0],q[1]-neck[1])>30][:2]
    # torso axis: where the robe is, just under the neck and lower down
    robe=on&~skin;ys,xs=np.indices(on.shape)
    def mid(d0,d1):
        d=np.hypot(xs-neck[0],ys-neck[1]);m=robe&(d>d0)&(d<d1)&(ys>neck[1]-4)
        for q in hands: # leave the arms out
            L=math.hypot(q[0]-neck[0],q[1]-neck[1]);t=np.clip(((xs-neck[0])*(q[0]-neck[0])+(ys-neck[1])*(q[1]-neck[1]))/max(1,L*L),.25,1);m&=np.hypot(xs-neck[0]-t*(q[0]-neck[0]),ys-neck[1]-t*(q[1]-neck[1]))>17
        return [float(xs[m].mean()),float(ys[m].mean())] if m.sum()>80 else None
    far=mid(60,95) or [neck[0],neck[1]+75];ang=math.atan2(far[0]-neck[0],far[1]-neck[1])
    f=ov.get(f'{v}{i}',{});ang=f.get('ang',ang);ang=max(-1.0,min(1.0,ang))
    if v in('rear','front') and 'ang' not in f: ang*=.25
    return dict(head=f.get('head',hc),neck=f.get('neck',neck),ang=ang,feet=feet,hands=f.get('hands',[q[:2] for q in hands]),tilt=f.get('tilt',0),peek=f.get('peek',peek(v,i)),on=on,skin=skin)
W={'side':84,'act':88,'rear':104,'front':104} # chest width
BOOT=[('wrap',(196,170,128),(126,100,68)),('sandal',(150,92,52),(92,52,30)),('sandal',(120,72,42),(70,40,24)),('boot',(112,72,48),(52,32,24)),('plate',(226,232,240),(112,122,140)),('trim',(240,245,252),(128,144,172)),('plate',(255,214,104),(158,96,24)),('glow',(255,240,176),(214,150,48))]
def put(dst,im,cx,cy,w,h,deg):
    im=im.resize((max(1,round(w)),max(1,round(h))),Image.LANCZOS).rotate(deg,Image.BICUBIC,expand=True);dst.alpha_composite(im,(0,0)) if False else dst.paste(im,(round(cx-im.width/2),round(cy-im.height/2)),im)
def crop(im): return im.crop(im.getchannel('A').point(lambda q:255 if q>20 else 0).getbbox())
chest=[crop(Image.open(f'{IT}breastplate-{t}.webp').convert('RGBA')) for t in range(1,9)]
belt=[crop(Image.open(f'{IT}belt-{t}.webp').convert('RGBA')) for t in range(1,9)]
KEYS={'side':'IMG_3557.PNG','act':'IMG_3557.PNG','rear':'IMG_3558.PNG','front':'IMG_3559.PNG'}
sys.path.insert(0,H)
def key(im):
    a=np.asarray(im.convert('RGB')).astype(float);pink=np.minimum(a[...,0],a[...,2])-a[...,1];al=np.clip((104-pink)/70,0,1)
    col=np.where(al[...,None]>.02,(a-(1-al)[...,None]*np.array([255,0,255]))/np.maximum(al[...,None],.02),0);sp=np.clip(np.minimum(col[...,0],col[...,2])-col[...,1]-22,0,None);col[...,0]-=sp*.7;col[...,2]-=sp*.7
    return Image.fromarray(np.dstack([np.clip(col,0,255),al*255]).astype(np.uint8))
def hats(v):
    im=Image.open(S+'/rg/road-game/helmet-assets/'+KEYS[v]);w,h=im.width/4,im.height/2;m=int(w*.02)
    L=[key(im.crop((int(i%4*w)+m,int(i//4*h)+m,int((i%4+1)*w)-m,int((i//4+1)*h)-m)).resize((400,400),Image.LANCZOS)) for i in range(8)]
    if v in('side','act'): # the far cheek plate belongs behind the face
        qb=lambda p0,p1,p2:[((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1]) for t in [j/8 for j in range(9)]]
        PL=[[(167,189),(224,186),(229,218),(282,220),(282,300),(199,300),(188,226)],qb((174,183),(208,149),(230,178))+[(244,213),(275,221),(275,303),(215,302)]+qb((204,216),(174,204),(174,183)),[(163,183),(222,176),(240,221),(275,222),(275,300),(205,300)]+qb((191,221),(169,209),(163,183))]
        for i in range(3):
            al=L[i].getchannel('A');ImageDraw.Draw(al).polygon([(x*1.25,y*1.25) for x,y in PL[i]],fill=0);L[i].putalpha(al)
    if v=='rear': # from behind, the head is at the top of the square: the halo comes down around the crown, behind it
        w=L[7];halo=w.crop((0,0,400,74)).copy();hd=ImageDraw.Draw(halo);hd.rectangle((0,0,100,74),fill=(0,0,0,0));hd.rectangle((300,0,400,74),fill=(0,0,0,0));rest=w.copy();rest.paste((0,0,0,0),(101,0,300,74));new=Image.new('RGBA',w.size);new.alpha_composite(halo,(0,34));new.alpha_composite(rest);L[7]=new
    return L
# helmet: width in cells of 400 → on the head; where the middle of the skull sits in the helmet cell (x, y)
HAT=json.load(open(H+'hat.json'))
# Fit (owner, 24 Dec: "not too big, not too small: it must fit"). Every helmet was drawn at its own size inside its square, so each one is measured by its SHELL
# (outline without wings, crest spikes and halo, read from the drawing, in the 400 square) and scaled until that shell is the size the head needs. HEAD = that size, per view.
SHELL={'side':[[(200,71),(262,84),(300,120),(320,170),(327,200),(316,274),(244,360),(165,325),(77,308),(80,190),(105,125),(150,82)],[(200,56),(262,72),(295,125),(322,175),(326,205),(316,268),(265,363),(165,320),(72,302),(82,170),(105,110),(150,68)],[(200,68),(262,82),(300,122),(322,170),(329,200),(322,276),(250,361),(165,320),(78,312),(82,190),(105,125),(150,82)],[(195,60),(250,75),(290,120),(312,170),(333,225),(290,320),(275,367),(190,350),(80,300),(80,170),(105,110),(145,74)],
[(205,80),(255,95),(295,140),(325,190),(338,238),(312,364),(210,345),(97,300),(103,200),(125,135),(160,95)],[(210,70),(255,90),(290,130),(322,175),(328,210),(312,368),(290,371),(180,325),(100,325),(110,220),(125,140),(160,95)],[(210,85),(255,98),(290,135),(320,175),(326,210),(306,374),(287,376),(200,340),(98,335),(108,220),(122,145),(160,103)],[(205,88),(255,98),(292,135),(320,175),(328,210),(307,374),(285,377),(200,345),(102,338),(110,220),(122,145),(150,108)]],
'front':[[(200,37),(262,52),(310,100),(334,180),(340,310),(265,370),(135,370),(60,315),(66,180),(90,100),(138,52)],[(200,30),(255,55),(305,95),(326,170),(337,290),(247,374),(155,374),(63,290),(74,170),(95,95),(145,55)],[(200,35),(262,50),(310,100),(334,180),(340,305),(255,372),(145,372),(60,305),(66,180),(90,100),(138,50)],[(200,28),(255,55),(298,100),(320,170),(314,312),(200,384),(86,312),(80,170),(102,100),(145,55)],
[(200,46),(250,68),(290,110),(312,190),(310,300),(200,381),(90,300),(88,190),(110,110),(150,68)],[(200,50),(250,70),(290,110),(312,190),(314,305),(235,378),(165,378),(86,305),(88,190),(110,110),(150,70)],[(200,50),(250,72),(292,115),(312,190),(314,305),(230,380),(170,380),(86,305),(88,190),(108,115),(150,72)],[(200,62),(250,85),(290,120),(308,190),(306,310),(232,382),(168,382),(94,310),(92,190),(110,120),(150,85)]],
'rear':[[(200,69),(262,85),(305,140),(323,205),(328,330),(250,362),(150,362),(72,330),(77,205),(95,140),(138,85)],[(200,65),(262,90),(300,140),(318,205),(328,308),(235,361),(165,361),(72,308),(82,205),(100,140),(138,90)],[(200,69),(262,92),(300,135),(321,210),(326,320),(243,362),(157,362),(74,320),(79,210),(100,135),(138,92)],[(200,62),(250,85),(295,135),(316,190),(310,320),(200,366),(90,320),(84,190),(105,135),(150,85)],
[(200,86),(245,102),(285,145),(302,220),(308,320),(230,358),(170,358),(92,320),(98,220),(115,145),(155,102)],[(200,74),(245,105),(285,145),(302,225),(310,325),(230,364),(170,364),(90,325),(98,225),(115,145),(155,105)],[(200,85),(245,108),(285,145),(305,225),(310,325),(230,364),(170,364),(90,325),(95,225),(115,145),(155,108)],[(200,90),(245,110),(285,145),(305,235),(310,325),(230,364),(170,364),(90,325),(95,235),(115,145),(155,110)]]}
def shell(v,t):
    p=SHELL['side' if v=='act' else v][t-1];xs=[q[0] for q in p];ys=[q[1] for q in p];return p,max(xs)-min(xs),max(ys)-min(ys)
HEAD={'side':75.,'act':75.,'front':78.,'rear':76.} # the shell's size on the 320 square: middle between its width and its height
def sil(v,t,hx,hy,ww,ax,ay,tilt,grow=0):
    im=Image.new('L',(C,C));a=math.radians(tilt);pts=[]
    for x,y in SHELL['side' if v=='act' else v][t-1]:
        dx,dy=(x/400-ax)*ww,(y/400-ay)*ww;pts.append((hx+dx*math.cos(a)-dy*math.sin(a),hy+dx*math.sin(a)+dy*math.cos(a)))
    ImageDraw.Draw(im).polygon(pts,fill=255);m=np.asarray(im)>0
    return nd.binary_dilation(m,iterations=grow) if grow>0 else nd.binary_erosion(m,iterations=-grow) if grow<0 else m
def place(v,t,f):
    sc,ax,ay=HAT['side' if v=='act' else v][t-1];_,w,h=shell(v,t);ww=HEAD[v]/math.sqrt(w*h)*400
    dx,dy,rot=f['peek'] if t<4 else (0,0,0) # open helmets sit where an eye looks out of the opening
    if t==2: dx,dy=dx*.5,dy*.6
    return ww,ax,ay,f['head'][0]+dx,f['head'][1]+(1-ww/sc)*17+dy,f['tilt']+rot
THREE={'side':range(8,16),'act':(2,3,10,11,13,14,15)} # poses with the face turned to us; 8, 9 and 12 of 'act' look up
def peek(v,i): return (9,-4,-10) if v=='act' and i in(8,9,12) else (7,-3,0) if i in THREE.get(v,()) else (0,0,0)
anch={};sheets={};only=sys.argv[1:] # tiers
tiers=[int(t) for t in only] or range(1,9)
for v,(cx,cy) in GRID.items():
    A=Image.open(H+f'boy-{v}.png');anch[v]=[]
    out={(p,t):Image.new('RGBA',A.size) for p in('chest','belt','boots','helmet') for t in tiers};hat=hats(v);bald=A.copy();shut=A.copy()
    for i in range(cx*cy):
        ox,oy=(i%cx)*C,(i//cx)*C;cell=A.crop((ox,oy,ox+C,oy+C));k=np.asarray(cell);f=frame(v,i,k);on,skin=f['on'],f['skin']
        nx,ny=f['neck'];a=f['ang'];dx,dy=math.sin(a),math.cos(a);ys,xs=np.indices(on.shape)
        P=lambda u,s=0:(nx+dx*u+dy*s,ny+dy*u-dx*s)
        arms=np.zeros(on.shape,bool)
        for hx,hy in f['hands']:
            side=(hx-nx)*dy-(hy-ny)*dx;turned=i in THREE.get(v,()) # facing us, the arms hang from the shoulders, not from the middle of the chest
            sx,sy=P(16,math.copysign(27,side) if turned else 0);L=math.hypot(hx-sx,hy-sy);t=np.clip(((xs-sx)*(hx-sx)+(ys-sy)*(hy-sy))/max(1,L*L),.7 if v=='front' else .3 if turned else .5,1.15);arms|=np.hypot(xs-sx-t*(hx-sx),ys-sy-t*(hy-sy))<(13 if v=='front' else 14)
        if v=='rear': arms[:]=False
        fat=nd.binary_dilation(on,iterations=7);thin=nd.binary_dilation(on,iterations=2)
        lum=(k[...,:3].astype(float)@[.3,.59,.11])/235;lum=nd.gaussian_filter(np.where(on,lum,.9),2.2);shade=np.clip(.55+lum*.5,.55,1.08)
        def lay(img,mask,sh=True):
            q=np.asarray(img).astype(float).copy();q[...,3]*=nd.gaussian_filter(mask.astype(float),.8)
            if sh:q[...,:3]*=shade[...,None]
            return Image.fromarray(np.clip(q,0,255).astype(np.uint8))
        tilt=f['tilt'];q=k.copy();hx,hy=f['head'];r_,g_,b_=[q[...,j].astype(float) for j in range(3)];mx=np.maximum(np.maximum(r_,g_),b_)
        # the head under a helmet. Open ones (1-3): the face stays, hair and ears only where all eight shells cover them. Closed ones (4-8): from the side and from behind only
        # the neck stays, so nothing can ever stick out; from the front only what the shells cover (the eyes look out of the slit).
        def under(ts):
            m=np.ones(on.shape,bool)
            for t in ts: ww,ax_,ay_,x_,y_,rot=place(v,t,f);m&=sil(v,t,x_,y_,ww,ax_,ay_,rot,-5 if v=='front' else -3)
            return m
        in_open,in_shut=under((1,2,3)),under(range(4,9))
        near=np.hypot(xs-hx,ys-hy)<80;brown=on&near&(ys<ny+16)&(mx<198)&(mx>52)&(r_-b_>26)&(r_-g_>14)&~skin
        lb,n=nd.label(nd.binary_opening(brown,iterations=2));sz=np.bincount(lb.ravel());core=(lb>0)&(sz[lb]>40)&(nd.minimum(np.hypot(xs-hx,ys-hy),lb,np.arange(n+1))[lb]<40)
        sl,n=nd.label(skin);sz=np.bincount(sl.ravel());dist=nd.minimum(np.hypot(xs-hx,ys-hy-8),sl,np.arange(1,n+1));face=(sl==1+int(np.argmin(dist))) if v!='rear' and n else np.zeros(on.shape,bool)
        limbs=skin&~face&(sz[sl]>60)&~((np.abs(xs-nx)<16)&(ys>hy+20)&(ys<ny+14))
        if n: # an ear is a small patch of skin right on the head, never a limb
            md=nd.mean(np.hypot(xs-hx,ys-hy),sl,np.arange(n+1));limbs&=~((np.nan_to_num(md,nan=99)[sl]<38)&(sz[sl]<420))
        body=nd.binary_dilation(limbs|(on&(mx>205)&(r_-b_<62)&~skin&(np.hypot(xs-hx,ys-hy)>26)),iterations=1)&~core
        hair=nd.binary_dilation(core,iterations=3)&on&(brown|(mx<125))&~body
        disc=on&(np.hypot(xs-hx,ys-hy)<47)&(ys<ny+3)&~body&~limbs;neck_=(np.abs(xs-nx)<13)&(ys>hy+(12 if v!='front' else 24))
        ear=disc&(xs<hx-6 if v in('side','act') else np.abs(xs-hx)>0)&~neck_
        def headless(gone):
            z=q.copy();col=(np.abs(xs-nx)<14)&(ys>hy+12)&(ys<ny+12);nape=gone&(np.abs(xs-nx)<11)&col;nape|=nd.binary_closing(nape|(skin&col),iterations=3)&col&(gone|~on);z[...,3]=np.where(gone&~nape,0,z[...,3])
            if nape.any(): sk=np.median(k[skin][:,:3],axis=0);z[nape,:3]=sk*np.clip(1.02-.2*((ny+12-ys[nape])/40),.72,1)[:,None]
            z[nape,3]=255
            if v in('side','act'): # no sky between the neck and the collar
                full=z[...,3]>100;gap=nd.binary_closing(full,iterations=5)&~full&(np.hypot(xs-nx,(ys-ny+4)*1.3)<24)&(ys>hy+18)
                if gap.any(): z[gap,:3]=np.median(k[skin][:,:3],axis=0)*.8;z[gap,3]=255
            lb,n=nd.label(z[...,3]>100,np.ones((3,3)));sz=np.bincount(lb.ravel());keep=nd.binary_dilation((lb>0)&(sz[lb]>=170),iterations=2);z[~keep,3]=0 # crumbs
            z=Image.fromarray(z.astype(np.uint8))
            if v=='act' and i==3: # the hair used to hide half of this forearm: painted in, behind the hand and the sleeve
                z.paste((0,0,0,0),(226,53,240,74));arm=Image.new('RGBA',(C*4,C*4));d4=ImageDraw.Draw(arm);P4=[(x*4,y*4) for x,y in((220,43),(235,47),(233.5,58),(234.5,79),(224,86),(217.5,81),(219,62))]
                d4.polygon(P4,fill=(243,180,136,255));d4.polygon([(x*4,y*4) for x,y in((220,43),(224,45),(223,62),(222.5,85),(217.5,81),(219,62))],fill=(222,146,106,255));d4.line(P4+P4[:1],fill=(66,26,28,255),width=5,joint='curve')
                arm=arm.resize((C,C),Image.LANCZOS);arm.alpha_composite(z);z=arm
            return z
        bald.paste(headless((hair|ear)&~in_open),(ox,oy))
        shut.paste(headless(((hair|disc)&~in_shut) if v=='front' else (hair|disc)&~neck_),(ox,oy))
        for t in tiers:
            ww,ax_,ay_,hx,hy,tilt=place(v,t,f);hm=hat[t-1];ww=round(ww);l=Image.new('RGBA',(C,C));im=hm.resize((ww,ww),Image.LANCZOS);big=Image.new('RGBA',(C*2,C*2));big.alpha_composite(im,(round(C-ax_*ww),round(C-ay_*ww)));big=big.rotate(-tilt,Image.BICUBIC);l.alpha_composite(big.crop((round(C-hx),round(C-hy),round(C-hx)+C,round(C-hy)+C)));out['helmet',t].paste(l,(ox,oy),l)
            im=chest[t-1];w=W[v];h=min(124,im.height/im.width*104);l=Image.new('RGBA',(C,C));x,y=P(h*.5-13,4 if v in('side','act') else 0);put(l,im,x,y,w,h,math.degrees(a))
            headm=np.hypot(xs-f['head'][0],ys-f['head'][1])<40;keep=fat&~arms&~(headm&(ys<ny+2));pl,m_=nd.label(keep&(np.asarray(l)[...,3]>40));mx_,my_=P(34);cc=pl[int(np.clip(my_,0,C-1)),int(np.clip(mx_,0,C-1))]
            if cc==0 and m_: cc=1+int(np.argmax(np.bincount(pl.ravel())[1:]))
            l=lay(l,keep&nd.binary_dilation(pl==cc,iterations=1)) # one piece: no slivers on the far side of an arm
            l=l;out['chest',t].paste(l,(ox,oy),l)
            im=belt[t-1];w2=w*(.92 if v in('side','act') else .86);h2=min(40,im.height/im.width*w2);l=Image.new('RGBA',(C,C));x,y=P(70,2 if v in('side','act') else 0);put(l,im,x,y,w2,h2,math.degrees(a));l=lay(l,thin&~arms,False);out['belt',t].paste(l,(ox,oy),l)
            kind,lo,hi=BOOT[t-1][0],np.array(BOOT[t-1][1],float),np.array(BOOT[t-1][2],float);l=np.zeros((C,C,4))
            for q in f['feet']:
                x0,x1,y0,y1=q[3]-6,q[4]+6,q[5]-6,q[6]+6;m=np.zeros(on.shape,bool);m[max(0,y0):y1+1,max(0,x0):x1+1]=True;m&=skin
                lb,n=nd.label(m);m=lb==lb[tuple(np.argwhere(m)[np.argmin(np.hypot(*(np.argwhere(m)-[q[1],q[0]]).T))])]
                warm=(k[...,0].astype(float)-k[...,2]>34)|(k[...,0]<120);m=nd.binary_dilation(m,iterations=9)&on&(warm|(k[...,0].astype(float)-k[...,1]>40));m=nd.binary_closing(m,iterations=2)
                py,px=np.where(m);cxm,cym=px.mean(),py.mean();cov=np.cov(np.vstack([px-cxm,py-cym]));ev,vec=np.linalg.eigh(cov);ax=vec[:,1]
                hipx,hipy=P(105)
                if (ax[0]*(cxm-hipx)+ax[1]*(cym-hipy))<0: ax=-ax
                u=(xs-cxm)*ax[0]+(ys-cym)*ax[1];um=u[m];U=(u-um.min())/max(1,um.max()-um.min())
                g=nd.binary_dilation(nd.binary_closing(m,iterations=4),iterations=4 if kind in('boot','plate','trim','glow') else 2);
                if kind in('boot','plate','trim','glow'): g|=nd.binary_dilation(m&(U<.35),iterations=6)
                edge=g&~nd.binary_erosion(g,iterations=2);s=nd.gaussian_filter(lum,3.5);s=np.clip((s-.55)/.5,0,1);s=np.clip(s+.35*np.exp(-(((xs-cxm)*-ax[1]+(ys-cym)*ax[0]+5)/6.5)**2),0,1);col=hi+(lo-hi)*s[...,None]
                if kind=='sandal':
                    bands=(np.abs((U*5.2)%1-.5)<.2)&(U>(.35 if t==2 else .12))|(U>.93);show=g&bands
                    l[show]=np.dstack([col,np.full(on.shape,255.)])[show]
                else:
                    l[g]=np.dstack([col,np.full(on.shape,255.)])[g]
                    if kind=='wrap': st=g&(np.abs((U*7)%1-.5)<.09);l[st,:3]=hi
                    else:
                        cuff=g&(U<.16);l[cuff,:3]=(np.array([238,190,84.]) if kind in('trim','glow') else col[cuff]*1.12);seam=g&(np.abs(U-.52)<.035);l[seam,:3]=(hi*.8 if kind!='trim' else np.array([238,190,84.]))
                    l[edge]=np.array([*(hi*.45),255])
            l=Image.fromarray(np.clip(l,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6));out['boots',t].paste(l,(ox,oy),l)
        r=lambda q:[round(float(z),1) for z in q]
        anch[v].append(dict(h=r(f['head']),t=f['tilt'],n=r(f['neck']),a=round(a,3),H=[r(q) for q in f['hands']]))
    if 5 in tiers: bald.save(H+f'boyh-{v}.png');shut.save(H+f'boyc-{v}.png')
    for (p,t),im in out.items(): im.save(H+f'{p}-{t}-{v}.webp',quality=86,method=4)
json.dump(anch,open(H+'anchors.json','w'))
