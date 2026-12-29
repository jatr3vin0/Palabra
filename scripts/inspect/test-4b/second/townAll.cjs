// Reuse the real built-in route fixture. Aim at a visible town by its
// drawing geometry (map.ts:23-26). No game selection, answer or solve hook.
const {launch,visit,fixture,save,state,shot,sleep,reload,size}=require('./core.cjs')
const H=41*412+560
function aim(i,cam,screen,gate){
 const {width:w,height:h}=size(screen),u=w>h?h/640:w/720
 const wy=H-340-i*412-(gate?206:0),along=wy-cam,sway=Math.sin((H-wy)/412*1.15)*170
 const xy=w>h?[w-along*1.36*u,h*.415+sway*.28*u]:[(360+sway)*u,along*u]
 return xy.map(Math.round)
}
;(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 await p.evaluate(()=>{
 for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
 const b=e.target.closest('button')
 window.events4?.push([type,e.target.tagName,b?.dataset.game??b?.dataset.next??(b?'button':'-'),!!document.querySelector('[data-station-id]')])
 },true)
 })
 for(const screen of (process.env.EXTRA?[2,3]:[0,2,3])){
 await p.setViewportSize(size(screen));await sleep(p,650)
 for(const i of screen?[0,1,2,9,21,36,40]:Array.from({length:41},(_,i)=>i)){
 for(const gate of i<40&&!screen?[false,true]:[false]){
 const r={stop:i+1,device:screen,gate}
 try{
 await p.evaluate(()=>__quest.closeAll())
 await fixture(p,i,0)
 await sleep(p,310)
 const {cam,at}=await p.evaluate(()=>{window.events4=[];return __quest.scene().dbg()})
 if(i!==at||!Number.isFinite(cam))throw Error('town fixture not reached')
 r.xy=aim(i,cam,screen,gate)
 if(!i&&!gate&&!process.env.EXTRA)await shot(p,'beforeTown'+screen)
 await p.touchscreen.tap(...r.xy);await sleep(p,1140)
 const obs=await p.evaluate(()=>({events:events4,station:document.querySelector('[data-station-id]')?.dataset.stationId,road:!!document.querySelector('[data-lid] [data-close]'),phase:document.querySelector('[data-meet]')?.dataset.meet,screen:document.body.dataset.screen,buttons:document.querySelectorAll('[data-game]').length}))
 Object.assign(r,obs)
 if(!i&&!gate&&!process.env.EXTRA)await shot(p,'afterTown'+screen)
 if(i===40&&screen===3){await reload(p);const v=await state(p);r.reopen=[v.screen,v.coins,v.route]}
 }catch(e){r.error=e.message.slice(0,120)}
 rows.push(r);save(process.env.EXTRA?'townExtra':'townAll',rows)
 if(rows.length%8===0||r.error)console.log(rows.length,r.error,r.xy,r.events?.at(-1),r.phase)
 if(rows.filter(r=>r.error).length>=3)return
 }
 }
 }
 }finally{await c.close()}
})()
