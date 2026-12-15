import json,re,glob,unicodedata
def n(s): return re.sub(r'[^a-z ]','',s.lower().replace('to ','',1) if s.lower().startswith('to ') else s.lower()).strip()
def slug(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]+','_',s).strip('_')
rows=[l.split('\t') for l in open('mt.tsv',encoding='utf-8').read().split('\n')]
deny=set(open('deny1.txt').read().split())|set(open('deny2.txt').read().split())|set(open('deny3.txt').read().split())|set(open('deny4.txt').read().split())
picks=set(open('picks3.txt').read().split())
fix={}
for f in ['fix1.txt','over2.txt','fix3.txt']:
    for l in open(f,encoding='utf-8').read().split('\n'):
        p=l.split('|')
        if len(p)>=3: fix[p[0]]=(p[1],p[2])
man={}
for f in sorted(glob.glob('en/c0*.txt')):
    for l in open(f,encoding='utf-8').read().split('\n'):
        p=l.split('|')
        if len(p)>=3: man[p[0]]=(p[1],p[2])
app=json.load(open('app_words.json')); road=json.load(open('/home/user/palabra/docs/road-game-pack/words-1000.json'))
NOUNISH={'mujer','placer','taller','cáncer','alcázar','mar','lugar','azúcar','color','dolor','amor','error','valor','calor','favor','honor','humor','terror','vapor','motor','sabor','olor','rumor','tractor'}
def clean_en(es,en):
    en=en.strip().strip('♪ ').strip()
    en=re.sub(r'^(to )?','',en) if False else en
    en=en[0].lower()+en[1:] if en and not en.startswith('I ') and not en.isupper() else en
    if re.match(r'^to \w+ing$',en) or (re.search(r'(ar|er|ir|ír)$',es) and es not in NOUNISH|{'azúcar','súper','radar'} and re.match(r'^(to )?\w+ing$',en)):
        b=re.sub(r'^to ','',en)[:-3]
        if re.search(r'(mm|nn|pp|tt|gg|bb|dd)$',b): b=b[:-1]
        if re.search(r'(at|iv|ov)$',b): b+='e'
        en='to '+b
    if re.search(r'(ar|er|ir|ír)$',es) and es not in NOUNISH|{'azúcar','súper','radar'} and not en.startswith('to ') and not en.startswith('not '): en='to '+en
    return en
out=[];seen=set();ids=set()
def add(es,en,topic,src,extra=None,draft=False):
    k=es.lower()
    if k in seen: return
    seen.add(k); i0=slug(es); i1=i0; j=2
    while i1 in ids: i1=f'{i0}_{j}'; j+=1
    ids.add(i1); d={'id':i1,'es':es,'en':en,'topic':topic,'src':src}
    if extra: d.update(extra)
    if draft: d['draft']=True
    out.append(d)
for w in app: add(w['es'],w['en'],w.get('cat') or '', 'app',{'emoji':w.get('emoji',''),'u':w.get('u','')})
for w in road: add(w['es'],w['en'],'', 'road',{'emoji':w.get('emoji','')})
for es,(en,t) in man.items():
    if es not in deny: add(es,en,t,'manual')
cnt={'acc':0,'rev':0,'pick':0,'fill':0}
idx=json.load(open('idx.json')); revset=set(idx['rev']); nhset=set(idx['nh'])
fillq=[]
for i,r in enumerate(rows):
    es,mt,h=r[1],r[2],r[3]
    if es in deny or es.lower() in seen: continue
    if es in fix: add(es,fix[es][0],fix[es][1],'fix'); cnt['rev']+=1; continue
    if i<700:
        if h and (n(mt)==n(h) or n(mt) in n(h) or n(h) in n(mt)): add(es,clean_en(es,mt),'', 'mt+arasaac'); cnt['acc']+=1
        continue
    if i in revset:
        en=h if h and len(h.split())<=3 and h.islower() else mt
        add(es,clean_en(es,en),'', 'arasaac',draft=True); cnt['rev']+=1
    elif h and (n(mt)==n(h) or n(mt) in n(h) or n(h) in n(mt)):
        add(es,clean_en(es,mt),'', 'mt+arasaac'); cnt['acc']+=1
    elif i in nhset:
        if es in picks: add(es,clean_en(es,mt),'', 'mt',draft=True); cnt['pick']+=1
        elif not (mt[:1].isupper() or n(mt)==n(es) or len(mt)>26 or re.search(r'(mente|ción|ísimo|dad)$',es)): fillq.append((es,mt))
print(len(out),cnt,'fill pool',len(fillq))
for es,mt in fillq:
    if len(out)>=5000: break
    add(es,clean_en(es,mt),'', 'mt',draft=True); cnt['fill']+=1
print('final',len(out),cnt)
json.dump(out,open('vocab5000.json','w'),ensure_ascii=False,indent=0)
