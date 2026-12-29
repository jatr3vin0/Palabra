"""Inspect existing raster samples. Percentile bounds are diagnostics, not WCAG conformance."""
from PIL import Image
from pathlib import Path
import json
def score(rgb):
    parts=[v/255 for v in rgb]
    l=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in parts]
    return .2126*l[0]+.7152*l[1]+.0722*l[2]
def report(file,rect):
    im=Image.open(Path('scripts/inspect/test-3/.work/screens')/(file+'.jpg')).convert('RGB')
    left,top,right,bottom=rect
    sample=sorted(score(im.getpixel((x,y))) for x in range(left,right) for y in range(top,bottom))
    lum=lambda i:sample[int(i*len(sample))]
    return dict(file=file,pixelBox=rect,contrast95to05=round((lum(.95)+.05)/(lum(.05)+.05),2))
rows=[report(f,rect) for f,rect in [('Sp-settings',(235,400,310,411)),('Sp-options',(235,400,310,411)),('Sp-reopen',(235,400,310,411)),('Sl-settings',(549,144,604,159)),('Sl-reopen',(548,254,604,267)),('Sp-settings',(274,175,340,189)),('Sp-reopen',(18,392,172,399))]]
Path('docs/test-evidence-3/contrast.json').write_text(json.dumps(rows,indent=1)+'\n')
print([x['contrast95to05'] for x in rows])
