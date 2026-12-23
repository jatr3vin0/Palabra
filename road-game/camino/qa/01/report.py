from pathlib import Path as P
from html import escape as esc
from subprocess import check_output
import json, shutil
source=P('/tmp/finalTimed')
proof=json.loads((source/'results.json').read_text())
assert len(proof['seen'])==45 and proof['done'] and proof['awarded']==25
target=P('../../sites/el-camino-40/dist/qa1')
target.mkdir(exist_ok=True)
shutil.copy('Camino.html',target/'play.html')
words=json.loads(check_output(['node','qa/01/words.mjs']))
review=check_output(['pandoc','qa/01/register.md','-t','html5']).decode()
header='''<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>El Camino • Game 1 QA</title>
<style>body{margin:auto;max-width:960px;background:#0b2230;color:#f9f4e1;font:16px/1.55 system-ui;padding:0 5vw 55px}nav{display:flex;position:sticky;top:0;background:#0b2230;padding:12px 0;gap:10px;z-index:3}a,select{background:#143d46;color:#abf9dc;padding:12px;border:1px solid #567e84;border-radius:9px;font-weight:bold;font-size:16px}select{min-width:0;flex:1}a{color:#142e32;background:#ffd579;text-decoration:none}h1,h2{font-family:Georgia,serif;color:#ffdc91;line-height:1.2}h1{font-size:34px}h2{margin-top:40px}li{margin-bottom:13px}strong,b{color:#81e9ca}section{border-top:1px solid #557477;margin-top:28px;scroll-margin-top:75px}figure{margin:0}article{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}img{display:block;width:100%;border-radius:9px}figcaption{font-size:13px;color:#a7dace;margin-bottom:10px}summary{cursor:pointer;font-weight:bold;color:#ffdc91;padding:10px 0}small{color:#badee5}</style><nav><a href="play.html?nivel=0">Play Game 1</a><select aria-label="Select evidence" onchange="location.hash=this.value"><option value="top">Find evidence</option><option value="bugs">Fixes and tests</option>'''
options='';body=''
def shot(name,desc):
 p=source/(name+'.png');assert p.exists()
 shutil.copy(p,target/p.name)
 return f'<figure><img loading="lazy" alt="{esc(desc)}" src="{p.name}"><figcaption>{esc(desc)}</figcaption></figure>'
for n,w in enumerate(words,1):
 label=f"{n:02} · {w['word']}"
 options+=f'<option value="word{n}">{label}</option>'
 body+=f'<section id="word{n}"><h2>{label}</h2>'
 for i,act in enumerate(w['actions']):
  key=f'{n:02}-{i}';v=next(v for v in proof['seen'] if v['key']==key)
  assert v['spoken'] and v['word']==w['word']
  if not i:body+='<b>Speech requested</b> · '+esc(v['spoken'][0][-1])
  body+=f'<p>{esc(v["voice"])}<br><small>Miss and retry · {esc(act["recovery"])}</small></p><article>'
  for c,desc in zip('ABC',['Approach','Close up','After action']):body+=shot(key+'-'+c,desc)
  body+='</article>'
 body+='</section>'
options+='<option value="roof">Rooftop challenge</option>'
body+='<section id="roof"><h2>Rooftop challenge</h2><article>'
for p in sorted(source.glob('roof*.png')):body+=shot(p.stem,'Route position '+p.stem[-3:])
body+=shot('tunnel','Secret tunnel')+'</article></section>'
assert len(list(target.glob('*.png')))==160
(target/'index.html').write_text(header+options+'</select></nav><small id="top">EL CAMINO &nbsp; / &nbsp; TEST BUILD &nbsp; / &nbsp; 01</small><div id="bugs">'+review+'</div>'+body+'</html>')
