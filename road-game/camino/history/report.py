from pathlib import Path
from html import escape as e
import csv,json,re,shutil
out=Path('../../sites/el-camino-40/dist')
pics=out/'runs400'
pics.mkdir(exist_ok=True)
src=Path('history/source.txt').read_text().splitlines()
runs=Path('/tmp/history-ui-final').read_text().splitlines()
assert len(runs)==40 and sum(int(l.split()[1]) for l in runs)==976
table=[]; cards=[]; rows=[]
for n in range(1,41):
 k=f'{n:02}'
 a=src[3+33*(n-1):][:33]
 name=a[0].split(' · ')[1]
 assert a[0].startswith(k)
 notes=Path(f'history/{k}.txt').read_text().splitlines()
 assert len(notes)==10
 p,m,c=[sum(line.startswith(j+'|') for line in notes) for j in 'PMC']
 assert p+m+c==10
 print(k,name,p+m,m)
 table.append(f'<tr><td><a href="#g{k}">{k} · {e(name)}</a></td><td>{m}</td><td>{p}</td><td><b>{m+p}</b></td></tr>')
 lab=['Absent','Partial','Complete']
 data=json.loads(Path(f'/tmp/history{n}/results.json').read_text())
 assert data['done'] and int(runs[n-1].split()[0])==n
 shutil.copy(f"/tmp/history{n}/stage-{data['shots']//2*120:05}.png",pics/f'{k}.png')
 links=f'<nav><a href="Camino.html?update=upgrades400&amp;nivel={n-1}">Play</a><a href="Camino.html?update=upgrades400&amp;nivel={n-1}&amp;reto=1">Challenge</a><a href="demo.html?update=upgrades400&amp;nivel={n-1}&amp;bot=1">Replay</a></nav>'
 cards.append(f'<section id="g{k}"><a href="#index">↑ All games</a><h2>{e(a[0])}</h2><small>{e(a[1])}</small><p>{m} absent · {p} partial · {c} already complete</p>{links}<details><summary>See all 10 findings and a gameplay capture</summary><figure><img loading="lazy" alt="Challenge {n} replay capture" src="runs400/{k}.png"><figcaption>Automated challenge replay · {data["shots"]} frames sampled<br>Full path · {runs[n-1].split()[1]} Spanish items</figcaption></figure>')
 for i,note in enumerate(notes,1):
  status,change=note.split('|',1)
  title,description=a[3*i:3*i+2]
  assert title.startswith(str(i)+'.') and description.strip()
  before=lab['MPC'.index(status)]
  rows.append([k,name,a[1],i,title.split('. ',1)[-1],description.strip(),before,change])
  cards.append(f'<article><strong>{e(title)}</strong><small class="{status}">Previously {before.lower()}</small><blockquote>{e(description.strip())}</blockquote><p>{e(change)}</p></article>')
 cards.append('</details></section>')
assert [sum(row[-2]==v for row in rows) for v in lab]==[7,314,79]
with (out/'upgrades.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Game','Name','Reference','Item','Suggestion','Original wording','Before','Change or finding']);w.writerows(rows)
(out/'upgrades.html').write_text('''<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>El Camino · 400 upgrades</title>
<style>*{box-sizing:border-box}body{max-width:900px;margin:auto;padding:4vw;background:#0a222b;color:#fff5dc;font:16px/1.55 system-ui}a{color:#82eed6;text-underline-offset:4px}h1,h2{font: bold clamp(28px,5vw,48px)/1.14 Georgia;margin:.5em 0}h2{font-size:28px}nav{display:flex;gap:10px;flex-wrap:wrap}nav a{background:#ffd16f;color:#10262c;border-radius:20px;padding:8px 16px;text-decoration:none;font-weight:700}small,b,summary{color:#ffd16f}summary{padding:16px 0;cursor:pointer}section{background:#12363d;margin:22px 0;padding:20px;border-radius:18px}section:target{outline:2px solid #ffd16f}article{border-top:1px solid #427174;padding-top:14px;overflow-wrap:anywhere}article small{display:block}.C{color:#82eed6}.M{color:#ffaca3}blockquote{color:#bfddd9;margin:10px 0;padding-left:12px;border-left:2px solid #769f99}figure{margin:10px auto;text-align:center;font-size:14px}img{width:min(100%,265px);border-radius:12px}table{width:100%;border-collapse:collapse;font-size:clamp(13px,2.5vw,16px)}td,th{padding:9px 4px;border-bottom:1px solid #32565e;text-align:right}td:first-child,th:first-child{text-align:left}</style>
<a href="index.html">← El Camino</a><h1>400 upgrades across 40 games</h1>
<p><b>321 needed work</b> · 7 absent · 314 partial · 79 already complete</p>
<p>Each row counts the ten original suggestions for one game. A missing detail in an existing mechanic counts as partial. The last column combines absent and partial suggestions before this update.</p>
<nav><a href="upgrades.csv" download>Download 400 findings</a></nav>
<p>Each entry pairs the original proposal with the change or finding. Checks included code review, targeted gameplay tests, scripted challenge replays in mobile Chromium and full path runs covering 976 Spanish items. Replays sample gameplay and cannot demonstrate every optional branch. Speech tests recorded Spanish cues sent to the browser. Physical iPhone playback and speaker output still need confirmation.</p>
<table id=index><thead><tr><th>Game</th><th>Absent</th><th>Partial</th><th>Total<br>to fix</th></tr></thead><tbody>'''+''.join(table)+'</tbody></table>'+''.join(cards)+'''<script>function show(){const d=document.querySelector('section:target details');if(d)d.open=true}onhashchange=show;show()</script></html>''')
