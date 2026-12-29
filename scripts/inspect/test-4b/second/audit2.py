"""Map mechanisms using the original production and first investigation census."""
from pathlib import Path
import re, json
e=Path("docs/test-evidence-4b")
s=e/'second'
read=lambda p: json.loads(p.read_text())
index=read(e/'audit.json')['inspectors']
q=Path('src/quest')
rules={
 'menuDirect':r'\.openStation\(',
 'openLesson':r'\b(?:q|__quest)\.(?:launch|lesson)\(',
 'inGameDirect':r'\.play\([\w"\x27]|\.pickLevel\(',
 'fakeFinish':r'\.(?:end|finish)\(true\)|\.progress\s*=(?!=)',
 'playsMedia':r'\bplaying\b|\.onended\b',
 'accessibility':r'elementFromPoint\(',
 'pressed':r'pointerdown|touchStart|touchscreen\.tap',
 'help':r'\bhintOn\b|\bPista\b',
 'attempt':r'\bassisted\b|\.right\b|\bmastery\.v1\b',
 'afterReload':r'\.reload\(',
 'persistent':r'launchPersistentContext',
 'timed':r'fastForward|runFor\(|install\(\{time|requestAnimationFrame\s*=(?!=)',
}
def scan(entries,base,checks):
 out={k:{} for k in checks}
 for file in entries:
  for i,line in enumerate((base/file).read_text().splitlines(),1):
   for k,r in checks.items():
    if re.search(r,line):out[k].setdefault(str(file),[]).append(i)
 return out
tests=scan(index,Path("scripts"),rules)
source=scan(sorted(p.relative_to(q) for p in q.rglob('*') if p.suffix in ('.ts','.tsx')),q,{
 'use':r'\bonAnswer\(|\breportWordUse\(',
 'deal':r'\b(?:c|ctx)\.round\(',
 'manual':r'manualEnd\s*=\s*true',
 'result':r'\.(?:finish|end)\(',
 'hint':r'\bhintOn\b',
 'answer':r'\.(?:answer|report)\(',
 'card':r'\b(?:craft|maybeDrop|collect|openChest|checkSet)\(',
 'place':r'\b(?:setStation|setBarrier|openStation)\b',
 'cache':r'\b(?:flushEngage|flushMastery|copyNow|lay)\('})
txt=(q/'games/listening.ts').read_text()
def keys(name):
 if name=="flowing":return set(json.loads(re.search(r"const flowing = new Set\((.*)\);",txt)[1]))
 return set(re.search(r'const '+name+r' = new Set\(\s*"([^"]+)"',txt)[1].split())
groups={k:keys(k) for k in ['countdown','board','live']}
paint={r['id']:r for r in read(s/'paint.json')}
axes={r['g']:r for r in read(s/'axes.json')}
games=[]
for game,mechanic,*_ in read(e/'matrix.json')['games']:
 x=paint[game]
 y=axes[game]
 group=next((k for k in groups if game in groups[k]),'custom')
 games.append(dict(game=game,mechanic=mechanic,input=group,flow=game in keys('flowing'),
                   painted=x.get('sd',0)>0,hint=x['hint'][7],rightButton=y['access'],
                   stops=read(s/'sets.json')['games'][game]))
assert len(games)==len(axes)==len(paint)==55
for key in set(g['input'] for g in games):print(key,len([g for g in games if g['input']==key]))
print('inspector index',len(index),'signals', {k:len(v) for k,v in tests.items()})
print('help without attempts',sorted(set(tests['help'])-set(tests['attempt'])))
print('manual files',len(source['manual']))
(s/'consumers.json').write_text(json.dumps(dict(games=games,source=source,tests=tests),separators=(',',':'))+'\n')
