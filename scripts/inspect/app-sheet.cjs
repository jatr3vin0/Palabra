// node scripts/inspect/app-sheet.cjs ../before-p docs/app/before-p [screen regexp or @changes]
// One scrollable film. Split only the thumbnail atlas to keep every file below 250 kB.
// Requires Python 3 + Pillow. No network, absolute paths or screenshot data in the captions.
const {execFileSync}=require('child_process')
execFileSync('python3',['-',
  ...process.argv.slice(2)],{stdio:['pipe','inherit','inherit'],input:String.raw`
import sys,json,html,re
from PIL import Image
from pathlib import Path
src,out=map(Path,sys.argv[1:3])
d=json.loads((src/'film.json').read_text())
frames=d['frames']
out.parent.mkdir(exist_ok=True,parents=True)
esc=html.escape
time=lambda n:f"{(n-d['t0'])/1000:.2f}"
cards=[]; pictures=[]; cuts=[]; overlaps=[]
for i,v in enumerate(d['voices']):
    end=v.get('end',v['at']+1000*v['duration'])
    if end-v['at']+120<v['duration']*1000: cuts.append((time(v['at']),v['text']))
    if i+1<len(d['voices']) and d['voices'][i+1]['at']<end-20: overlaps.append(time(v['at']))
for i,f in enumerate(frames):
    if len(sys.argv)>3:
        if sys.argv[3]=='@changes':
            if not f.get('near') and not (i+1<len(frames) and frames[i+1].get('near')): continue
        elif not re.search(sys.argv[3],f['screen']): continue
    t=f['at']; b=frames[i+1]['at'] if i+1<len(frames) else t+2000
    a=frames[i-1]['at'] if i else d['t0']
    sound=[e['name'] for e in d['sounds'] if t<=e['at']<b]
    lines=[]
    for v in d['voices']:
        end=v.get('end',v['at']+v['duration']*1000)
        if end>t and v['at']<b:
            lines.append(esc(v['text'])+f" <small>{v['duration']:.2f}s"+(' cut' if end-v['at']+120<v['duration']*1000 else '')+'</small>')
    taps=[time(e['at'])+' '+e['tap'] for e in f.get('events',[])]
    if f.get('tap'): taps.append(f['tap'].replace('👧','girl'))
    scene=f['screen']+(' · '+f['beat'] if f.get('beat') else '')
    label=f'<b>{time(t)}s · {esc(scene)}</b><em>{esc(" / ".join(taps)) or "—"}</em>'+(' · '.join(lines) or '—')+'<div>'+esc(', '.join(sound) or '—')+'</div>'
    pictures.append(src/f['file']);cards.append(label)
assert cards
land=Image.open(pictures[0]).width>500
w,h=(196,86) if land else (94,180)
body=['<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>'+esc(out.name)+'</title><style>body{background:#101831;color:#fff;font:14px system-ui;display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(212px,1fr))}article{background:#1b2a4a;padding:8px;border-radius:8px}i{display:block;margin:auto}b,em,div{display:block}em{color:#ffd56f}div,small{color:#93ddee}header{grid-column:1/-1}</style><header>'+esc(out.name)+' · time / scene · input · voice (clip length) · sounds until next frame</header>']
for n in range(0,len(cards),48):
    batch=pictures[n:n+48]
    atlas=Image.new('RGB',(w*6,h*((len(batch)+5)//6)))
    name=out.name+f'-{n//48:02d}.webp'
    for j,p in enumerate(batch):
        x=j%6*w;y=j//6*h
        with Image.open(p) as im: atlas.paste(im.resize((w,h),Image.Resampling.LANCZOS),(x,y))
        body.append(f'<article><i style="width:{w}px;height:{h}px;background:url({name}) -{x}px -{y}px"></i>{cards[n+j]}</article>')
    for q in (62,48,32,20):
        dest=out.parent/name;atlas.save(dest,quality=q)
        if dest.stat().st_size<250000:break
    assert dest.stat().st_size<250000
dest=out.with_suffix('.html')
page='\n'.join(body)
if len(page.encode())>=250000:
    import gzip,base64
    data=base64.b64encode(gzip.compress(''.join(body[1:]).encode(),mtime=0)).decode()
    page=body[0]+"""<script type=module>
const data=Uint8Array.from(atob('"""+data+"""'),c=>c.charCodeAt(0))
const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
document.body.insertAdjacentHTML('beforeend',await new Response(stream).text())
</script>"""
dest.write_text(page)
assert dest.stat().st_size<250000
print(len(cards),'frames,',len(d['voices']),'playbacks, overlaps',overlaps,'cuts',cuts)
`})
