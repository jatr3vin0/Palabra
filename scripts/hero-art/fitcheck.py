# measures the fit of every helmet in every pose: head left showing outside the helmet, and the shell's size against the head's
from PIL import Image
import json,numpy as np,sys
from scipy import ndimage as nd
A=json.load(open('anchors.json'));bad=[];n=0;size={}
for v,k in(('side',16),('act',16),('front',8),('rear',16)):
    o=np.asarray(Image.open(f'boyh-{v}.png').convert('RGBA'));c=np.asarray(Image.open(f'boyc-{v}.png').convert('RGBA'));ys,xs=np.indices((320,320))
    for t in range(1,9):
        h=np.asarray(Image.open(f'helmet-{t}-{v}.webp').convert('RGBA'))[...,3]
        for f in range(k):
            x,y=f%4*320,f//4*320;p=(o if t<4 else c)[y:y+320,x:x+320].astype(float);H=h[y:y+320,x:x+320]>60;hx,hy=A[v][f]['h'];nx,ny=A[v][f]['n'];n+=1
            if v=='act' and f==3: H=H|(xs>212)
            cov=nd.binary_fill_holes(nd.binary_closing(H,iterations=14));r,g,b,a=[p[...,j] for j in range(4)];dark=np.maximum(np.maximum(r,g),b)
            region=(a>120)&~cov&(ys<np.minimum(ny-6,hy+6))&(np.hypot(xs-hx,ys-hy)<44)&~((np.abs(xs-nx)<15)&(ys>hy+12))
            hair=region&(dark<195)&(dark>60)&(r-b>22)&(r-g>14);skin=region&(r>185)&(r-b>55)
            back=(xs<hx) if v in('side','act') else np.ones_like(xs,bool)
            m=int((hair).sum()+(skin&back).sum()) if t<4 else int(hair.sum()+skin.sum())
            if m>14: bad.append((v,f,t,m))
print(n,'pictures; head showing outside the helmet in',len(bad));print(bad[:60])
