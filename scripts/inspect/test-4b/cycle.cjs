// One Chromium worker. Compare samples only at the same point after GC.
const {visit,launch,fixture,open,size,out}=require('./live.cjs')
const fs=require('node:fs'),{performance}=require('node:perf_hooks')
;(async()=>{
const c=await launch(0,0,'')
try{
 const p=await visit(c.pages()[0]),cd=await c.newCDPSession(p)
 await cd.send('Performance.enable')
 await fixture(p,1,50)
 let active=0,peak=0
 p.on('request',()=>{peak=Math.max(peak,++active)})
 const pending=new Set()
 p.on('request',r=>pending.add(r))
 for(const event of ['requestfinished','requestfailed'])p.on(event,r=>{if(pending.delete(r))active--})
 const samples=[],times=[]
 for(let i=0;i<=24;i++){
 if(i%4===0){
 await p.waitForTimeout(850)
 await cd.send('HeapProfiler.collectGarbage')
 const m=Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map(t=>[t.name,t.value]))
 const data=await p.evaluate(async()=>{
 const gaps=[]
 for(let j=0;j<17;j++)gaps.push(await new Promise(r=>requestAnimationFrame(r)))
 return [document.body.dataset.screen,JSON.stringify(localStorage).length,gaps.slice(1).map((t,k)=>Math.round(t-gaps[k]))]
 })
 const row={i,heap:m.JSHeapUsedSize,listeners:m.JSEventListeners,nodes:m.Nodes,documents:m.Documents,pending:pending.size,peak,data}
 console.log(i,row.heap,row.listeners,row.nodes,data[0])
 samples.push(row)
 fs.writeFileSync(out+(process.env.IDLE?'idle.json':'cycle.json'),JSON.stringify({samples,times}))
 }
 if(i===24)break
 await open(p,'bakery')
 const start=performance.now()
 await p.locator('[data-packed]').tap()
 await p.locator('[data-packed]').waitFor({state:'hidden'})
 const latency=Math.round(performance.now()-start)
 await p.setViewportSize(size(3))
 await open(p,'shop')
 await open(p,'world')
 await p.setViewportSize(size(0))
 await open(p,'teach')
 const began=performance.now()
 await p.evaluate(i=>{__quest.closeAll();__quest.play(i%2?'simon':'bandejas')},i)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session()&&document.body.dataset.screen==='play')
 await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub')
 times.push([latency,Math.round(performance.now()-began)])
 }
}finally{await c.close()}
})()
