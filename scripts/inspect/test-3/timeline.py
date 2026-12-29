"""Index unedited first impressions by elapsed time without modifying the originals."""
from pathlib import Path
import re
root=Path('docs/test-evidence-3/blind')
times={int(n):int(t) for n,t,_ in (r.split('\t',2) for r in (root/'timeline.tsv').read_text().splitlines())}
def elapsed(n):
    t=times[n]
    return f'{t//60000:02d}:{t//1000%60:02d}.{t%1000:03d}'
rows=['# Blind first play','', 'Linux WebKit, 375 × 667. Times correspond to screenshots. The [action log](timeline.tsv) includes individual tap and wait details. See [original notes](notes.md) for the listening limitation.','', '|Elapsed|Screenshots|First impression|','|---|---|---|']
for line in (root/'notes.md').read_text().splitlines():
    m=re.match(r'^(\d+)(?:–(\d+))? (.*)',line)
    if not m:continue
    a,b,txt=m.groups()
    lo,hi=int(a),int(b or a)
    images=' '.join(f'[{i:03d}]({i:03d}.jpg)' if i!=180 else 'Withheld' for i in range(lo,hi+1))
    interval=elapsed(lo)+('–'+elapsed(hi) if lo!=hi else '')
    rows.append(f'|{interval}|{images}|{txt.strip()}|')
(root/'index.md').write_text('\n'.join(rows)+'\n')
