from pathlib import Path as P
import numpy as np,json,subprocess,csv,html,base64
data=json.load(open('voice-events.json'))
x=np.fromfile('run.wav',dtype='<i2',offset=44)
rate=22050
loud=np.where(np.abs(x)>350)[0]
start=loud[0]/rate
offset=start-data[0]['start']/1000
intervals=[]
for i,r in enumerate(data):
 a=r['start']/1000+offset
 b=r['end']/1000+offset
 y=loud[(loud>=(a-.14)*rate)&(loud<=(b+.14)*rate)]
 assert len(y)>2000,r
 lo,hi=y[0]/rate,y[-1]/rate
 print(r['target'],round(lo-a,2),round(b-hi,2),round(len(y)/rate,2))
 intervals.append((lo,hi))
if len(data)<26:quit()
assert all(t['target'] in t['text'].lower() for t in data)
assert len(data)==26 and all('end' in t and 'error' not in t for t in data)
assert all(a[1]<b[0] for a,b in zip(intervals,intervals[1:]))
dest=P('/workspace/shared/downloads')
out=dest/'Game-1-Spanish.mp3'
lead=round((start-.15)*rate)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','22050','-ac','1','-i','-','-b:a','64k',str(out)],input=x[lead:].tobytes(),check=True)
rows=[]
for r,(lo,hi) in zip(data,intervals):rows.append((r['target'],r['text'],round(lo-lead/rate,2),round(hi-lead/rate,2)))
with (dest/'Game-1-Spanish.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Target','Requested phrase','Signal start (seconds)','Signal end (seconds)']);w.writerows(rows)
page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>El Camino · Spanish audio review</title>
<style>body{background:#092333;color:#fff6dc;max-width:740px;margin:auto;padding:16px;font:17px/1.45 system-ui}h1,h2{font-family:Georgia,serif}h1{margin-bottom:.3em}section{position:sticky;top:0;padding:12px 0;background:#092333}audio{width:100%}button{display:block;text-align:left;color:#e7f3ef;border:1px solid #376675;background:#133947;border-radius:12px;padding:12px;width:100%;font:inherit;margin:7px 0}strong{color:#ffda7b}button:focus,button:hover{border-color:#ffda7b}small{color:#a0d9ce}</style>
<small>EL CAMINO &nbsp; / &nbsp; GAME 01</small><h1>Spanish audio review</h1>Chromium played each cue separately using a Spanish eSpeak NG voice. This recording checks browser output in a controlled run. Voice quality, timing during free play and iPhone speaker playback may differ.<section><audio id="track" controls src="data:audio/mpeg;base64,'''+base64.b64encode(out.read_bytes()).decode()+'''"></audio></section>'''
for i,(word,txt,lo,hi) in enumerate(rows):
 if i==25:page+='<h2>Rooftop warning</h2>'
 page+=f'<button onclick="const a=document.getElementById(\'track\');a.currentTime={max(0,lo-.12)};a.play()"><strong>{i+1:02} · {html.escape(word)}</strong><br>{html.escape(txt)}</button>'
(dest/'Game-1-Spanish.html').write_text(page+'</html>')
