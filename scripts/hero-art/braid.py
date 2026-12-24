# The painted braid of the girl's first drawings, cut out once: the game bends and swings it (hero.ts, braid()).
import numpy as np,os
from PIL import Image
from scipy import ndimage as nd
H=os.path.join(os.environ['S'],'hero/')
im=np.asarray(Image.open(H+'girl/old/rear.png').convert('RGB')).astype(float);y0,x0=2*512+60+64,190+38;k=im[y0:y0+124,x0:x0+56]
r,g,b=k[...,0],k[...,1],k[...,2];mx=k.max(-1);dark=(mx<150)&(r-b>0)&(r-b<75)&(g>b-12)&(r<150)
ys,xs=np.indices(dark.shape);mid=175/2.593-38;dark&=(np.abs(xs-mid)<17)
lb,n=nd.label(dark);sz=np.bincount(lb.ravel());sz[0]=0;m=nd.binary_fill_holes(nd.binary_closing(lb==sz.argmax(),iterations=1))
top=(ys<14)&(np.hypot(xs-mid,(ys-14)*1.0)>13.5);m&=~top;m&=~nd.binary_dilation(mx>170);lb,n=nd.label(m);sz=np.bincount(lb.ravel());sz[0]=0;m=lb==sz.argmax()
a=np.clip(nd.gaussian_filter(m.astype(float),.7)*1.25-.12,0,1)
inside=nd.binary_erosion(m,iterations=1)&(mx<125);idx=nd.distance_transform_edt(~inside,return_distances=False,return_indices=True);c=k[idx[0],idx[1]]
new=np.asarray(Image.open(H+'girl2-rear.png').convert('RGBA')).astype(float).reshape(-1,4);q=(new[:,3]>200)&(new[:,:3].max(1)<150)&(new[:,0]-new[:,2]>10);want=np.array([90,58,47.]);have=np.median(c[inside],0);print(want,have)
c=np.clip(c*(1+(want/have-1)*.8),0,255);out=np.dstack([c,a*255]).astype(np.uint8);yy,xx=np.where(a>.05);out=out[yy.min():yy.max()+1,int(mid)-19:int(mid)+20]
Image.fromarray(out).save(H+'braid.png');print(out.shape);Image.fromarray(out).save(os.path.join(os.environ['S'],'gr/public/hero/pose/braid.webp'),quality=92,method=6)
o=Image.new('RGB',(out.shape[1]*6,out.shape[0]*6),'#7fa0b8');t=Image.fromarray(out).resize(o.size,Image.LANCZOS);o.paste(t,(0,0),t);o.save(H+'b1.png')
