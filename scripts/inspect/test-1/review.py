"""Append only. Record the blind reading before unlocking labels for a batch.
One space-separated token per tile, hyphens inside a reading. Phone pass
overrides A with "number grade [direction]" lines. Never default unreviewed to A."""
from pathlib import Path
import json,sys,collections
L=Path(__file__).parent/'local'
E=Path('docs/test-evidence-1')
rows=json.loads((L/'key.json').read_text())
blind=E/'blind.txt'
B=blind.read_text().split() if blind.exists() else []
if sys.argv[1]=='blind':
 assert len(B)==int(sys.argv[2])-1,len(B)
 notes=sys.stdin.read().strip()
 for l in notes.splitlines():assert len(l.split())==25 or len(B)+len(notes.split())==len(rows),(l,len(l.split()))
 assert len(B)+len(notes.split())<=len(rows)
 with blind.open('a') as f:f.write(notes+'\n')
 print(len(B)+len(notes.split()))
if sys.argv[1]=='show':
 a,b=map(int,sys.argv[2:])
 assert b<=len(B)
 for i in range(a-1,b):
    print(i+1,B[i],'/'.join(w['es']+'='+w['en'] for w in rows[i][1]))
if sys.argv[1]=='grade':
 a,b=map(int,sys.argv[2:])
 path=E/'pictures.tsv'
 assert b<=len(B)
 assert a==(len(path.read_text().splitlines()) if path.exists() else 1)
 notes={}
 for line in sys.stdin.read().strip().splitlines():
    i,g,*desc=line.split()
    i=int(i)
    assert a<=i<=b and i not in notes and g in ('B','C','D') and desc,line
    notes[i]=(g,' '.join(desc))
 with path.open('a') as f:
    if a==1:f.write('tile\tsha256_premultiplied\tids\tcells\tblind\tes\ten\tgrade\tconcern_or_replacement\n')
    for i in range(a,b+1):
        h,ww=rows[i-1]
        def field(k):return ' / '.join(w[k] for w in ww)
        print(i,h,field('id'),field('emoji'),B[i-1],field('es'),field('en'),*notes.get(i,('A','')),sep='\t',file=f)
 print(collections.Counter(l.split('\t')[7] for l in path.read_text().splitlines()[1:]))
