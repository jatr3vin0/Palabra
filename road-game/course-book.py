from pathlib import Path
import re,csv,json
from html import escape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
for font,path in [('plain','DejaVuSans'),('bold','DejaVuSans-Bold'),('title','DejaVuSerif-Bold')]:
 fm.registerFont(TTFont(font,'/usr/share/fonts/truetype/dejavu/'+path+'.ttf'))
a=list(csv.DictReader(open('REDESIGN-WORD-CHOICES.csv',encoding='utf-8-sig')))
D=Path('STRETCH-DESIGNS.md')
s=D.read_text()
chunks=s.split('## Stretch ')
pdf=canvas.Canvas('El Camino - Redesigned 40 Stretches.pdf',pagesize=(612,842))
pdf.setTitle('El Camino | 40 stretches • 976 playable words')
def rect(x,y,w,h,c):
 pdf.setFillColor(HexColor(c));pdf.rect(x,842-y-h,w,h,fill=1,stroke=0)
def text(x,y,t,size=10,color='#1B3441',font='plain',limit=530):
 while fm.stringWidth(t,font,size)>limit:size-=.15
 pdf.setFillColor(HexColor(color));pdf.setFont(font,size);pdf.drawString(x,842-y,t)
depth=[0,1,4,11,17,19,20,23,26,27,29,34,35,37,38]
for i in range(40):
 g=[r for r in a if int(r['stretch'])==i];d=chunks[i+1]
 title=d.splitlines()[0].split(' · ')[1]
 src,dest=title.split(' → ')
 view='Behind the pilgrim' if i in depth else 'Side view'
 look=d.split('**Look.** ')[1].splitlines()[0]
 color=['#15635B','#7A4541','#214F74','#634578','#813E5C','#824922','#315672','#22554A'][i//5]
 rect(0,0,612,127,color)
 text(34,28,'PALABRA   /   EL CAMINO                                      WORLD  %02d      •      STRETCH  %02d'%(i//5+1,i),10,'#FFE3A2','bold')
 text(34,53,'From  '+src,10,'#DAE9E6')
 text(34,84,dest,24,'#FFFFFF','title')
 text(34,109,view+' connectors    /    Side-view word rooms    /    '+g[0]['band']+'    /    '+str(len(g))+' words',10,'#FFFFFF')
 text(34,150,'ART DIRECTION',8,color,'bold')
 text(34,168,look,10,limit=544)
 y=189
 for sec in range(1,6):
  sub=[r for r in g if int(r['section'])==sec]
  pattern=r'^\| '+str(sec)+r' \| (.*?) \| .*? \|$'
  m=re.search(pattern,d,re.M);assert m,(i,sec)
  vals=' · '.join('**'+r['spoken_and_written_es']+'** — '+r['action'] for r in sub)
  d=d[:m.start()]+'| '+str(sec)+' | '+m.group(1)+' | '+vals+' |'+d[m.end():]
  rect(33,y,546,18,'#E8EFEC')
  text(39,y+13,'0'+str(sec),9,color,'bold')
  text(68,y+13,m.group(1).replace('**',''),9,color,'bold',503)
  y+=22
  for r in sub:
   text(39,y+11,r['slot'].zfill(2),8,'#678089')
   text(68,y+11,r['spoken_and_written_es'],9,'#1B3441','bold',144)
   text(222,y+11,r['action'],9,limit=350)
   y+=16.4
  y+=3
 d=re.sub(r'\*\*Full-run vocabulary\.\*\*.*','**Full-run vocabulary.** '+str(len(g))+' decisions, tier '+g[0]['tier']+' ('+g[0]['band']+').',d)
 chunks[i+1]=d
 rect(33,744,546,1,color)
 text(34,761,'PILGRIM    /    '+('Rags    •    No equipment' if i<13 else 'White robe    •    Optional cosmetic helmet, tiers 1–8'),9,color,'bold')
 text(34,779,'Colored headings describe the planned course. Rows list playable word actions in order.',9)
 text(34,793,'Misses allow a retry. A wrong heat door costs a heart. Spilled water requires a refill.',9)
 text(34,820,'EL CAMINO    /    CAMPAIGN PLAYTEST                                         976 WORDS     •     %02d / 40'%(i+1),9,color,'bold')
 pdf.showPage()
pdf.save()
D.write_text('## Stretch '.join(chunks))
