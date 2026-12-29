"""Small labels always identify the original screenshot stem."""
from gallery import show,root,out,json,sys
def emit(name,data):
    (out/(name+'.json')).write_text(json.dumps(data,indent=1,ensure_ascii=False)+'\n')
for group in sys.argv[1:]:
    d=root/group
    if group=='people':
        rows=[]
        for name in ['five','six','eight','teen','adult','teenagain','adultanew']:
            if not (d/(name+'.json')).exists():continue
            r=json.loads((d/(name+'.json')).read_text());rows.append(r);
            if 'error' in r:r['error']=r['error'].splitlines()[0]
            print(name,'played',r.get('played'),r.get('error'),len(r.get('media',[])))
            show(name,[(d/(s+'.jpg'),s) for s in r['shots']],r['width']>r['height'])
        emit('people',rows)
    elif group=='exam':
        for o in 'plas':
            show('exam-'+o,[(s,s.stem) for s in sorted(d.glob('exam-'+o+'-*.png'))],o in 'la')
    elif group=='play':
        info=json.loads((d/'index.json').read_text())
        emit('play',info)
        print(info['errors'][:10])
        for o in 'pl':
            for k in ['first','games']:
                files=[s for s in sorted(d.glob(o+'-*.jpg')) if s.stem[2:].startswith('first')==(k=='first')]
                show(k+'-'+o,[(s,s.stem) for s in files],o=='l')
    else:
        for o in 'pl':
            files=sorted(d.glob(o+'-*.jpg'))
            show(group+'-'+o,[(s,s.stem) for s in files],o=='l')
        if (d/'trace.json').exists():emit(group,json.loads((d/'trace.json').read_text()))
