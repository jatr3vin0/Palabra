"""Reconcile the evidence against raw source and local crops, independent of grade-entry code."""
import csv,json,collections,re,hashlib
from pathlib import Path
from PIL import Image
L=Path(__file__).parent/'local'
E=Path('docs/test-evidence-1')
def T(n):return list(csv.DictReader(open(E/(n+'.tsv')),delimiter='\t'))
def J(n):return json.load(open(E/(n+'.json')))
W=T('bank')
P=T('pictures')
B=(E/'blind.txt').read_text().split()
assert len(W)==len(set(w['id'] for w in W))==5000
assert len(P)==len(set(w['cells'] for w in P))==len(set(w['sha256_premultiplied'] for w in P))==len(B)==3938
for i,r in enumerate(P):
 h=r['sha256_premultiplied']
 assert hashlib.sha256(Image.open(L/(h+'.png')).convert('RGBa').tobytes()).hexdigest()==h
 assert r['blind']==B[i] and int(r['tile'])==i+1
 assert r['grade']=='A' or r['concern_or_replacement']
 assert r['grade'] not in ['C','D'] or len(r['concern_or_replacement'].split())>=3
for k in (90,58):
 assert all((L/f'{k}-{i}.png').exists() for i in range(1,159))
assert len(set(r['visualGroup'] for r in P))==3487
assert all(r['blockedByClash']=='1' for r in T('pairs') if float(r['rms'])<1)
a=collections.Counter(r['grade'] for r in P)
g=collections.Counter(r['worstInGroup'] for r in P if r['tile']==r['visualGroup'])
q=T('questions')
heard={x['text'] for x in T('listening')}
assert len(q)==211 and not [r for r in q if r['prompt'].replace('___','…') not in heard]
assert len(set(r['clip'] for r in T('listening')))==338
assert len(set(r['category'] for r in T('listening') if int(r['batch'])<3))==33
assert all((L/(r['id'].replace('-',f'-{w}-full-')+'.jpg')).exists() for w in [393,741] for r in q)
assert len(J('scores')['scores'])==60 and not J('scores')['issues']
exams=json.load(open('src/quest/data/exams.json'))
for s in J('scores')['scores']:
 b,w,k=s['tag'].split('-',2)
 e=exams[b]
 assert not s['mismatches'] and s['expected']==s['total']
 assert s['result']==(s['total']>=e['pass'] and all(s['got'].get(t,0)>=v for t,v in e['floors'].items()))==(k in ('pass','full'))
assert len(J('session'))==10 and all(s['before']['i']==1 and s['restart']['i']==0 for s in J('session'))
assert all(s['end']['total']==47 and not s['end']['got'].get('reading-item') for s in J('reading'))
assert len(T('sentences'))==9470 and len(T('train'))==322 and len(T('gloss-conflicts'))==23
assert len(T('credit'))==45 and all(''.join(x[k] for k in ['noSentence','miss','hint','clean','repeat'])=='00011' for x in T('credit'))
assert sum(1 for x in T('routes') if x['control']==x['trainCandidate']==x['examKey']=='0')==941
for v in J('followup'):
 assert v['linked']==v['charges']==45 and not v['changed'] and not v['mismatched']
 assert v['collisions']==['A1-3','A1-45','A1-46'] and v['aliases']==['la fuente','perdón','pueblo']
print(a,g,len(q),collections.Counter(x['type'] for x in q),'reconciled')
# Independent expanded triage of articles, plural candidates, infinitives and early stage allocation.
morph=collections.Counter()
for w in W:
 es,en=w['es'],w['en']
 if re.match(r'^(los|las|el|la) ',es):morph['article']+=1
 if re.match(r'^(las|los) ',es):morph['plural article']+=1
 if re.match('to ',en):
  morph['to gloss']+=1
  assert re.search(r'(?:ar|er|ir|ír)(?:se)?(?: |$)',es) or es=='al'
 if w['unitBand'] in ['B2','C1','C2'] and int(w['station'])<=4:morph['advanced start']+=1
 if w['parts'].replace('-','').replace(' ','')!=''.join(re.findall('[^\\W\\d_]+',es.lower())):morph['piece mismatch']+=1
print(morph)
