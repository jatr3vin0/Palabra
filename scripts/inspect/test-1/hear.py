import json,csv,sys,subprocess
from pathlib import Path
L=Path(__file__).parent/'local'
E=Path('docs/test-evidence-1')
W=json.load(open(L/'words.json'))
clips={k:v for c in json.load(open("public/voice-clips/manifest.json"))["clips"].values() for k,v in c.items()}
clips.update(json.load(open('public/voice-clips/manifest.json'))['clips']['narrator'])
if len(sys.argv)>1:
 for r in csv.DictReader(open(E/'listening.tsv'),delimiter='\t'):
  if r['batch']==sys.argv[1]:
   sys.stdout.buffer.write(subprocess.check_output(['ffmpeg','-loglevel','error','-i','public/voice-clips/'+r['clip'],'-ar','16000','-ac','1','-f','s16le','-']))
   sys.stdout.buffer.write(bytes(10000))
 exit()
out=[]
for i,c in enumerate(sorted(set(w['cat'] for w in W))):
 w=max([w for w in W if w['cat']==c],key=lambda w:len(w['es'])+sum(2 for x in w['es'] if x in 'áéíóúüñr'))
 out.append([i//11,c or 'unset',w['band'],w['st'],w['id'],w['es'],w['clip']])
for i,s in enumerate(sorted(set(w['st'] for w in W))):
 w=next(x for x in W if x['st']==s and x.get('s') and len(x['s']['es'])>24) if any(x['st']==s and x.get('s') and len(x['s']['es'])>24 for x in W) else next(x for x in W if x['st']==s)
 out.append([3+i//7,w['cat'],w['band'],s,w['id'],w.get('s',w)['es'],w.get('exampleClip',w['clip'])])
for i,k in enumerate('sal nada llama vino banco sobre papa papá pero perro carro caro vergüenza pingüino ferrocarril alrededor izquierda derecha refrigerador murciélago miércoles sílaba héroe moisés hércules'.split()):
 if k in clips:out.append([9+i//13,'contrast','-','-',k,k,clips[k]])
for x in csv.DictReader(open(E/'questions.tsv'),delimiter='\t'):
 if x['id'] in 'A0-31 A0-37 A1-19 A1-45 A1-46 A2-28 B1-6 B2-6 B2-30 B2-31'.split() and x['prompt'] in clips:out.append([11+int(x['id'][0]=='B'),'exam','-','-',x['id'],x['prompt'],clips[x['prompt']]])
for w in [next(w for w in W if w['band']=='C1')]+[w for w in W if w['es'] in ['derecha','hecha','leche','noche','mucha','coche','ocho','flecha','techo','héroe','principalmente','dicho','mucho','hecho','escucha','derecho','pecho','cosecha']]:out.append([13,w['cat'],w['band'],w['st'],w['id'],w['es'],w['clip']])
with open(E/'listening.tsv','w') as f:
 print('batch','category','band','station','ref','text','clip',sep='\t',file=f)
 for r in out:print(*r,sep='\t',file=f)
import re
with open(E/'listening.tsv','a') as f:
 heard={r[-1] for r in out}
 def add(b,id,x):
  if x in clips and clips[x] not in heard:
   print(b,'followup','-','-',id,x,clips[x],sep='\t',file=f)
   heard.add(clips[x])
 for i,w in enumerate([x for x in W if re.search('cha$|^catorce$',x['es'])]):add(14+i//13,w['id'],w['es'])
 for i,x in enumerate([x for x in clips if re.search(r'\bcatorce\b|^Él hizo',x,re.I)]):add(16+i//9,'contrast',x)
 for i,x in enumerate([x for x in csv.DictReader(open(E/'questions.tsv'),delimiter='\t') if x['type']=='verse-complete']):add(25+i//4,x['id'],x['prompt'])
with open(E/'listening.tsv','a') as f:
 for i,x in enumerate(csv.DictReader(open(E/'questions.tsv'),delimiter='\t')):
  add(30+i//12,x['id'],x['prompt'].replace('___','…'))
