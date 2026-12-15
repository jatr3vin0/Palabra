import re,glob,json
def n(s): return re.sub(r'[^a-z ]','',s.lower().replace('to ','',1) if s.lower().startswith('to ') else s.lower()).strip()
rows=[l.split('\t') for l in open('mt.tsv',encoding='utf-8').read().split('\n')]
deny=set(open('deny1.txt').read().split())
fix={l.split('|')[0]:l for l in open('fix1.txt').read().split('\n') if l}
man={}
for f in sorted(glob.glob('en/c0*.txt')):
    for l in open(f,encoding='utf-8').read().split('\n'):
        if l.count('|')>=2: man[l.split('|')[0]]=l
acc=[];rev=[];nh=[]
for i,r in enumerate(rows):
    es,mt,h=r[1],r[2],r[3]
    if es in deny: continue
    if i<700:
        if es in fix: acc.append(es)
        elif h and (n(mt)==n(h) or n(mt) in n(h) or n(h) in n(mt)): acc.append(es)
        continue
    if h and (n(mt)==n(h) or n(mt) in n(h) or n(h) in n(mt)): acc.append(es)
    elif h: rev.append(i)
    else: nh.append(i)
print('manual',len(man),'accepted',len(acc),'review',len(rev),'nohint',len(nh))
json.dump({'rev':rev,'nh':nh},open('idx.json','w'))
