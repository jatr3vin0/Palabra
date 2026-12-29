from sheets import root,out,json
from collections import Counter
def write(name,data):
    (out/name).write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
raw=[]
for f in ['stress','target']:
    data=json.loads((root/(f+'.json')).read_text())
    for r in data:
        raw.append(dict(mode=f,**{k:v for k,v in r.items() if k in ['path','from','start','taskCount','stop','lives','falls','timeout','slips','drop','doves','modes','rooms','challenged']},goals=sorted(r['moves']),taskFrames=[s[0] for s in r['trace']]))
write('movement.json',raw)
if (out/'paths-36.json').exists():
    logs=sum([json.loads(f.read_text()) for f in sorted(out.glob('paths-??.json'))],[])
    for o in 'pl':
        rows=[l for l in logs if l['id'].endswith(o)]
        print(o,len(rows),Counter(l['result']['end'] for l in rows),Counter(f['key'] for l in rows for f in l['frames']))
        print('all attempts',Counter(e[-1] for l in rows for e in l['result']['attempts']))
        print('jumps misses stalls camps errors',[(k,sum(len(v) if isinstance(v,list) else v for l in rows for v in [l['result'][k]])) for k in ['jumps','miss','stalls','camps','errors']])
        print('check',[(l['id'],set(r[1] for r in l['result']['markers'])-set(f['key'] for f in l['frames']),l['errors']) for l in rows if set(r[1] for r in l['result']['markers'])-set(f['key'] for f in l['frames']) or l['errors']])
