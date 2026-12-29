from gallery import root,out,show,json,sys
for key in sys.argv[1:]:
    d=root/key
    data=json.loads((d/'trace.json').read_text())
    (out/(key+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
    if key=='rotate':
        print(len(data),[r for r in data if 'error'in r or r['p'][1]!='secret' or r['l'][1]!='secret' or r['l'][0]<0])
        for letter in 'pl':
            print(letter,sorted(set(r[letter][0]for r in data if letter in r)))
            show(key+'-'+letter,[(f,f.stem)for f in sorted(d.glob('??'+letter+'.jpg'))],letter=='l')
    if key in ['matrix','android']:
        print(len(data['events']),data['errors'][:6])
        for letter in ('azbwh' if key=='matrix' else 'bwh'):
            rows=[r for r in data['events'] if r[1]==letter]
            print(letter,len(rows),[r for r in rows if r[0]!=r[3 if letter=='h' else 2]][:6])
            show(key+'-'+letter,[(f,f.stem)for f in sorted(d.glob(letter+'-*.jpg'))],letter in 'zw' or key=='android' and letter=='h')
