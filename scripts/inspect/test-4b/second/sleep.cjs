// A suspended bakery, offline earning and an old tab coming back.
// The after-open mode exceeds the application's reserved space with real cards.
const {launch,visit,open,fixture,save,sleep,shot}=require('./core.cjs')
const {snapshot,cold,fill}=require('./loss.cjs')
const fs=require('fs')
async function trial(mode,seed){
 const dir=fs.mkdtempSync('/tmp/p2-nap-')
 let c=await launch(0,0,dir)
 const r={mode,seed,nav:0}
 try{
 if(mode==='native'||mode==='release')await c.addInitScript('if(!localStorage.qa4b0&&!localStorage.qa4bDone)('+fill.toString()+')()')
 const a=await visit(c.pages()[0]);await fixture(a,1,30);await sleep(a,980)
 const b=await visit(await c.newPage())
 await open(b,'bakery');await sleep(b,930)
 b.on('framenavigated',f=>{if(f===b.mainFrame())r.nav++})
 r.before=await snapshot(b)
 const session=await c.newCDPSession(b)
 await session.send('Page.setWebLifecycleState',{state:'frozen'})
 await sleep(a,730)
 if(mode==='late')r.fill=await a.evaluate(fill)
 await c.setOffline(true)
 await a.evaluate(async([seed,late])=>{
 const q=__quest
 q.save().coins+=seed
 for(let i=3;i<(late?17:4);i++)q.learn(i)
 await q.copyNow()
 },[seed,mode==='late'])
 await sleep(a,1600);r.earned=await snapshot(a)
 if(mode==='release')await a.evaluate(()=>{
 for(const k of Object.keys(localStorage))if(k.startsWith('qa4b'))localStorage.removeItem(k)
 localStorage.qa4bDone='1'
 })
 await c.setOffline(false)
 await session.send('Page.setWebLifecycleState',{state:'active'})
 await b.bringToFront();await sleep(b,1750)
 await b.waitForFunction(()=>window.__quest)
 r.resume=await snapshot(b)
 if(await b.locator('[data-buy=pan]').isVisible()){
 r.tapped=true
 await b.locator('[data-buy=pan]').tap()
 }
 await sleep(b,1500)
 await b.waitForFunction(()=>window.__quest)
 r.paid=await snapshot(b)
 await c.close();c=await launch(0,0,dir)
 r.cold=await cold(c);const p=await visit(c.pages()[0]);await sleep(p,900)
 r.final=await snapshot(p)
 }catch(e){r.error=e.message.slice(0,142)}
 finally{await c.close();fs.rmSync(dir,{recursive:true,force:true})}
 return r
}
;(async()=>{
 const rows=[]
 for(const [mode,seed] of [['normal',51],['late',53],['native',51],['release',59],['native',61],['native',67]]){
 const r=await trial(mode,seed)
 rows.push(r);save('sleep',rows)
 console.log(mode,seed,r.nav,r.error||'',r.earned?.location,r.earned?.primary[15],r.resume?.active?.[0],r.final?.primary?.[0],r.final?.primary?.[15])
 if(rows.filter(r=>r.error).length>=2)break
 }
})()
