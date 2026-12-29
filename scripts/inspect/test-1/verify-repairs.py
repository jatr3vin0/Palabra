"""Run after collecting the combined static-build evidence."""
import json,csv
from pathlib import Path
base=Path('docs/test-evidence-1')
folder=base/'repairs'
def load(name):return json.loads((folder/(name+'.json')).read_text())
def read(name):return list(csv.DictReader(open(str(name)+'.tsv'),delimiter='\t'))
bank=json.load(open('src/quest/data/exams.json'))
data=load('scores')
assert not data['issues']
scores=data['scores']
assert len(scores)==len(set(s['tag'] for s in scores))==93
for s in scores:
 band,width,test=s['tag'].split('-',2)
 ex=bank[band]
 assert s['i']==ex['of']-1 and s['report'] and not s['mismatches']
 assert s['total']==s['expected']==sum(s['got'].values())
 assert s['result']==(test in ['full','pass'])
 if test=='pass':assert s['total']==ex['pass']
 if test=='below':assert s['total']==ex['pass']-1
 if test in ex['floors']:assert s['got'].get(test,0)==ex['floors'][test]-1
sessions=load('session')
assert len(sessions)==len({(r['width'],r['band']) for r in sessions})==15
for r in sessions:
 assert r['before']==r['restart'] and r['restart']['i']==1 and r['restart']['total']==1
 if r['band']=='A1':assert r['end']['report'] and r['end']['total']==47 and r['end']['got'].get('reading-item',0)==0
L=load('learning')
assert not L['base']['known'] and not L['three after lapse']['known'] and L['three spaced']['known']
for width in [393,741,360]:
 for n in ['post','prior','final']:assert (folder/f'{width}{n}0.jpg').is_file()
pictures=read(base/'pictures')
audio=read(folder/'audio')
art=read(folder/'artwork')
assert len(pictures)==3938 and len(set(p['sha256_premultiplied'] for p in pictures))==3938
assert len(art)==len(set(p['tile'] for p in art))==260
assert len(audio)==len(set(a['original'] for a in audio))==29
assert sum(a['status']=='OPEN' for a in audio)==27
for p in art:
 assert p['needed'] and p['asset']==pictures[int(p['tile'])-1]['cells']
 assert (folder/p['evidence'].split()[0]).is_file()
for a in audio:assert Path(a['original']).is_file()
print('Verified',len(scores),'scores,',len(sessions),'resumptions,',len(art),'pending pictures and',len(audio),'voice flags')
