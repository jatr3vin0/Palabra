// Open an official exam early. Select first by position only and leave after three.
// Inspect the next ordinary lesson without answering it.
const {launch,visit,fixture,open,sleep,save,reload,shot,boot}=require('./core.cjs')
async function inspect(p){
 return p.evaluate(()=>{
 const m=JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}')
 const q=__quest,pack=q.pack()
 const outside=q.words.filter(w=>w.st>q.save().route+1&&m[w.id])
 return {future:outside.map(w=>[w.id,w.st,m[w.id].right,m[w.id].wrong,m[w.id].lesson?.length||0]),
 pack:pack?.words.length,fresh:pack?.fresh.length,oldFuture:pack?.review.filter(w=>!pack.fresh.includes(w)&&outside.some(v=>v.id===w.id)).map(w=>w.id),
 phase:document.querySelector('[data-meet]')?.dataset.meet,choices:document.querySelectorAll('[data-match]').length,stars:q.save().stars,exams:q.save().exams}
 })
}
;(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 for(const [seed,mode] of [[953,'three'],[953,'exit'],[1637,'three'],[3191,'three'],[3191,'none']]){
 const r={seed,mode}
 try{
 await fixture(p,2,0);await sleep(p,760);await reload(p)
 await p.evaluate(seed=>{let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)},seed)
 r.before=await inspect(p)
 if(mode!=='none'){
 await open(p,'missions')
 await p.locator('[data-mode="2"]').tap()
 await p.locator('[data-mission="oficial:B2"]').tap()
 await p.locator('button[aria-label="¡Jugar!"]').tap()
 await p.waitForFunction(()=>__quest.ready()&&__quest.session()?.def.id==='examen_b2',null,{timeout:14000})
 await sleep(p,1700)
 if(seed===953&&mode==='three')await shot(p,'earlyExam')
 r.taps=0
 if(mode==='three'){
 for(let j=0;j<5;j++){
 await p.touchscreen.tap(172,414);r.taps++
 await sleep(p,3000)
 const counts=await p.evaluate(()=>{const x=__quest.session();return [x.correct,x.wrong]})
 r.graded=counts
 if(counts[0]+counts[1]>=3)break
 }
 }
 await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub')
 }
 await sleep(p,850);await reload(p)
 r.restart=await inspect(p)
 await boot(p,'simon',1,1147,'launch')
 await sleep(p,1350);r.next=await inspect(p)
 if(seed===953)await shot(p,'afterExam-'+mode)
 await reload(p)
 }catch(e){r.error=e.message.slice(0,155);await p.screenshot({path:'/tmp/p2-placement.png'})}
 rows.push(r);console.log(seed,mode,r.graded,r.next?.oldFuture,r.next?.phase,r.error||'')
 save('placement',rows)
 if(rows.filter(x=>x.error).length>=2)break
 }
 }finally{await c.close()}
})()
