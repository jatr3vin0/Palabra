import json,csv,math
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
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
R=list(csv.DictReader(open(E/'pictures.tsv'),delimiter='\t'))
old=list(csv.DictReader(open('docs/WORD-CHECK.csv')))
ids=[w['id'] for w in old if w['kind']=='Picture' and w['severity']=='1']
sheets([(w['tile']+' '+w['es'],L/(w['sha256_premultiplied']+'.png')) for w in R if w['ids'] in ids or w['grade']=='D' or w['tile'] in '2136 2680 3028 3402 1178 3280 3759'.split()],'critical',150,150,6,30)
q=list(csv.DictReader(open(E/'questions.tsv'),delimiter='\t'))
for a,w,h,c in [(393,158,302,6),(741,280,123,5)]:
 sheets([(x['id'],L/(x['id'].replace('-',f'-{a}-full-')+'.jpg')) for x in q],str(a)+'q',w,h,c,30)
