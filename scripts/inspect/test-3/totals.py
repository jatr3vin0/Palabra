"""Keep reproducible interaction counts separate from subjective review."""
from sheets import root,out,json
from collections import Counter
def summarize():
    keys={}
    for k in 'SAB':
        p=root/'screens'/(k+'.json')
        if not p.exists():continue
        raw=json.loads(p.read_text())
        for o in 'pl':
            rows=[r for r in raw['log'] if r['id'].startswith(k+o)]
            if not rows:continue
            stops=[r for r in rows if '-stop' in r['id']]
            labels=Counter(lbl for r in rows for lbl,w in r['small'])
            keys[k+o]=dict(size=[rows[0]['width'],rows[0]['height']],samples=len(rows),
               stations=len(stops),gameIds=len(set(g for r in stops for g in r['game'])),
               centerTests=sum(r['tested'] for r in rows),under44=sum(labels.values()),
               under24=sum(w<24 for r in rows for lbl,w in r['small']),
               withSmall=sum(bool(r['small']) for r in rows),cropped=[r['id'] for r in rows if r['crop']],
               stationSmall=sum(bool(r['small']) for r in stops),frequent=labels.most_common(4),
               smallest=min((w for r in rows for lbl,w in r['small']),default=44))
    (out/'sizes.json').write_text(json.dumps(keys,indent=1,ensure_ascii=False)+'\n')
    print([(k,r['samples'],r['stations'],r['centerTests'],r['under44'],r['under24'],len(r['cropped']),r['smallest']) for k,r in keys.items()])
if __name__=='__main__':summarize()
