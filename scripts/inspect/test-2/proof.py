"""Make thumbnail grids of the saved evidence for visual review."""
import sys,math
from PIL import Image,ImageDraw
from pathlib import Path
dest=Path(sys.argv[1])
files=sorted(Path(s) for s in sys.argv[2:])
cols,w,h=(5,225,337)
if len(files)<16:cols=4
out=Image.new('RGB',(cols*w,math.ceil(len(files)/cols)*h),'#181818')
draw=ImageDraw.Draw(out)
for i,f in enumerate(files):
    x=i%cols*w
    y=i//cols*h
    im=Image.open(f)
    im.thumbnail((w-2,h-20))
    out.paste(im,(x+(w-im.width)//2,y))
    draw.text((x+3,y+h-18),f.stem,fill='white')
out.save(dest,quality=88)
