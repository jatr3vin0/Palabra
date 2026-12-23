from pathlib import Path
import csv,sys,html
n=int(sys.argv[1]);d=Path('/workspace/shared/downloads')
allrows=[];blocks=[];pages=[]
for i in range(1,n+1):
 r=(d/f'Game-{i}-QA.md').read_text();blocks.append(r)
 with (d/f'Game-{i}-Spanish.csv').open(encoding='utf-8-sig') as f:
  rows=list(csv.reader(f))[1:]
 allrows.extend([[i]+row for row in rows if not (i==1 and row[0]=='explota')])
 title,*notes=r.splitlines()
 pages.append('<details><summary>'+html.escape(title.strip('# '))+'</summary><article>'+html.escape('\n'.join(notes).replace('## ',''))+'</article><h3>Spanish cues</h3>'+''.join('<p><b>'+html.escape(row[0])+'</b> · '+html.escape(row[1])+'</p>' for row in rows)+'</details>')
out=d/f'Games-01-{n}-QA'
out.with_suffix('.md').write_text('\n\n'.join(blocks))
out.with_suffix('.html').write_text('''<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>El Camino QA</title><style>body{background:#faf8f0;color:#123035;max-width:760px;margin:auto;padding:24px;font:17px/1.5 system-ui}summary{cursor:pointer;padding:16px 0;font-weight:bold;border-top:1px solid #bdc7b4}article{white-space:pre-line}b{color:#993d10}</style><h1>El Camino · Games 1–'''+str(n)+'</h1><p>'+str(len(allrows))+' target entries. Game 1 also includes the separate hazard cue “¡Explota!”. Select a game to see its fixes and the Spanish phrases requested in isolated speech tests. Browser simulation cannot certify physical phone playback or learner comprehension. These reports cover the working build.</p>'+''.join(pages))
with out.with_suffix('.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Game','Target','Requested phrase','Signal start (s)','Signal end (s)']);w.writerows(allrows)
print(len(allrows))
