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
for a,w,h,c in [(393,180,344,5),(741,336,148,4)]:
 sheets([('A1-'+str(i),L/f'{a}s{i}.png') for i in [1,4,5,6,13,17,19,23,25,29,35,38,42,45,47,49,50,51,52] if (L/f'{a}s{i}.png').exists()],str(a)+'tap',w,h,c,20)
sheets([(w['tile']+' '+w['es'],L/(w['sha256_premultiplied']+'.png')) for w in R if w['es'] in 'docena ciento quinta casi entero resta sumar decena menos más trozo quinto mitad número cero primero primera cuarto tercero último doce ocho once millón par doble triple centena multiplicar tenedor antena febrero enero mayo domingo viernes ayer mañana septiembre semana'.split()],'nums',112,112,6,36)
sheets([(str(w)+' A1 '+str(i),L/f'{w}r{i}.png') for w in [393,741] for i in [51,52]],'reading',550,470,2,4)
