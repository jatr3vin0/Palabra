// Diagnostic quota failure while saving a win. Real IndexedDB, separate persistent browser per run.
const fs=require('node:fs'),{launch,visit,fixture,open,out}=require('./live.cjs')
const {rings,spots}=require('./cue.cjs')
const state=p=>p.evaluate(async()=>{
 const s=__quest.save(),e=JSON.parse(localStorage['palabra.quest.engage.v1']||'{}')
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('palabra-keep');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const get=k=>new Promise((resolve,reject)=>{const r=db.transaction('copies').objectStore('copies').get(k);r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const save='palabra.quest.save.v1',m='palabra.quest.mastery.v1'
 const compact=s=>s?[s.coins,s.bag||[],s.stars?.bandejas||0,s.plays?.bandejas||0,Object.values(s.stops||{}).reduce((a,b)=>a+b,0)]:null
 const overflow=compact(JSON.parse(await get('over|'+save)||'null'))
 const right=Object.values(JSON.parse(localStorage[m]||await get('over|'+m)||'{}')).reduce((a,b)=>a+b.right,0)
 const now=compact(JSON.parse((await get('-|now'))?.keys?.[save]||'null'))
 db.close()
 return {screen:document.body.dataset.screen,memory:compact(s),local:compact(JSON.parse(localStorage[save]||'null')),overflow,right,now,chest:e.pendingChests?.length,total:e.milesTotal}
})
;(async()=>{
 const native=!!process.env.REAL_LIMIT,extra=!!process.env.EXTRA,retry=!!process.env.CONTROL
 const file=out+(native?'nativeWin.json':'staleWin.json')
 const rows=retry?JSON.parse(fs.readFileSync(file)).filter(r=>r.seed!==817):extra?JSON.parse(fs.readFileSync(file)).filter(r=>r.seed!==612):[]
 for(const [seed,quota] of retry?[[817,false]]:extra?[[612,true]]:[[411,true],[581,true],[733,true],[411,false]]){
 const path=fs.mkdtempSync('/tmp/4bw-')
 console.log('Disposable profile',path)
 let c=await launch(0,0,path)
 try{
 if(native&&quota)await c.addInitScript(()=>{
 // Fill only our isolated origin. Leave enough for the fallback marker.
 if(localStorage.getItem('qa4b0'))return
 localStorage.setItem('familia.more','0')
 let count=0
 for(let n=1024*1024;n>=128;n/=2){
 for(let j=0;j<6;j++){
 try{localStorage.setItem('qa4b'+count,'x'.repeat(n));count++}
 catch{break}
 }
 }
 })
 else if(quota)await c.addInitScript(()=>{
 const original=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){
 if(['palabra.quest.save.v1','palabra.quest.mastery.v1'].includes(k))throw new DOMException('fixture','QuotaExceededError')
 return original.call(this,k,v)
 }
 })
 const p=await visit(c.pages()[0])
 await fixture(p,1,20)
 await p.evaluate(()=>{Object.assign(__quest.save(),{stage:2,gear:{belt:5}});__quest.copyNow()})
 await p.waitForTimeout(1500);await p.reload();await p.waitForFunction(()=>window.__quest)
 const q=await visit(await c.newPage());await open(q,'bakery')
 const start=await state(q);console.log(seed,JSON.stringify(start))
 await p.evaluate(seed=>{
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play('bandejas',undefined,undefined,1)
 },seed)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForTimeout(1200)
 const taps=[]
 for(let n=0;n<12;n++){
 if(n%3===0)await p.locator('[aria-label=Pista]').tap()
 let j=-1
 for(let trial=0;trial<5;trial++){
 await p.waitForTimeout(350)
 const scores=await rings(await p.screenshot())
 if(Math.max(...scores)>140){j=scores.indexOf(Math.max(...scores));break}
 }
 if(j<0){await p.screenshot({path:'/tmp/4b-no-ring.png'});break}
 await p.touchscreen.tap(...spots[j]);taps.push(j)
 await p.waitForTimeout(1050)
 }
 await p.waitForTimeout(5500)
 const win=await state(p)
 if(seed===411&&quota)await p.screenshot({path:out+(native?'nativeWin.png':'staleWin.png')})
 await q.locator('[data-buy=pan]').tap()
 await q.waitForTimeout(5200);await q.waitForFunction(()=>window.__quest)
 const spent=await state(q)
 await c.close()
 c=await launch(0,0,path)
 const r=await visit(c.pages()[0]);await r.waitForTimeout(900)
 const cold=await state(r)
 rows.push({seed,quota,start,taps,win,spent,cold})
 fs.writeFileSync(file,JSON.stringify(rows))
 console.log(JSON.stringify(rows.at(-1)))
 }finally{await c.close()}
 }
})()
