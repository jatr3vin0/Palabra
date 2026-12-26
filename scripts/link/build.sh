# phone link, round 17: the real game from the first road + the tester. Voices in small packs, first roads first.
. /tmp/claude-0/s/231072096503/scratchpad/pe.sh; cd $S/gr; D=/home/user/lk; rm -rf $D $S/dpv; bun $S/st.ts >/dev/null
bunx vite build -c vite.quest.config.ts --base=./ --outDir $S/dpv > $S/dpv.o 2>&1 || { tail $S/dpv.o; exit 1; }
mkdir -p $D/assets $D/v; cp $S/dpv/assets/quest-*.js $S/dpv/assets/quest-*.css $S/dpv/assets/road.gen-*.js $D/assets/; cp public/favicon.png $D/ 2>/dev/null || cp dist-preview/favicon.png $D/
cp -r public/pictos public/hero $D/; rm -f $D/hero/stage-*.webp
python3 - $D <<'P'
import json,re,os,sys,glob
S=os.environ['S'];D=sys.argv[1]+'/';C='public/voice-clips/'
m=json.load(open(C+'manifest.json'))['clips'];rank=json.load(open(S+'/ranks.json'))
live={t for t in rank}
rows=[(rank.get(t,99) if v=='narrator' else 75,v,t,f) for v,b in m.items() for t,f in b.items()]
print('narrator lines the game never says, left out:',sum(r[0]==99 for r in rows));rows=[r for r in rows if r[0]<99]
rows.sort(key=lambda r:r[0]);packs=[];pr=[];buf=b'';idx=[];LIM=1_000_000;last=0
for rk,v,t,f in rows:
    b=open(S+'/v32/'+f,'rb').read()
    if buf and (len(buf)+len(b)>LIM or rk!=last and len(buf)>LIM*.6): packs.append(buf);buf=b''
    if not buf: pr.append(rk)
    idx.append([t,len(packs),len(b)]+([v] if v!='narrator' else []));buf+=b;last=rk
packs.append(buf);assert len(pr)==len(packs)
for n,b in enumerate(packs): open(D+f'v/{n:02d}.mp3','wb').write(b)
open(D+'voices.json','w').write(json.dumps({'rank':pr,'clips':idx},ensure_ascii=False,separators=(',',':')))
print(len(idx),'clips',len(packs),'packs',round(sum(map(len,packs))/1e6,1),'MB; needed for roads 1-2:',sum(r<=2 for r in pr),'packs');assert len(packs)<100
js=os.path.basename(glob.glob(D+'assets/quest-*.js')[0]);css=os.path.basename(glob.glob(D+'assets/*.css')[0])
h=open('scripts/link/link.html').read().replace('@@JS',js).replace('@@CSS',css)
N=json.load(open('scripts/link/names.json'));h=h.replace('@@NM',json.dumps(N['NM'],ensure_ascii=False)).replace('@@IDS',json.dumps(N['IDS']))
open(D+'index.html','w').write(h)
P
python3 scripts/link/packs.py $D || exit 1
find $D -type f | wc -l; du -sh $D; du -sh $D/*
