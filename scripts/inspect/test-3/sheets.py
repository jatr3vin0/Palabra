"""Make contact sheets from actual viewport screenshots. Run from repository root."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys,json
root=Path('scripts/inspect/test-3/.work')
out=Path('docs/test-evidence-3')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
def sheet(group,frames,cols,x,y):
    im=Image.new('RGB',(cols*x,(y+23)*((len(frames)+cols-1)//cols)),'#141d31')
    draw=ImageDraw.Draw(im)
    for i,(file,label) in enumerate(frames):
        a=Image.open(file)
        a.thumbnail((x-3,y),Image.Resampling.LANCZOS)
        u,v=i%cols*x,i//cols*(y+23)
        im.paste(a,(u+(x-a.width)//2,v))
        draw.text((u+3,v+y+1),label,fill='#fdd991',font=font)
    im.save(out/(group+'.jpg'),quality=87,optimize=True)
    im.thumbnail((1400,1240))
    im.save(root/(group+'.jpg'),quality=88)
def roads(i):
    traces=[]
    for o in 'pl':
        frames=[]
        for n in range(i,i+5):
            code=f'{n:02}{o}'
            log=json.loads((root/'roads'/(code+'.json')).read_text())
            r=log['result']
            traces.append(log)
            for f in sorted(log['frames'],key=lambda f:(not f['key'].startswith('road'),f['key'])):
                frames.append((root/'roads'/f['file'],code+' '+f['key']+' '+str(round(f['F']/20,1))+'s'))
            if r['end']!='win': frames.append((root/'roads'/(code+'-end.jpg'),code+' '+r['end']))
        sheet(f'paths-{i:02}{o}',frames,7 if o=='p' else 5,202 if o=='p' else 378,381 if o=='p' else 164)
    (out/f'paths-{i:02}.json').write_text(json.dumps(traces,ensure_ascii=False,indent=1)+'\n')
if __name__=='__main__': roads(int(sys.argv[1]))
