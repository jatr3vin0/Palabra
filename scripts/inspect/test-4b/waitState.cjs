// Observe whether a rendered choice is waiting for input. No answer selection.
const {launch,visit,fixture,out}=require('./live.cjs'),fs=require('node:fs')
;(async()=>{
 const c=await launch(0,0,''),rows=[]
 try{
 const p=await visit(c.pages()[0])
 for(const game of ['carrera','carriles']){
 await fixture(p,1,0)
 await p.reload();await p.waitForFunction(()=>window.__quest)
 await p.evaluate(g=>{
 let n=8801;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play(g,undefined,undefined,1)
 },game)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForFunction(()=>__quest.session()?.scene.listening?.(),null,{timeout:19000}).catch(()=>{})
 const sample=()=>p.evaluate(()=>{
 const c=__quest.session()
 return [c?.t,c?.scene.listening?.(),c?.correct,c?.wrong,document.body.dataset.screen]
 })
 const before=await sample()
 await p.waitForTimeout(3500)
 const after=await sample()
 await require('sharp')(await p.screenshot()).webp().toFile(out+game+'Wait.webp')
 rows.push({game,before,after})
 console.log(rows.at(-1))
 fs.writeFileSync(out+'waiting.json',JSON.stringify(rows))
 }
 }finally{await c.close()}
})()
