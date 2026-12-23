from pathlib import Path
import fitz,io
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
for f,n in zip('rbt',['DejaVuSans','DejaVuSans-Bold','DejaVuSerif-Bold']):
 fm.registerFont(TTFont(f,'/usr/share/fonts/truetype/dejavu/'+n+'.ttf'))
buf=io.BytesIO()
c=Canvas(buf,pagesize=(612,842))
ink='#162C41';green='#15635B';gold='#FFDC94';paper='#F8F6EF'
def box(x,y,w,h,col):
 c.setFillColor(HexColor(col));c.rect(x,842-y-h,w,h,fill=1,stroke=0)
def line(x,y,s,size=11,f='r',col=ink,limit=534):
 assert fm.stringWidth(s,f,size)<=limit,(s,fm.stringWidth(s,f,size))
 c.setFont(f,size);c.setFillColor(HexColor(col));c.drawString(x,842-y,s)
def page(n,title,desc):
 box(0,0,612,842,paper);box(0,0,612,132,ink)
 line(38,32,'PALABRA     /     EL CAMINO                                       DESIGN GUIDE     •     0'+str(n),10,'b',gold)
 line(38,78,title,27,'t','#FFFFFF')
 line(38,109,desc,11,'r','#E3ECEF')
 box(38,791,536,1,green);line(38,815,'EL CAMINO      /      CHARACTER & ARMOR                                   40 STRETCHES',9,'b',green)
def block(y,title,*body):
 line(38,y,title,14,'b',green)
 for j,s in enumerate(body):line(38,y+21+j*16,s,10.5)
def image(name,y,h):c.drawImage('design-art/'+name+'.png',38,842-y-h,536,h,preserveAspectRatio=True)
page(1,'The pilgrim’s journey','8 worlds     /     40 stretches     /     976 Spanish word encounters')
image('Stretch-13',153,248)
line(38,419,'STRETCH 13     /     The boy leaves La Cruz in a white robe.',9,'b',green)
block(459,'Start in rags','Stretches 0–12 use the basic illustrated pilgrim. Finish stretch 12 at La Cruz and','choose Siguiente tramo to see the costume change. The standalone game uses the','stretch number to decide which character to draw.')
block(557,'Continue in white','Stretches 13–39 use the animated boy. Keep Sin casco for the plain robe or select','a helmet in the start or pause menu. The choice changes his appearance only.','Every stretch can be completed without armor.')
block(655,'Play the campaign','Open Palabra-Aventura.html and choose Jugar. Move with the arrows, jump twice','with Space and interact with Down. On a phone, tap the word to hear it again.','The 40 pages after this guide pair planned courses with the current word actions.')
c.showPage()
page(2,'Eight helmets, three views','The same equipment follows the boy as he runs, turns and jumps.')
image('Helmet-fit',153,322)
line(38,495,'FIT CHECK     /     Front preview, side run and rear run, from top to bottom.',9,'b',green)
block(539,'Tier order','1  Wood       2  Bronze       3  Iron       4  Steel','5  Silver of the Word       6  Holy silver       7  Gold       8  Celestial gold')
block(626,'How the helmet moves','Each pose gives the renderer a head position. A separate offset fits each helmet','to the skull. Wings and halos extend beyond the dome. The smaller fit keeps the','lower edge clear of the shoulders. Closed visors can hide the face in profile.')
block(727,'Inspect the artwork','Open Cascos.html. Press H to cycle tiers and tap ⇄ to switch trials. The front','view appears in the menu. The campaign uses side and rear views.')
c.showPage()
page(3,'Armor progression','Host design     /     These bonuses are outside the standalone playtest.')
block(171,'After the Cross','The host checks the story unlock, then tracks six pieces independently. Each has','eight tiers. The saved level of each piece determines its bonus. Learning scores','stay independent of equipment and exams disable all assistance.')
box(38,249,536,29,green)
for x,t in [(46,'PIECE'),(218,'PROPOSED ROAD EFFECT'),(477,'MAXIMUM')]:line(x,268,t,8.5,'b','#FFFFFF')
for i,(name,effect,cap) in enumerate([
 ('Belt of Truth','Reveal a clue for the current action.','+5 hints'),
 ('Shoes of Peace','Slow moving enemies during a chase.','30% slower'),
 ('Breastplate of Righteousness','Increase the starting heart count.','7 total lives'),
 ('Shield of Faith','Spare a heart on a penalized miss.','5 saves'),
 ('Helmet of Salvation','Restore safe footing after a fall.','3 rescues'),
 ('Sword of the Spirit','Increase coins and add extra hints.','2× coins, +2 hints')]):
 y=278+i*40;box(38,y,536,40,'#E1EBE7' if i%2==0 else '#FFFFFF')
 line(46,y+24,name,9,'b',ink,169);line(218,y+24,effect,9.5);line(477,y+24,cap,9)
block(558,'One decision still needs host review','The supplied notes describe slowing the whole game. The road proposal slows','enemies only, so players can keep the same jump timing. The original tier values,','prices and upgrade goals are in design-art/Host-armor-notes.md.')
block(661,'What the build includes','The robe and eight cosmetic helmets are playable on the boy. The remaining five','pieces, equipment bonuses, Armory connection and animated girl are planned.','The 40 stretch sheets that follow label the outfit for each route. The CSV records','the correct action and the consequence of a miss for every word.')
c.showPage();c.save()
doc=fitz.open(stream=buf.getvalue(),filetype='pdf')
doc.insert_pdf(fitz.open('El Camino - Redesigned 40 Stretches.pdf'))
toc=[[1,t,i+1] for i,t in enumerate(['The pilgrim’s journey','Helmet fit','Armor progression'])]
for i,part in enumerate(Path('STRETCH-DESIGNS.md').read_text().split('## Stretch ')[1:]):
 if i%5==0:toc.append([1,'World '+str(i//5+1),i+4])
 toc.append([2,str(i)+'  '+part.splitlines()[0].split(' → ')[-1],i+4])
doc.set_toc(toc);doc.set_metadata({'title':'El Camino | Character, armor and 40 stretches'})
assert len(doc)==43
doc.save('El-Camino-Design.pdf',garbage=4,deflate=True)
