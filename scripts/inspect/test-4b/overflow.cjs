// Fault injection only. Require the game's actual IndexedDB fallback for the save.
const fs=require('node:fs')
const {launch,visit,fixture,open,out}=require('./live.cjs')
async function state(p){
 return p.evaluate(async()=>{
 const key='palabra.quest.save.v1'
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('palabra-keep');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const have=await new Promise((resolve,reject)=>{const r=db.transaction('copies').objectStore('copies').get('over|'+key);r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 db.close()
 const bag=s=>s?[s.coins,s.bag||[]]:null
 return {memory:bag(__quest.save()),local:bag(JSON.parse(localStorage[key]||'null')),overflow:bag(JSON.parse(have||'null')),wallet:document.querySelector('[data-wallet]')?.innerText,checked:Array.from(document.querySelectorAll('[data-food]')).filter(a=>!a.querySelector('[data-buy]')).map(a=>a.dataset.food)}
 })
}
;(async()=>{
 const rows=[]
 for(const [i,split,quota] of [[0,true,true],[2,true,true],[3,true,true],[0,false,true],[0,true,false],[1,true,true]]){
 const path=fs.mkdtempSync('/tmp/4bo-')
 let c=await launch(+(i===1),i,path)
 try{
 if(quota)await c.addInitScript(()=>{
 const original=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){
 if(k==='palabra.quest.save.v1')throw new DOMException('fixture','QuotaExceededError')
 return original.call(this,k,v)
 }
 })
 const p=await visit(c.pages()[0])
 await fixture(p,1,20);await p.waitForTimeout(950)
 const q=split?await visit(await c.newPage()):p
 await open(p,'bakery');if(split)await open(q,'bakery')
 const start=await state(q)
 const order=i===2?['miel','pan']:['pan','miel']
 const buy=async(t,k)=>{
 await t.locator('[data-buy='+k+']').tap()
 await t.waitForTimeout(1250)
 await t.waitForFunction(()=>window.__quest)
 return state(t)
 }
 const a=await buy(p,order[0]),b=await buy(q,order[1])
 if(i===0&&split&&quota){await p.screenshot({path:out+'overA.png'});await q.screenshot({path:out+'overB.png'})}
 await c.close()
 c=await launch(+(i===1),i,path)
 const r=await visit(c.pages()[0])
 await open(r,'bakery')
 const cold=await state(r)
 rows.push({i,split,quota,order,start,a,b,cold})
 console.log(JSON.stringify(rows.at(-1)))
 fs.writeFileSync(out+'overflow.json',JSON.stringify(rows))
 }finally{await c.close()}
 }
})()
