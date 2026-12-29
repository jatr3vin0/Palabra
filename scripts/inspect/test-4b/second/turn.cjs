// Browser-generated resize while the armory is on screen. The optional
// observation wrapper forwards all arguments and preserves exceptions.
const {launch,visit,fixture,open,shot,reload,sleep,size,save}=require('./core.cjs')
const {touch}=require('./observe.cjs')
async function probe(engine){
 const rows=[],c=await launch(engine,engine,'')
 try{
 const p=await visit(c.pages()[0]);await fixture(p,1,500)
 await p.evaluate(async()=>{Object.assign(__quest.save(),{stage:1,stars:{simon:3,carrera:3}});await __quest.copyNow()})
 let at
 p.on('pageerror',e=>{if(!at)return;at.errors++;at.message??=e.message.slice(0,110)})
 const read=()=>p.evaluate(()=>{
 const a=document.querySelector('[data-armory]'),mid=a?.querySelector('[data-slot]')?.parentElement?.parentElement,s=__quest.save()
 return {rect:a?[a.offsetWidth,a.offsetHeight,mid?.offsetWidth,mid?.offsetHeight]:null,gear:s.gear?.breastplate||0,coins:s.coins,negative:window.bad4?.slice(0,3),shop:!!a}
 })
 for(const [j,mode] of ['still','turn','turn','turn','reverse','gift','buy','short','narrow'].entries()){
 await p.setViewportSize(size(mode==='turn'||mode==='gift'?3:engine));await sleep(p,550)
 await p.evaluate(()=>{__quest.closeAll();__quest.hub();window.bad4=[]});await sleep(p,350)
 if(j===2)await p.evaluate(()=>{
 const proto=CanvasRenderingContext2D.prototype,raw=proto.createRadialGradient
 proto.createRadialGradient=function(...args){
 if(args[2]<0||args[5]<0)bad4.push([this.canvas.closest('[data-armory]')?'armory':'other',this.canvas.clientWidth,this.canvas.clientHeight,Math.round(args[2]*100)/100,Math.round(args[5]*100)/100])
 return raw.apply(this,args)
 }
 })
 at={mode,engine,j,errors:0}
 await open(p,mode==='gift'?'forge':'shop');await sleep(p,400)
 if(mode==='buy'){
 await touch(p,'[data-slot=breastplate]');await sleep(p,540)
 if(await p.locator('[data-forge]').isVisible())await touch(p,'[data-forge]')
 }
 at.start=await read()
 if(mode!=='still')await p.setViewportSize(mode==='short'?{width:480,height:282}:mode==='narrow'?{width:300,height:510}:size(mode==='turn'||mode==='gift'?engine:3))
 await sleep(p,750);at.early=await read()
 at.firstErrors=at.errors
 if(j===1||mode==='narrow')await shot(p,'turn-'+engine+'-'+mode)
 await sleep(p,1000);at.late=await read()
 await p.setViewportSize(size(engine));await sleep(p,450)
 if(mode==='buy'||mode==='gift'){await p.touchscreen.tap(164,206);await sleep(p,720)}
 const close=p.locator('[data-armory] [data-close]').first()
 if(await close.isVisible())await touch(p,'[data-armory] [data-close]')
 await sleep(p,500);at.closed=await read()
 rows.push(at);console.log(engine,mode,at.firstErrors,at.errors,at.start.gear,at.closed.shop,at.late.negative?.[0])
 at=null
 }
 await reload(p);rows.push({engine,reopen:await read()})
 return rows
 }finally{await c.close()}
}
;(async()=>{const rows=[];for(const engine of [0,1]){rows.push(...await probe(engine));save('turn',rows)}})()
