"""Summarize measured timings. No imputation of incomplete or failed runs."""
from pathlib import Path
import json,sys,statistics as stats,csv
base=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/test-evidence-2')
def read(name):
    file=base/(name+'.jsonl')
    return [json.loads(x) for x in file.read_text().splitlines()] if file.exists() else []
def gaps(times):
    return [round(b-a,2) for a,b in zip(times,times[1:])]
def describe(key,values):
    rows=sorted(values)
    if rows: print(key, len(rows), 'min / p10 / median / p90 / max',*[round(rows[round(q*(len(rows)-1))],2) for q in [0,.1,.5,.9,1]])
data=read('pace')
good=[x for x in data if x['ok']]
print('Completed contract samples',len(good),'of',len(data))
for key in ['seconds','qpm','free']:
    describe(key,[x[key] for x in good])
describe('round spacing',[n for x in good for n in gaps(x['rounds'])])
cost={(r['id'],r['level']):r['seconds'] for r in read('recovery')+read('more-errors')+read('finish/controls/direct') if r['ok']}
with (base/'timing.csv').open('w') as stream:
    writer=csv.writer(stream)
    writer.writerow(['game','level','completed','seconds','rounds_per_min','median_round_gap_s','max_round_gap_s','max_answer_gap_s','longest_free_s','life_drops','one_error_run_delta_s'])
    for x in data:
        row=[x['id'],x['level'],int(x['ok'])]
        if x['ok']:
            g=gaps(x['rounds'])
            other=cost.get((x['id'],x['level']))
            row.extend([x['seconds'],x['qpm'],round(stats.median(g),2) if g else '',max(g,default=''),max(gaps(x['answers']),default=''),x['free'],len(x['losses']),other-x['seconds'] if other else ''])
        writer.writerow(row)
for key in ['seconds','free','qpm']:
    print(key,'highest',[(x['id'],x['level'],x[key]) for x in sorted(good,key=lambda x:-x[key])[:6]])
print('failed',[(x['id'],x['level']) for x in data if not x['ok']])
