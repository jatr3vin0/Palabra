// All taps and writes are confined to temporary browser contexts.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const tall={width:393,height:750},wide={width:741,height:323}
async function test(engine,viewport){
 const b=await engine.launch(),errors=[]
 try{
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 await p.goto(process.env.QUEST_URL)
 await p.waitForFunction(()=>window.__quest)
 await p.evaluate(()=>{const q=__quest;q.fresh(3);q.save().coins=777;q.hub();q.closeAll();q.engage('settings')})
 const btn=t=>p.locator('.pal-card button').filter({hasText:t}).first()
 const tapSame=async el=>{
  await el.waitFor()
  await p.waitForTimeout(450)
  const r=await el.boundingBox()
  for(let i=0;i<2;i++){await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(330)}
  await p.waitForTimeout(750)
  await p.waitForFunction(()=>window.__quest)
  assert.equal(await p.evaluate(()=>__quest.save().coins),777,'same-place taps erased the save')
 }
 await btn(/Voz lenta/).tap()
 await btn(/Mando/).tap()
 await tapSame(btn(/Borrar progreso/))
 const show=async k=>{await p.evaluate(k=>{__quest.closeAll();__quest.hub();__quest.engage(k)},k);await p.waitForTimeout(420)}
 const digits=async code=>{for(const d of code)await btn(new RegExp('^'+d+'$')).tap()}
 await show('parent');await digits('1234')
 await p.locator('[data-keep=page]').waitFor()
 await p.reload();await p.waitForFunction(()=>window.__quest)
 assert.equal(await p.evaluate(()=>__quest.save().slow),true)
 await show('settings')
 assert.equal(await btn(/Borrar progreso/).count(),0,'PIN bypass in settings')
 await btn(/Padres/).tap()
 await digits('1235')
 await btn(/^1$/).waitFor()
 assert.equal(await p.locator('[data-keep=page]').count(),0)
 await p.setViewportSize(viewport===wide?tall:wide)
 await digits('1234')
 await p.locator('[data-keep=page]').waitFor()
 await tapSame(btn(/Borrar todo/))
 assert.deepEqual(errors,[])
 console.log(engine.name(),viewport.width,'pass')
 }finally{await b.close()}
}
;(async()=>{for(const engine of [chromium,webkit])for(const viewport of [tall,wide])await test(engine,viewport)})().catch(e=>{console.error(e);process.exitCode=1})
