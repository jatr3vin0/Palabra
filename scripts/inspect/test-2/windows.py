"""Summarize extra game-contract encounter observations, including non-entries."""
from pathlib import Path
from collections import Counter, defaultdict
import csv,json,statistics,sys

root=Path('docs/test-evidence-2/finish')/(sys.argv[1] if len(sys.argv)>1 else 'exposure')
out=defaultdict(Counter)
intervals=[]
with (root/'windows.csv').open('w', newline='') as f:
    w=csv.writer(f)
    w.writerow('game level mode status active_seconds windows closed_windows neutral_seconds hearts_lost_in_window armor_decreases win first_heart_to_window_exit_s net_dx net_dy'.split())
    for name in sorted(root.glob('*.jsonl')):
        for line in name.open():
            r=json.loads(line)
            closed=[(a,b) for a,b in (q for q in r['phases'] if len(q)==2)]
            t=round(r['active']/60,2) if r['active'] else ''
            if t and r['mode']=='ordinary':intervals.append(t)
            hits=len(r['inside'])
            spent=len(r['armor'])
            status='no window' if not t else 'hit' if hits else 'armor only' if spent else 'no hit'
            if r.get('error'):status='error'
            win=int(bool(r.get('win')))
            key=r['id'],r['mode']
            out[key][status]+=1
            if hits and win:out[key]['recovered']+=1
            if not win:out[key]['no win']+=1
            elapsed=dx=dy=''
            for hit in r['inside'][:1]:
                for a,b in closed:
                    if a[0]<=hit[0]<=b[0]:
                        elapsed=round(b[0]-hit[0],2)
                        if b[4] and hit[4]:dx=b[4]-hit[4]
                        if b[5] and hit[5]:dy=b[5]-hit[5]
                        break
            w.writerow([*key[:1],r['level'],r['mode'],status,t,len(r['phases']),len(closed),round(r['idle']/60,2),hits,spent,win,elapsed,dx,dy])
for mode in ['ordinary','pause']:
    print(mode, sum((c for (g,m),c in out.items() if mode==m),Counter()))
    for (g,m),c in sorted(out.items()):
        if mode==m and mode=='pause':print(g, ' '.join(f'{k}={v}' for k,v in c.items()))
if len(intervals)>1:
    print('ordinary observed',len(intervals),'min',min(intervals),'deciles',*[round(x,2) for x in statistics.quantiles(intervals,n=10)],'max',max(intervals))
