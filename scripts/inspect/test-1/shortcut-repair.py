"""Text-only strategies on the published prompts. Do not model this as actual hearing."""
import json,collections,unicodedata,re
from pathlib import Path
E=Path('docs/test-evidence-1')
data=json.loads(Path('src/quest/data/exams.json').read_text())
out={}
def norm(s):
 return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalpha() or c==' ')
def similarity(a,b):
 i=0
 for x,y in zip(a,b):
    if x!=y: break
    i+=1
 return i
for key,e in data.items():
 rows=[]
 for j,it in enumerate(e['items']):
    if it['type']!='hear-choose':continue
    opts=it.get("meanings",it["options"]); right=it["options"].index(it["es"])
    def score(strategy):
        vals=list(map(strategy,opts))
        return int(vals[right]==max(vals))/vals.count(max(vals))
    tokens=norm(it['say']).split()
    rows.append(dict(id=j+1,prefix=score(lambda x:max(similarity(norm(x),t) for t in tokens)),longest=score(len),shortest=score(lambda x:-len(x)),capital=score(lambda x:x[0].isupper()),literal=score(lambda x:(' '+norm(x)+' ') in (' '+' '.join(tokens)+' ')),byLength=score(lambda x:-abs(len(x)-max(map(len,tokens))))))
 out[key]=dict(n=len(rows),expectedWithUniformTies={k:round(sum(r[k] for r in rows),2) for k in rows[0] if k!='id'},prefixMiss=[r['id'] for r in rows if r['prefix']<1])
for band in ['A2','B1','B2']:
 scores=out[band]['expectedWithUniformTies']
 print(band,scores)
 assert max(scores.values())<data[band]['pass']
