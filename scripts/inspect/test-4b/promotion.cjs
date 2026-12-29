const {visit,launch,fixture,out}=require('./live.cjs')
const fs=require('node:fs')
async function status(p){
 return p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 const m=JSON.parse(localStorage['palabra.quest.mastery.v1'])
 return {points:Object.values(e.hist).reduce((a,b)=>a+b,0),changed:Object.entries(e.words).filter(([k,v])=>v.g.includes('bandejas')).map(([k,v])=>[k,v.pk,v.c,v.m,m[k]?.wrong,m[k]?.right]),wrong:__quest.session()?.wrong,correct:__quest.session()?.correct}
 })
}
;(async()=>{
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,0)
 await p.waitForTimeout(700)
 await p.addInitScript(()=>{
 const k='palabra.quest.engage.v1',e=JSON.parse(localStorage[k])
 if(!sessionStorage.pending)return
 const kind=sessionStorage.pending
 delete sessionStorage.pending
 e.hist={};e.words={}
 for(const id in JSON.parse(localStorage['palabra.quest.mastery.v1'])){
 e.words[id]=kind==='golden'?{e:8,c:6,m:2,g:['simon','conecta','parejas'],h:'11111100',lc:Date.now()-3600000,ret:1,r14:0,pk:4,col:1}:
 kind==='mastered'?{e:5,c:5,m:0,g:['simon','conecta'],h:'11111',lc:Date.now()-3600000,ret:1,r14:0,pk:3,col:1}:
 {e:4,c:4,m:0,g:['simon'],h:'1111',lc:Date.now()-3600000,ret:0,r14:0,pk:2,col:1}
 }
 localStorage[k]=JSON.stringify(e)
 })
 const rows=[]
 for(const kind of ['golden','mastered','known'])for(const seed of [411,581,612,733]){
 await p.evaluate(k=>sessionStorage.pending=k,kind)
 await p.reload();await p.waitForFunction(()=>window.__quest)
 await p.evaluate(seed=>{
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play('bandejas',undefined,undefined,1)
 },seed)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForTimeout(1400)
 const before=await status(p)
 // Fixed bottom tray and first-tray comparator. Never read the target.
 const tap=seed===733?[90,373]:[180,503]
 await p.touchscreen.tap(...tap);await p.waitForTimeout(1050)
 const after=await status(p)
 if(seed===411)await p.screenshot({path:out+kind+'.png'})
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const reopened=await status(p)
 rows.push({kind,seed,before,tap,after,reopened})
 console.log(kind,seed,after.wrong,after.points,after.changed)
 fs.writeFileSync(out+'promotion.json',JSON.stringify(rows))
 }
 }finally{await c.close()}
})()
