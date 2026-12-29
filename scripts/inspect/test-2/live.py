"""Index completed runs using terminal screen, outcome observer and touch log.
Early defeats and partial attempts have their own columns and never count as wins.
"""
from pathlib import Path
import json,csv,sys,statistics
base=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/test-evidence-2/live')
cases={}
allrows=[]
for file in sorted(base.glob('*/*.json')):
    if len(sys.argv)>2 and file.parent.name>sys.argv[2]:continue
    x=json.loads(file.read_text())
    if not x.get('browser'):continue
    moves=x['actions']
    done=x['terminal'] and x['taps'] and not x['errors']
    key=(x['id'],x['l'])
    outcome='win' if done and x['won'] else 'defeat' if done else 'incomplete'
    if outcome=='defeat' and x['correct']<4:outcome='early loss'
    if outcome=='win' and x['score']<x['goal']:outcome='check'
    positions=[r[0] for r in moves]
    waits=[b-a for a,b in zip([0]+positions,positions+[x['seconds']])]
    drops=[b[0] for a,b in zip(x['log'],x['log'][1:]) if a[1]>b[1]]
    row=(*key,x['browser'],x['width'],x['height'],outcome,x['seconds'],round(x['time'],1),x['correct'],x['wrong'],x['taps'],len(drops),sum(m[1]=='picture' for m in moves),round(max(waits),1),round(x['frames']/x['seconds'],1),x['maxFrameMs'],x['late'],str(file.relative_to(base)))
    allrows.append(row)
    rank=['incomplete','check','early loss','defeat','win']
    if key not in cases or rank.index(outcome)>rank.index(cases[key][5]):cases[key]=row
with (base/'index.csv').open('w') as stream:
    writer=csv.writer(stream)
    writer.writerow('game level browser width height outcome wall_s session_s correct errors touches hearts_lost matching_taps max_input_gap_s frames_per_wall_s worst_frame_ms frames_over_50ms file'.split())
    writer.writerows(allrows)
for outcome in ['win','defeat','early loss','check','incomplete']:
    rows=[r for r in cases.values() if r[5]==outcome]
    print(outcome,len(rows),' '.join(str(r[0])+str(r[1])+'('+str(r[8])+'/'+str(r[9])+')' for r in rows))
if allrows:
    print('total',len(allrows),'median frame rate',statistics.median(r[14] for r in allrows))
