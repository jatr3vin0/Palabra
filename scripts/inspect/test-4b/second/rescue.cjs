// Same-day backup survival. No editing either tab once the old purchase is accepted.
const {launch,visit,fixture,open,sleep,save,shot,reload}=require('./core.cjs')
const {snapshot,fill}=require('./loss.cjs')
const fs=require('fs')
async function parent(p){
 await open(p,'parent')
 const [a,b]=(await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
 for(const d of String(a*b))await p.locator('[data-key="'+d+'"]').tap()
 await sleep(p,400)
 for(const d of String(require('crypto').randomInt(1000,10000)))await p.locator('[data-key="'+d+'"]').tap()
 await p.waitForSelector('[data-keep=page]')
}
async function run(i,mode,index){
 const path=fs.mkdtempSync('/tmp/p2-resc-')
 let c=await launch(i,i,path)
 const r={i,mode,index}
 try{
 if(mode!=='normal')await c.addInitScript('if(!localStorage.qa4b0)('+fill.toString()+')()')
 const p=await visit(c.pages()[0]);await fixture(p,1,30)
 await p.evaluate(()=>__quest.card(__quest.words[0].id));await sleep(p,800)
 const b=await visit(await c.newPage());await open(b,'bakery')
 await b.evaluate(()=>__quest.card(__quest.words[0].id));await sleep(b,950)
 await p.evaluate(()=>{const q=__quest;q.learn(3);q.save().coins=70;return q.copyNow()})
 await sleep(p,1350)
 r.saved=await snapshot(p)
 await b.locator('[data-buy=pan]').tap();await sleep(b,1450)
 r.bought=await snapshot(b)
 if(mode==='exit'){
 await reload(b);await sleep(b,800)
 r.reload=await snapshot(b)
 }else{
 await parent(b)
 r.parent=await snapshot(b)
 await b.locator('[data-keep=page]').tap()
 await b.locator('[data-copy]').first().waitFor()
 await sleep(b,850);r.panel=await snapshot(b)
 r.offered=await b.locator('[data-copy]').count()
 if(index===0)await shot(b,'rescue')
 }
 await c.close();c=await launch(i,i,path)
 const t=await visit(c.pages()[0]);await sleep(t,700);r.restarted=await snapshot(t)
 }catch(e){r.error=e.message.slice(0,150);await c.pages().at(-1)?.screenshot({path:'/tmp/p2-resc.png'}).catch(()=>{})}
 finally{await c.close()}
 return r
}
;(async()=>{
 const rows=[]
 for(const [j,[i,mode]] of [[0,'panel'],[1,'panel'],[0,'panel'],[0,'normal'],[0,'exit'],[1,'exit'],[0,'exit']].entries()){
 const r=await run(i,mode,j);rows.push(r);save('rescue',rows)
 console.log(i,mode,r.error||'',...[r.saved,r.bought,r.parent,r.panel,r.reload,r.restarted].map(s=>s?[s.primary[0],s.primary[15],s.copies.now?.[0],s.copies.day?.[0]].join(':'):'-'))
 if(rows.filter(x=>x.error).length===2)break
 }
})()
