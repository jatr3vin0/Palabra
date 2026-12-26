#!/usr/bin/env python3
"""Builds the game's sounds from scripts/sfx/sounds.txt (see docs/SOUNDS.md).
  python build.py <folder with the clones> [names,to,do]   -> public/sfx/sounds.bin (all takes one after the other, mp3) + src/quest/data/sfx.json
The clones (git clone --filter=blob:none --depth 1 --no-checkout): sgossner/VCSL, facebookincubator/Meta-open-sound, Robj1925/free-sfx-library. Only the files that are needed are fetched.
Every take: mono, silence in front cut off, its loudest tenth of a second at the same level as all the others (+ the dB of the list), faded out, 64 kbit."""
import sys,os,re,subprocess,json,io
import numpy as np, soundfile as sf
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D=os.path.abspath(sys.argv[1]); only=set(sys.argv[2].split(',')) if len(sys.argv)>2 else None
REPO={'K':('free-sfx-library','sounds/lavender-cc0-sounds/'),'S':('free-sfx-library','sounds/sfx-kit/'),'V':('VCSL',''),'O':('Meta-open-sound','corpora/oculus-audio-pack/ogg/')}
tree={}
for r in {r for r,_ in REPO.values()}: tree[r]=subprocess.run(['git','-c','core.quotepath=false','-C',f'{D}/{r}','ls-tree','-r','--name-only','HEAD'],capture_output=True,text=True,check=True).stdout.split('\n')
base=lambda p: re.sub(r'\.(wav|ogg|flac|mp3)$','',p.split('/')[-1])
idx={}
for k,(r,pre) in REPO.items():
    t={}
    for p in tree[r]:
        if p.startswith(pre) and re.search(r'\.(wav|ogg|flac|mp3)$',p) and (k!='K' or 'kenney' in p or 'sci-fi' in p): t.setdefault(base(p),p)
    idx[k]=t
rows=[];bad=[]
for l in open(f'{ROOT}/scripts/sfx/sounds.txt',encoding='utf8'):
    l=l.strip()
    if not l or l[0]=='#': continue
    name,sec,db,src=[x.strip() for x in l.split('|')]; takes=[]
    for m in re.finditer(r'([KVSO]):(\S+)(?: x(\d+))?',src):
        k,n,x=m.groups(); note=None
        if '=' in n: n,note=n.split('='); note=int(note)
        t=idx[k]; hit=[n] if n in t else sorted(q for q in t if q.startswith(n+'_') or q.startswith(n+'-'))
        hit=hit[:int(x) if x else 1]
        if len(hit)<(int(x) if x else 1): bad.append(f'{name}: {k}:{n} found {len(hit)}')
        takes+=[(REPO[k][0],t[h],note) for h in hit]
    rows.append((name,float(sec),float(db),takes))
if bad: print('NOT FOUND',*bad,sep='\n  '); sys.exit(1)
need={}
for _,_,_,T in rows:
    for r,p,_ in T:
        if not os.path.exists(f'{D}/{r}/{p}'): need.setdefault(r,set()).add(p)
for r,ps in need.items():
    ps=sorted(ps); print('fetching',len(ps),'from',r,flush=True)
    for i in range(0,len(ps),40): subprocess.run(['git','-C',f'{D}/{r}','checkout','HEAD','--',*ps[i:i+40]],check=True)
SR=32000; out=[]; blob=b''; table={}; src=[]
for name,sec,db,T in rows:
    if only and name not in only: continue
    table[name]=[]
    for r,p,note in T:
        raw=subprocess.run(['ffmpeg','-nostdin','-v','error','-i',f'{D}/{r}/{p}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
        a=np.frombuffer(raw,np.float32).copy(); pk=np.abs(a).max(); on=np.argmax(np.abs(a)>pk*0.04); a=a[max(0,on-int(.002*SR)):]; a=a[:int(sec*SR)]
        # the end: what is quieter than -46 dB is not heard any more
        w=int(.02*SR); e=np.sqrt(np.convolve(a*a,np.ones(w)/w,'same')); last=np.nonzero(e>e.max()*0.005)[0]; a=a[:last[-1]+w] if len(last) else a
        f=min(len(a)//3,int(.12*SR)); a[-f:]*=np.linspace(1,0,f)**1.5
        w=min(len(a),int(.1*SR)); loud=np.sqrt(np.convolve(a*a,np.ones(w)/w,'valid').max()); g=10**((-20+db)/20)/loud; pk=np.abs(a).max()*g; limited=pk>.89; g*=min(1,.89/pk); a*=g
        b=subprocess.run(['ffmpeg','-nostdin','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-id3v2_version','0','-f','mp3','-'],input=a.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
        table[name].append([len(blob),len(b)]+([note] if note else [])); blob+=b; src.append((name,len(a)/SR,20*np.log10(np.sqrt(np.convolve(a*a,np.ones(w)/w,'valid').max())),limited,p))
if only:
    for s in src: print(s)
    sys.exit()
os.makedirs(f'{ROOT}/public/sfx',exist_ok=True); open(f'{ROOT}/public/sfx/sounds.bin','wb').write(blob)
open(f'{ROOT}/src/quest/data/sfx.json','w').write('{\n'+',\n'.join(f' {json.dumps(k)}: {json.dumps(v,separators=(",",":"))}' for k,v in table.items())+'\n}\n')
json.dump(src,open(f'{D}/built.json','w'),default=float)
print(len(table),'sounds',len(src),'takes',round(sum(s[1] for s in src)),'seconds',round(len(blob)/1e6,2),'MB; made quieter by their own peaks:',[s[0] for s in src if s[3]])
