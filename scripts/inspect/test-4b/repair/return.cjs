// Diagnostic return after absence. Let the lesson finish of its own accord.
// Check real labels and SRS at the first test, then inject one controlled miss.
const {arm,totals}=require('../second/recap.cjs')
const {launch,visit,reload,boot,save,shot,sleep,size}=require('../second/core.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const c=await launch(0,0,''),rows=[]
 try{
 const p=await visit(c.pages()[0]);await arm(p)
 for(const [seed,age,view] of [[411,7,0],[581,30,3],[733,90,2]]){
 await p.setViewportSize(size(view))
 await p.evaluate(age=>sessionStorage.scenario=JSON.stringify({age,h:'mastered'}),age)
 await reload(p)
 const r={seed,age,view,start:await totals(p),words:[]}
 rows.push(r)
 await boot(p,'bandejas',1,seed,'launch')
 const first=p.locator('[data-meet]').first()
 await first.waitFor()
 assert.equal(await first.getAttribute('data-meet'),'see')
 const start=Date.now()
 while(Date.now()-start<60000){
 const [phase,word]=await p.evaluate(()=>{const e=document.querySelector('[data-meet]');return [e?.dataset.meet,e?.dataset.now]})
 if(phase==='recap')break
 if(phase==='see'&&word&&!r.words.includes(word)){
 r.words.push(word)
 if(r.words.length===1){await sleep(p,680);await shot(p,'refresh'+view)}
 }
 await sleep(p,160)
 }
 assert.equal(r.words.length,4)
 await sleep(p,950)
 r.presented=await totals(p)
 assert.equal(r.presented.wrongs,0)
 assert.deepEqual(r.presented.refresh,['shown','shown','shown','shown'])
 const other=await p.evaluate(()=>[...document.querySelectorAll('[data-match]')].findIndex(x=>x.dataset.match!==document.querySelector('[data-meet=recap]').dataset.now))
 assert(other>=0)
 await p.locator('[data-match]').nth(other).tap()
 await sleep(p,1900);await reload(p)
 r.cold=await totals(p);save('returns',rows)
 assert.equal(r.cold.wrongs,1)
 assert.equal(r.cold.refresh.filter(x=>x==='retry').length,1)
 console.log(age,view,r.cold.boxes)
 }
 }finally{save('returns',rows);await c.close()}
})()
