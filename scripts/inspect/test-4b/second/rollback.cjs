// Compare restoring two prior saved days inside one clock minute vs
// separate minutes. The clock ticks at normal speed between interventions.
const {launch,open,visit,fixture,shot,save,sleep}=require('./core.cjs')
const fs=require('fs')
async function copies(p){
 return p.evaluate(async()=>{
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('palabra-keep');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const get=f=>new Promise((resolve,reject)=>{const r=f(db.transaction('copies').objectStore('copies'));r.onsuccess=()=>resolve(r.result);r.onerror=reject})
 const all=[]
 const pick=store=>[JSON.parse(store['palabra.quest.save.v1']||'{}').coins,Object.keys(JSON.parse(store['palabra.quest.mastery.v1']||'{}')).length]
 for(const k of (await get(s=>s.getAllKeys())).filter(k=>k.startsWith('-|'))){
 const c=await get(s=>s.get(k));all.push([k.slice(2),...pick(c.keys)])
 }
 db.close()
 return {balance:__quest.save().coins,active:pick(localStorage),all,time:Date.now()}
 })
}
async function panel(p,code){
 await open(p,'parent')
 const press=async digits=>{for(const d of digits)await p.locator('[data-key="'+d+'"]').tap()}
 if(await p.locator('[data-sum]').isVisible()){
 const [a,b]=(await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
 await press(String(a*b));await sleep(p,500)
 }
 await press(code)
 await p.locator('[data-keep=page]').tap()
 await p.locator('[data-copy]').first().waitFor()
 await sleep(p,540)
 return p.locator('[data-copy] [data-own] span:last-child').allTextContents().then(a=>a.map(x=>Number(x.replace(/\D/g,''))))
}
async function choose(p,expected){
 const t=p.locator('[data-copy]').filter({hasText:new RegExp('🪙\\s*'+expected+'\\b')}).first()
 await t.locator('button').tap()
 await p.locator('[data-keep=yes]').waitFor()
 const start=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame(),timeout:17000})
 await p.locator('[data-keep=yes]').tap()
 await start;await p.waitForFunction(()=>window.__quest,null,{timeout:19000})
 await sleep(p,1050)
}
async function trial(i,gap,amount){
 const path=fs.mkdtempSync('/tmp/p2-history-'),r={i,gap,amount}
 const code=String(require('crypto').randomInt(1000,10000))
 let c=await launch(i,i,path)
 try{
 await c.addInitScript(()=>{
 const now=Date.now
 Date.now=()=>now()+Number(sessionStorage.offset4||0)
 })
 let p=await visit(c.pages()[0]);await fixture(p,1,11)
 await p.evaluate(async amount=>{
 const q=__quest,now=Date.now()
 for(const [days,price,k] of [[-2,11,0],[-1,23,2],[0,amount,3]]){
 sessionStorage.offset4=String(days*86400000)
 q.save().coins=price
 if(k)q.learn(k)
 await q.copyNow()
 }
 },amount)
 await sleep(p,1100)
 r.menu1=await panel(p,code)
 // Move the starting wall clock to the beginning of a minute. Timers
 // and the actual interaction delays are unchanged.
 await p.evaluate(()=>sessionStorage.offset4=String(-(Date.now()%60000)+1000))
 r.before=await copies(p)
 if(amount===81)await shot(p,'historyStart')
 await choose(p,23)
 r.first=await copies(p)
 if(gap)await p.evaluate(()=>sessionStorage.offset4=String(Number(sessionStorage.offset4)+60000))
 r.menu2=await panel(p,code)
 if(amount===81)await shot(p,'historySecond')
 r.between=await copies(p)
 await choose(p,11)
 r.second=await copies(p)
 r.menu3=await panel(p,code)
 if(amount===81)await shot(p,'historyEnd')
 r.last=await copies(p)
 await c.close();c=await launch(i,i,path)
 p=await visit(c.pages()[0]);await sleep(p,1100)
 r.reopened=await copies(p)
 }catch(e){
 // Never record keypad text.
 r.error=e.name+' in '+(r.second?'restart':r.menu2?'second':r.menu1?'first':'setup')
 }finally{await c.close();fs.rmSync(path,{recursive:true,force:true})}
 return r
}
;(async()=>{
 const rows=[]
 for(const args of JSON.parse(process.env.PLAN||'[[0,0,81],[0,1,82],[0,0,83],[1,0,84],[1,1,85]]')){
 const r=await trial(...args);rows.push(r);save(process.env.OUTPUT||'rollback',rows)
 console.log(r.amount,r.error||'',r.menu1,r.menu2,r.menu3,r.reopened?.all)
 if(rows.filter(r=>r.error).length>=2)break
 }
})()
