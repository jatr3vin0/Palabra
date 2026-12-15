import json,re,sys,collections,unicodedata
import simplemma
ROOT='/home/user/palabra'
V=json.load(open(f'{ROOT}/src/quest/data/vocab5000.json'))
badstem=re.compile(r"sex|porn|puta|puto|mierda|joder|coño|polla|culo|teta|follar|violad|violar|matar|muert|suicid|droga|cocaína|heroína|borrach|alcohol|cerveza|vino|asesin|sangre|arma|pistola|disparar|cuchill|bomba|guerra|terror|odio|odiar|cárcel|prisión|policía|ladrón|robar|mentir|estúpid|idiot|tonto|imbécil|gordo|feo|fumar|cigarr|diablo|infierno|maldit|demonio|desnud|beso|besar|novi[oa]|amante|divorci|embaraz|pecho|trasero|tom |mary|john",re.I)
def art(s): return re.sub(r"^(el|la|los|las|un|una|unos|unas)\s+","",s.lower().strip("¿?¡!. "))
STOP=set("el la los las un una unos unas de del al a en y o e u que no si se me te lo le les nos su sus mi mis tu tus este esta estos estas ese esa eso esto aquel con por para sin sobre como cuando donde quien qué cómo dónde quién cuál cuánto pero más muy ya yo tú él ella usted nosotros ellos ellas ser estar haber tener ir hacer poder querer decir hay bien mal también".split())
pos={};stn={}
for i,w in enumerate(V):
    k=art(w['es']); 
    if ' ' in k: continue
    k=simplemma.lemmatize(k,lang='es').lower() if False else k
    pos.setdefault(k,i); stn.setdefault(k,w['station'])
lem={}
def L(t):
    if t not in lem: lem[t]=simplemma.lemmatize(t,lang='es').lower()
    return lem[t]
tok=re.compile(r"[a-záéíóúüñ]+",re.I)
cands=collections.defaultdict(list)   # target lemma -> [(len, es, en, maxstation_of_others)]
n=0
for line in open('spa-eng/spa.txt',encoding='utf-8'):
    p=line.rstrip('\n').split('\t')
    if len(p)<2: continue
    en,es=p[0],p[1]
    ts=tok.findall(es)
    if not 3<=len(ts)<=9 or badstem.search(es) or badstem.search(en): continue
    if any(t[0].isupper() for t in ts[1:]) or re.search(r'\d',es): continue
    ls=[L(t.lower()) for t in ts]
    keys=[]
    ok=True
    for t,l in zip(ts,ls):
        k=l if l in pos else (t.lower() if t.lower() in pos else None)
        if k is None and l not in STOP and t.lower() not in STOP: ok=False;break
        if k: keys.append(k)
    if not ok or not keys: continue
    for k in set(keys):
        others=[stn[x] for x in set(keys) if x!=k]
        cands[k].append((len(ts),es,en,max(others) if others else 0))
    n+=1
print('usable sentences',n,'targets with any',len(cands))
res={}
for w in V:
    k=art(w['es'])
    if k not in cands: continue
    s=w['station']
    slack={'A1':3,'A2':2,'B1':1,'B2':0}[w['band']]
    good=[c for c in cands[k] if c[3]<=s+slack]       # every other word is already known at this station
    good.sort(key=lambda c:(abs(c[0]-6),c[1]))
    if good: res[w['id']]=[{'es':c[1],'en':c[2]} for c in good[:2]]
print('words with a sentence',len(res),'of',len(V))
json.dump(res,open('sentences_tatoeba.json','w'),ensure_ascii=False)
