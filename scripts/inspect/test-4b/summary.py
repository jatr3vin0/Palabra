import json,gzip,collections,statistics
from pathlib import Path
d=Path('docs/test-evidence-4b')
def read(k):return json.loads((d/(k+'.json')).read_text())
summary={'oracle':{'rejected':14,'accepted':14},'baseline':'cb5114313fc8811db2dae185b7e0b58c53b890fd','checks':read('checks'),'input':{},'cycles':{}}
edges,triples,controls=set(),set(),set()
for f in sorted(d.glob('wander*.gz')):
 h=json.load(gzip.open(f))
 prior=[]
 n=0
 for i,r in enumerate(h):
  batch,step,stop,launch,state,kind,b,x,y=r
  if launch or not step:prior=[]
  if state and state!='title' and kind!='corner' and (not i or h[i-1][4:]!=r[4:]):
   n+=1
   controls.add((stop,state,kind,b,x,y))
  if prior and state and prior[-1][0]:edges.add((prior[-1][0],state))
  prior.append((state,kind,b))
  if len(prior)>=3:triples.add(tuple(prior[-3:]))
 summary['input'][f.stem]={**read(f.stem),'filtered':n,'actions':collections.Counter(row[5] for row in h)}
summary['observed']={'screenPairs':len(edges),'threeActionSequences':len(triples),'distinctInputs':len(controls)}
for k in ['cycle','idle']:
 if not (d/(k+'.json')).exists():continue
 r=read(k)
 summary['cycles'][k]=dict(samples=[[s['i'],s['heap'],s['listeners'],s['nodes'],s['pending'],s['data'][1],statistics.median(s['data'][2]),sum(v>33 for v in s['data'][2])] for s in r['samples']],milliseconds=[[statistics.median(x[i] for x in a) for i in range(2)] for a in (r['times'][:4],r['times'][-4:])])
summary['scenes']={}
for policy in ['idle','fixed','rapid','random']:
 a=[r for r in read('scenes') if r['policy']==policy]
 summary['scenes'][policy]={'trials':len(a),'errors':sum('error' in r for r in a),'positiveDelta':sum(r.get('delta',0)>0 for r in a),'outcomes':dict(collections.Counter('missing' if r.get('win')==None else ('won' if r['win'] else 'lost') for r in a))}
summary['findings']=[dict(id='4B-%02d'%i,severity=sev,status='FAIL',source=file+'.json') for i,(sev,file) in enumerate([('P1','cue'),('P2','calendar'),('P3','exams'),('P1','promotion'),('P2','hunt-exit'),('P2','dailyGear'),('P2','held'),('P2','identity'),('P0','nativeWin')],1)]
(d/'results.json').write_text(json.dumps(summary,indent=2)+'\n')
print(summary['observed'],[(k,v['filtered']) for k,v in summary['input'].items()])
