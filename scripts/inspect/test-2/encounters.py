"""Measure only directly observed encounter windows. A pause may span phases.
Durations are simulated. Do not extrapolate an unfinished boss or a missing pose.
"""
import csv,json
from pathlib import Path
base=Path('docs/test-evidence-2/finish')
physical=set('aventura zona rayo capsulas modulo comando ladrillos escuadron selva arcoiris justa misiles nieve laberinto campanas'.split())
with (base/'events.csv').open('w') as f:
    rows=csv.writer(f)
    rows.writerow('file line game level trial selector windows closed_windows closed_window_s idle_s hearts_dropped missed_observed win first_hit_to_phase_exit_s net_x net_y'.split())
    for fn in ('first','second/redo','second/repeat','controls/more','final/near','final/last','final/letters'):
        raw=base/(fn+'.jsonl')
        if not raw.exists():continue
        traces=list(map(json.loads,raw.read_text().splitlines()))
        for i,r in enumerate(traces):
            kind='encounter' if r['id'] in physical else 'last prompt'
            if fn=='final/near':kind='penultimate error'
            if fn=='first' and r['id']=='zona':kind='guard including waves'
            closed=[p for p in r['phases'] if len(p)==2]
            elapsed=round(sum(p[1][0]-p[0][0] for p in closed),2) if closed else ''
            wait=dx=dy=''
            if r['hits']:
                t,_,_,_,x,y=r['hits'][0]
                for a,b in closed:
                    if a[0]<=t<=b[0]:
                        wait=round(b[0]-t,2)
                        if x and b[4]:dx=b[4]-x
                        if y and b[5]:dy=b[5]-y
                        break
            rows.writerow([fn,i+1,r['id'],r['level'],r['mode'],kind,len(r['phases']),len(closed),elapsed,round(r['idle']/60,2),len(r['hits']),int(bool(r.get('miss'))),int(bool(r.get('win'))),wait,dx,dy])
        for mode in ['pause','miss']:
            sub=[r for r in traces if r['mode']==mode]
            triggered=[r for r in sub if (r['idle'] if mode=='pause' else r.get('miss'))]
            hit=[r for r in triggered if r['hits']]
            print(fn,mode,len(sub),'triggered',len(triggered),'won',sum(bool(r.get('win')) for r in triggered),'damage',len(hit),'recovered',sum(bool(r.get('win')) for r in hit),'excluded',[(x['id'],x['level']) for x in sub if x not in triggered], 'lost',[(x['id'],x['level']) for x in triggered if not x.get('win')])
