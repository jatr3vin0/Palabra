from gallery import show,root,out,json
d=root/'verify'
logs=[]
for i in [1,2]:
    o=json.loads((d/f'pass{i}.json').read_text())
    logs.append(o)
    print(i,o.get('points'),o.get('pad'),o['errors'])
    for r in o['sizes']:
        print(r['o'],r.get('after'),r.get('chest'),[(name, sum(any(v[1]>2 for v in q[2]) for q in r.get(name,[]))) for name in ['animals','options']])
    for key,names in [('p','pxb'),('l','la')]:
        show('repeat-'+str(i)+key,[(f,f.stem) for letter in names for f in sorted(d.glob(letter+'-'+str(i)+'-*.jpg'))],key=='l')
(out/'repeat.json').write_text(json.dumps(logs,indent=1,ensure_ascii=False)+'\n')
