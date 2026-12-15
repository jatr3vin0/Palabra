import json,re
from spylls.hunspell import Dictionary
d=Dictionary.from_files('es')
caps=set(); low=set()
for l in open('es.dic',encoding='utf-8').read().split('\n')[1:]:
    w=l.split('/')[0].strip()
    if w: (low if w[0].islower() else caps).add(w)
app=json.load(open('app_words.json')); road=json.load(open('/home/user/palabra/docs/road-game-pack/words-1000.json'))
cand=json.load(open('candidates_big.json'))
have={w['es'].lower() for w in app}|{w['es'].lower() for w in road}
pool=[]
for c in cand:
    w=c['es']
    if w in have or len(w)<3 and w not in ('yo','tú','él','de','en','un','la','el','me','te','se','no','si','ya','mi','tu','su','lo','le','es','al','ir','ve','da','di'): continue
    if not d.lookup(w): continue
    if w.capitalize() in caps and w not in low: continue
    if c['rank']>6500 and not c['picture']: continue
    pool.append((c['rank'],w,1 if c['picture'] else 0))
print(len(have),len(pool))
open('pool.txt','w',encoding='utf-8').write('\n'.join(f"{r}\t{w}\t{p}" for r,w,p in pool))
