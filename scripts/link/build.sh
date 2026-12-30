#!/usr/bin/env bash
# The phone link (see README.md): the real game from the first road + the tester, in /home/user/lk.  PATHS=<checkout of path-doors> bash scripts/link/build.sh [folder]
set -e; cd "$(dirname "$0")/../.."; export WORK=${WORK:-/tmp/palabra-link}; D=${1:-/home/user/lk}; : "${PATHS:?the folder of the path-doors checkout}"; mkdir -p "$WORK/v40"; rm -rf "$D" "$WORK/site"
bun scripts/link/voice-order.ts > /dev/null
# small copies of the voices (40 kbit), made again when the recording is newer
python3 - <<'P' | xargs -r -P 3 -n 40 bash -c 'for f in "$@"; do mkdir -p "$WORK/v40/$(dirname "$f")"; ffmpeg -nostdin -v error -y -i "public/voice-clips/$f" -ac 1 -ar 24000 -c:a libmp3lame -b:a 40k -write_xing 0 -id3v2_version 0 "$WORK/v40/$f"; done' _
import json,os
for b in json.load(open('public/voice-clips/manifest.json'))['clips'].values():
    for f in b.values():
        c=os.environ['WORK']+'/v40/'+f
        if not os.path.exists(c) or os.path.getmtime(c)<os.path.getmtime('public/voice-clips/'+f): print(f)
P
bunx vite build -c vite.quest.config.ts --base=./ --outDir "$WORK/site" > "$WORK/site.log" 2>&1 || { tail "$WORK/site.log"; exit 1; }
mkdir -p $D/assets $D/v; cp $WORK/site/assets/quest-*.js $WORK/site/assets/quest-*.css $WORK/site/assets/road.gen-*.js $D/assets/; cp public/favicon.png $D/ 2>/dev/null || cp dist-preview/favicon.png $D/
mkdir -p $D/icons; cp public/icons/icon-192.png $D/icons/; sed -i 's#"/icons/icon-192.png"#"icons/icon-192.png"#g' $D/assets/quest-*.js # the sign "one moment" of a slow line
cp -r public/pictos public/hero public/sfx public/music $D/; rm -f $D/hero/stage-*.webp
python3 - $D <<'P'
import json,re,os,sys,glob
S=os.environ['WORK'];D=sys.argv[1]+'/';C='public/voice-clips/'
m=json.load(open(C+'manifest.json'))['clips'];rank=json.load(open(S+'/ranks.json'))
live={t for t in rank}
rows=[(rank.get(t,99) if v=='narrator' else 75,v,t,f) for v,b in m.items() for t,f in b.items()]
print('narrator lines the game never says, left out:',sum(r[0]==99 for r in rows));rows=[r for r in rows if r[0]<99]
rows.sort(key=lambda r:r[0]);packs=[];pr=[];buf=b'';idx=[];LIM=1_300_000;last=0
for rk,v,t,f in rows:
    b=open(S+'/v40/'+f,'rb').read()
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
python3 scripts/link/packs.py $D
find $D -type f | wc -l; du -sh $D; du -sh $D/*
