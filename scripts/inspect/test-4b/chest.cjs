// Diagnostic chest queue, matching RNG band to dailyGear.cjs
const {visit,launch,fixture,out,size}=require('./live.cjs'),fs=require('node:fs')
;(async()=>{
 const rows=[]
 for(const kind of ['camp','milestone','first']){
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,0);await p.waitForTimeout(650)
 await p.addInitScript(kind=>{
 if(sessionStorage.set)return
 sessionStorage.set='1'
 const k='palabra.quest.engage.v1',s='palabra.quest.save.v1',e=JSON.parse(localStorage[k]),save=JSON.parse(localStorage[s])
 save.stage=1;e.pendingChests=[{kind,type:'chest',reason:'fixture'}]
 localStorage[s]=JSON.stringify(save);localStorage[k]=JSON.stringify(e)
 const r=Math.random;Math.random=()=>.9+.005*r()
 },kind)
 const reload=async()=>{await p.reload();await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(850)}
 const read=()=>p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1']),s=__quest.save()
 return [e.chestsOpened,e.pendingChests?.length,e.revealed?.map(g=>g.type),s.gear,s.coins,e.ink]
 })
 await reload()
 const b=await p.locator('[data-stage=chest] button[aria-label=Abrir]').boundingBox()
 const tap=()=>p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 await tap();await tap()
 await p.setViewportSize(size(3))
 await p.waitForTimeout(1200)
 const opened=await read()
 await reload()
 const resumed=await read()
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap()
 await p.waitForTimeout(900);await reload()
 const final=await read()
 console.log(kind,final)
 rows.push({kind,opened,resumed,final});fs.writeFileSync(out+'chest.json',JSON.stringify(rows))
 }finally{await c.close()}
 }
})()
