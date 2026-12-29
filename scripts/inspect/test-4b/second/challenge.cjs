// Isolated pages served only inside the disposable browser, using existing local media.
const {url,launch,save,sleep,shot}=require('./core.cjs')
const {reach,touch,inside,pixels,distance,observe,settle}=require('./observe.cjs')
const fs=require('fs'),assert=require('assert/strict')
const a='/hero/art/icon-bandejas.webp',b='/hero/art/icon-aventura.webp'
const clip='/voice-clips/narrator/'+fs.readdirSync((process.env.BUILD||'dist-quest')+'/voice-clips/narrator').find(x=>x.startsWith('0e83d088ac11'))
// A real tap drives a small state machine. The observer below never reads the defect switch.
function page(fault){return `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body{margin:20px;font:18px sans-serif}button{min-width:80px;height:50px}img{width:95px;height:95px;background:white}section{overflow:hidden;white-space:nowrap;width:${fault==='clipped'?65:270}px}#veil{position:absolute;inset:0;z-index:10;background:#ddd}
</style><div id="wallet"></div><div id="player"></div>
<div id="intro" ${fault==='intro'?'hidden':''}>Listen first</div>
<img id="picture" src="/expected.webp">
<section>Choose the <span id="key">tray</span></section>
<audio id="word" src="${clip}" preload="auto"></audio>
<div style="position:relative;width:120px"><button id="answer">Hint + tap</button>${fault==='cover'?'<div id="veil"></div>':''}</div>
<div id="phase">play</div>
<script>
const f=${JSON.stringify(fault)},cold=!!localStorage.receipt
player.textContent=cold&&f==='identity'?'player B':'player A'
wallet.textContent=cold&&f!=='reward'?localStorage.receipt:'10'
if(f==='late')picture.onclick=()=>setTimeout(()=>picture.src='${b}',200)
answer.onclick=()=>{
 if(f==='inert')return
 phase.textContent='answered'
 localStorage.rights=f==='assistance'?'1':'0'
 localStorage.receipt='20';wallet.textContent='20'
 word.play()
 if(f==='echo')word.onended=()=>{word.onended=null;word.play()}
 setTimeout(()=>{if(f!=='unfinished'){phase.textContent=f==='defeat'?'defeat':'victory';phase.dataset.done='yes'}},180)
}
</script>`}
// Same observation path and expected behavior on every trial.
async function inspect(p,reference){
 await p.goto(url+'trial');await p.locator('#picture').evaluate(b=>b.decode())
 const issues=[]
 const add=(ok,id)=>{if(!ok)issues.push(id)}
 const naive=await p.locator('#answer').isVisible()&&await p.locator('#picture').evaluate(b=>b.naturalWidth>0)
 add(await p.locator('#intro').isVisible(),'intro')
 add(await inside(p,'#key'),'clipped')
 const early=await pixels(p,'#picture')
 add(distance(early,reference)<2,'picture')
 await touch(p,'#picture')
 await sleep(p,620)
 const late=await pixels(p,'#picture')
 add(distance(early,late)<2,'late')
 const reachable=await reach(p,'#answer')
 add(reachable,'cover')
 await touch(p,'#answer')
 const result=await settle(p,'#phase[data-done]',1000)
 const events=await p.evaluate(()=>events4)
 if(reachable){
 const pressed=events.some(x=>x[0]==='click'&&x[1]==='answer')
 const phase=await p.locator('#phase').innerText()
 add(pressed&&phase!=='play','inert')
 if(phase!=='play'){
 add(result==='observed','unfinished')
 if(result==='observed')add(phase==='victory','defeat')
 add(await p.evaluate(()=>localStorage.rights==='0'),'assistance')
 await sleep(p,900)
 const plays=await p.evaluate(()=>events4.filter(r=>r[0]==='playing'&&r[1]==='word').length)
 add(plays===1,'echo')
 }
 }
 return {issues,naive,result,events:await p.evaluate(()=>events4)}
}
;(async()=>{
 const rows=[]
 for(const engine of [0,1]){
 const c=await launch(engine,engine,'')
 try{
 let fault=''
 await c.route(url+'trial',r=>r.fulfill({contentType:'text/html',body:page(fault)}))
 await c.route(url+'expected.webp',r=>r.fulfill({contentType:'image/webp',path:(process.env.BUILD||'dist-quest')+(fault==='picture'?b:a)}))
 let p=c.pages()[0];await observe(p)
 await p.goto(url+'trial');const reference=await pixels(p,'#picture')
 for(const name of ['control','intro','clipped','cover','inert','picture','late','defeat','unfinished','echo','assistance','identity','reward','control2']){
 fault=name
 await p.evaluate(()=>localStorage.clear())
 const r=await inspect(p,reference)
 if(name==='cover'&&!engine)await shot(p,'fixtureCovered')
 if(['reward','identity','control','control2'].includes(name)){
 await p.close()
 const t=await c.newPage();await observe(t);await t.goto(url+'trial')
 if(await t.locator('#wallet').innerText()!=='20')r.issues.push('reward')
 if(await t.locator('#player').innerText()!=='player A')r.issues.push('identity')
 p=t
 }
 rows.push({engine,name,...r})
 console.log(engine,name,r.issues)
 save('challenges',rows)
 }
 }finally{await c.close()}
 }
 for(const row of rows)assert.deepEqual(row.issues,row.name.startsWith('control')?[]:[row.name])
})()
