import json,sys,time
from transformers import MarianMTModel, MarianTokenizer
tok=MarianTokenizer.from_pretrained('Helsinki-NLP/opus-mt-es-en'); m=MarianMTModel.from_pretrained('Helsinki-NLP/opus-mt-es-en').eval()
rows=[l.rstrip('\n').split('\t') for l in open('pool.txt',encoding='utf-8')][1500:]
cand={c['es']:c for c in json.load(open('candidates_big.json'))}
out=[];t=time.time()
for i in range(0,len(rows),64):
    b=rows[i:i+64]
    x=tok([r[1] for r in b],return_tensors='pt',padding=True)
    y=m.generate(**x,num_beams=4,max_new_tokens=12)
    tr=tok.batch_decode(y,skip_special_tokens=True)
    for r,e in zip(b,tr):
        h=(cand[r[1]]['en_hint'] or [''])[0]
        out.append(f"{r[0]}\t{r[1]}\t{e.strip().rstrip('.')}\t{h}\t{r[2]}")
    if i%640==0: print(i,round(time.time()-t),flush=True)
open('mt.tsv','w',encoding='utf-8').write('\n'.join(out))
