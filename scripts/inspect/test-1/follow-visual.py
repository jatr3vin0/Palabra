from pathlib import Path
import json, csv, math
from PIL import Image, ImageDraw, ImageFont
L=Path(__file__).parent/'local'
E=Path('docs/test-evidence-1')
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
def sheets(pics,tag,w,h,cols,n):
 for j in range(0,len(pics),n):
  page=Image.new('RGB',(w*cols,(h+16)*math.ceil(len(pics[j:j+n])/cols)),'#fff6dc')
  for i,(name,f) in enumerate(pics[j:j+n]):
   x=i%cols*w;y=i//cols*(h+16)
   im=Image.open(f).convert('RGBA')
   im.thumbnail((w,h))
   page.paste(im,(x,y),im)
   ImageDraw.Draw(page).text((x+2,y+h),name,font=F,fill='black')
  page.save(L/f'{tag}{j//n}.jpg',quality=89)
bank=json.load(open("src/quest/data/exams.json"))
for a,w,h,c in [(393,151,288,6),(741,278,121,5)]:
 imgs=[]
 for b,e in bank.items():
  for i,t in enumerate(e['items']+[{}],1):
   if not t or 'meanings' in t or b=='A1' and (i in [3,43,45,46] or t['type']=='verse-complete') or b=='A0' and i==31:
    imgs.append((b+str(i), L/'repaired'/f'{b}-{a}-full-{i}.jpg'))
 sheets(imgs,str(a)+'audit',w,h,c,30)
for a,w,h,c in [(393,180,344,5),(741,315,138,4),(360,180,320,5)]:
 imgs=[(p.stem,p) for p in sorted(L.glob('after'+str(a)+'*.png'))]
 sheets(imgs,str(a)+'post',w,h,c,25)
 imgs=[(p.stem,p) for p in sorted(L.glob('before'+str(a)+'*.png'))]
 sheets(imgs,str(a)+'prior',w,h,c,25)
for a,w,h,c in [(393,262,500,4),(741,444,194,3),(360,243,432,4)]:
 selected=[(f'A1 Q{i}' if i<51 else 'Reading failed' if i==51 else 'Result',L/'repaired'/f'{a}s{i}.png') for i in [3,43,45,46,49,51,52]]
 selected.extend([(f'{b} Q{i}',L/'repaired'/f'{b}-{a}-full-{i}.jpg') for b,i in [('A0',31),('A2',3),('B1',36),('B2',28),('B2',30)]])
 sheets(selected,str(a)+'final',w,h,c,12)
