const {visit,launch,fixture,out}=require('./live.cjs')
const {rings,spots,read}=require('./cue.cjs')
const fs=require('node:fs')
const account=p=>p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1']),s=__quest.save()
 return {coins:s.coins,stars:s.stars,plays:s.plays,stops:s.stops,miles:e.miles,total:e.milesTotal,opened:e.chestsOpened,pending:e.pendingChests?.map(g=>g.kind),screen:document.body.dataset.screen}
})
async function hunt(seed,mode){
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,0)
 await p.evaluate(()=>{
 Object.assign(__quest.save(),{stage:2,gear:{belt:5}})
 __quest.copyNow()
 })
 await p.waitForTimeout(900)
 if(process.argv[2]!=='win')await p.addInitScript(()=>{
 if(sessionStorage.campSeed)return
 sessionStorage.campSeed='1'
 const key='palabra.quest.engage.v1',e=JSON.parse(localStorage[key])
 e.miles=e.milesTotal=89;localStorage[key]=JSON.stringify(e)
 })
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const start=await account(p)
 if(start.miles!==(process.argv[2]==='win'?0:89))throw Error('fixture failed')
 await p.evaluate(seed=>{
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play('bandejas',undefined,undefined,1)
 },seed)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForTimeout(1200)
 const began=Date.now(),steps=[]
 for(let n=0;n<(mode==='win'?12:3);n++){
 if(n%3===0)await p.locator('[aria-label=Pista]').tap()
 let j=-1
 for(let trial=0;trial<5;trial++){
 await p.waitForTimeout(350)
 const scores=await rings(await p.screenshot())
 if(Math.max(...scores)>140){j=scores.indexOf(Math.max(...scores));break}
 }
 if(j<0)break
 await p.touchscreen.tap(...spots[j])
 await p.waitForTimeout(1050)
 steps.push([j,await read(p)])
 }
 const pre=await account(p)
 if(mode==='exit')await p.locator('[aria-label=Salir]').tap()
 if(mode==='reload')await p.reload()
 if(mode==='control')await p.evaluate(()=>__quest.session().end(false))
 await p.waitForTimeout(5500)
 const elapsed=Date.now()-began,post=await account(p)
 if(seed===411)await p.screenshot({path:out+mode+'.png'})
 await p.reload();await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(850)
 const cold=await account(p)
 return {mode,seed,start,steps,pre,elapsed,post,cold}
 }finally{await c.close()}
}
;(async()=>{
 const all=[]
 for(const mode of process.argv.slice(2))for(const seed of [411,581,733]){
 const r=await hunt(seed,mode)
 console.log(mode,seed,r.steps.length,JSON.stringify(r.cold))
 all.push(r);fs.writeFileSync(out+'hunt-'+process.argv[2]+'.json',JSON.stringify(all))
 }
})()
