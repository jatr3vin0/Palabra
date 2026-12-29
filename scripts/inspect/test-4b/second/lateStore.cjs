// Slow only the initial success callback on a real IndexedDB open.
// Never forge the returned database, a save or a quota exception.
const {launch,visit,open,fixture,save,shot,sleep}=require('./core.cjs')
const {snapshot,fill,cold}=require('./loss.cjs')
const fs=require('fs')
function lag({ms,direct}){
 const open=IDBFactory.prototype.open
 window.signals=[]
 if(direct){
 window.writes4=[]
 const setter=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){
 if(/^palabra[.]quest[.](save|mastery|engage)[.]v1$/.test(k)&&writes4.length<10)writes4.push([k.split('.')[2],v.length,Math.round(performance.now())])
 return setter.apply(this,arguments)
 }
 window.begin4=['save','mastery','engage'].map(f=>localStorage['palabra.quest.'+f+'.v1']?.length)
 }
 IDBFactory.prototype.open=function(...args){
 const req=open.apply(this,args)
 if(args[0]!=='palabra-keep'||!args[1]||signals.length)return req
 const begin=performance.now()
 signals.push(['open',0])
 req.addEventListener('success',ev=>{
 const fn=req.onsuccess
 if(!fn)return
 ev.stopImmediatePropagation()
 signals.push(['success',Math.round(performance.now()-begin)])
 setTimeout(()=>{signals.push(['deliver',Math.round(performance.now()-begin)]);fn.call(req,ev)},ms)
 })
 return req
 }
}
async function inspect(p){
 const s=await snapshot(p)
 return {...s,...await p.evaluate(()=>({
 more:localStorage['familia.more'],signals:window.signals,begin4:window.begin4,writes4:window.writes4,
 screen:document.body.dataset.screen,chooser:!!document.querySelector('[data-pilgrim]'),selected:!!__quest.save()?.gender,
 warning:[...document.querySelectorAll('[role=alert],[aria-live]')].filter(x=>x.innerText.trim()).length
 }))}
}
async function trial(i,ms,pressure,seed,mode){
 const dir=fs.mkdtempSync('/tmp/p2-slow-'),r={i,ms,pressure,seed,mode}
 let c=await launch(i,i,dir)
 try{
 if(pressure)await c.addInitScript('if(!localStorage.qa4b0)('+fill.toString()+')()')
 let p=await visit(c.pages()[0]);await fixture(p,1,seed)
 await p.evaluate(()=>{__quest.learn(3);return __quest.copyNow()})
 await sleep(p,1800);r.saved=await inspect(p)
 if(mode==='direct'){
 await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('qa4b'))localStorage.removeItem(k)})
 r.ready=await inspect(p)
 }
 if(mode==='stale'){
 await open(p,'bakery');await p.locator('[data-buy=pan]').tap();await sleep(p,680)
 r.sale=await inspect(p)
 }
 await c.close();c=await launch(i,i,dir)
 if(mode!=='direct')r.cold=await cold(c)
 if(['available','adopt'].includes(mode))await c.pages()[0].evaluate(()=>{
 for(const k of Object.keys(localStorage))if(k.startsWith('qa4b'))localStorage.removeItem(k)
 })
 await c.addInitScript(lag,{ms,direct:mode==='direct'})
 p=await visit(c.pages()[0]);await sleep(p,Math.max(1800,ms+450))
 r.delayed=await inspect(p)
 if(seed===91)await shot(p,'startupDelay')
 if((mode==='adopt'||mode==='direct')&&r.delayed.chooser){
 await p.locator('[data-pilgrim=girl]').tap();await p.locator('.pal-start .pal-next').tap()
 await sleep(p,1700);r.created=await inspect(p)
 if(seed===124)await shot(p,'replacement')
 }
 if(mode==='free')await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('qa4b'))localStorage.removeItem(k)})
 await c.close();c=await launch(i,i,dir)
 r.beforeOpen=await cold(c)
 p=await visit(c.pages()[0]);await sleep(p,1800);r.normal=await inspect(p)
 if(seed===91)await shot(p,'startupNext')
 if(mode==='direct'&&r.created){
 await open(p,'parent')
 const [a,b]=(await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
 for(const d of String(a*b))await p.locator('[data-key="'+d+'"]').tap()
 await sleep(p,500)
 for(const d of String(require('crypto').randomInt(1000,10000)))await p.locator('[data-key="'+d+'"]').tap()
 await p.locator('[data-keep=page]').tap()
 await p.locator('[data-copy]').first().waitFor()
 await sleep(p,1100)
 r.panel=await inspect(p)
 r.options=await p.locator('[data-copy] [data-own] span:last-child').allTextContents().then(a=>a.map(x=>Number(x.replace(/\D/g,''))))
 if(seed===165)await shot(p,'startupPanel')
 }
 if(mode==='adopt'){
 await sleep(p,5000)
 r.idle=await inspect(p)
 if(seed===124)await shot(p,'afterCreation')
 }
 if(mode==='resume'&&r.normal.chooser){
 await p.locator('[data-pilgrim=boy]').tap();await p.locator('.pal-start .pal-next').tap();await sleep(p,5200)
 r.newUser=await inspect(p)
 }
 await c.close();c=await launch(i,i,dir)
 p=await visit(c.pages()[0]);await sleep(p,1750);r.again=await inspect(p)
 }catch(e){r.error=e.message.slice(0,156)}
 finally{await c.close();fs.rmSync(dir,{recursive:true,force:true})}
 return r
}
;(async()=>{
 const rows=[]
 const plans=[[0,2240,true,91,'idle'],[0,320,true,92,'idle'],[1,2240,true,93,'idle'],[0,2240,true,94,'free'],[0,2240,false,95,'idle'],[0,2240,true,96,'resume'],[1,300,true,97,'idle']]
 for(const plan of (process.env.PLANS?JSON.parse(process.env.PLANS):plans)){
 const r=await trial(...plan);rows.push(r);save(process.env.OUTPUT||'lateStore',rows)
 console.log(plan[3],r.error||'',r.delayed?.signals,...[r.saved,r.delayed,r.normal,r.again].map(x=>[x?.more,x?.active?.[0],x?.primary?.[15],x?.chooser].join('/')))
 if(rows.filter(r=>r.error).length>=2)break
 }
})()
