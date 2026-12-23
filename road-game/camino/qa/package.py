from pathlib import Path as P
import sys,json,shutil,io
from PIL import Image
from zipfile import ZipFile
n=int(sys.argv[1])
p=P('qa')/('%02d'%n)
src=P('/tmp/qa'+str(n))
d=P('/workspace/shared/downloads')
shutil.copy(src/'results.json',p/'visual.json')
shutil.copy('/tmp/g1audio/g%d-events.json'%n,p/'audio.json')
shutil.copy(p/'register.md',d/f'Game-{n}-QA.md')
with ZipFile(d/f'Game-{n}-Evidence.zip','w') as f:
 for q in src.glob('*.png'):
  b=io.BytesIO()
  Image.open(q).convert('RGB').save(b,format='JPEG',quality=88)
  f.writestr('frames/'+q.stem+'.jpg',b.getvalue())
 for q in (*p.iterdir(),*P('qa').glob('side*.*'),P('qa/road-mobile.cjs')):f.write(q,str(q))
