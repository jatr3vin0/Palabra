// One new touch only. Observe which elements receive its events.
const {launch,visit,fixture,sleep,size,reload,save,shot,state}=require('./core.cjs')
async function run(engine,rows){
 const c=await launch(engine,engine,'')
 try{
 const p=await visit(c.pages()[0])
 for(const [j,y] of [455,493,455,455,365,542].entries()){
 await fixture(p,0,0);await sleep(p,1450)
 if(j===0)await p.evaluate(()=>{
 for(const event of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(event,e=>{
 const b=e.target.closest('button')
 window.tap4?.push([event,e.target.tagName,b?.dataset.game||'-',!!document.querySelector('[data-station-id]'),Math.round(performance.now())])
 },true)
 })
 const x=engine?260:249,t=engine?Math.round(y*667/640):y
 const r={engine,j,x,t,before:await state(p)}
 await p.evaluate(()=>window.tap4=[])
 if(j===0)await shot(p,'mapBefore'+engine)
 await p.touchscreen.tap(x,t)
 await sleep(p,1500)
 r.tap=await p.evaluate(()=>[tap4,document.querySelector('[data-meet]')?.dataset.meet||'-',[...document.querySelectorAll('[data-game]')].map(b=>b.dataset.game)])
 r.after=await state(p)
 if(j===0||j===1)await shot(p,'mapAfter'+engine+'-'+j)
 if(j===5){await reload(p);r.reopen=await state(p)}
 rows.push(r);save('through',rows);console.log(engine,j,r.tap[0].at(-1),r.tap[1],r.tap[2])
 }
 }finally{await c.close()}
}
;(async()=>{const rows=[];for(const e of [0,1])await run(e,rows)})()
