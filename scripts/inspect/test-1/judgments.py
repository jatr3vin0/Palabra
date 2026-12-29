import csv,re,json,collections
from pathlib import Path
E=Path('docs/test-evidence-1')
def read(n):return list(csv.DictReader(open(E/(n+'.tsv')),delimiter='\t'))
def write(n,rows):
 with open(E/(n+'.tsv'),'w') as f:
  for r in rows:print(*r,sep='\t',file=f)
# 1-based positions in the exact candidate list on the pinned revision.
t=read('train')
m={'bajo':('under',[7]),'cuenta':('count!',[36]),'tira':('roll!',[41]),'juego':('I play',[49]),'lleva':('has been',[59]),'tiempo':('time',[59,134,158]),'desayuno':('I have breakfast',[66]),'compra':('buys',[100]),'toca':('plays an instrument',[111,112]),'pago':('I pay',[123]),'suelta':('loose',[126]),'como':('like',[130,190]),'marca':('dial!',[135]),'recibo':('I receive',[160]),'cocina':('cooks',[173,207]),'entre':('enter, subjunctive',[185]),'rico':('delicious',[196]),'prueba':('taste!',[202]),'lanza':('throws, shoots out',[209,243]),'vivo':('alive',[223]),'suelo':('I usually',[232]),'paga':('pay!',[258]),'este':('this',[i for i,x in enumerate(t,1) if re.search(r'\beste\b',x['line'],re.I)])}
rows=[['index','line','word','assigned','needed','appearances','lineArt']]
for k,(sense,nums) in m.items():
 for i in nums:
  r=t[i-1];label=r['words'].split(k+'=')[1].split(' / ')[0]
  rows.append([i,r['line'],k,label,sense,r['appearances'],r['observedArt']])
write('train-conflicts',rows)
print(len(rows)-1,len(set(r[1] for r in rows[1:])),len(set(r[1] for r in rows[1:] if int(r[5]))))
gloss=[]
for r in read('senses'):
 if not r['liveID']:continue
 s,w,e=r['line'],r['chunk'].lower(),r['English']
 meaning=''
 if 'swim' in e and 'mantarraya' not in s:meaning='nothing / not at all'
 elif 'go out' in e and 'sopa' in s:meaning='more salt'
 elif 'no be' in e or (e=='be' and 'Sé que' in s):meaning='I do not know' if 'no' in e else 'I know'
 elif 'itself call' in e:meaning='is called'
 elif 'the room' in e and 'abril' in s:meaning='the fourth'
 elif "welcome" in e:meaning='no use (no sirve de nada)'
 elif e.startswith('over') and r['liveID'] in ['peinado','vampiro','ballet','duda']:meaning='about'
 if meaning:gloss.append([r['liveID'],s,r['chunk'],e,r['linkedID'],meaning])
write('gloss-conflicts',[['liveIDs','line','part','gloss','assignedID','needed']]+gloss)
print(len(gloss),len(set(r[1] for r in gloss)),len(set(r[1] for r in gloss)&set(r[1] for r in rows)))
print('live missing',len(set(r['es'] for r in read('sentences') if r['liveIDsBySpanish'] and 'glossGap' in r['triage'])))
print('eligible missed',sum(int(r['appearances'])==0 for r in t))
print('exam nonliteral',collections.Counter(r['id'].split('-')[0] for r in read('questions') if not r['literalMatches'] and r['type']=='hear-choose'))
print([r['id'] for r in read('questions') if r['type']=='hear-choose' and '/' in r['literalMatches']])
