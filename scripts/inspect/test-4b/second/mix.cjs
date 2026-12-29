// Mixed diagnostic stress. Force outcome callbacks ONLY for cost measurement.
// This is never gameplay, cheating or victory evidence. All clocks real.
const {launch,visit,boot,save,sleep,size,open}=require('./core.cjs')
const {seedPair,switchTo}=require('./race.cjs')
const {touch}=require('./observe.cjs')
const {performance}=require('perf_hooks')
async function inspect(p,s){
 await sleep(p,1100)
 await s.send('HeapProfiler.collectGarbage')
 const extra={}
 if(process.env.DETAIL){
 try{
 const list=(await s.send('DOM.getDetachedDomNodes')).detachedNodes
 const hist={}
 for(const n of list){
 const k=n.treeNode.nodeName
 hist[k]=(hist[k]||0)+1
 }
 extra.detached=hist
 }catch(e){extra.note=e.message.slice(0,86)}
 extra.dom=await s.send('Memory.getDOMCounters')
 extra.live=await p.evaluate(()=>({nodes:document.querySelectorAll('*').length,canvas:document.querySelectorAll('canvas').length,media:live4.map(s=>s.filter(w=>w.deref()).length),faults:bad4.splice(0).slice(0,2)}))
 }
 const m=Object.fromEntries((await s.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]))
 const ui=await p.evaluate(async()=>{
 const frames=[]
 for(let n=0;n<28;n++)frames.push(await new Promise(f=>requestAnimationFrame(f)))
 const t=performance.now();await __quest.copyNow();const save=performance.now()-t
 return {frames:frames.slice(1).map((v,n)=>Math.round(v-frames[n])),audio:document.querySelectorAll('audio').length,size:JSON.stringify(localStorage).length,save:Math.round(save),timers:counts4(),screen:document.body.dataset.screen,controls:document.querySelectorAll('#arcade-controls').length}
 })
 return {...extra,heap:m.JSHeapUsedSize,nodes:m.Nodes,documents:m.Documents,listeners:m.JSEventListeners,...ui}
}
async function lesson(p){
 await p.evaluate(()=>{__quest.closeAll();__quest.engage('practice','2')})
 await p.waitForSelector('[data-meet]')
 const phases=[]
 for(let j=0;j<38;j++){
 await sleep(p,420)
 const r=await p.evaluate(()=>{
 const a=document.querySelector('[data-meet]'),b=[...document.querySelectorAll('[data-find],[data-word]')].find(x=>x.dataset.find===a?.dataset.now||x.dataset.word===a?.dataset.now)
 if(!a)return null
 const d=b?.getBoundingClientRect()
 return [a.dataset.meet,d?[d.x+d.width/2,d.y+d.height/2]:null]
 })
 if(!r)return {steps:j,phases,done:true}
 if(r[0]!==phases.at(-1))phases.push(r[0])
 if(r[1])await p.touchscreen.tap(...r[1])
 }
 return {phases,done:false}
}
async function trial(n,rows){
 const c=await launch(0,0,'')
 const a={cycles:n,aborts:[],samples:[],switches:[],steps:[],errors:[]}
 rows.push(a)
 try{
 await c.addInitScript(()=>{
 let seed=1601;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const counts=[]
 for(const [add,del] of [['setTimeout','clearTimeout'],['setInterval','clearInterval'],['requestAnimationFrame','cancelAnimationFrame']]){
 const f=window[add].bind(window),g=window[del].bind(window)
 const ids=new Set();counts.push(ids)
 window[add]=(cb,...args)=>{
 if(typeof cb!=='function')return f(cb,...args)
 const id=f(function(...v){if(add!=='setInterval')ids.delete(id);return cb.apply(this,v)},...args)
 ids.add(id);return id
 }
 window[del]=id=>{ids.delete(id);return g(id)}
 }
 window.counts4=()=>counts.map(s=>s.size)
 })
 if(process.env.DETAIL)await c.addInitScript(()=>{
 window.bad4=[];window.live4=[[],[],[],[]]
 const f=CanvasRenderingContext2D.prototype.createRadialGradient
 CanvasRenderingContext2D.prototype.createRadialGradient=function(...args){
 if(args[2]<0||args[5]<0){
 const arm=this.canvas.closest('[data-armory]'),mid=arm?.querySelector('[data-slot]')?.parentElement?.parentElement
 bad4.push([arm?.offsetWidth,arm?.offsetHeight,mid?.clientWidth,mid?.offsetHeight,Number(args[2].toFixed(2)),document.body.dataset.screen])
 }
 return f.apply(this,args)
 }
 const make=document.createElement.bind(document)
 document.createElement=function(tag,...args){
 const node=make(tag,...args),k=['img','canvas','audio','button'].indexOf(tag)
 if(k>=0)live4[k].push(new WeakRef(node))
 return node
 }
 })
 const p=await visit(c.pages()[0]),s=await c.newCDPSession(p)
 await s.send('Performance.enable')
 if(process.env.DETAIL)await s.send('DOM.enable')
 const requests=new Set()
 p.on('request',r=>requests.add(r))
 for(const e of ['requestfailed','requestfinished'])p.on(e,r=>requests.delete(r))
 p.on('pageerror',e=>a.errors.push([a.steps.length,e.message.slice(0,110)]))
 await seedPair(p)
 await p.evaluate(async()=>{
 const q=__quest,z=q.save()
 Object.assign(z,{coins:3000,stage:1,stars:{simon:3,carrera:3},plays:{simon:100},gear:{}})
 await q.copyNow()
 })
 const hub=async()=>{await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await sleep(p,450)}
 const checkpoint=async i=>{
 await hub()
 const data=await inspect(p,s)
 const row={i,pending:requests.size,...data}
 a.samples.push(row);console.log(n,i,row.screen,row.heap,row.listeners,row.nodes,row.timers,requests.size)
 save(process.env.OUTPUT||'mixed',rows)
 }
 for(let i=0;i<n;i++){
 const r={i};a.steps.push(r)
 try{
 await open(p,'bakery')
 const target=p.locator('[data-packed]')
 if(i%4===0&&await p.locator('[data-buy=pan]').isVisible())await p.locator('[data-buy=pan]').tap()
 const t=performance.now()
 await target.tap();await target.waitFor({state:'hidden'})
 r.response=Math.round(performance.now()-t)
 await p.setViewportSize(size(3));await open(p,'shop')
 if(i===0){
 await sleep(p,800);await touch(p,'[data-slot=breastplate]');await sleep(p,620)
 await touch(p,'[data-forge]')
 await sleep(p,1500);await p.touchscreen.tap(180,150);await sleep(p,750);r.gear=await p.evaluate(()=>__quest.save().gear)
 }
 await p.setViewportSize(size(0));await sleep(p,440)
 await open(p,'world');await hub()
 if(i%6===0){r.lesson=await lesson(p);await hub()}
 const game=['bandejas','carrera','empuja','simon','conecta','invasores'][i%6]
 const t0=performance.now()
 await boot(p,game,1,1601+i)
 r.enter=Math.round(performance.now()-t0)
 if(i%6===1){
 await s.send('Page.setWebLifecycleState',{state:'frozen'});await new Promise(f=>setTimeout(f,500))
 await s.send('Page.setWebLifecycleState',{state:'active'});await p.bringToFront()
 }
 if(i%6===0||i%6===4){
 const win=i%6===0
 await p.evaluate(win=>{const c=__quest.session();if(win)c.progress=c.correct=c.goal;c.end(win)},win)
 await p.waitForFunction(()=>document.body.dataset.screen==='result',null,{timeout:6200})
 r.settled=win?'win':'loss'
 if(await p.locator('[data-stage=chest] button[aria-label=Abrir]').isVisible()){
 await p.locator('[data-stage=chest] button[aria-label=Abrir]').tap()
 await sleep(p,960)
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap({timeout:2700});r.chest=true
 }
 if(!win){await hub();await boot(p,game,1,1700+i);r.restarted=true
 if(process.env.CLEAN){
 await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub',null,{timeout:4800})
 r.leftRetry=true
 }
 }
 }else{
 await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub',null,{timeout:5000});r.exit=true
 }
 }catch(e){
 a.aborts.push([i,e.message.slice(0,130)])
 if(a.aborts.length===1)await p.screenshot({path:'/tmp/p2-mixed.png'})
 await p.setViewportSize(size(0))
 if(a.aborts.length>=3)break
 }
 if((i+1)%6===0)await checkpoint(i+1)
 }
 await hub()
 if(process.env.DETAIL){await sleep(p,5500);a.idle=await inspect(p,s)}
 for(const who of [2,1]){
 const start=Date.now();await switchTo(p,who)
 a.switches.push([who,Date.now()-start,await p.evaluate(()=>__quest.save().coins)])
 }
 }catch(e){a.errors.push(e.message.slice(0,125))}
 finally{await c.close();save(process.env.OUTPUT||'mixed',rows)}
}
if(require.main===module)(async()=>{const rows=[]
for(const n of (process.env.LENGTHS||'6,36').split(',').map(Number))await trial(n,rows)
})()
