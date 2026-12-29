// Compare ordinary misses and hits on the very same board.
// Only the label shown in [data-ask] and the recorded picture layout
// determine the tap. Do not continue when a target has moved or changed.
const {launch,visit,fixture,sleep,boot,save,shot,state,reload,size}=require('./core.cjs')
const {spots}=require('../cue.cjs')
const {reach}=require('./observe.cjs')
async function view(p){
 const s=await state(p)
 return {ask:await p.locator('[data-ask]').allInnerTexts(),speaker:await reach(p,'button[aria-label=Escuchar]'),
 bulb:await reach(p,'button[aria-label=Pista]'),solution:await p.locator('[data-solution]').isVisible(),
 points:s.play?.slice(2,7),hits:s.rights,miss:s.misses}
}
;(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 for(const [seed,bad,rotate] of [[4129,1,0],[4129,0,0],[4129,1,1],[4129,1,0],[4129,0,1]]){
 const r={seed,bad,rotate}
 try{
 await fixture(p,1,0)
 await boot(p,'bandejas',1,seed);await sleep(p,1600)
 r.start=await view(p)
 if(r.start.ask[0]!=='derecha')throw Error('different visible prompt')
 if(rows.length===0)await shot(p,'askBefore')
 // "derecha" stands on the right (spots[1]) since 29 Dec 2026; the layout recorded before had it on the left.
 await p.touchscreen.tap(...spots[1-bad])
 if(bad){
 await p.locator('[data-solution]').waitFor({timeout:4700})
 r.when=await view(p)
 if(rotate)await p.setViewportSize(size(3))
 await p.locator('[data-solution]').waitFor({state:'hidden',timeout:12000})
 }
 await sleep(p,2400)
 if(rotate)await p.setViewportSize(size(0))
 await sleep(p,1250);r.late=await view(p)
 if(!rows.length)await shot(p,'askLost')
 if(bad){
 await p.touchscreen.tap(...spots[1]);await sleep(p,1400);r.retry=await view(p)
 if(!rows.length)await shot(p,'askBack')
 }
 await reload(p);r.reopen=await state(p)
 }catch(e){r.error=e.message.slice(0,104);await p.setViewportSize(size(0));await reload(p)}
 rows.push(r);save('correction',rows)
 console.log(bad,rotate,r.error||'',r.late?.ask,r.retry?.ask,r.reopen?.rights)
 if(rows.filter(r=>r.error).length>=2)return
 }
 }finally{await c.close()}
})()
