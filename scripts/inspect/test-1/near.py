import numpy as np,json,csv
from PIL import Image
from pathlib import Path
from scipy.spatial.distance import pdist,squareform
L=Path(__file__).parent/'local'
R=json.load(open(L/'key.json'))
def thumb(h):
 im=Image.open(L/(h+'.png')).resize((16,16))
 bg=Image.new('RGB',im.size,'#fff6dc');bg.paste(im,(0,0),im)
 return np.asarray(bg).flatten()
dist=squareform(pdist([thumb(k) for k,_ in R]))/(768**.5)
pairs=sorted((round(dist[i,j],2),i+1,j+1,R[i][1][0]['id'],R[j][1][0]['id']) for i,j in zip(*np.where(np.triu(dist<20,1))))
json.dump(pairs,open(L/'pairs.json','w'),ensure_ascii=False,default=int)
print(len(pairs),pairs[:15])
