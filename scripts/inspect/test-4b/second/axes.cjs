// Actual touch and delayed release across rotations. Diagnostic scene entry only.
const {launch,visit,fixture,boot,state,sleep,size,reload,save}=require('./core.cjs')
const {reach}=require('./observe.cjs')
const games=require('../../../../docs/test-evidence-4b/matrix.json').games
async function read(p){
 return p.evaluate(()=>{
 const q=__quest,c=q.session()
 return [[...q.engine.dpadHeld],document.querySelectorAll('[data-held]').length,c?.ptr?.down,c?.correct,c?.wrong,c?.over,document.querySelectorAll('#arcade-controls').length,document.visibilityState]
 })
}
;(async()=>{
 const c=await launch(0,0,''),rows=[]
 try{
 const p=await visit(c.pages()[0]),s=await c.newCDPSession(p)
 await fixture(p,1,0)
 let current
 p.on('pageerror',e=>{if(current)current.error=e.message.slice(0,145)})
 const fire=(type,touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints})
 for(const [g] of games){
 const r={g};current=r
 try{
 await boot(p,g,1,1861)
 await sleep(p,560)
 const sel='#arcade-controls button[data-dir=right]'
 r.before=await read(p)
 if(await reach(p,sel)){
 r.access=true
 const rect=await p.locator(sel).boundingBox()
 const xy={x:rect.x+rect.width/2,y:rect.y+rect.height/2}
 await fire('touchStart',[xy]);await sleep(p,240)
 r.pressed=await read(p)
 await p.setViewportSize(size(3));await sleep(p,310)
 r.turn=await read(p)
 if(['invasores','empuja','carrera','laberinto'].includes(g)){
 await s.send('Page.setWebLifecycleState',{state:'frozen'});await new Promise(f=>setTimeout(f,700))
 await s.send('Page.setWebLifecycleState',{state:'active'});await p.bringToFront()
 }
 await fire('touchEnd',[]);await sleep(p,350);r.released=await read(p)
 await p.setViewportSize(size(0));await sleep(p,410)
 r.returned=await read(p)
 }else r.access=false
 await p.evaluate(()=>__quest.hub());await sleep(p,180)
 r.hub=await read(p)
 }catch(e){r.failed=e.message.slice(0,105);await fire('touchEnd',[]).catch(()=>{});await p.setViewportSize(size(0))}
 rows.push(r)
 if(rows.length%8===0||rows.length===games.length){
 const a=await state(p);await reload(p);const b=await state(p)
 r.reopen=[a.coins,b.coins,a.rights,b.rights,a.misses,b.misses,b.screen]
 console.log(rows.length,rows.filter(x=>x.pressed?.[0]?.length).length,rows.filter(x=>x.turn?.[0]?.length||x.error||x.failed).map(x=>x.g))
 }
 save('axes',rows)
 }
 }finally{await c.close()}
})()
