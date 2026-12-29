import csv,json,collections
from pathlib import Path
import numpy as np
from PIL import Image
E=Path('docs/test-evidence-1')
L=Path(__file__).parent/'local'
def read(n):return list(csv.DictReader(open(E/(n+'.tsv')),delimiter='\t'))
w=json.load(open(L/'words.json'))
pic={r['ids']:r for r in read('pictures')}
t=read('train')
route={r['id']:r for r in read('routes')}
r=[]
for x in w:
 if x['es']==x['en']:
  r.append([x['id'],x['es'],int(bool(x['emoji'])),int(any(x['id'] in s['IDs'].split('/') for s in t)),route.get(x['id'],{}).get('examKey','')])
with open(E/'identical.tsv','w') as f:
 for row in [['id','text','pictured','train','unpicturedExamKey']]+r:print(*row,sep='\t',file=f)
print(len(r),sum(not z[2] for z in r),[z[1] for z in r if z[3] and not z[2]])
q=read('questions')
def brightness(k):
 im=Image.open(L/(pic[k]['sha256_premultiplied']+'.png')).resize((42,42))
 bg=Image.new('RGB',im.size,'#f1f4ff');bg.paste(im,(0,0),im)
 a=np.array(bg).astype(float)
 return np.mean(a),np.mean(np.ptp(a,axis=2))
out=[]
for x in q:
 if x['type']!='hear-act':continue
 b=np.array([brightness(k) for k in x['ids'].split(' / ')])
 idx=int(x['filePosition'])-1
 out.append([x['id'],*map(int,[np.argmax(b[:,0])==idx,np.argmin(b[:,0])==idx,np.argmax(b[:,1])==idx,np.argmin(b[:,1])==idx])])
with open(E/'color.tsv','w') as f:
 for row in [['question','brightest','darkest','mostColor','leastColor']]+out:print(*row,sep='\t',file=f)
print(np.array([r[1:] for r in out]).sum(axis=0))
