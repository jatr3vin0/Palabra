// Ordinary storage. A real album tap and an otherwise idle second page.
const {visit,launch,fixture,open,sleep,save,shot,reload}=require('./core.cjs')
const fs=require('fs')
async function snap(p){
 return p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 return {ink:e.ink,col:Object.values(e.words).filter(w=>w.col).length,badges:e.setsDone.length,points:Object.values(e.hist).reduce((a,b)=>a+b,0),visible:document.querySelectorAll('[data-collected]').length}
 })
}
;(async()=>{
 const rows=[]
 for(const [i,split] of [[0,true],[2,true],[1,true],[0,false],[1,false],[1,true]]){
 const engine=Number(i===1),path=fs.mkdtempSync('/tmp/p2-cr-')
 let c=await launch(engine,i,path)
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,15)
 await p.addInitScript(()=>{
 if(sessionStorage.set)return
 sessionStorage.set='1'
 const k='palabra.quest.engage.v1',e=JSON.parse(localStorage[k])
 e.ink=10;localStorage[k]=JSON.stringify(e)
 })
 await reload(p)
 const q=split?await visit(await c.newPage()):null
 await open(p,'album')
 const start=await snap(p)
 await p.locator('[data-craft]').first().tap();await sleep(p,1150)
 const paid=await snap(p)
 if(!rows.length)await shot(p,'crafted')
 if(split)await reload(q)
 else await sleep(p,900)
 const after=await snap(p)
 await c.close()
 c=await launch(engine,i,path)
 const r=await visit(c.pages()[0])
 await open(r,'album')
 const cold=await snap(r)
 if(!rows.length)await shot(r,'craftCold')
 rows.push({i,split,start,paid,after,cold})
 console.log(JSON.stringify(rows.at(-1)))
 save('craft',rows)
 }finally{await c.close()}
 }
})()
