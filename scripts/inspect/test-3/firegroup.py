"""Compare views for a five-path checkpoint batch. Left to right in path order."""
from sheets import root,out,json,sys,sheet
for arg in sys.argv[1:]:
    start=int(arg)
    folder=root/'fires'
    names=['%02d'%n for n in range(start,start+5)]
    stem='camp-'+names[0]
    rows=[]
    for name in names:
        fires=json.loads((folder/(name+'.json')).read_text())
        assert len(fires)==2
        for r in fires:
            task=r['camp']['n']
            if r.get('error') or r.get('probeError') or r.get('start')!=[task,1] or r.get('reenter')!=[task,0] or r.get('saved')!={**r['camp'],'left':1}:
                print(name,'review',str(r)[:530])
            if r['index']:
                a=r.get('probe',{})
                print(name,task,a.get('tries'),a.get('later',{}).get('hearts'))
            rows.append(r)
    (out/(stem+'.json')).write_text(json.dumps(rows,indent=1,ensure_ascii=False)+'\n')
    for suffix,pairs in [('p',[('a','fire 1'),('p','secret')]),('l',[('b','fire 2'),('l','secret')])]:
        frames=[(folder/(name+letter+'.jpg'),name+' '+label) for letter,label in pairs for name in names]
        sheet(stem+suffix,frames,5,217 if suffix=='p' else 342,324 if suffix=='p' else 154)
    extra=[(f,f.stem) for st in ['miss','after'] for name in names if (f:=folder/(name+'-'+st+'.jpg')).exists()]
    if extra:sheet(stem+'m',extra,len(extra)//2,310,464)
