"""Separate failed probes from completed one-mistake runs, and compare
episode timings without assuming that the two press sequences are identical."""
import csv,json,statistics,sys
from pathlib import Path
base=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/test-evidence-2')
def records(*files):
    for name in files:
        path=base/(name+'.jsonl')
        if path.exists():
            for line in path.read_text().splitlines():
                yield json.loads(line)
def key(x):
    return x['id'],x['level']
def dist(label,values):
    a=sorted(values)
    if a:print(label,len(a),[round(a[round((len(a)-1)*q)],2) for q in [0,.1,.5,.9,1]])
control={key(r):r for r in records('pace')}
retry={key(r):r for r in records('recovery','more-errors')}
extra={key(r):r for r in records('finish/controls/direct')}
retry.update(extra)
alternate=set()
if '--supplement' in sys.argv:
    for r in records('finish/final/two','serpiente'):
        k=key(r)
        # Keep the initial probe in mistakes.csv. Use the first successful
        # alternative only for a game the original player did not complete.
        if not retry[k]['ok'] and r['ok']:
            retry[k]=r
            alternate.add(k)
local=[]
deltas=[]
with (base/('mistakes-supplement.csv' if '--supplement' in sys.argv else 'mistakes.csv')).open('w') as stream:
    rows=csv.writer(stream)
    rows.writerow('game level driver outcome loss_observations wrong_to_next_resolution_game_s wall_sim_delta_s'.split())
    for k,d in control.items():
        if k not in retry:continue
        r=retry[k]
        status='recovered' if r['ok'] else 'no error injected' if r.get('wrong')==0 else 'did not pass'
        gap=delta=''
        if r['ok']:
            delta=r['seconds']-d['seconds']
            deltas.append((delta,*k))
            a=r['answers']
            idx=1 if k in alternate and k[0] in ('parejas','conecta') else 2
            if len(a)>idx+1 and any(abs(t-a[idx])<.06 for t in r['losses']):
                gap=round(a[idx+1]-a[idx],2)
                local.append(gap)
        rows.writerow([*k,'retry' if k in alternate else 'controls' if k in extra else 'pick',status,len(r['losses']),gap,delta])
print('attempted',len(retry),'failures',[(k,r.get('wrong')) for k,r in retry.items() if not r['ok']][:12])
dist('one-mistake duration delta',[d[0] for d in deltas])
dist('session time from heart loss on injected error to next resolution',local)
print('outliers',sorted(deltas)[:4],sorted(deltas)[-5:])
print('with several loss observations',sum(len(r['losses'])>=2 for r in retry.values()))
