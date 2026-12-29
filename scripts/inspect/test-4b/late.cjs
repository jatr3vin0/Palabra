// Native audio observation. No event synthesis or accelerated playback.
const {launch,visit,fixture,out,size}=require('./live.cjs'),fs=require('node:fs')
const {read}=require('./cue.cjs')
;(async()=>{
 const rows=[]
 for(const [delay,exitAt] of [[0,2700],[0,400],[350,400],[1850,400],[1850,3200],[1850,400]]){
 const c=await launch(0,0,'')
 try{
 await c.addInitScript(()=>{
 const play=HTMLMediaElement.prototype.play,seen=new WeakSet()
 window.trace=[]
 HTMLMediaElement.prototype.play=function(...args){
 if(!seen.has(this)){
 seen.add(this)
 for(const ev of ['playing','pause','ended','error'])this.addEventListener(ev,()=>{
 if(!this.src.includes('voice-clips'))return
 trace.push([ev,Math.floor(performance.now()),this.src.split('/').pop().slice(0,12),document.body?.dataset.screen,Math.round(this.currentTime*1000)])
 })
 }
 return play.apply(this,args)
 }
 })
 let delayed=0
 await c.route(/\/voice-clips\//,async r=>{
 if(delay){delayed++;await new Promise(f=>setTimeout(f,delay))}
 await r.continue().catch(()=>{})
 })
 const p=await visit(c.pages()[0]);await fixture(p)
 await p.touchscreen.tap(4,4)
 await p.evaluate(()=>{
 trace.length=0
 let n=411;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play('bandejas',undefined,undefined,1)
 })
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForTimeout(exitAt)
 const start=await read(p)
 await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub')
 const left=await p.evaluate(()=>performance.now())
 if(rows.length===5)await p.setViewportSize(size(3))
 await p.waitForTimeout(3600)
 const after=await read(p),trace=await p.evaluate(()=>window.trace)
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const cold=await read(p)
 rows.push({delay,exitAt,delayed,left,start,after,cold,trace})
 fs.writeFileSync(out+'late.json',JSON.stringify(rows))
 console.log(JSON.stringify(rows.at(-1)))
 }finally{await c.close()}
 }
})()
