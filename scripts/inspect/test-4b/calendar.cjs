// Synthetic device clock. Advance only the civil date, never the animation clock.
const {visit,launch,fixture,out}=require('./live.cjs')
const fs=require('node:fs')
const read=p=>p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 return [e.lastDay,e.days,e.chestsOpened,__quest.save().coins,!!document.querySelector('[data-stage=daily]')]
})
;(async()=>{
 const results=[]
 for(const [i,gap] of [[0,2],[0,3],[3,3],[2,8],[1,3]]){
 const c=await launch(+(i===1),i,'')
 try{
 const p=c.pages()[0]
 await p.clock.setFixedTime(new Date('2026-06-01T23:59:58Z'))
 await visit(p);await fixture(p,1,0)
 await p.waitForTimeout(750)
 const rows=[await read(p)]
 for(const day of [gap,0,gap,0,gap,gap]){
 await p.clock.setFixedTime(new Date(Date.UTC(2026,5,1+day,day?0:23,day?0:59,day?2:58)))
 await p.reload();await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(900)
 rows.push(await read(p))
 if(i===0&&gap===3&&rows.length===4)await p.screenshot({path:out+'repeat.png'})
 }
 console.log(i,gap,rows)
 results.push({i,gap,rows});fs.writeFileSync(out+'calendar.json',JSON.stringify(results))
 }finally{await c.close()}
 }
})()
