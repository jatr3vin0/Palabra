# key out magenta, crop into cells at 320 px, find skin blobs (face, hands, feet) per pose → atlas + draft anchors
import json,os,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
S=os.environ['S'];A=S+'/rg/road-game/helmet-assets/';C=320
SH={'side':('IMG_3536.PNG',4,4),'act':('IMG_3550.PNG',4,4),'rear':('IMG_3535.PNG',4,4),'front':('IMG_3551.PNG',4,2)}
def key(im):
    a=np.asarray(im.convert('RGB')).astype(float);r,g,b=a[...,0],a[...,1],a[...,2]
    pink=np.minimum(r,b)-g;al=np.clip((110-pink)/70,0,1)
    # un-spill: take the magenta out of the soft edge
    k=(1-al)[...,None];col=np.where(al[...,None]>.02,(a-k*np.array([255,0,255]))/np.maximum(al[...,None],.02),0)
    sp=np.clip(np.minimum(col[...,0],col[...,2])-col[...,1]-18,0,None);col[...,0]-=sp*.8;col[...,2]-=sp*.8
    return np.dstack([np.clip(col,0,255),al*255]).astype(np.uint8)
out={}
for v,(f,cx,cy) in SH.items():
    im=Image.open(A+f);W,H=im.size;at=Image.new('RGBA',(C*cx,C*cy));poses=[]
    for i in range(cx*cy):
        x,y=i%cx,i//cx;m=int(W/cx*.012);cell=im.crop((int(x*W/cx)+m,int(y*H/cy)+m,int((x+1)*W/cx)-m,int((y+1)*H/cy)-m)).resize((C,C),Image.LANCZOS)
        k=key(cell);lab,n=nd.label(k[...,3]>90)
        if n>1:
            sz=nd.sum(np.ones_like(lab),lab,range(1,n+1));keep=np.isin(lab,[j+1 for j,q in enumerate(sz) if q>120]);k[...,3]=np.where(keep|(nd.binary_dilation(keep,iterations=2)),k[...,3],0)
        at.paste(Image.fromarray(k),(x*C,y*C))
        r,g,b,a=[k[...,j].astype(float) for j in range(4)];on=a>150;mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b);sat=(mx-mn)/np.maximum(mx,1)
        skin=on&(r>185)&(r-b>62)&(r-b<150)&(g-b>18)&(sat>.28);hair=on&(r<175)&(r-b>25)&(mx<180)&(sat>.35)
        skin=nd.binary_opening(skin,iterations=2);L,n=nd.label(skin);blobs=[]
        for j in range(1,n+1):
            ys,xs=np.where(L==j)
            if len(ys)>50: blobs.append([int(xs.mean()),int(ys.mean()),len(ys),int(xs.min()),int(xs.max()),int(ys.min()),int(ys.max())])
        ys,xs=np.where(on);bb=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())]
        hy,hx=np.where(nd.binary_opening(hair,iterations=2)&(np.indices(hair.shape)[0]<bb[1]+(bb[3]-bb[1])*.45))
        poses.append({'bb':bb,'hair':[int(hx.mean()),int(hy.mean())] if len(hx) else None,'blobs':sorted(blobs,key=lambda q:-q[2])[:8]})
    at.save(f'{S}/hero/boy-{v}.png');out[v]=poses
json.dump(out,open(S+'/hero/draft.json','w'))
for v in out:
    for i,p in enumerate(out[v]): print(v,i,p['bb'],p['hair'],[q[:3] for q in p['blobs']])
