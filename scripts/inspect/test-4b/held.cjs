// Diagnostic focus placement, actual key and pointer input.
const {visit,launch,fixture,open,out}=require('./live.cjs')
const fs=require('node:fs')
async function read(p){
 return p.evaluate(()=>{
 const s=__quest.save(),saved=JSON.parse(localStorage['palabra.quest.save.v1'])
 return {ui:document.querySelector('[data-wallet]')?.innerText,added:!!document.querySelector('[data-food=miel]')&&!document.querySelector('[data-buy=miel]'),memory:[s.coins,s.bag||[]],disk:[saved.coins,saved.bag||[]]}
 })
}
;(async()=>{
 const rows=[]
 for(const mode of ['single','held','key'])for(const i of [0,2,3]){
 const c=await launch(0,i,'')
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,20)
 const q=mode==='single'?p:await visit(await c.newPage())
 await open(p,'bakery');if(q!==p)await open(q,'bakery')
 const button=q.locator('[data-buy=miel]')
 const cd=await c.newCDPSession(q)
 if(mode==='key')await button.focus()
 if(mode==='held'){
 const r=await button.boundingBox()
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
 }
 await p.locator('[data-buy=pan]').tap()
 await p.waitForTimeout(300)
 const a=await read(p)
 if(mode==='key')await q.keyboard.press('Enter')
 else if(mode==='held')await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 else await button.tap()
 await q.waitForTimeout(900);await q.waitForFunction(()=>window.__quest)
 const b=await read(q)
 if(i===0&&mode!=='single')await q.screenshot({path:out+mode+'.png'})
 await q.reload();await q.waitForFunction(()=>window.__quest)
 const reload=await read(q)
 rows.push({mode,i,a,b,reload})
 console.log(mode,i,b.added,b.disk,reload.memory)
 fs.writeFileSync(out+'held.json',JSON.stringify(rows))
 }finally{await c.close()}
 }
})()
