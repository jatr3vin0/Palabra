"""From repo root after build-static and bun scripts/inspect/test-1/inventory.ts.
Crop as pictos.cut does. Sort by visible pixels, never by lesson or text."""
import json, hashlib, collections, pathlib, sys, math
from PIL import Image, ImageDraw
L=pathlib.Path(__file__).parent/'local'
E=pathlib.Path('docs/test-evidence-1')
if 'extract' in sys.argv:
 groups={}
 for w in json.loads((L/'words.json').read_text()):
    if not w['emoji']: continue
    _,k,t=w['emoji'].split(':')
    t=int(t)
    n,c,p=192,3,'pictos/s'+k
    if k=='emo':
        n,c,p=128,5,'hero/emo'+(str(t//90+1) if t>=90 else '')
        t%=90
    im=Image.open(__import__('os').environ.get('BUILD','dist-quest')+'/'+p+'.webp').convert('RGBA')
    x,y=t%c*n,t//c*n
    cell=im.crop((x,y,x+n,y+n))
    key=hashlib.sha256(cell.convert('RGBa').tobytes()).hexdigest()
    groups.setdefault(key,[]).append(w)
    cell.save(L/(key+'.png'))
 rows=sorted(groups.items())
 (L/'key.json').write_text(json.dumps(rows,ensure_ascii=False))
else: rows=json.loads((L/'key.json').read_text())
print(len(rows))
for start in range(0,len(rows),25):
 n=int(next((s for s in sys.argv if s.isdigit()),96))
 page=Image.new('RGB',(5*n,5*(n+13)),'#fff6dc')
 draw=ImageDraw.Draw(page)
 for j,(key,words) in enumerate(rows[start:start+25]):
    x,y=j%5*n,j//5*(n+13)
    im=Image.open(L/(key+'.png')).resize((n,n),Image.Resampling.LANCZOS)
    page.paste(im,(x,y),im)
    draw.text((x+1,y+n),str(start+j+1),fill='black',font_size=11)
 page.save(L/f'{n}-{start//25+1}.png')
