// RNG fault fixture. Bias random draws into one reward band during reload.
const {visit,launch,fixture,out}=require('./live.cjs'),fs=require('node:fs')
;(async()=>{
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0]);await fixture(p,1,0);await p.waitForTimeout(800)
 await p.addInitScript(()=>{
 if(!sessionStorage.roll)return
 const k='palabra.quest.engage.v1',s='palabra.quest.save.v1',e=JSON.parse(localStorage[k]),save=JSON.parse(localStorage[s])
 const low=Number(sessionStorage.roll);delete sessionStorage.roll
 Object.assign(save,{stage:1,coins:0,gear:{}})
 Object.assign(e,{lastDay:'2026-06-01',visits:[],days:6,chestsOpened:0,ink:0,words:{},goldenUntil:0})
 localStorage[s]=JSON.stringify(save);localStorage[k]=JSON.stringify(e)
 localStorage.removeItem('familia.best1') // joined with worker 4: a smaller progress is taken for a loss and the full copy comes back; here the smaller one is meant
 const r=Math.random
 Math.random=()=>low+.005*r()
 })
 const read=()=>p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1']),s=__quest.save()
 return [s.coins,s.gear,e.days,e.chestsOpened,e.ink,Object.keys(e.words).length,e.goldenUntil>0,e.pendingChests||[]]
 })
 const rows=[]
 for(const low of [.10,.86,.90,.94,.96]){
 await p.evaluate(low=>sessionStorage.roll=String(low),low)
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const panel=p.locator('[data-stage=daily]')
 await panel.waitFor();await p.waitForTimeout(1200)
 if(low===.90)await p.screenshot({path:out+'dailyGear.png'})
 const shown=await read()
 await panel.locator('button').last().tap();await p.waitForTimeout(1100)
 const accepted=await read()
 await p.reload();await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(800)
 const reload=await read()
 rows.push({low,shown,accepted,reload})
 console.log(low,reload)
 fs.writeFileSync(out+'dailyGear.json',JSON.stringify(rows))
 }
 }finally{await c.close()}
})()
