"""Index only. Does not touch any atlas sheet or recording."""
import csv,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path("docs/test-evidence-1")
dest=root/"repairs"
dest.mkdir(exist_ok=True)
def records(n):return list(csv.DictReader((root/(n+".tsv")).open(),delimiter="\t"))
pics=records("pictures")
closed={714,1533,2136,3639,3851,1499,1757,1853,1870,2680}
pending=[w for w in pics if w['grade'] in 'CD' and int(w['tile']) not in closed]
assert len(pending)==260
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
with (dest/'artwork.tsv').open('w') as f:
 print('severity','tile','id','word','asset','sheet','left','top','blind','needed','evidence','status',sep='\t',file=f)
 for j in range(0,len(pending),25):
  page=Image.new("RGB",(800,900),"#fff8ef")
  name='open-%02d.jpg'%(j//25+1)
  for i,w in enumerate(pending[j:j+25]):
   _,key,index=w['cells'].split(':')
   index=int(index)
   sheet='public/pictos/s'+key+'.webp'
   left,top=index%3*192,index//3*192
   im=Image.open(sheet).convert('RGBA').crop((left,top,left+192,top+192))
   im.thumbnail((148,148))
   x=i%5*160;y=i//5*180
   page.paste(im,(x+6,y+5),im)
   ImageDraw.Draw(page).text((x+4,y+156),w['tile']+' '+w['es'],font=font,fill='black')
   print('High' if w['grade']=='D' or w['tile']=='119' else 'Medium',w['tile'],w['ids'],w['es'],w['cells'],sheet,left,top,w['blind'],w['concern_or_replacement'],name+' #'+str(i+1),'OPEN • needs approved illustration',sep='\t',file=f)
  page.save(dest/name,quality=88)
m=json.loads(Path('public/voice-clips/manifest.json').read_text())['clips']
audio=records('listening')
done={}
def flag(key,issue,action,priority='Medium',lookup=None):
 row=next(r for r in audio if (r['ref']==key if lookup is None else r['text']==lookup))
 path=row['clip']
 assert (Path('public/voice-clips')/path).is_file()
 if path in done:
  done[path][3]+=' / '+issue
  done[path][4]+=' / '+action
 else:done[path]=[priority,key,row['text'],issue,action,'public/voice-clips/'+path,'OPEN']
for word,end in [('derecha','a'),('cosecha','a'),('capucha','a'),('catorce','e')]:
 flag(word,'Clipped final vowel','Retain complete final '+end,'High',word)
flag('catorce example','Sounds like es torce','Restore the full ca-tor-ce, checking stress on tor','High','Dos por siete es catorce.')
for key,why,cue in [('A1-19','Repeated días, slow lead-in','aquellos días once'),('A1-37','Lost ending after per','habíase perdido'),('A1-50','Lost ending after traba','habiendo trabajado')]:
 flag(key,why,'Keep full verse and verify '+cue,'High')
flag('héroe','Trilled r','Check single tap in hé-ro-e',lookup='héroe')
flag('principalmente','Extra onset','Begin cleanly on prin-',lookup='principalmente')
for key,t in [('rechazar','Él hizo que ellos lo rechazaran.'),('B1-22 / testamento','Él hizo un testamento el año pasado.')]:
 flag(key,'Fused Él hizo','Separate él and hizo without inserted d',lookup=t)
for key in ['A0-35','A0-37','A1-6','A1-31','A1-49','A1-50']:
 flag(key,'Possible stray onset','Confirm clean opening before first word')
for n in [5,11,18,24,30,36,43,48]:
 flag('A1-'+str(n),'Suspect gap' if n in [5,18,24,36] else 'Gap at risk, confirm by ear','Verify consistent quiet pause at …, no extra vowel')
for key,word in [('A0-27','Toca'),('A2-20','Tenemos'),('B2-7','Tenemos'),('B1-36','Lleva')]:
 flag(key,'Unclear opening','Restore '+word+' with complete onset and ending')
for r in done.values():
 if r[1] in ['derecha','A0-27']:
  r[6]='FIXED • 26c8be5e via public/voice-clips/'+m['narrator']['¡Derecha!' if r[1]=='derecha' else 'Recoge el plato.']
with (dest/'audio.tsv').open('w') as f:
 print('severity','id','text','concern','needed','original','status',sep='\t',file=f)
 for r in done.values():print(*r,sep='\t',file=f)
print(len(pending),'open pictures',len(done),'audio flags',sum(r[6]=='OPEN' for r in done.values()),'open')
