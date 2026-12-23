import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {apparitions} from '../engagement.ts'
const evidence=JSON.parse(readFileSync('journeys/evidence.json'))
const rows=entries.map(({id,world,name})=>{
 const {log,words,points,probes}=JSON.parse(gunzipSync(readFileSync('journeys/a1-logs/'+(id+1)+'.json.gz')))
 return {id,world,name,words,points,checks:evidence.filter(r=>r[0]===id+1),rare:apparitions[id],samples:log.filter((v,i)=>i%4===0||i===log.length-1).map(([t,n,b,x,y,z,p,c,w,q])=>[t,n,b,p,c,w,q]),...probes}
})
writeFileSync('review-a1.html',`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>El Camino · Run review</title>
<style>
*{box-sizing:border-box}body{background:#0a222a;color:#fff4d9;font:16px/1.5 system-ui;max-width:850px;margin:auto;padding:22px}small,b,summary{color:#ffd18a}h1{font:600 clamp(28px,5vw,42px) Georgia;margin:12px 0}
a,select{font:inherit;font-weight:700;background:#78e8d4;color:#09343d;padding:12px;border-radius:10px;text-decoration:none;max-width:100%;display:inline-block}
select{width:100%;color:#f9eace;background:#163a44;border:1px solid #446a70}nav{display:flex;flex-wrap:wrap;gap:10px}
nav a+a{color:#ffe8bd;background:#23434b}article{background:#12333c;padding:14px;border-radius:14px;margin:18px 0}canvas,input{width:100%;display:block;accent-color:#83e3ca}input{height:30px}p{color:#c5e4df}summary{cursor:pointer}#read{min-height:50px}li{margin-bottom:8px}
#checks li{padding:8px 0;border-top:1px solid #36525b}#checks span{display:block;color:#d3e8e1;font-size:14px}#checks em{display:block;font-style:normal;font-size:13px;color:#ffd18a}#checks{padding-left:24px}#checks li::marker{color:#88dbca}#proof{margin:16px 0}#objective{margin:10px 0;font-size:18px}
</style>
<small>EL CAMINO　/　A1 PLAYTEST</small><h1>Run review</h1>
<select id="pick" aria-label="Game"></select><p id="stats"></p><nav><a id="play">Play path</a><a id="watch">Watch replay</a><a href="index.html">All paths</a></nav>
<p id="objective"></p><article><b>Recorded score</b> · <span style="color:#78e8d4">Pace</span> · Shading marks the challenge
<canvas width="900" height="210" id="chart"></canvas><input type=range min=0 value=0 id="seek" aria-label="Run time"><div id="read"></div></article>
<p id="rare"></p><details><summary>Controlled reward test</summary><p id="prizes"></p></details>
<p>These are input recordings from automated runs. The chart samples the main route with its challenge at the matching word. The watch button replays the challenge first. Live draws and scores can vary. Rare events were tested separately by advancing their timer.</p>
<h2>Evidence for this path</h2><p>All 15 technical probes ran for each path. Gold text marks questions that need a player or an observer. The browser and simulation runs use separate draws, so their scores can differ.</p>
<nav><a href="A1-600.csv" download>Download 600 checks</a></nav>
<ol id="checks"></ol><h2>New player review</h2><ol><li>After the start, pause and ask what the player is trying to do.</li><li>Watch a minute with audio off. Flag any idle time or unclear warning. Freeze one second before a reward and ask what is coming.</li><li>Try five misses. Check how close the player got and how quickly they regain control.</li><li>Compare short and long chains. Play three runs, then try Remix. Check if the player notices what changed.</li><li>After finishing, ask for their rank, next rival, gap and reward. Ask which moment they would tell a friend about.</li></ol>
<script>
const games=${JSON.stringify(rows)}, get=id=>document.getElementById(id),pick=get('pick'),seek=get('seek'),c=get('chart').getContext('2d')
for(const g of games)pick.add(new Option((g.id+1)+' · '+g.name,g.id))
function chart(){
 const {samples:s,points}=games[pick.value],x=i=>900*i/(s.length-1)
 c.clearRect(0,0,900,210)
 c.fillStyle='#ffffff10';s.forEach((v,i)=>{if(v[2])c.fillRect(x(i),0,900/s.length+1,210)})
 for(const [k,color] of [[3,'#ffd18a'],[5,'#78e8d4']]){
  c.beginPath();c.lineWidth=4;c.strokeStyle=color
  s.forEach((v,i)=>c.lineTo(x(i),200-180*(k===3?v[k]/points:(v[k]-.78)/.5)));c.stroke()
 }
 c.fillStyle='#ffffffaa';c.fillRect(x(+seek.value),0,3,210)
 const [t,n,b,p,ch,w,q]=s[seek.value]
 get('read').textContent=t+' s · '+(b?'Challenge':'Word '+(n+1))+' · '+p+' pts · Chain '+ch+' · Pace ×'+w+' · '+q+' cues pending'
}
function show(){
 const g=games[pick.value],last=g.samples.length-1
 get('objective').textContent='Challenge badge · '+g.checks[0][4]
 get('checks').replaceChildren()
 for(const row of g.checks){
  const li=document.createElement('li'),text=document.createElement('span'),pending=document.createElement('em')
  li.textContent=row[3]+' · '+row[5];text.textContent=row[6];li.append(text)
  if(row[7]!=='—'){pending.textContent=row[7];li.append(pending)}
  get('checks').append(li)
 }
 get('stats').textContent=g.world+' · '+g.words+' words · '+g.points+' points · '+Math.ceil(g.samples[last][0])+' s'
 get('play').href='Camino.html?nivel='+g.id
 get('watch').href='demo.html?bot=1&nivel='+g.id
 get('rare').textContent=g.rare[0]+' · '+g.rare[2].split('').map(v=>v==='J'?'Jump':'Action').join(' → ')+' · '+({escudo:'Shield',pista:'Hint',viento:'Extra life',luz:'Slow time'})[g.rare[3]]
 get('prizes').textContent='20 draws with the word bonus active. '+g.awards.join(' · ')
 seek.max=last;seek.value=Math.min(last,60);chart()
}
pick.onchange=show;seek.oninput=chart;show()
</script></html>`)
