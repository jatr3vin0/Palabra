from gallery import show,root,out,json
d=root/'cards'
rows=[]
for x in 'cw':
    data=json.loads((d/(x+'.json')).read_text())
    for r in data:
        if 'error'in r or r.get('dialog') or any(w[1] or not w[2] or w[3]<0 for w in r.get('words',[])):
            print(x,r['id'],r.get('words',[])[-1:],r.get('again'),r.get('error'))
    rows+=data
    print(x,len(data),len([r for r in data if r.get('error')]))
    show('help-'+x,[(f,f.stem) for f in sorted(d.glob(x+'-*.jpg'))],True)
(out/'help.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
