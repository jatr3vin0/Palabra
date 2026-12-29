"""Render review sheets and export only non-secret measurements from browser samples."""
from sheets import sheet,root,out,json,sys
import re
def show(prefix,frames,wide=False):
    if frames:sheet(prefix,frames,5 if wide else 7,327 if wide else 182,156 if wide else 316)
def make(keys):
    data={}
    for key in keys:
        obj=json.loads((root/'screens'/(key+'.json')).read_text())
        data[key]=obj
        for a in 'pl':
            frames=[(root/'screens'/(r['id']+'.jpg'),r['id']) for r in obj['log'] if r['id'].startswith(key+a)]
            for group,pattern in [
                ('places','stop|return|endhub|world|old'),
                ('start','hub|barrier|settings|options|reopen|players|animals|immersion'),
                ('gear','empty$|try-|locked|broke|declined|shop|max|forge|bakery|food|daily|visitor|chest|inside|card|upgrade'),
                ('study','emptybook|camino|units|practice|missions|mode|more|league|ranking|album|rest|letter|picker|craft|collection|replay'),
                ('travel','cross|city|castle|gate|palace|village|story|dialog'),
                ('adult','parent|sum-|newpin|copies|pin|reset|confirm|cancel|restore')]:
                show(group+'-'+key+a,[f for f in frames if re.match(pattern,f[1][3:])],a=='l')
        print(key,len(obj['log']),obj['problems'][:14])
    (out/'menus.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
def fires():
    rows=[]
    for i in range(1,41):
        rows+=json.loads((root/'fires'/('%02d.json'%i)).read_text())
    for a in 'plab':
        show('fires-'+a,[(f,f.stem) for f in sorted((root/'fires').glob('??'+a+'.jpg'))],a in 'lb')
    (out/'fires.json').write_text(json.dumps(rows,indent=1)+'\n')
    print(len(rows),[r['id'] for r in rows if r.get('error') or r['start']!=[r['camp']['n'],1] or r['reenter']!=[r['camp']['n'],0]])
if __name__=='__main__':
    if sys.argv[1]=='fires':fires()
    else:make(sys.argv[1])
