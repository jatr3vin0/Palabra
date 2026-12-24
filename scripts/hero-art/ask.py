# The pictures for Gemini: "bodies" (16 undressed heroes) and "armors" (the same grid: the armor that goes on each one).
import os
from PIL import Image
S=os.environ['S'];A=S+'/rg/road-game/helmet-assets/';I=S+'/gr/public/hero/items/';M=(255,0,255);UP=30 # the bending pose sits this much higher in its cell
SRC={'side':'IMG_3536.PNG','act':'IMG_3550.PNG','rear':'IMG_3535.PNG'}
def body(v,f):
    im=Image.open(A+SRC[v]).convert('RGB');w,h=im.size[0]/4,im.size[1]/4;x,y=f%4,f//4;return im.crop((round(x*w),round(y*h),round(x*w+w),round(y*h+h))).resize((512,512),Image.LANCZOS)
def armor(t):
    c=Image.new('RGB',(512,512),'#ffffff')
    for n,(cx,cy,mw,mh) in {'breastplate':(256,175,400,320),'shoes':(256,430,250,145)}.items():
        p=Image.open(f'{I}{n}-{t}.webp').convert('RGBA');p=p.crop(p.getchannel('A').point(lambda q:255 if q>40 else 0).getbbox());k=min(mw/p.width,mh/p.height);p=p.resize((round(p.width*k),round(p.height*k)),Image.LANCZOS);c.paste(p,(round(cx-p.width/2),round(cy-p.height/2)),p)
    return c
K='/home/user/palabra/docs/gemini-kit'
for n,(a,b) in {'1-side':(('side',0),('side',8)),'2-reach-and-bend':(('act',5),('act',0)),'3-back':(('rear',8),('rear',0))}.items():
    o=Image.new('RGB',(2048,2048),M)
    for i in range(15,-1,-1): o.paste(body(*(a if i<8 else b)),(i%4*512,i//4*512-(UP if (a if i<8 else b)==('act',0) else 0)))
    o.save(f'{K}/{n}.jpg',quality=95)
o=Image.new('RGB',(2048,2048),'white')
for i in range(16): o.paste(armor(i%8+1),(i%4*512,i//4*512))
o.save(K+'/4-armor.jpg',quality=95)
q=Image.new('RGB',(1600,1600))
for j,n in enumerate(('1-side','2-reach-and-bend','3-back','4-armor')): q.paste(Image.open(f'{K}/{n}.jpg').resize((800,800)),(j%2*800,j//2*800))
q.save(S+'/hero/ask/q.png')
