"""Verify local links, timing, image integrity and scope in the report-only branch."""
import subprocess,re,json
from pathlib import Path
from PIL import Image
base='cb5114313fc8811db2dae185b7e0b58c53b890fd'
out=Path('docs/test-evidence-3')
for p in subprocess.check_output(['git','diff','--name-only',base],text=True).splitlines():
    assert p=='docs/TEST-REPORT-3.md' or p.startswith(('docs/test-evidence-3/','scripts/inspect/test-3/')),p
for file in [Path('docs/TEST-REPORT-3.md'),out/'blind/index.md']:
    content=file.read_text()
    anchors={re.sub(r'[^\w -]','',title.lower()).replace(' ','-') for title in re.findall(r'^#+ (.+)$',content,re.M)}
    links=re.findall(r'\]\(([^)]+)\)',content)
    for link in links:
        if link.startswith('#'):assert link[1:] in anchors,link
        else:assert (file.parent/link).is_file(),link
    print(file,len(links),'links')
times=[int(row.split('\t')[1]) for row in (out/'blind/timeline.tsv').read_text().splitlines()]
assert len(times)==214 and times==sorted(times) and times[-1]>=900000
assert all((out/('blind/%03d.jpg'%i)).exists()==(i!=180)for i in range(1,215))
for p in out.rglob('*.jpg'):
    with Image.open(p) as im:im.verify()
for p in out.rglob('*.json'):json.loads(p.read_text())
print(len(list(out.rglob('*.jpg'))),'images',len(list(out.rglob('*.json'))),'JSON')
for start in range(1,41,5):
    paths=json.loads((out/f'paths-{start:02d}.json').read_text())
    assert len(paths)==10 and all(p['result']['end']=='win'for p in paths)
    camps=json.loads((out/f'camp-{start:02d}.json').read_text())
    assert len(camps)==10
    for c in camps:
        n=c['camp']['n']
        assert c['reload'] and c['start']==[n,1] and c['reenter']==[n,0]
print('Scope, images, blind timing, 80 road exits and 80 reload comparisons verified.')
