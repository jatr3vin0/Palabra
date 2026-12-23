from pathlib import Path as P
import json,shutil,csv,re
d=P('/workspace/shared/downloads')
site=P('/workspace/sites/el-camino-40/dist')
out=site/'audit'
out.mkdir(exist_ok=True)
doc=(d/'Games-01-40-QA.html').read_text()
doc=doc.replace('This is an interim QA build. The published campaign remains separate.','Game 1 was tested first in a separate build.').replace('These reports cover the working build.', 'Each section includes the fixes and a recording of the Spanish cues.').replace('<h1>', '<a href="../index.html">All 40 games</a><h1>')
goals=json.load(open('/tmp/goals.json'))
alltargets=[]
for n in range(1,41):
 f=d/f'Game-{n}-Spanish.html'
 rows=list(csv.reader((d/f'Game-{n}-Spanish.csv').open(encoding='utf-8-sig')))[1:]
 if n==1:assert rows.pop()[0]=='explota'
 assert [r[0] for r in rows]==goals[n-1]
 for w,p,a,b in rows:
  assert w.casefold() in p.casefold() and float(b)>float(a),(n,w,p)
  alltargets.append(w)
 shutil.copy(f,out/f'{n}.html')
 doc=doc.replace('</summary><article>',f'</summary><p><a href="{n}.html">Listen to Game {n}</a> · <a href="../Camino.html?update=qa40&amp;nivel={n-1}">Play</a></p><article>',1)
assert len(set(alltargets))==len(alltargets)==976
assert doc.count('Listen to Game')==40
(out/'index.html').write_text(doc)
for f in ['Camino.html','demo.html']:shutil.copy(f,site/f)
f=site/'index.html'
html=f.read_text().replace('update=paths40','update=qa40').replace('A1 · Path-specific playtest','40 games · 976 Spanish words and phrases').replace('<nav><a href="review-a1.html">','<nav><a href="audit/index.html">Fixes and Spanish audio</a> <a href="review-a1.html">')
f.write_text(html)
for i in range(40):
 assert f'Camino.html?update=qa40&amp;nivel={i}"' in html
 assert f'demo.html?update=qa40&amp;nivel={i}&amp;bot=1' in html
print('Verified',len(alltargets),'distinct entries and 40 play and replay links')
